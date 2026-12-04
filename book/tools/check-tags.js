#!/usr/bin/env node
// Check the tag files (TECH-SPEC 5.2) and the placement test (5.1, 11.2). Part of check-all.
//   node book/tools/check-tags.js                 tags + placement counts + the placement code answers (rustc, cached)
//   node book/tools/check-tags.js --no-code       skip the 28 compiles (text checks only)
//   node book/tools/check-tags.js --chapters ch04,ch10
// What it checks, per chapter: one role for every part; a tier for every predict, bug and exercise card; the skim_check of every
// core and skimmable part sits at the highest tier of that part's predict/bug cards. Per group 1-4: every chapter keeps one
// include part, and a part with cards keeps one exercise card and one review card (exact tier, else the nearest tier, which is
// printed). Placement: 20 scored items (4 per group) + 8+ spares, part ids that exist, and every item's answer compiles/runs as
// its `check` text says.
// No npm, no model. Exit 1 on any failure.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const S = require('./catalog-schema');

const ROOT = path.resolve((process.argv.find((a) => a.startsWith('--root=')) || '').slice(7) || path.join(__dirname, '..'));
const args = process.argv.slice(2);
const NO_CODE = args.includes('--no-code');
const only = (process.argv.find((a) => a.startsWith('--chapters=')) || '').split('=')[1];
const DATA_DIR = path.join(ROOT, 'dist', 'data');
const PLANS = path.join(ROOT, 'plans');
const pad = (n) => String(n).padStart(2, '0');
const errors = [];
const fail = (m) => errors.push(m);

// TECH-SPEC 11.3: default plan status by group and role. exam and project are always include.
const STATUS = {
  1: { core: 'include', bridge: 'skip', refresher: 'include', skimmable: 'include', 'deep-dive': 'skip' },
  2: { core: 'include', bridge: 'include', refresher: 'skim', skimmable: 'skim', 'deep-dive': 'skip' },
  3: { core: 'include', bridge: 'skip', refresher: 'skip', skimmable: 'skim', 'deep-dive': 'include' },
  4: { core: 'skim', bridge: 'skip', refresher: 'skip', skimmable: 'skim', 'deep-dive': 'include' },
};
// TECH-SPEC 11.4: allowed tiers per group. G4 falls back to standard (then the nearest tier) when a part has no stretch card.
const ALLOWED = {
  1: { ex: ['basic', 'standard'], rev: ['basic', 'standard'] },
  2: { ex: ['basic', 'standard'], rev: ['standard'] },
  3: { ex: ['standard', 'stretch'], rev: ['standard', 'stretch'] },
  4: { ex: ['stretch', 'standard'], rev: ['stretch', 'standard'] },
};
const RANK = S.TIER_RANK;

// Pick one card tier for a group: an allowed tier if any card has one, else the nearest tier (printed as a fallback).
function pickTier(tiers, allowed) {
  for (const a of allowed) if (tiers.includes(a)) return { tier: a, fallback: false };
  if (!tiers.length) return null;
  const allowedRanks = allowed.map((t) => RANK[t]);
  let best = tiers[0];
  for (const t of tiers) {
    const d = Math.min(...allowedRanks.map((r) => Math.abs(RANK[t] - r)));
    const bd = Math.min(...allowedRanks.map((r) => Math.abs(RANK[best] - r)));
    if (d < bd) best = t;
  }
  return { tier: best, fallback: true };
}

const allChapters = fs.existsSync(DATA_DIR)
  ? fs.readdirSync(DATA_DIR).filter((f) => /^ch\d\d\.data\.js$/.test(f)).map((f) => ({ file: f, chapter: Number(f.slice(2, 4)) })).sort((a, b) => a.chapter - b.chapter)
  : [];
const chapters = only ? allChapters.filter((c) => only.split(',').some((x) => ('ch' + pad(c.chapter)) === x.trim() || String(c.chapter) === x.trim())) : allChapters;
if (!chapters.length) { console.error(`check-tags: no chapter data in ${path.relative(ROOT, DATA_DIR)} (build the chapters first)`); process.exit(1); }

