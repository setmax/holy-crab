#!/usr/bin/env node
// Validate the built catalog and hold the alias gate (TECH-SPEC 4, 5.1).
//   node book/tools/catalog-check.js              schema + hash + per-chapter files + placement + the alias gate
//   node book/tools/catalog-check.js --self-test  also prove the gate: a removed id fails, the same id with an alias passes
// The alias gate: every id of the LAST RELEASED catalog (book/plans/released-catalog.json) must still be in the new catalog,
// unless book/plans/aliases.json says old -> new and the new id exists. A part merged or renamed without an alias stops the build
// (the stale-id bug). No npm, no model. Exit 1 on any failure.
const fs = require('fs');
const path = require('path');
const S = require('./catalog-schema');

const ROOT = path.resolve((process.argv.find((a) => a.startsWith('--root=')) || '').slice(7) || path.join(__dirname, '..'));
const args = process.argv.slice(2);
const SELF_TEST = args.includes('--self-test');
const DIST = path.join(ROOT, 'dist');
const PLANS = path.join(ROOT, 'plans');
const errors = [];
const fail = (m) => errors.push(m);
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const pad = (n) => String(n).padStart(2, '0');

const catalogFile = path.join(DIST, 'catalog.json');
const placementFile = path.join(DIST, 'placement.json');
const releasedFile = path.join(PLANS, 'released-catalog.json');
for (const f of [catalogFile, placementFile]) if (!fs.existsSync(f)) { console.error(`catalog-check: missing ${path.relative(ROOT, f)} (run catalog-build first)`); process.exit(1); }
const catalog = readJson(catalogFile);
const placement = readJson(placementFile);

for (const m of S.validateCatalog(catalog)) fail(m);
for (const m of S.validatePlacement(placement)) fail(m);
if (placement.hash !== S.hashOf(placement.items)) fail('placement.hash does not match its items');

// every dist/catalog/chNN.json is the same chapter the merged catalog holds
let same = 0;
for (const c of catalog.chapters) {
  const f = path.join(DIST, 'catalog', `ch${pad(c.number)}.json`);
  if (!fs.existsSync(f)) { fail(`missing per-chapter file ${path.relative(ROOT, f)}`); continue; }
  const one = readJson(f);
  if (one.schema !== S.SCHEMA || one.book !== S.BOOK) fail(`${path.basename(f)}: bad envelope`);
  if (S.canonical(one.chapter) !== S.canonical(c)) fail(`${path.basename(f)}: differs from the merged catalog (rebuild)`);
  else same++;
}

// every placement id is a placement question in the catalog, on the part it names
const qByPart = new Map();
for (const c of catalog.chapters) for (const p of c.parts) for (const q of p.questions) if (q.kind === 'placement') qByPart.set(q.id, p.id);
for (const it of S.arr(placement.items)) {
  if (qByPart.get(it.id) !== it.part) fail(`placement ${it.id}: the catalog does not list it on part ${it.part}`);
}

// ---- the alias gate -------------------------------------------------------------------------------------------------
function contentIds(cat) {
  const ids = new Set();
  for (const c of cat.chapters) {
    ids.add(c.id);
    for (const p of c.parts) {
      ids.add(p.id);
      for (const s of p.steps) ids.add(s.id);
      for (const q of p.questions) ids.add(q.id);
    }
  }
  return ids;
}
function gate(newCat) {
  const out = [];
  const now = contentIds(newCat);
  const alias = new Map(S.arr(newCat.aliases).map((a) => [a.old, a.new]));
  for (const id of contentIds(readJson(releasedFile))) {
    if (now.has(id)) continue;
    const to = alias.get(id);
    if (to && now.has(to)) continue;
    out.push(`${id}: gone from the catalog with no alias${to ? ` (alias points at ${to}, which is also gone)` : ''}`);
  }
  return out;
}

if (!fs.existsSync(releasedFile)) fail(`missing ${path.relative(ROOT, releasedFile)} (run catalog-build.js --release once)`);
else {
  // the aliases file is the source of truth; the released catalog must agree with it
  const aliasFile = path.join(PLANS, 'aliases.json');
  const srcAliases = fs.existsSync(aliasFile) ? JSON.parse(fs.readFileSync(aliasFile, 'utf8')) : [];
  const list = Array.isArray(srcAliases) ? srcAliases : S.arr(srcAliases.aliases);
  if (S.canonical(list) !== S.canonical(catalog.aliases)) fail('catalog.aliases does not match book/plans/aliases.json (rebuild)');
  for (const m of gate(catalog)) fail(m);
}

if (SELF_TEST && fs.existsSync(releasedFile)) {
  // Take a real question id out of a copy: the gate must report it. Then alias it to another live question: the gate must pass.
  const copy = JSON.parse(JSON.stringify(catalog));
  const part = copy.chapters.flatMap((c) => c.parts).find((p) => p.questions.some((q) => q.kind === 'quiz'));
  const q = part.questions.find((x) => x.kind === 'quiz');
  const other = copy.chapters.flatMap((c) => c.parts).flatMap((p) => p.questions).find((x) => x.kind === 'quiz' && x.id !== q.id);
  part.questions = part.questions.filter((x) => x.id !== q.id);
  const caught = gate(copy);
  if (!caught.some((m) => m.startsWith(q.id + ':'))) fail(`alias gate self-test: removed id ${q.id} was NOT reported`);
  copy.aliases = [...copy.aliases, { old: q.id, new: other.id }];
  const cleared = gate(copy);
  if (cleared.some((m) => m.startsWith(q.id + ':'))) fail(`alias gate self-test: alias did not resolve ${q.id}`);
  console.log(`alias gate self-test: removed ${q.id} -> caught; alias ${q.id} -> ${other.id} -> passes`);
}

if (errors.length) {
  console.error(`\nFAILED (${errors.length}):`);
  for (const m of errors) console.error('- ' + m);
  process.exit(1);
}
const parts = catalog.chapters.reduce((n, c) => n + c.parts.length, 0);
console.log(`catalog ok: ${catalog.chapters.length} chapters, ${parts} parts, hash ${catalog.hash.slice(0, 12)}..., ${same} per-chapter files match, ${S.arr(placement.items).length} placement items, alias gate clean`);
