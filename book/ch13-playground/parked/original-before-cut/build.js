#!/usr/bin/env node
// Content check for chapter 13 (Closures and iterators). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
//   node build.js            compile + run every program with rustc, check each expectation, run the taught-only check
//   node build.js --html     also write rust_chapter13_closures_iterators.html: one page from ../page/template.html. It runs exercises through the runner
//                            (POST /api/learn/run), so open it from there; without the runner everything but 'Run tests' works
//   node build.js --keep     also write ch13.built.json (the checked data with real compiler output) for a page renderer
// No npm packages, no model. Needs rustc on PATH. Exit 1 on any failure.
//
// part = { id, brown, title, focus,
//          hook:    { id, code, expect, ask },                           1 card: the learner can guess from earlier parts
//          worked:  one { id, code, expect, read:[3 lines], words:[[term, plain line]] } or an array of them (one per new idea); optional when the hook is guessable
//          predict: [ { id, code, expect, ask, options:[4], answer, say, twin:{ code, expect, ask, options:[4], answer, say } } ]
//          rules:   [<= 5 lines],
//          bug:     { id, title, brief, code, expect, options:[4 x { label, why, patch, expect, correct? }] },
//          sum:     { ask, ref, points:[2+] } }
// exercises.js: { pN: { easy: ex, medium: ex, hard: ex } }   ex = { name, goal, hint, starter, patch }   (tests FAIL on the starter, PASS on the solution)
// Test mode (E1): a card with `test: true` is compiled with `rustc --test` and the test binary is run with `args`
//   (default ['--test-threads=1'], so the order is fixed). Two-crate mode (E3): `lib: <code>, libName: 'adder'` builds the lib as an rlib
//   first, then `code` is built with --extern (a tests/ file or a main.rs that uses the lib). Add `test: true` to make `code` a test crate.
//   expect: { test: { summary, contains: [...], notContains: [...], exit } }  summary = text inside the 'test result:' line
// Exercises (ex): `want` = text the test output must contain ('1 passed'; a test without #[test] exits 0 but runs nothing).
//   `mutants: [patch, ...]` = write-tests exercises: the solution must pass on the code and FAIL on every mutant; the starter must not kill them all.
//   (E8: the page runs the learner's code once per mutant through /api/learn/run.)
// expect: 'ok' | 'E0xxx' | 'err' | 'err:text' | { stdout } | { panic: 'text' } (runs, exits 101, stderr has text)
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

process.env.TAUGHT_MAP = process.env.TAUGHT_MAP || path.join(__dirname, '../plans/concept-map-all-chapters.json');
process.env.TAUGHT_CHAPTER = process.env.TAUGHT_CHAPTER || '13';
process.env.TAUGHT_DIR = __dirname;
const TC = require('../ch10-playground/check-taught.js');

const PARTS = require('./lesson.js');
const EXS = fs.existsSync(path.join(__dirname, 'exercises.js')) ? require('./exercises.js') : {};
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ch13-'));
const failures = [];
let compiled = 0;

const RUSTC_ARGS = ['--edition', '2021', '-A', 'warnings', '--color=never'];
const trimErr = (e) => {
  let err = (e || '').split('\n').filter((l) => !l.startsWith('error: aborting due to') && !l.startsWith('For more information about this error')).join('\n').trim();
  const lines = err.split('\n');
  return lines.length > 32 ? lines.slice(0, 32).join('\n') + '\n...' : err;
};
const norm = (t) => (t || '').replace(/; finished in [\d.]+s/g, '');

// q = { code, test, args, lib, libName } -> { ok, err, stdout, stderr, status }
function compile(q) {
  const dir = fs.mkdtempSync(path.join(work, 'p-'));
  const extra = [];
  if (q.lib) {
    const name = q.libName || 'adder';
    fs.writeFileSync(path.join(dir, 'lib.rs'), q.lib);
    compiled++;
    const l = spawnSync('rustc', [...RUSTC_ARGS, '--crate-type', 'lib', '--crate-name', name, '-C', 'opt-level=0', '-o', path.join(dir, `lib${name}.rlib`), 'lib.rs'], { cwd: dir, encoding: 'utf8' });
    if (l.status !== 0) return { ok: false, err: 'lib: ' + trimErr(l.stderr) };
    extra.push('--extern', `${name}=${path.join(dir, `lib${name}.rlib`)}`, '-L', dir);
  }
  fs.writeFileSync(path.join(dir, 'main.rs'), q.code);
  const bin = path.join(dir, 'out');
  const p = spawnSync('rustc', [...RUSTC_ARGS, '-C', 'opt-level=0', ...(q.test ? ['--test'] : []), ...extra, '-o', bin, 'main.rs'], { cwd: dir, encoding: 'utf8' });
  compiled++;
  const res = { ok: p.status === 0, err: trimErr(p.stderr) };
  if (res.ok) {
    const run = spawnSync(bin, q.test ? q.args || ['--test-threads=1'] : [], { encoding: 'utf8', timeout: 10000 });
    Object.assign(res, { stdout: norm(run.stdout), stderr: norm(run.stderr), status: run.status });
  }
  return res;
}
const copts = (q) => ({ code: q.code, test: q.test, args: q.args, lib: q.lib, libName: q.libName });