// ---- tags + groups --------------------------------------------------------------------------------------------------
const perGroup = Object.fromEntries(S.GROUPS.map((g) => [g, { chapters: 0, examOnly: [], fallbackEx: 0, fallbackRev: 0, parts: 0 }]));
const roleCount = Object.fromEntries(S.ROLES.map((r) => [r, 0]));
let partCount = 0, cardCount = 0, skimCount = 0;
const catalogPartIds = new Set();

for (const { chapter, file } of chapters) {
  const data = S.readData(path.join(DATA_DIR, file));
  const tagFile = path.join(PLANS, 'tags', `ch${pad(chapter)}.json`);
  const label = `ch${pad(chapter)}`;
  if (!fs.existsSync(tagFile)) { fail(`${label}: missing ${path.relative(ROOT, tagFile)}`); continue; }
  const tags = JSON.parse(fs.readFileSync(tagFile, 'utf8'));
  for (const m of S.validateTags(tags, data, chapter)) fail(m);

  const keys = S.tagPartKeys(data);
  const parts = keys.map(({ key, part }) => ({ key, part, tag: tags[key] || {}, cards: S.partCards(part) }));
  const isLive = !(Array.isArray(data.parts) && data.parts.length);

  let rolesLine = [];
  for (const { key, part, tag, cards } of parts) {
    catalogPartIds.add(`rust:ch${chapter}:${key}`);
    partCount++;
    roleCount[tag.role] = (roleCount[tag.role] || 0) + 1;
    rolesLine.push(tag.role.slice(0, 2));
    for (const id of cards.tierNeeded) cardCount++;
    if (tag.skim_check) skimCount++;
    // A part with cards keeps one exercise card and one review card for every group (11.4). The fallback is allowed and printed.
    const exTiers = [...new Set([...cards.tierNeeded.filter((id) => id.startsWith('ex'))].map((id) => tag.cards[id]))];
    const revTiers = [...new Set([...cards.tierNeeded.filter((id) => !id.startsWith('ex'))].map((id) => tag.cards[id]))];
    for (const g of S.GROUPS) {
      perGroup[g].parts++;
      if (exTiers.length) { const p = pickTier(exTiers, ALLOWED[g].ex); if (!p) fail(`${label} ${key}: no exercise card for group ${g}`); else if (p.fallback) perGroup[g].fallbackEx++; }
      if (revTiers.length) { const p = pickTier(revTiers, ALLOWED[g].rev); if (!p) fail(`${label} ${key}: no review card for group ${g}`); else if (p.fallback) perGroup[g].fallbackRev++; }
    }
  }
  // One include part per chapter per group (exam/project always include, so a chapter that tags every part skip/skim is called out).
  const examOrProject = isLive;
  for (const g of S.GROUPS) {
    const statuses = parts.map(({ tag }) => (STATUS[g][tag.role] || 'skip'));
    const included = statuses.filter((s) => s === 'include').length;
    if (included > 0) perGroup[g].chapters++;
    else if (!examOrProject) perGroup[g].examOnly.push(label);
  }
  console.log(`${label} ${String(parts.length).padStart(3)} parts  roles ${rolesLine.join(' ')}  ${cardCount ? '' : ''}`);
}

// ---- placement ------------------------------------------------------------------------------------------------------
const placementFile = path.join(PLANS, 'placement.json');
const placement = fs.existsSync(placementFile) ? JSON.parse(fs.readFileSync(placementFile, 'utf8')) : null;
if (!placement) fail(`missing ${path.relative(ROOT, placementFile)}`);
else {
  for (const m of S.validatePlacement(placement)) fail(m);
  const byGroup = Object.fromEntries(S.PGROUPS.map((g) => [g, { scored: 0, spare: 0 }]));
  for (const it of S.arr(placement.items)) {
    if (byGroup[it.pgroup]) byGroup[it.pgroup][it.spare ? 'spare' : 'scored']++;
    if (!catalogPartIds.has(it.part)) fail(`placement ${it.id}: part ${it.part} is not a part of any catalog chapter`);
  }
  console.log('placement: ' + S.PGROUPS.map((g) => `${g} ${byGroup[g].scored}+${byGroup[g].spare} spare`).join(', '));
  if (!NO_CODE) checkPlacementCode(S.arr(placement.items));
}

