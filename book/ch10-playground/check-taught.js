#!/usr/bin/env node
// Prerequisite check: no lesson card may use a concept before taught.json says it is taught.
//   node check-taught.js              list every violation (exit 1 if there are any NEW ones)
//   node check-taught.js --report     count per part and concept
//   node check-taught.js --write-baseline   accept today's violations (they shrink to zero as cards are fixed)
//   node check-taught.js --prune-baseline   drop baseline entries that no longer happen (use after fixing cards; never adds)
//   --dir=<folder>              check <folder>/lesson.js + exercises.js (a new chapter's playground; env TAUGHT_DIR)
//   --map=<file> --chapter=N   read the all-chapters concept map (plans/concept-map-all-chapters.json) instead of
//                              taught.json; N = the chapter whose parts are checked (bare 'pM' means chapter N, part M).
//                              Same as env TAUGHT_MAP and TAUGHT_CHAPTER. Default (no flag) = taught.json, as before.
// Early use with a note (owner rule, 2026-11-10): a concept with "early_ok": true and a "note" may appear before its
// 'from' part, only in a card that carries the marker {{early:<id>}}. build.js turns the marker into the note text.
// The note must say "chapter N covers this fully". A card = one top-level item (pre[0], learn[1], bug, ...).
// build.js calls check() too. No npm packages, no model: this costs no tokens.
const fs = require('fs');
const path = require('path');

const argv = process.argv.slice(2);
const flag = (name) => (argv.find((a) => a.startsWith(`--${name}=`)) || '').slice(name.length + 3) || null;
// --dir=<folder> (or env TAUGHT_DIR): check the lesson.js + exercises.js in that folder (a new chapter's own playground)
// instead of lesson-m1/m2/m3.js here. Its baseline file lives in that folder.
const DIR = flag('dir') || process.env.TAUGHT_DIR ? path.resolve(flag('dir') || process.env.TAUGHT_DIR) : null;
// Map mode keeps its own baseline file (concept ids differ), so the two never mix.
const BASE_FILE = path.join(DIR || __dirname, flag('map') || process.env.TAUGHT_MAP ? `check-baseline.map-ch${flag('chapter') || process.env.TAUGHT_CHAPTER}.json` : 'check-baseline.json');
const rx = (src, flags) => (src ? new RegExp(src, flags) : null);

// Default (taught.json): 'pN' -> N, 'chN' -> 100 + N (a later chapter: never allowed in the parts checked today).
// Map mode (chapter C): 'chN' -> N*1000, 'chN.pM' -> N*1000+M, bare 'pM' -> C*1000+M.
function makeOrd(chapter) {
  if (chapter == null) return { ord: (s) => (s[0] === 'p' ? +s.slice(1) : 100 + +s.slice(2)), part: (id) => +id.slice(1) };
  return {
    ord: (s) => {
      const m = /^ch(\d+)(?:\.p(\d+))?$/.exec(s);
      if (m) return +m[1] * 1000 + (m[2] ? +m[2] : 0);
      if (/^p\d+$/.test(s)) return chapter * 1000 + +s.slice(1);
      throw new Error(`bad "from" value: ${s}`);
    },
    part: (id) => chapter * 1000 + +id.slice(1),
  };
}

// opts: { map: file, chapter: N } or the same from --map/--chapter or env. No map = taught.json.
function load(opts = {}) {
  const mapFile = opts.map || flag('map') || process.env.TAUGHT_MAP || null;
  const chapter = mapFile ? +(opts.chapter || flag('chapter') || process.env.TAUGHT_CHAPTER || 0) : null;
  if (mapFile && !chapter) throw new Error('map mode needs --chapter=N (or TAUGHT_CHAPTER)');
  const file = mapFile ? path.resolve(mapFile) : path.join(__dirname, 'taught.json');
  const O = makeOrd(chapter);
  const concepts = JSON.parse(fs.readFileSync(file, 'utf8')).concepts.map((c) => {
    if (c.early_ok && !/chapter\s+\d+\s+covers this fully/i.test(c.note || '')) {
      throw new Error(`concept "${c.id}": early_ok needs a "note" that says "chapter N covers this fully"`);
    }
    return { ...c, from: O.ord(c.from), codeRx: rx(c.code, 'm'), proseRx: rx(c.prose, '') };
  });
  return { concepts, byId: new Map(concepts.map((c) => [c.id, c])), partOrd: O.part };
}
let CFG = null; // default config, loaded on first use
const cfg = () => (CFG = CFG || load());

