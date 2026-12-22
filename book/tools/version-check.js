#!/usr/bin/env node
// Two promises to readers, checked on every run of check-all (book/plans/versions-and-updates.md):
//   1. progress saved with an older version still belongs to the same exercise, question, part and notes folder;
//   2. a changed book gets a new version number and a line in the changelog.
//   node book/tools/version-check.js              check
//   node book/tools/version-check.js --strict     also fail when the book changed after its version was registered (before a push)
//   node book/tools/version-check.js --release    after raising the version: check, then register new exercises and this content
//   node book/tools/version-check.js --self-test  also prove that the check catches what it should
// The register is book/plans/progress-keys.json: per chapter the notes folder, the page file, the part ids, the exercise names in slot
// order (the number in the saved keys) and a short fingerprint of every answer option. To take something out on purpose, add its id to
// the chapter's "removed" list: "p3", "p3:q2" or "p3:ex:<name>". To rename an exercise, change its name in the register too.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const S = require('./catalog-schema');
const K = require('../engine/progress-keys');

const BOOK = path.join(__dirname, '..');
const flag = (n) => process.argv.includes(n);
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const print = (options) => options.map((o) => sha(String(o && o.label != null ? o.label : o)).slice(0, 5));

function chapterList() {
  const out = [];
  let n = 3;
  for (const d of JSON.parse(fs.readFileSync(path.join(BOOK, 'chapters.json'), 'utf8')).domains || []) for (const s of d.sections || []) for (const c of s.chapters || []) out.push({ n: n++, topic: `${d.id}/${(c.topics || [])[0]}` });
  return out;
}
// What the register says about one built chapter. `prev` keeps the slot order and the "removed" list.
function describe(DATA, topic, page, prev) {
  const picks = {};
  const add = (key, q) => { if (q && q.id && Array.isArray(q.options)) picks[`${key}:${q.id}`] = print(q.options); };
  for (const p of DATA.parts || []) { add(p.id, p.hook); for (const q of p.predict || []) add(p.id, q); add(p.id, p.bug); }
  for (const q of DATA.exam || []) add('exam', q);
  const ex = {};
  for (const [id, items] of K.lists(DATA)) {
    const known = ((prev && prev.ex) || {})[id] || [];
    ex[id] = [...known, ...items.map((x) => x.name).filter((name) => !known.includes(name))];
  }
  for (const [id, names] of Object.entries((prev && prev.ex) || {})) if (!ex[id]) ex[id] = names;
  return { topic, page, parts: (DATA.parts || []).map((p) => p.id), ex, picks, ...(prev && prev.removed ? { removed: prev.removed } : {}) };
}
function compare(key, was, DATA, topic, page) {
  const bad = [], fresh = [];
  const now = describe(DATA, topic, page, null), gone = new Set(was.removed || []);
  if (was.topic !== topic) bad.push(`${key}: the notes folder was "${was.topic}" and is now "${topic}". Readers keep their notes and ticks under the old name.`);
  if (was.page !== page) bad.push(`${key}: the page file was ${was.page} and is now ${page}. The old page would stay in the notes folder and open instead.`);
  for (const id of was.parts) if (!now.parts.includes(id) && !gone.has(id)) bad.push(`${key} ${id}: this part is gone. A part keeps its id for good (show another number with "no").`);
  for (const [id, names] of Object.entries(was.ex)) {
    if (gone.has(id)) continue;
    for (const name of names) if (!(now.ex[id] || []).includes(name) && !gone.has(`${id}:ex:${name}`)) bad.push(`${key} ${id}: the exercise "${name}" is gone or renamed, so its tick would be lost.`);
  }
  for (const [id, items] of K.lists(DATA)) {
    const names = items.map((x) => x.name);
    if (names.some((n) => !n) || new Set(names).size !== names.length) bad.push(`${key} ${id}: every exercise needs a name of its own in its part.`);
    const known = was.ex[id] || [];
    for (const n of names) if (!known.includes(n)) fresh.push(`${key} ${id} "${n}"`);
    K.slotsFor(known, items).forEach((slot, i) => { if ((items[i].slot != null ? items[i].slot : i) !== slot) bad.push(`${key} ${id}: "${items[i].name}" should have slot ${slot} in the built data (build the chapter again).`); });
  }
  for (const [id, opts] of Object.entries(was.picks)) {
    const have = now.picks[id];
    if (!have) { if (!gone.has(id) && !gone.has(id.split(':')[0])) bad.push(`${key} ${id}: this question is gone. A new question needs a new id.`); continue; }
    // a text may be corrected; an option that moved to another place would turn a saved answer into another answer
    if (opts.some((o, i) => have[i] !== o && have.includes(o))) bad.push(`${key} ${id}: the answer options changed places. The page saves which option was picked by its place.`);
    else if (have.length < opts.length) bad.push(`${key} ${id}: an answer option is gone. Change its text instead, or use a new question id.`);
  }
  return { bad, fresh };
}
// Everything a reader gets: the built chapters, the page engine and the runner. Not the version files themselves.
function contentHash() {
  const files = [path.join(BOOK, 'chapters.json'), path.join(BOOK, 'dist', 'engine.js'), path.join(BOOK, 'dist', 'engine.css')];
  for (const d of [path.join(BOOK, 'dist', 'data'), path.join(BOOK, 'runner')]) for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isFile() && !e.name.startsWith('.')) files.push(path.join(d, e.name));
  return sha(files.sort().map((f) => path.relative(BOOK, f).split(path.sep).join('/') + ' ' + sha(fs.readFileSync(f).toString('latin1').replace(/\r\n/g, '\n'))).join('\n')).slice(0, 16);
}
function loadBook() {
  return chapterList().map(({ n, topic }) => {
    const key = K.chapterKey(n), dir = path.join(BOOK, `${key}-playground`);
    const page = (fs.readdirSync(dir).filter((f) => /^rust_chapter.*\.html$/.test(f)).sort())[0] || '';
    return { key, topic, page, DATA: S.readData(path.join(BOOK, 'dist', 'data', `${key}.data.js`)) };
  });
}

