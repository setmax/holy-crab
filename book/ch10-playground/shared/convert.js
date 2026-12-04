// Converter: the old ch10 data (lesson-m1/m2/m3.js, exercises-m2.js, content.js assessment) -> the shape the SHARED page expects
// (the same shape as ch14-playground: lesson.js parts, exercises.js, exam.js). It READS the old files and never changes them.
// No npm packages, no model, no rustc. Used by ../build-shared.js; `node shared/convert.js` prints a short report.
//
//   old part { id, brown, title, focus, pre[2], learn[3-4], rules, interview, bug, ex, sum }
//   new part { id, brown, title, focus, predict[pre+learn], rules, codes, bug, ex (in EXS), sum }     (no hook, worked, twin: not written yet)
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const req = (f) => (fs.existsSync(path.join(ROOT, f)) ? require(path.join(ROOT, f)) : null);

// ---- HTML text -> the markdown the page understands (see md() in ../../page/engine.js: `code`, **bold**, blank line = paragraph)
const ENT = { '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"', '&#39;': "'" };
const dec = (s) => s.replace(/&(?:lt|gt|amp|quot|#39);/g, (m) => ENT[m]);
const stats = { tags: 0, strings: 0, warn: [] };
function T(s, where) {
  if (typeof s !== 'string') return s;
  stats.strings++;
  let out = s
    .replace(/<code>([\s\S]*?)<\/code>/g, (_, c) => {
      const inner = dec(c.replace(/<\/?(?:i|em|b)>/g, ''));
      stats.tags++;
      if (inner.includes('`')) stats.warn.push(`${where}: a backtick inside <code>: ${inner.slice(0, 50)}`);
      return '`' + inner + '`';
    })
    .replace(/<b>([\s\S]*?)<\/b>/g, (_, c) => { stats.tags++; return '**' + c + '**'; })
    .replace(/<\/?(?:i|em)>/g, () => { stats.tags++; return ''; }) // the page has no italics: the words stay, the slant goes
    .replace(/<br\s*\/?>/g, () => { stats.tags++; return '\n'; });
  out = dec(out);
  return out;
}
const TT = (arr, where) => (arr || []).map((x) => T(x, where));

// A card from a pre/learn quiz item. No options => "Will this compile?" with two options; the answer comes from `expect`.
const compiles = (e) => e === 'ok' || (e && typeof e === 'object');
function predictCard(q, where) {
  const auto = !q.options;
  return {
    id: q.id, code: q.code, expect: q.expect,
    ask: T(q.ask || 'Will this compile?', where),
    options: auto ? ['It compiles', 'It does not compile'] : TT(q.options, where),
    answer: auto ? (compiles(q.expect) ? 0 : 1) : q.answer,
    say: T(q.say || '', where),
    ...(q.symCheck ? { symCheck: q.symCheck } : {}),
    ...(auto ? { autoOptions: true } : {}),
  };
}

// The template says the right patch must not be listed first. Move it to place 1, 2 or 3 (by part number), the others keep their order.
function reorderBug(b, partNo) {
  const opts = b.options.map((o) => ({ ...o }));
  const ci = opts.findIndex((o) => o.correct);
  if (ci === 0 && opts.length > 1) {
    const [c] = opts.splice(0, 1);
    opts.splice(1 + (partNo % (opts.length)), 0, c);
  }
  return opts;
}
function bugCard(b, partNo, where) {
  return {
    id: b.id, title: T(b.title, where), brief: T(b.brief, where), code: b.code, expect: b.expect,
    options: reorderBug(b, partNo).map((o) => ({ label: T(o.label, where), why: T(o.why, where), patch: o.patch, expect: o.expect, ...(o.correct ? { correct: true } : {}) })),
  };
}

const exCard = (e, where) => ({ name: T(e.name, where), goal: T(e.goal, where), hint: T(e.hint, where), starter: e.starter, patch: e.patch });

function convert({ expand = (x) => x } = {}) {
  stats.tags = 0; stats.strings = 0; stats.warn = [];
  // old build.js: lesson-m1..3 + exercises-m2/m3; medium = the old p.ex with the longer goal/hint of the exercises file
  const old = ['lesson-m1.js', 'lesson-m2.js', 'lesson-m3.js'].flatMap((f) => req(f) || []);
  const EXS_OLD = Object.assign({}, ...['exercises-m2.js', 'exercises-m3.js'].map((f) => req(f) || {}));
  const C = req('content.js');

  const parts = [], exs = {};
  for (const raw of expand(old)) {
    const L = raw.id, n = +raw.id.slice(1);
    const where = L;
    parts.push({
      id: raw.id, brown: raw.brown, title: T(raw.title, where), focus: T(raw.focus, where),
      predict: [...raw.pre, ...raw.learn].map((q) => predictCard(q, `${L}/${q.id}`)),
      rules: TT(raw.rules, `${L}/rules`),
      codes: [],
      bug: bugCard(raw.bug, n, `${L}/bug`),
      sum: { ask: T(raw.sum.ask, where), ref: T(raw.sum.ref, where), points: TT(raw.sum.points, where) },
      // dropped on purpose: interview (template rule 9)
    });
    const set = EXS_OLD[raw.id];
    if (set) exs[raw.id] = { easy: exCard(set.easy, `${L}/easy`), medium: exCard({ ...raw.ex, ...set.medium }, `${L}/medium`), hard: exCard(set.hard, `${L}/hard`) };
    else exs[raw.id] = { easy: exCard(raw.ex, `${L}/ex`) };
  }

  // ---- exam: assessment {id, mod, q, code, options, answer, why, verify, optionCode, negative} -> {id, code, ask, options, answer, say, expect}
  const exam = [], examChecks = [];
  for (const q of expand(C.assessment)) {
    const where = 'exam ' + q.id;
    const own = (q.verify || []).filter((v) => !v.code);   // checks of the shown code itself
    const sym = own.find((v) => v.expect && v.expect.sym);
    const main = own.find((v) => !(v.expect && v.expect.sym));
    const card = { id: q.id, mod: q.mod, ask: T(q.q, where), code: q.code || '', options: TT(q.options, where), answer: q.answer, say: T(q.why, where) };
    // code with no check of its own (q15 is a sketch with `???`; the old build never compiled it) is shown as text, like a file
    if (q.code && own.length) { card.expect = main ? main.expect : 'ok'; if (sym) card.symCheck = sym.expect.sym; } else card.text = true;
    exam.push(card);
    // everything else in the old assessment is a check on the answer key: other programs and one program per option. They are compiled, not shown.
    for (const v of (q.verify || []).filter((v) => v.code)) examChecks.push({ label: `${q.id} ${v.name}`, code: v.code, expect: v.expect });
    if (q.optionCode) {
      q.optionCode.forEach((oc, i) => examChecks.push({ label: `${q.id} option ${i}`, code: oc.code, expect: oc.expect }));
      if (!q.negative && q.optionCode[q.answer].expect !== 'ok') examChecks.push({ label: `${q.id}: the marked answer must compile`, bad: true });
    }
  }
  return { parts, exs, exam, examChecks, stats: { ...stats } };
}

module.exports = { convert, T };

if (require.main === module) {
  const r = convert();
  console.log(`${r.parts.length} parts, ${r.parts.reduce((n, p) => n + p.predict.length, 0)} predict cards, ${Object.values(r.exs).reduce((n, e) => n + Object.keys(e).length, 0)} exercises, exam ${r.exam.length}, exam checks ${r.examChecks.length}`);
  console.log(`${r.stats.tags} tags converted in ${r.stats.strings} strings`);
  for (const w of r.stats.warn) console.log('WARN ' + w);
  const left = JSON.stringify(r.parts.map((p) => ({ ...p, bug: { ...p.bug, code: '', options: p.bug.options.map((o) => ({ ...o, patch: '' })) }, predict: p.predict.map((q) => ({ ...q, code: '' })) }))).match(/<\/?(?:i|em|b|code|br)>|&(?:lt|gt|amp);/g);
  console.log('leftover tags/entities in text:', left ? left.length : 0);
}