const TESTBOX = /^[ \t]*(?:#\[cfg\(test\)\]|#\[test\]|mod tests \{|use super::\*;)[ \t]*\n?/gm;
const EARLY_RX = /\{\{early:([a-z0-9-]+)\}\}/g;
// Replace every {{early:<id>}} in a string, or deep in an object/array, by the concept's note.
function expandEarly(x, c = cfg()) {
  if (typeof x === 'string') return x.replace(EARLY_RX, (_, id) => (c.byId.get(id) || {}).note || `{{early:${id}}}`);
  if (Array.isArray(x)) return x.map((v) => expandEarly(v, c));
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, expandEarly(v, c)]));
  return x;
}

// Fields that are code. Everything else is text, except ids and machine fields.
const CODE_KEYS = new Set(['code', 'starter', 'patch']);
const SKIP_KEYS = new Set(['id', 'brown', 'expect', 'symCheck', 'level', 'min', 'name']);

function loadParts() {
  if (DIR) {
    const f = (n) => (fs.existsSync(path.join(DIR, n)) ? require(path.join(DIR, n)) : null);
    const parts = [...(f('lesson.js') || [])];
    const project = f('project.js'), exam = f('exam.js'); // scanned too: pseudo parts after the last lesson part
    if (project) parts.push({ id: 'p98', project });
    if (exam) parts.push({ id: 'p99', exam });
    return { parts, exs: f('exercises.js') || {} };
  }
  const parts = [];
  for (const f of ['./lesson-m1.js', './lesson-m2.js', './lesson-m3.js']) {
    if (fs.existsSync(path.join(__dirname, f))) parts.push(...require(f));
  }
  const exs = {};
  for (const f of ['./exercises-m2.js', './exercises-m3.js']) {
    if (fs.existsSync(path.join(__dirname, f))) Object.assign(exs, require(f));
  }
  return { parts, exs };
}

function flat(o, p, isCode, out) {
  if (typeof o === 'string') out.push({ path: p, text: o, code: isCode });
  else if (Array.isArray(o)) o.forEach((x, i) => flat(x, `${p}[${i}]`, isCode, out));
  else if (o && typeof o === 'object') {
    for (const k of Object.keys(o)) {
      if (SKIP_KEYS.has(k)) continue;
      flat(o[k], p ? `${p}.${k}` : k, isCode || CODE_KEYS.has(k), out);
    }
  }
}

function cut(text, m) {
  const a = Math.max(0, m.index - 30);
  return text.slice(a, m.index + m[0].length + 30).replace(/\s+/g, ' ');
}