// Compile and run each item's code and compare it with `expect` (the truth the options are written from).
function checkPlacementCode(items) {
  const cache = require(path.join(ROOT, 'engine', 'rustc-cache'));
  let ran = 0, hit = 0;
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'bb-placement-'));
  const norm = (t) => (t || '').replace(/; finished in [\d.]+s/g, '').replace(/\n$/, '');
  for (const it of items) {
    if (!it.code) { fail(`placement ${it.id}: no code to check`); continue; }
    const ck = cache.key({ kind: 'placement', code: it.code, edition: '2021' });
    let res = ck ? cache.get(ck) : null;
    if (res) hit++;
    else {
      const dir = fs.mkdtempSync(path.join(work, 'p-'));
      fs.writeFileSync(path.join(dir, 'main.rs'), it.code);
      const bin = path.join(dir, 'out');
      const c = spawnSync('rustc', ['--edition', '2021', '-A', 'warnings', '--color=never', '-C', 'opt-level=0', '-o', bin, 'main.rs'], { cwd: dir, encoding: 'utf8' });
      res = { ok: c.status === 0, err: norm(c.stderr) };
      if (res.ok) {
        const r = spawnSync(bin, [], { encoding: 'utf8', timeout: 10000 });
        Object.assign(res, { stdout: norm(r.stdout), stderr: norm(r.stderr), status: r.status });
      }
      if (ck) cache.set(ck, res);
    }
    ran++;
    const ex = it.expect || {};
    if (ex.err !== undefined) {
      if (res.ok) fail(`placement ${it.id}: expected a compile error (${ex.err}), but it compiled`);
      else if (!res.err.includes(ex.err)) fail(`placement ${it.id}: compile error does not contain "${ex.err}":\n    ${res.err.split('\n').slice(0, 4).join('\n    ')}`);
    } else if (ex.stdout !== undefined) {
      if (!res.ok) fail(`placement ${it.id}: expected output ${JSON.stringify(ex.stdout)}, but it did not compile:\n    ${res.err.split('\n').slice(0, 4).join('\n    ')}`);
      else if (norm(res.stdout) !== norm(ex.stdout)) fail(`placement ${it.id}: output ${JSON.stringify(norm(res.stdout))} != ${JSON.stringify(norm(ex.stdout))}`);
    } else if (ex.ok !== undefined) {
      if (res.ok !== !!ex.ok) fail(`placement ${it.id}: expected ${ex.ok ? 'it compiles' : 'a compile error'}`);
    } else fail(`placement ${it.id}: expect needs stdout, err or ok`);
  }
  fs.rmSync(work, { recursive: true, force: true });
  console.log(`placement code: ${ran} programs checked (${hit} from cache)`);
}

// ---- report ---------------------------------------------------------------------------------------------------------
console.log(`tags: ${partCount} parts, ${roleCount.core} core / ${roleCount.bridge} bridge / ${roleCount.refresher} refresher / ${roleCount.skimmable} skimmable / ${roleCount['deep-dive']} deep-dive, ${cardCount} tiered cards, ${skimCount} skim checks`);
for (const g of S.GROUPS) {
  const p = perGroup[g];
  console.log(`group ${g}: ${p.chapters}/${chapters.length} chapters with an include part` +
    (p.examOnly.length ? `; exam/project only: ${p.examOnly.slice(0, 6).join(', ')}` : '') +
    `; tier fallback (exercises ${p.fallbackEx}/${p.parts} parts, reviews ${p.fallbackRev}/${p.parts})`);
  if (!p.chapters) fail(`group ${g}: no chapter has an include part`);
}
if (errors.length) {
  console.error(`\nFAILED (${errors.length}):`);
  for (const m of errors) console.error('- ' + m);
  process.exit(1);
}
console.log('tags ok');