// Exercises: compile with --test and run (no args, like the page). pass = exit 0 and every `want` text is in the output.
function testRun(code, want) {
  const dir = fs.mkdtempSync(path.join(work, 'x-'));
  fs.writeFileSync(path.join(dir, 'main.rs'), code);
  const bin = path.join(dir, 'out');
  compiled++;
  const c = spawnSync('rustc', [...RUSTC_ARGS, '--test', '-o', bin, 'main.rs'], { cwd: dir, encoding: 'utf8' });
  if (c.status !== 0) return { pass: false, why: 'compile error: ' + (c.stderr || '').split('\n').slice(0, 3).join(' | ') };
  const r = spawnSync(bin, [], { encoding: 'utf8', timeout: 10000 });
  const text = (r.stdout || '') + (r.stderr || '');
  const missing = [].concat(want || []).filter((w) => !text.includes(w));
  return { pass: r.status === 0 && !missing.length, why: `exit ${r.status}${missing.length ? ', missing ' + JSON.stringify(missing) : ''} ${(r.stdout || '').slice(-200)}` };
}

function mismatch(res, expect) {
  if (expect === 'ok') return res.ok ? '' : 'expected ok, got error:\n' + res.err;
  if (typeof expect === 'string') {
    if (res.ok) return `expected ${expect}, but it compiled`;
    if (expect === 'err') return '';
    if (expect.startsWith('err:')) return res.err.includes(expect.slice(4)) ? '' : `expected "${expect.slice(4)}" in:\n${res.err}`;
    return res.err.includes(`error[${expect}]`) ? '' : `expected ${expect}, got:\n${res.err}`;
  }
  if (!res.ok) return 'expected a run, got a compile error:\n' + res.err;
  if (expect.stdout !== undefined) return res.stdout === expect.stdout ? '' : `stdout ${JSON.stringify(res.stdout)} != ${JSON.stringify(expect.stdout)}`;
  if (expect.test !== undefined) {
    const t = expect.test, text = res.stdout + '\n' + res.stderr;
    const line = (res.stdout.split('\n').find((l) => l.startsWith('test result:')) || '');
    if (t.summary !== undefined && !line.includes(t.summary)) return `summary "${line}" does not contain "${t.summary}"\n${res.stdout}`;
    for (const c of t.contains || []) if (!text.includes(c)) return `output lacks ${JSON.stringify(c)}:\n${text}`;
    for (const c of t.notContains || []) if (text.includes(c)) return `output must not contain ${JSON.stringify(c)}:\n${text}`;
    const want = t.exit !== undefined ? t.exit : line.includes('FAILED') ? 101 : 0;
    return res.status === want ? '' : `exit ${res.status}, expected ${want}\n${text}`;
  }
  if (expect.panic !== undefined) return res.status === 101 && res.stderr.includes(expect.panic) ? '' : `expected a panic with "${expect.panic}", got exit ${res.status}: ${JSON.stringify(res.stderr)}`;
  return 'unknown expect';
}
const must = (label, res, expect) => { const bad = mismatch(res, expect); if (bad) failures.push(`${label}\n    ${bad.replace(/\n/g, '\n    ')}`); };
const need = (label, cond, msg) => { if (!cond) failures.push(`${label}: ${msg}`); };

function applyPatch(code, patch, label) {
  let s = code;
  for (const [a, b] of patch) {
    if (!s.includes(a)) { failures.push(`${label}: patch text not found: ${JSON.stringify(a)}`); return s; }
    s = s.replace(a, b);
  }
  return s;
}

const out = (res) => (res.ok ? res.stdout || '' : res.err);

