#!/usr/bin/env node
// Count the rustc-checked programs of a chapter WITHOUT running rustc, and fail when it is over quota.
// Template section 6 (owner, 2026-11-12, after a Fable review). No npm packages, no model.
//
//   node engine/count-programs.js <chapter-dir>                     count the real data files (lesson.js, exercises.js, project.js, exam.js)
//   node engine/count-programs.js <chapter-dir> --skeleton s.json   count a skeleton before any code is written (format below)
//   options: --cap 160          programs per chapter (hard 160, easy 95, project chapter 40)
//            --part-quota N     programs per part; default floor((cap - exam 15 - project 10) / parts)
//            --quota-two-worked N  quota for a part with exactly 2 compiled worked cards (template section 6 exception, 2026-11-12); other parts keep --part-quota
//            --planned-parts N  parts the plan promises (projection after a few parts are written); default = parts found
//            --bug N            compiled programs in one bug card: the broken program + the correct fix = 2 (default); older chapters use 5
//            --fixed N          exam + project programs counted in the projection; default 25
//
// Skeleton file: { "parts": [ { "id": "p1", "cards": [ { "kind": "hook|worked|predict|twin|bug|exercise", "compiled": true, "idea": "one line" } ] } ],
//                  "exam": 15, "project": 10 }       (a `bug` card with compiled:true counts 1; add `"programs": 2` when the card compiles more)
// Shape limits per part (the build of a chapter should call this and stop on a non-zero exit):
//   predict compiled <= 2, twin compiled <= 1, bug programs <= --bug, exercises = 3 starters + 3 solutions, text cards (text: true) are free.
const path = require('path');
const fs = require('fs');

const args = process.argv.slice(2);
const dir = path.resolve(args[0] || '.');
const opt = (name, dflt) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : dflt; };
const CAP = +opt('cap', 160), BUG = +opt('bug', 2), FIXED = +opt('fixed', 25);
const skeletonFile = opt('skeleton', null);
const compiledCard = (c) => (c && c.code && !c.text ? 1 : 0);

let parts = [], exam = 0, project = 0;
if (skeletonFile) {
  const sk = JSON.parse(fs.readFileSync(path.resolve(skeletonFile), 'utf8'));
  parts = sk.parts.map((p) => {
    const k = { hook: 0, worked: 0, predict: 0, twin: 0, bug: 0, exercise: 0 };
    p.cards.forEach((c) => { if (c.compiled !== false) k[c.kind] += c.programs || 1; });
    return { id: p.id, k };
  });
  exam = sk.exam || 0; project = sk.project || 0;
} else {
  const lesson = require(path.join(dir, 'lesson.js'));
  const exsFile = path.join(dir, 'exercises.js');
  const EXS = fs.existsSync(exsFile) ? require(exsFile) : {};
  parts = lesson.map((p) => {
    const k = { hook: compiledCard(p.hook), worked: [].concat(p.worked || []).reduce((n, w) => n + compiledCard(w), 0), predict: 0, twin: 0, bug: 0, exercise: 0 };
    (p.predict || []).forEach((q) => { k.predict += compiledCard(q); if (q.twin) k.twin += compiledCard(q.twin); });
    if (p.bug) k.bug = 1 + (p.bug.options || []).filter((o) => o.expect).length;
    const ex = EXS[p.id] || {};
    k.exercise = ['easy', 'medium', 'hard'].filter((x) => ex[x]).reduce((n, x) => n + 2 + (ex[x].mutants ? ex[x].mutants.length : 0), 0);
    return { id: p.id, k };
  });
  const opt2 = (f) => (fs.existsSync(path.join(dir, f)) ? require(path.join(dir, f)) : null);
  const ex = opt2('exam.js'), pr = opt2('project.js');
  if (ex) exam = ex.filter((q) => q.code && !q.text).length;
  if (pr) project = pr.steps.reduce((n, s) => n + 2, 0);
}

const total = (p) => Object.values(p.k).reduce((a, b) => a + b, 0);
const planned = +opt('planned-parts', parts.length);
const quota = +opt('part-quota', Math.floor((CAP - 25) / planned));
const quota2 = opt('quota-two-worked', null);
const quotaOf = (p) => (quota2 !== null && p.k.worked === 2 ? Math.max(+quota2, quota) : quota);
let bad = 0;
console.log('part   hook worked predict twin bug ex  total / quota');
parts.forEach((p) => {
  const t = total(p), why = [], q = quotaOf(p);
  if (t > q) why.push(`over quota ${q}`);
  if (p.k.predict > 2) why.push('predict compiled > 2');
  if (p.k.twin > 1) why.push('twin compiled > 1');
  if (p.k.bug > BUG) why.push(`bug programs > ${BUG}`);
  if (why.length) bad++;
  console.log(`${p.id.padEnd(6)} ${String(p.k.hook).padStart(4)} ${String(p.k.worked).padStart(6)} ${String(p.k.predict).padStart(7)} ${String(p.k.twin).padStart(4)} ${String(p.k.bug).padStart(3)} ${String(p.k.exercise).padStart(3)} ${String(t).padStart(5)} / ${q}${why.length ? '   FAIL: ' + why.join(', ') : ''}`);
});
const sum = parts.reduce((n, p) => n + total(p), 0) + exam + project;
const projected = parts.length ? Math.round((parts.reduce((n, p) => n + total(p), 0) / parts.length) * planned + FIXED) : 0;
console.log(`chapter: ${sum} programs now (parts ${sum - exam - project}, exam ${exam}, project ${project}); projection for ${planned} parts + ${FIXED}: ${projected}; cap ${CAP}`);
if (projected >= CAP - 10 && projected < CAP) console.log('WARN: projection is within 10 of the cap');
if (projected > CAP || sum > CAP) { console.log('FAIL: over the cap'); bad++; }
process.exit(bad ? 1 : 0);
