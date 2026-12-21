#!/usr/bin/env node
// Review-context check: node tools/check-review-context.js
// A review card comes back days later, with NO lesson open: the "say it again" card shows only its question text,
// and a predict / bug / exam card shows only its own code. So the question must stand alone.
// This reads every chapter data file (dist/data/chNN.data.js) and fails when review-facing text
//   1. points at the lesson ("this part", "the worked example", "as before", "same idea", "one change" ...), or starts with "Now" / "Different";
//   2. (the "say it again" ask only) uses a name the lesson invented (a fn / struct / enum / let name from the part's code)
//      without a short clause that says what it is, e.g. "`shout(&w)`" with no word before it like "a function `shout` takes ...".
// Review-facing text: part.sum.ask, predict ask/say/options (and twin), bug.brief, exam ask. Hook and worked cards stay in the lesson.
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'dist', 'data');

const POINTS_AT_LESSON = /\bthis (part|lesson)\b|\bthe (worked|hook) (example|program)\b|\bworked example\b|\bas before\b|\bsame as before\b|\bone change\b|\bthe lesson\b|\bearlier (part|version|example)\b|\bprevious (part|version|example)\b|\bthe (first|second|original) (program|example|version)\b/i;
// "same idea/rule/question" is only a lesson pointer in a question (ask); in an explanation it is ordinary speech
const SAME_IN_ASK = /\bsame (idea|rule|question)\b/i;
const BAD_START = /^\s*(now|different)\b/i;
// words that say what a name is, within a short distance before it
const DEFINES = /(\b(function|fn|struct|enum|trait|module|method|variable|closure|type|macro|field|list|vec|map|iterator|static|constant|alias|test|crate|file|tuple|array|slice|reference|called|named|holds|takes|calls|returns|makes|is a|is an|has|with|of|for|a|an)\b[^`]{0,40}$)|(`[^`]+`[^`]{0,12}\b(is|are|holds|takes|returns|has|means)\b)/i;

// ... or the name comes first and is explained right after it: "`nums` is a list of numbers"
const AFTER = /^`[^`]+`[^`]{0,12}\b(is|are|holds|takes|returns|has|means)\b/i;

const bad = [];
const add = (ch, where, why, text) => bad.push(`${ch} ${where}: ${why}: ${String(text).replace(/\s+/g, ' ').slice(0, 110)}`);

function lessonNames(part) {
  const src = [];
  const take = (c) => { if (typeof c === 'string') src.push(c); };
  if (part.hook) take(part.hook.code);
  (Array.isArray(part.worked) ? part.worked : part.worked ? [part.worked] : []).forEach((w) => take(w.code));
  (part.predict || []).forEach((q) => { take(q.code); if (q.twin) take(q.twin.code); });
  const names = new Set();
  const re = /\b(?:fn|struct|enum|trait|mod|type|let(?:\s+mut)?|const|static)\s+([a-z_][A-Za-z0-9_]*)/g;
  for (const c of src) for (const m of c.matchAll(re)) names.add(m[1]);
  return names;
}
// names that are normal Rust or too short/common to be "lesson-invented"
const COMMON = new Set(['main', 'new', 'self', 'x', 'y', 'i', 'n', 'r', 's', 't', 'a', 'b', 'c', 'v', 'u', 'w', 'f', 'k', 'e', 'p', 'q', 'm', 'tests', 'src', 'len', 'name', 'value', 'result', 'ok', 'err', 'some', 'none']);

function checkTexts(ch, where, texts) {
  for (const [label, t] of texts) {
    if (typeof t !== 'string') continue;
    if (POINTS_AT_LESSON.test(t)) add(ch, where + '.' + label, 'points at the lesson', t);
    else if (label === 'ask' && SAME_IN_ASK.test(t)) add(ch, where + '.' + label, 'points at the lesson (same idea/rule/question)', t);
    else if (label === 'ask' && BAD_START.test(t)) add(ch, where + '.' + label, 'starts with Now/Different', t);
  }
}

function checkSum(ch, part) {
  const ask = part.sum && part.sum.ask;
  if (typeof ask !== 'string') return;
  const names = lessonNames(part);
  const seen = new Set();
  for (const m of ask.matchAll(/`([a-z_][a-z0-9_]*)(?:\(|[.:\[]|`)/g)) {
    const n = m[1];
    if (seen.has(n) || !names.has(n) || COMMON.has(n)) continue;
    seen.add(n);
    // a lesson-defined name is fine when something before its first mention says what it is
    const at = ask.indexOf('`' + n);
    if (!DEFINES.test(ask.slice(0, at)) && !AFTER.test(ask.slice(at))) add(ch, part.id + '.sum.ask', `lesson name \`${n}\` is not explained in the question`, ask);
  }
}

function checkPredict(ch, part, q, tag) {
  const w = `${part.id}.predict.${q.id}${tag}`;
  checkTexts(ch, w, [['ask', q.ask], ['say', q.say]]);
  (q.options || []).forEach((o, i) => { if (typeof o === 'string' && POINTS_AT_LESSON.test(o)) add(ch, `${w}.opt${i}`, 'points at the lesson', o); });
}

for (const f of fs.readdirSync(DIR).filter((f) => /^ch\d+\.data\.js$/.test(f)).sort()) {
  const ch = f.slice(0, 4);
  const win = {}; new Function('window', fs.readFileSync(path.join(DIR, f), 'utf8'))(win);
  const D = win.DATA || {};
  for (const part of D.parts || []) {
    checkTexts(ch, part.id + '.sum', [['ask', part.sum && part.sum.ask]]);
    checkSum(ch, part);
    for (const q of part.predict || []) { checkPredict(ch, part, q, ''); if (q.twin) checkPredict(ch, part, q.twin, '.twin'); }
    if (part.bug) checkTexts(ch, part.id + '.bug', [['brief', part.bug.brief]]);
  }
  for (const q of D.exam || []) {
    checkTexts(ch, 'exam.' + q.id, [['ask', q.ask], ['say', q.say]]);
  }
}
if (bad.length) { console.log(bad.slice(0, 60).join('\n')); console.log(`FAIL: ${bad.length} review-facing text(s) that need the lesson open to make sense`); process.exit(1); }
console.log('review context ok: no review question points at the lesson or uses an unexplained lesson name');