function mcq(label, q) {
  need(label, Array.isArray(q.options) && q.options.length === 4, 'an MCQ needs exactly 4 options (rule 5)');
  need(label, Number.isInteger(q.answer) && q.answer >= 0 && q.answer < (q.options || []).length, 'answer must be a valid option index');
  need(label, q.say, 'every predict card needs a `say`');
}

// Two-crate cards: the page shows one code box, so show both files with a file-name line each.
const show = (q, code) => (q.lib ? `// ${q.libFile || 'src/lib.rs'}\n${q.lib}\n// ${q.codeFile || 'tests/integration_test.rs'}\n${code}` : code);
function buildCard(q, label, { withOptions }) {
  const res = compile(copts(q));
  must(label, res, q.expect);
  if (withOptions && q.options) mcq(label, q);
  return { ...q, code: show(q, q.code), ok: res.ok, out: out(res) };
}

function buildBug(b, label) {
  const base = compile(copts(b));
  must(label + ' (bug as shown)', base, b.expect);
  need(label, typeof b.expect === 'string' && b.expect !== 'ok', 'a bug card must fail to compile as shown');
  need(label, b.options && b.options.length === 4, 'a bug card needs 4 patches');
  const opts = (b.options || []).map((op, i) => {
    const patched = applyPatch(b.code, op.patch, `${label} option ${i}`);
    const res = compile({ ...copts(b), code: patched });
    must(`${label} option ${i}`, res, op.expect);
    need(`${label} option ${i}`, op.why, 'every patch needs a `why`');
    return { label: op.label, why: op.why, correct: !!op.correct, ok: res.ok, out: out(res), patched: show(b, patched) };
  });
  need(label, opts.filter((x) => x.correct).length === 1, 'need exactly one correct patch');
  need(label, opts.every((x) => !x.correct || x.ok), 'the correct patch must compile');
  need(label, !opts[0] || !opts[0].correct, 'the right patch must not be listed first (rule: write them in a random order)');
  return { id: b.id, title: b.title, brief: b.brief, code: show(b, b.code), err: base.err, options: opts };
}

function buildEx(e, label, level) {
  need(label, e.goal && e.hint && e.starter && e.patch, 'needs goal, hint, starter, patch');
  const solution = applyPatch(e.starter, e.patch, label);
  const bad = testRun(e.starter, e.want);
  const good = testRun(solution, e.want);
  if (!good.pass) failures.push(`${label}: the solution does not pass (${good.why})`);
  if (!e.mutants) {
    if (bad.pass) failures.push(`${label}: the starter already passes`);
  } else {
    // write-tests exercise: every mutant must be caught by the solution and not by the starter alone
    need(label, e.mutants.length >= 3, 'a write-tests exercise needs 3+ mutants');
    let startCaught = 0;
    e.mutants.forEach((m, i) => {
      const patchMut = (code) => applyPatch(code, m.patch || m, `${label} mutant ${i}`);
      if (testRun(patchMut(solution), e.want).pass) failures.push(`${label} mutant ${i}: the solution tests do NOT catch this bug`);
      if (!testRun(patchMut(e.starter), e.want).pass) startCaught++;
    });
    if (startCaught === e.mutants.length) failures.push(`${label}: the starter already catches every mutant`);
  }
  return { level, name: e.name, goal: e.goal, hint: e.hint, starter: e.starter, solution, ...(e.want ? { want: e.want } : {}), ...(e.mutants ? { mutants: e.mutants.map((m) => m.patch || m) } : {}) };
}

