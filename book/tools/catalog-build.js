#!/usr/bin/env node
// Build the book-side catalog (TECH-SPEC 5.1) from the chapter data files, the tag files and the placement questions.
//   node book/tools/catalog-build.js              build + validate; writes book/dist/catalog/chNN.json, catalog.json, placement.json
//   node book/tools/catalog-build.js --release    the same, then make this catalog the released baseline (book/plans/released-catalog.json)
//   --root=DIR                                     build from another book folder (tests)
// Input:  book/dist/data/chNN.data.js (built by the chapter builds), book/plans/tags/chNN.json, book/plans/placement.json,
//         book/plans/aliases.json.
// Output: book/dist/catalog/chNN.json (one per chapter), book/dist/catalog.json (the merged catalog), book/dist/placement.json
//         (server-only placement items; never copied to the public static folder).
// No npm packages, no model, no rustc (program counts come from the data file). Exit 1 on any invalid input.
const fs = require('fs');
const path = require('path');
const S = require('./catalog-schema');

const ROOT = path.resolve((process.argv.find((a) => a.startsWith('--root=')) || '').slice(7) || path.join(__dirname, '..'));
const args = process.argv.slice(2);
const RELEASE = args.includes('--release');
const DATA_DIR = path.join(ROOT, 'dist', 'data');
const OUT_DIR = path.join(ROOT, 'dist');
const CAT_DIR = path.join(OUT_DIR, 'catalog');
const PLANS = path.join(ROOT, 'plans');

const errors = [];
const warn = (m) => console.log('warn  ' + m);
const fail = (m) => errors.push(m);
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const pad = (n) => String(n).padStart(2, '0');

function rustVersion() {
  try {
    const { spawnSync } = require('child_process');
    const r = spawnSync('rustc', ['--version'], { encoding: 'utf8' });
    const m = /rustc (\d+\.\d+)/.exec(r.stdout || '');
    return m ? m[1] : 'unknown';
  } catch { return 'unknown'; }
}
const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// One chapter DATA (+ its tags) -> the chapter object of the catalog.
function chapterCatalog(chapter, data, tags, placement) {
  const cid = `rust:ch${chapter}`;
  const parts = [];
  const isLiveChapter = !(Array.isArray(data.parts) && data.parts.length);

  const cardTier = (partKey, id, fallback) => {
    const t = tags[partKey] && tags[partKey].cards ? tags[partKey].cards[id] : undefined;
    if (!S.TIERS.includes(t)) { fail(`${cid} ${partKey}: card "${id}" is not tagged (add it to plans/tags/ch${pad(chapter)}.json)`); return fallback || null; }
    return t;
  };
  const addPlacement = (part) => {
    for (const it of placement.filter((x) => x.part === part.id)) {
      part.questions.push({ id: it.id, kind: 'placement', tier: null });
    }
  };

  if (!isLiveChapter) {
    data.parts.forEach((p, i) => {
      const key = p.id;
      const t = tags[key] || {};
      const cards = S.partCards(p);
      const pid = `${cid}:${key}`;
      const part = {
        id: pid,
        number: Number.isInteger(p.no) ? p.no : i + 1,
        title: p.title,
        kind: 'part',
        role: t.role || (fail(`${cid} ${key}: no tag entry (run check-tags)`) , 'core'),
        cards: cards.count,
        skim_check: t.skim_check ? `${pid}:${t.skim_check}` : null,
        steps: [
          ...(p.hook ? [{ id: `${pid}:${p.hook.id}`, kind: 'hook' }] : []),
          ...S.arr(p.worked).filter(Boolean).map((w) => ({ id: `${pid}:${w.id}`, kind: 'worked' })),
          // M3b: the rules sheet is a page step the learner marks, so it needs a catalog step to sync step_progress.
          ...(S.arr(p.rules).length ? [{ id: `${pid}:rules`, kind: 'rules' }] : []),
        ],
        questions: [
          ...S.arr(p.predict).filter(Boolean).map((q) => ({ id: `${pid}:${q.id}`, kind: 'quiz', tier: cardTier(key, q.id, 'standard') })),
          ...(p.bug ? [{ id: `${pid}:${p.bug.id}`, kind: 'quiz', tier: cardTier(key, p.bug.id, 'standard') }] : []),
          ...S.arr(p.ex).filter(Boolean).map((x, k) => ({ id: `${pid}:${S.exId(x, k)}`, kind: 'exercise', tier: cardTier(key, S.exId(x, k), x.level === 'hard' ? 'stretch' : x.level === 'medium' ? 'standard' : 'basic') })),
          ...(p.sum ? [{ id: `${pid}:words`, kind: 'words', tier: null, model_answer: p.sum.ref }] : []),
        ],
      };
      parts.push(part);
    });
  } else {
    // ch12/ch21: every project step is one part; a live step keeps the planner's role rule (kind live follows its role).
    S.arr(data.project && data.project.steps).forEach((step, i) => {
      const key = step.name;
      const t = tags[key] || {};
      const pid = `${cid}:${key}`;
      const worked = S.arr(step.worked).filter(Boolean);
      parts.push({
        id: pid,
        number: i + 1,
        title: step.title || step.name,
        kind: step.kind === 'live' ? 'live' : 'project',
        role: t.role || (fail(`${cid} ${key}: no tag entry (run check-tags)`), 'core'),
        cards: worked.length + 1,
        skim_check: null,
        steps: worked.map((w) => ({ id: `${pid}:${w.id}`, kind: 'worked' })),
        questions: [],
      });
    });
  }

  // Project and exam: one part each. They are always `include` in the plan (TECH-SPEC 11.3), so the role is core.
  if (!isLiveChapter && data.project) {
    const pid = `${cid}:project`;
    parts.push({
      id: pid, number: parts.length + 1, title: data.project.title || 'Project', kind: 'project', role: 'core',
      cards: S.arr(data.project.steps).length, skim_check: null,
      steps: S.arr(data.project.steps).map((s, i) => ({ id: `${pid}:s${S.slotOf(s, i) + 1}`, kind: s.kind === 'crate' ? 'crate' : 'step' })),
      questions: [],
    });
  }
  if (data.exam) {
    const pid = `${cid}:exam`;
    parts.push({
      id: pid, number: parts.length + 1, title: 'Chapter exam', kind: 'exam', role: 'core',
      cards: S.arr(data.exam).length, skim_check: null, steps: [],
      questions: S.arr(data.exam).map((q) => ({ id: `${pid}:${q.id}`, kind: 'exam', tier: null })),
    });
  }

  parts.forEach(addPlacement);
  return {
    id: cid,
    number: chapter,
    title: data.title,
    slug: slugify(data.title),
    program_count: Number.isInteger(data.programs) ? data.programs : 0,
    parts,
  };
}