// A card = the top-level item a field belongs to: learn[1], pre[0], bug, rules[2]. Exercise items: ex.easy, ex.medium.
const cardOf = (p) => (p.startsWith('ex.') ? p.split('.').slice(0, 2).join('.') : (/^[^.[]+(?:\[\d+\])?/.exec(p) || [p])[0]);

function check(opts) {
  const C = opts ? load(opts) : cfg();
  const { parts, exs } = loadParts();
  const found = [];
  const scan = (partId, n, items) => {
    // 1. markers per card; strip them so the concept regexes never see "{{early:iterator}}"
    const marked = new Map();
    for (const it of items) {
      for (const m of it.text.matchAll(EARLY_RX)) {
        const card = cardOf(it.path);
        const c = C.byId.get(m[1]);
        const bad = it.code ? 'marker inside code (use it in a text field)' : !c ? 'unknown concept id' : !c.early_ok ? 'concept is not early_ok in the map' : null;
        if (bad) found.push({ key: `${partId}|${it.path}|marker:${m[1]}`, part: partId, path: it.path, concept: `marker:${m[1]}`, snippet: m[0], why: bad });
        else (marked.get(card) || marked.set(card, new Set()).get(card)).add(m[1]);
      }
      it.text = it.text.replace(EARLY_RX, '');
    }
    // The test box is exempt (template rule 6): its four fixed lines are not scanned. The test bodies still are.
    for (const it of items) if (it.code) it.text = it.text.replace(TESTBOX, '');
    // 2. concepts used before their part
    for (const it of items) {
      // text to scan as prose: text fields, plus // comments inside code
      const proseText = it.code ? (it.text.match(/\/\/.*$/gm) || []).join('\n') : it.text;
      const card = cardOf(it.path);
      for (const c of C.concepts) {
        if (n >= c.from) continue;
        if (c.early_ok && marked.get(card)?.has(c.id)) continue; // early use, with its note in the same card
        let m = null;
        if (it.code && c.codeRx) m = c.codeRx.exec(it.text);
        if (!m && c.proseRx && proseText) m = c.proseRx.exec(proseText);
        if (m) found.push({ key: `${partId}|${it.path}|${c.id}`, part: partId, path: it.path, concept: c.id, snippet: cut(it.code && !c.proseRx?.test(proseText) ? it.text : (proseText.includes(m[0]) ? proseText : it.text), m), why: c.why + (c.early_ok ? ` (allowed early with {{early:${c.id}}} in the card)` : '') });
      }
    }
  };
  for (const p of parts) {
    const n = C.partOrd(p.id);
    const items = [];
    flat(p, '', false, items);
    scan(p.id, n, items);
    if (exs[p.id]) {
      const ei = [];
      flat(exs[p.id], 'ex', false, ei);
      scan(p.id, n, ei);
    }
  }
  return found;
}

function baseline() {
  try { return new Set(JSON.parse(fs.readFileSync(BASE_FILE, 'utf8'))); } catch { return new Set(); }
}

module.exports = { check, baseline, expandEarly, load };

if (require.main === module) {
  const all = check();
  if (process.argv.includes('--write-baseline')) {
    fs.writeFileSync(BASE_FILE, JSON.stringify([...new Set(all.map((v) => v.key))].sort(), null, 1) + '\n');
    console.log(`baseline written: ${new Set(all.map((v) => v.key)).size} known violations`);
    process.exit(0);
  }
  if (process.argv.includes('--prune-baseline')) {
    const now = new Set(all.map((v) => v.key));
    const old = [...baseline()];
    const keep = old.filter((k) => now.has(k)).sort();
    fs.writeFileSync(BASE_FILE, JSON.stringify(keep, null, 1) + '\n');
    console.log(`baseline pruned: ${old.length} -> ${keep.length}`);
    process.exit(0);
  }
  if (process.argv.includes('--report')) {
    const by = {};
    for (const v of all) { by[v.part] = by[v.part] || {}; by[v.part][v.concept] = (by[v.part][v.concept] || 0) + 1; }
    for (const p of Object.keys(by).sort((a, b) => +a.slice(1) - +b.slice(1))) console.log(p, JSON.stringify(by[p]));
    console.log('total', all.length);
    process.exit(0);
  }
  const base = baseline();
  const fresh = all.filter((v) => !base.has(v.key));
  for (const v of all) console.log(`${base.has(v.key) ? '[known] ' : '[NEW]   '}${v.part} ${v.path || '(root)'}  ${v.concept}: ...${v.snippet}...`);
  console.log(`\n${all.length} uses before taught, ${fresh.length} new, ${all.length - fresh.length} in the baseline`);
  process.exit(fresh.length ? 1 : 0);
}