function buildPart(p) {
  const L = p.id;
  need(L, p.title && p.focus && p.brown, 'title, focus and brown are required');
  need(L, p.hook && p.hook.ask && p.hook.code, 'a hook card with `ask` and `code` is required');
  need(L, Array.isArray(p.predict) && p.predict.length >= 3, '3 predict cards (hard chapter)');
  need(L, Array.isArray(p.rules) && p.rules.length >= 2 && p.rules.length <= 5, 'rules sheet: 2-5 lines');
  need(L, !p.interview, 'no interview text inside a part (rule 9)');
  need(L, p.sum && p.sum.ask && p.sum.ref && p.sum.points && p.sum.points.length >= 2, '"in your words" needs ask, ref and 2+ points');
  const W = p.worked ? [].concat(p.worked) : [];
  W.forEach((w) => need(`${L}/worked ${w.id}`, Array.isArray(w.read) && w.read.length === 3, 'a worked example has exactly 3 "read it this way" lines'));
  const ex = EXS[p.id];
  need(L, ex && ex.easy && ex.medium && ex.hard, 'exercises.js needs easy, medium and hard for this part');
  const exs = ['easy', 'medium', 'hard'].filter((k) => ex && ex[k]).map((k) => buildEx(ex[k], `${L} exercise ${k} ${ex[k].name}`, k));
  const ids = [p.hook, ...W, ...p.predict].filter(Boolean).map((q) => q.id);
  need(L, new Set(ids).size === ids.length, 'card ids must be unique inside a part');
  return {
    id: p.id, brown: p.brown, title: p.title, focus: p.focus,
    hook: buildCard(p.hook, `${L}/hook`, { withOptions: !!p.hook.options }),
    ...(W.length ? { worked: W.map((w, i) => buildCard(w, `${L}/worked ${w.id}`, { withOptions: false })) } : {}),
    predict: p.predict.map((q) => {
      need(`${L}/predict ${q.id}`, q.twin, 'every predict card needs a twin (rule 13)');
      const card = buildCard(q, `${L}/predict ${q.id}`, { withOptions: true });
      if (q.twin) {
        card.twin = buildCard(q.twin, `${L}/twin ${q.id}`, { withOptions: true });
        need(`${L}/twin ${q.id}`, q.twin.code !== q.code, 'the twin must use new code');
      }
      return card;
    }),
    rules: p.rules,
    codes: p.codes || [],
    bug: buildBug(p.bug, `${L}/bug ${p.bug.id}`),
    ex: exs,
    sum: p.sum,
  };
}

const built = PARTS.map(buildPart);

// Mini-project (steps, each with its own test box) and exam (15 questions, compiled).
const opt = (f) => (fs.existsSync(path.join(__dirname, f)) ? require('./' + f) : null);
const PROJECT = opt('project.js');
const EXAM = opt('exam.js');
let project = null, exam = null;
if (PROJECT) {
  need('project', PROJECT.steps && PROJECT.steps.length >= 4 && PROJECT.steps.length <= 6, 'a project has 4-6 steps');
  project = { title: PROJECT.title, intro: PROJECT.intro, steps: PROJECT.steps.map((e, i) => buildEx(e, `project step ${i + 1} ${e.name}`, 'project')) };
}
if (EXAM) {
  need('exam', EXAM.length === 15, 'the exam has exactly 15 questions');
  exam = EXAM.map((q) => {
    const res = compile(copts(q));
    must(`exam ${q.id}`, res, q.expect);
    mcq(`exam ${q.id}`, q);
    return { ...q, code: show(q, q.code), ok: res.ok, out: out(res) };
  });
}
const ids = built.map((p) => p.id);
if (new Set(ids).size !== ids.length) failures.push('duplicate part ids');

const early = TC.check();
const known = TC.baseline();
const fresh = early.filter((v) => !known.has(v.key));
for (const v of fresh) failures.push(`${v.part} ${v.path}: "${v.concept}" is used before it is taught (${v.why}): ...${v.snippet}...`);
console.log(`taught check: ${early.length} early uses, ${fresh.length} new`);

fs.rmSync(work, { recursive: true, force: true });
if (failures.length) {
  console.error(`FAILED (${failures.length}) after ${compiled} compiles:\n`);
  for (const f of failures) console.error('- ' + f + '\n');
  process.exit(1);
}
const DATA = { chapter: 13, roadmapChapter: 13, title: 'Closures and iterators', parts: TC.expandEarly(built), project: TC.expandEarly(project), exam: TC.expandEarly(exam) };
// --html[=file]: one self-contained page from ../page/template.html (the shared page for the new card flow)
const htmlArg = process.argv.find((x) => x === '--html' || x.startsWith('--html='));
if (htmlArg) {
  const file = htmlArg.includes('=') ? path.resolve(htmlArg.slice(7)) : path.join(__dirname, 'rust_chapter13_closures_iterators.html');
  const tpl = fs.readFileSync(path.join(__dirname, '../page/template.html'), 'utf8');
  if (!tpl.includes('/*__DATA__*/')) throw new Error('template has no /*__DATA__*/ marker');
  const json = JSON.stringify(DATA).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  fs.writeFileSync(file, tpl.replace('/*__DATA__*/', () => `const DATA = ${json};`));
  console.log(`page written: ${file} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
}
if (process.argv.includes('--keep')) fs.writeFileSync(path.join(__dirname, 'ch13.built.json'), JSON.stringify(DATA, null, 1));
console.log(`OK: ${built.length} parts${project ? `, project (${project.steps.length} steps)` : ''}${exam ? ', exam (15)' : ''}, ${compiled} programs compiled and checked.`);