// ---- main -----------------------------------------------------------------------------------------------------------
function main() {
  if (!fs.existsSync(DATA_DIR)) { console.error(`catalog-build: no ${path.relative(ROOT, DATA_DIR)} (build the chapters first)`); process.exit(1); }
  const dataFiles = fs.readdirSync(DATA_DIR).filter((f) => /^ch\d\d\.data\.js$/.test(f)).sort();
  if (!dataFiles.length) { console.error(`catalog-build: no chapter data files in ${path.relative(ROOT, DATA_DIR)}`); process.exit(1); }

  const placementFile = path.join(PLANS, 'placement.json');
  if (!fs.existsSync(placementFile)) fail(`missing ${path.relative(ROOT, placementFile)}`);
  const placementSrc = fs.existsSync(placementFile) ? readJson(placementFile) : { items: [] };
  const placement = S.arr(placementSrc.items);

  let aliases = [];
  const aliasFile = path.join(PLANS, 'aliases.json');
  if (fs.existsSync(aliasFile)) {
    const a = readJson(aliasFile);
    aliases = Array.isArray(a) ? a : S.arr(a.aliases);
  } else warn('no book/plans/aliases.json (no aliases yet)');

  const chapters = [];
  const noPrograms = [];
  fs.mkdirSync(CAT_DIR, { recursive: true });
  for (const f of dataFiles) {
    const chapter = Number(f.slice(2, 4));
    let data;
    try { data = S.readData(path.join(DATA_DIR, f)); } catch (err) { fail(`${f}: ${err.message}`); continue; }
    if (!Number.isInteger(data.programs)) noPrograms.push(chapter);
    const tagFile = path.join(PLANS, 'tags', `ch${pad(chapter)}.json`);
    if (!fs.existsSync(tagFile)) { fail(`missing ${path.relative(ROOT, tagFile)}`); continue; }
    const tags = readJson(tagFile);
    for (const m of S.validateTags(tags, data, chapter)) fail(m);
    const c = chapterCatalog(chapter, data, tags, placement);
    chapters.push(c);
    fs.writeFileSync(path.join(CAT_DIR, `ch${pad(chapter)}.json`), JSON.stringify({ schema: S.SCHEMA, book: S.BOOK, chapter: c }, null, 1) + '\n');
  }

  if (noPrograms.length) warn(`no program count in the data of ch${noPrograms.join(', ch')}: run a full build (catalog program_count is 0 for now)`);

  // every placement item must point at a real part
  for (const it of placement) {
    if (!chapters.some((c) => c.parts.some((p) => p.id === it.part))) fail(`placement item ${it.id}: part ${it.part} is not in the catalog`);
  }

  const catalog = {
    schema: S.SCHEMA, book: S.BOOK, rust_version: rustVersion(),
    built_at: new Date().toISOString(),
    hash: '',
    chapters,
    aliases,
  };
  catalog.hash = S.hashOf({ chapters, aliases });

  const relPlacement = {
    schema: S.SCHEMA, book: S.BOOK,
    built_at: catalog.built_at,
    hash: S.hashOf(placement),
    items: placement,
  };

  for (const [file, obj] of [['catalog.json', catalog], ['placement.json', relPlacement]]) {
    fs.writeFileSync(path.join(OUT_DIR, file), JSON.stringify(obj, null, 1) + '\n');
  }
  // D35: the dependency map comes from the concept map's `needs`, never typed by hand. For each chapter, the earlier
  // chapters its new concepts need, nearest first (a later row shows one line when one of them is set to Skim/Skip).
  try {
    const mapFile = path.join(ROOT, 'plans', 'concept-map-all-chapters.json');
    const map = JSON.parse(fs.readFileSync(mapFile, 'utf8'));
    const chOf = (from) => { const m = /^ch(\d+)/.exec(String(from || '')); return m ? Number(m[1]) : null; };
    const byId = new Map((map.concepts || []).map((c) => [c.id, c]));
    const deps = new Map();
    for (const c of map.concepts || []) {
      const to = chOf(c.from);
      if (!to) continue;
      for (const need of c.needs || []) {
        const from = chOf((byId.get(need) || {}).from);
        if (from && from < to) { if (!deps.has(to)) deps.set(to, new Set()); deps.get(to).add(from); }
      }
    }
    const out = {};
    for (const [to, set] of [...deps].sort((a, b) => a[0] - b[0])) out['ch' + to] = [...set].sort((a, b) => b - a).map((n) => 'ch' + n);
    fs.writeFileSync(path.join(OUT_DIR, 'chapter-deps.json'), JSON.stringify(out, null, 1) + '\n');
  } catch (e) { /* no concept map in a standalone folder: no dependency lines */ }

  for (const m of S.validateCatalog(catalog, { expectChapters: dataFiles.length })) fail(m);
  for (const m of S.validatePlacement(relPlacement)) fail(m);

  const questions = chapters.reduce((n, c) => n + c.parts.reduce((m, p) => m + p.questions.length, 0), 0);
  const steps = chapters.reduce((n, c) => n + c.parts.reduce((m, p) => m + p.steps.length, 0), 0);
  const parts = chapters.reduce((n, c) => n + c.parts.length, 0);
  console.log(`catalog: ${chapters.length} chapters, ${parts} parts, ${steps} steps, ${questions} questions, ${placement.length} placement items`);
  console.log(`hash: ${catalog.hash}`);
  console.log(`written: ${path.relative(ROOT, path.join(OUT_DIR, 'catalog.json'))}, ${path.relative(ROOT, path.join(OUT_DIR, 'placement.json'))}, ${path.relative(ROOT, CAT_DIR)}/chNN.json`);

  if (errors.length) {
    console.error(`\nFAILED (${errors.length}):`);
    for (const m of errors) console.error('- ' + m);
    process.exit(1);
  }

  if (RELEASE) {
    const released = path.join(PLANS, 'released-catalog.json');
    fs.writeFileSync(released, JSON.stringify(catalog, null, 1) + '\n');
    console.log(`released: ${path.relative(ROOT, released)} (the alias gate compares against this file)`);
  }
  console.log('catalog ok');
}

main();
