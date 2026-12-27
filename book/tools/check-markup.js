#!/usr/bin/env node
// Prose markup check: node tools/check-markup.js
// The page's tiny markdown (page/engine.js mdInline) knows `code`, **bold**, [[green]], [[b:blue]], <<mark>>; a mark may hold `code`.
// This reads every chapter data file (dist/data/chNN.data.js) and fails when a prose string still has a tag the page
// cannot draw, e.g. the single-bracket [b:text] (it would show on the page as plain text). Code fields are skipped.
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'dist', 'data');
const CODE_KEYS = new Set(['code', 'starter', 'solution', 'patch', 'patched', 'out', 'output', 'err', 'src', 'source', 'mutants', 'want', 'keys', 'id', 'brown', 'from', 'doctest', 'stdout', 'program', 'start', 'main', 'lib', 'file', 'files', 'cmd', 'expect', 'expected', 'run']);
const bad = [];
// The page's own renderer, read from page/engine.js, so a mark the page cannot draw fails here too
const engine = fs.readFileSync(path.join(__dirname, '..', 'page', 'engine.js'), 'utf8');
const from = engine.indexOf('const esc = '), to = engine.indexOf('const md = ');
if (from < 0 || to < from) { console.log('FAIL: mdInline not found in page/engine.js'); process.exit(1); }
const mdInline = new Function(engine.slice(from, to) + 'return mdInline;')();
// raw marks left after drawing: anywhere outside code, and around a name inside code
function rawMarks(s) {
  const html = mdInline(s);
  if (/\[\[|\]\]|\*\*/.test(html.replace(/<code>[\s\S]*?<\/code>/g, ''))) return true;
  return (html.match(/<code>[\s\S]*?<\/code>/g) || []).some((c) => /\[\[(b:)?[A-Za-z_]/.test(c));
}
function problems(s) {
  const odd = (s.match(/`/g) || []).length % 2;
  let t = s.split(/(`[^`]*`)/).map((seg, i) => (i % 2 ? ' ' : seg)).join('');
  t = t.replace(/\*\*[^*]+\*\*/g, ' ').replace(/\[\[b:[^\]]+\]\]/g, ' ').replace(/\[\[[^\]]+\]\]/g, ' ').replace(/<<.+?>>/g, ' ');
  const r = [];
  if (/\[[a-z]:/.test(t)) r.push('single-bracket tag (use [[b:text]])');
  if (/\[\[|\]\]/.test(t)) r.push('stray [[ or ]]');
  if (/\*\*/.test(t)) r.push('stray **');
  if (odd) r.push('backtick with no partner');
  if (rawMarks(s)) r.push('a mark the page would show as raw text');
  return r;
}
function walk(v, p, ch) {
  if (typeof v === 'string') { if (v.length > 7 && /\s/.test(v)) for (const r of problems(v)) bad.push(`${ch} ${p}: ${r}: ${v.slice(0, 90).replace(/\n/g, ' ')}`); return; }
  if (Array.isArray(v)) { v.forEach((x, i) => walk(x, p + '[' + i + ']', ch)); return; }
  if (v && typeof v === 'object') for (const k in v) { if (!CODE_KEYS.has(k)) walk(v[k], p + '.' + k, ch); }
}
for (const f of fs.readdirSync(DIR).filter((f) => /^ch\d+\.data\.js$/.test(f))) {
  const win = {}; new Function('window', fs.readFileSync(path.join(DIR, f), 'utf8'))(win);
  walk(win.DATA, '', f.slice(0, 4));
}
if (bad.length) { console.log(bad.slice(0, 40).join('\n')); console.log(`FAIL: ${bad.length} prose string(s) with markup the page cannot draw`); process.exit(1); }
console.log('markup ok: no stray tags in the prose of any chapter');