(async () => {
  const V = await import(pathToFileURL(path.join(BOOK, 'runner', 'version.js')).href);
  const errors = [], notes = [];
  const version = V.readVersion(BOOK);
  if (!version || !version.date || !version.notes.length) errors.push('book/version.json needs "version" (1.2.3), "date" (2026-01-31) and at least one line in "notes".');
  const head = /^## (\d+\.\d+\.\d+) \((\d{4}-\d{2}-\d{2})\)/m.exec(fs.readFileSync(path.join(BOOK, 'CHANGELOG.md'), 'utf8'));
  if (version && (!head || head[1] !== version.version || head[2] !== version.date)) errors.push(`the newest entry of book/CHANGELOG.md must be "## ${version.version} (${version.date})", like book/version.json.`);

  const reg = K.readRegistry(), book = loadBook();
  const first = !reg.release;
  for (const c of book) {
    const was = reg.chapters[c.key];
    if (!was) { if (!first) notes.push(`${c.key} is new`); continue; }
    const r = compare(c.key, was, c.DATA, c.topic, c.page);
    errors.push(...r.bad); notes.push(...r.fresh.map((x) => `new exercise ${x}`));
  }
  for (const key of Object.keys(reg.chapters)) if (!book.some((c) => c.key === key)) errors.push(`${key}: this chapter is gone. Its number is part of the saved keys.`);

  const content = contentHash();
  if (reg.release && version) {
    const c = V.compareVersions(version.version, reg.release.version);
    if (c < 0) errors.push(`the version went back from ${reg.release.version} to ${version.version}.`);
    if (reg.release.content !== content || c > 0) {
      const m = c > 0 ? `${version.version} is not registered yet: run  node book/tools/version-check.js --release` : `the book changed after ${version.version} was registered. Before you publish: raise the version, add a changelog entry, run  node book/tools/version-check.js --release`;
      if (flag('--strict')) errors.push(m); else if (!flag('--release')) notes.push(m);
    }
  } else if (!first || !flag('--release')) errors.push('book/plans/progress-keys.json has no release: run  node book/tools/version-check.js --release');

  if (flag('--self-test') && !errors.length) {
    const c = book.find((x) => x.DATA.parts && x.DATA.parts.some((p) => p.ex && p.ex.length > 1)), was = reg.chapters[c.key];
    const test = (name, change, want) => {
      const D = JSON.parse(JSON.stringify(c.DATA)), p = D.parts.find((x) => x.ex && x.ex.length > 1);
      change(D, p); K.assignSlots(D, reg);
      const r = compare(c.key, was, D, c.topic, c.page);
      if (!want(r, p)) errors.push(`self-test: ${name} (${JSON.stringify(r.bad)})`);
    };
    test('an exercise added in front takes a new slot, the old ones keep theirs', (D, p) => p.ex.unshift({ ...p.ex[0], name: 'self-test new' }), (r, p) => !r.bad.length && r.fresh.length === 1 && p.ex[0].slot === was.ex[p.id].length && p.ex.slice(1).every((x) => x.slot === was.ex[p.id].indexOf(x.name)));
    test('exercises that change places keep their slots', (D, p) => p.ex.reverse(), (r, p) => !r.bad.length && p.ex.every((x, i) => (x.slot != null ? x.slot : i) === was.ex[p.id].indexOf(x.name)));
    test('a renamed exercise is reported', (D, p) => { p.ex[0].name = 'self-test renamed'; }, (r) => r.bad.some((m) => /gone or renamed/.test(m)));
    test('answer options that change places are reported', (D, p) => { p.predict[0].options.reverse(); }, (r) => r.bad.some((m) => /changed places/.test(m)));
    test('a corrected option text is fine', (D, p) => { p.predict[0].options[0] += ' (corrected)'; }, (r) => !r.bad.length);
    test('a part that is gone is reported', (D, p) => { D.parts = D.parts.filter((x) => x !== p); }, (r) => r.bad.some((m) => /this part is gone/.test(m)));
    if (!errors.length) console.log('self-test: 6 of 6');
  }

  if (errors.length) { console.error(`FAILED (${errors.length}):`); for (const m of errors) console.error('- ' + m); process.exit(1); }
  if (flag('--release')) {
    const next = { release: { version: version.version, content }, chapters: {} };
    for (const c of book) next.chapters[c.key] = describe(c.DATA, c.topic, c.page, reg.chapters[c.key]);
    const lines = Object.entries(next.chapters).map(([k, v]) => ` "${k}": {\n${Object.entries(v).map(([a, b]) => `  "${a}": ${a === 'ex' || a === 'picks' ? '{\n' + Object.entries(b).map(([x, y]) => `   ${JSON.stringify(x)}: ${JSON.stringify(y)}`).join(',\n') + '\n  }' : JSON.stringify(b)}`).join(',\n')}\n }`);
    fs.writeFileSync(K.FILE, `{\n"release": ${JSON.stringify(next.release)},\n"chapters": {\n${lines.join(',\n')}\n}\n}\n`);
    console.log(`registered ${version.version}: ${book.length} chapters, ${book.reduce((n, c) => n + K.lists(c.DATA).reduce((m, [, i]) => m + i.length, 0), 0)} exercises and project steps`);
    return;
  }
  for (const m of notes.slice(0, 12)) console.log('note: ' + m);
  console.log(`version ok: ${version.version}, progress keys of ${book.length} chapters unchanged${notes.length ? ` (${notes.length} note${notes.length > 1 ? 's' : ''}: run it alone to read)` : ''}`);
})().catch((e) => { console.error(e); process.exit(1); });
