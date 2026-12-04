#!/usr/bin/env node
// Chapter 10 on the shared engine (../page/engine.js + ../page/shell.html), like ch11-15. Modelled on ../ch14-playground/build.js.
// It reads the old ch10 data through shared/convert.js (lesson-m1/m2/m3.js, exercises-m2.js, content.js assessment: never changed),
// cuts and merges it with shared/cut.js + shared/plan.json (2026-11-12: 18 parts, 2 predict cards, 1 bug, 1 exercise per part, twins from shared/twins.js),
// and never runs the old build.js. No npm packages, no model. Needs rustc on PATH (unless --no-rustc).
// The size gate (../engine/count-programs.js --cap 200 --part-quota 9) runs first and stops the build on a non-zero exit.
//   node build-shared.js              compile + run every program with rustc, check each expectation, run the taught-only check
//   node build-shared.js --html       write dist/data/ch10.data.js and the thin shell rust_chapter10_mastery.html (or --html=file)
//   node build-shared.js --no-rustc   structure checks only (fast): nothing is compiled, `out` is empty, answers come from `expect`
//   node build-shared.js --strict     apply the full ch14 card rules too (hook, 4 options, say, twin, rules <= 5 ...): lists what ch10 still lacks
//   node build-shared.js --count      also print the gate's table (the gate itself always runs and always stops the build)
//   node build-shared.js --write-parked   write parked/shared-cuts.js: every card, bug and exercise this build cuts (nothing is deleted from the old files)
//   node build-shared.js --dump=DIR   write the converted data as DIR/lesson.js, exercises.js, exam.js (what count-programs wants)
//   node build-shared.js --keep       also write ch10.built.json
//
// PARTIAL (the default, "ported chapter"): the cards ch10 never had (hook, worked + trace card, twin) are written only for p17, p19, p20, p21, p23 (shared/new-cards.js) and not required elsewhere.
// Part numbers: the page shows 1-18 in order (`no`); the ids p1, p3 ... p23 stay inside for progress keys, review keys and the old-page migration.
// What is relaxed against ch14/build.js is printed at the end of every run (see RELAXED below). --strict turns every relaxed check back on.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const cache = require('../engine/rustc-cache');
const pageOutput = require('../engine/page-output');
const CFG = { dir: __dirname, chapter: 10, title: 'Generics, Traits and Lifetimes', page: 'rust_chapter10_mastery.html' };
if (process.argv.includes('--shell-only')) { pageOutput.copyEngine(); console.log('shell written: ' + pageOutput.writeShell(CFG) + ' (no data change, no rustc)'); return; }
pageOutput.copyEngine();

const STRICT = process.argv.includes('--strict');
const PARTIAL = !STRICT;
const NO_RUSTC = process.argv.includes('--no-rustc');

const TC = require('./check-taught.js'); // default mode: taught.json + the old lesson-m*.js (no map env set here, on purpose)
const { convert } = require('./shared/convert.js');
const conv = convert({ expand: (x) => TC.expandEarly(x) }); // {{early:<id>}} -> the concept's note, before the HTML tags are converted
const { applyPlan } = require('./shared/cut.js');
const PLAN = require('./shared/plan.json');
const NEW = require('./shared/new-cards.js'); // hook + worked + twin of p17, p19, p20, p21, p23 (the parts the owner has not reached)
const TWINS = Object.assign({}, require('./shared/twins.js'), Object.fromEntries(Object.entries(NEW).filter(([, c]) => c.twin).map(([id, c]) => [id, c.twin])));
const cut = applyPlan(conv, PLAN, TWINS, NEW);
const PARTS = cut.parts, EXS = cut.exs, EXAM = conv.exam;
const PROJECT = fs.existsSync(path.join(__dirname, 'project.js')) ? require('./project.js') : null; // the chapter project (optional)

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ch10s-'));
const failures = [];
const relaxed = {}; // check name -> how many cards it let through
const relax = (name, n = 1) => { relaxed[name] = (relaxed[name] || 0) + n; };
let compiled = 0, cached = 0, pageProgs = 0;

// ---- the cut + merge must be clean (shared/cut.js), then the size gate (template section 6, ch10 exception: cap 200, quota 9) stops the build
if (cut.problems.length) { console.error('PLAN FAILED:\n' + cut.problems.map((x) => '- ' + x).join('\n')); process.exit(1); }
function runGate() {
  const d = fs.mkdtempSync(path.join(work, 'gate-'));
  dump(d);
  const r = spawnSync('node', [path.join(__dirname, '../engine/count-programs.js'), d, '--cap', String(PLAN.cap), '--part-quota', String(PLAN.quota)], { encoding: 'utf8' });
  const text = (r.stdout || '') + (r.stderr || '');
  if (r.status !== 0 || process.argv.includes('--count')) console.log('--- engine/count-programs.js --cap ' + PLAN.cap + ' --part-quota ' + PLAN.quota + ' ---\n' + text.trimEnd() + `\n(exit ${r.status})`);
  else console.log('size gate: ' + text.trim().split('\n').pop().replace(/;.*$/, '') + ' (cap ' + PLAN.cap + ', quota ' + PLAN.quota + ' per part): OK');
  if (r.status !== 0) { console.error('SIZE GATE FAILED: stopping before any compile.'); process.exit(1); }
}
runGate();

const RUSTC_ARGS = ['--edition', '2021', '-A', 'warnings', '--color=never'];
const trimErr = (e) => {
  let err = (e || '').replace(/\/Users\/[^\s/]+\/\.rustup\/toolchains\/[^\s/]+/g, '<toolchain>').replace(/\/Users\/[^\s/]+\/\.cargo\/registry\/src\/[^\s/]+\//g, '<registry>/').replace(/\/var\/folders\/[^\s/]+\/[^\s/]+\/T\//g, '<tmp>/').split('\n').filter((l) => !l.startsWith('error: aborting due to') && !l.startsWith('For more information about this error')).join('\n').trim();
  const lines = err.split('\n');
  return lines.length > 32 ? lines.slice(0, 32).join('\n') + '\n...' : err;
};
const compilesAs = (e) => e === 'ok' || (e && typeof e === 'object');

// q = { code, flags } -> { ok, err, stdout, stderr, status, bin }
function compile(q) {
  const ck = q.hang ? null : cache.key({ kind: 'compile', code: q.code, test: !!q.test, args: q.args || null, lib: q.lib || null, libName: q.libName || null, flags: q.flags || null, edition: '2021', trpl: false });
  if (ck) { const hit = cache.get(ck); if (hit) { cached++; compiled++; return hit; } }
  if (NO_RUSTC) return { ok: compilesAs(q.expect), err: '', stdout: '', stderr: '', status: 0, skipped: true };
  const dir = fs.mkdtempSync(path.join(work, 'p-'));
  fs.writeFileSync(path.join(dir, 'main.rs'), q.code);
  const bin = path.join(dir, 'out');
  const p = spawnSync('rustc', [...RUSTC_ARGS, '-C', 'opt-level=0', ...(q.flags || []), '-o', bin, 'main.rs'], { cwd: dir, encoding: 'utf8' });
  compiled++;
  const res = { ok: p.status === 0, err: trimErr(p.stderr), bin };
  if (res.ok) {
    const run = spawnSync(bin, [], { encoding: 'utf8', timeout: 10000 });
    Object.assign(res, { stdout: run.stdout || '', stderr: run.stderr || '', status: run.status });
  }
  if (res.ok && res.bin) { try { res.nm = spawnSync('nm', [res.bin], { encoding: 'utf8' }).stdout || ''; } catch { res.nm = ''; } }
  if (ck) cache.set(ck, res);
  return res;
}
const copts = (q) => ({ code: q.code, flags: q.flags, expect: q.expect });

// Exercises: compile with --test and run (no args, like the page). pass = exit 0.
function testRun(code, want) {
  const ck = cache.key({ kind: 'testrun', code, want: want || null, edition: '2021', trpl: false });
  const hit = cache.get(ck);
  if (hit) { cached++; compiled++; return hit; }
  const done = (r) => { cache.set(ck, r); return r; };
  if (NO_RUSTC) return { pass: null, why: 'skipped' };
  const dir = fs.mkdtempSync(path.join(work, 'x-'));
  fs.writeFileSync(path.join(dir, 'main.rs'), code);
  const bin = path.join(dir, 'out');
  compiled++;
  const c = spawnSync('rustc', [...RUSTC_ARGS, '--test', '-o', bin, 'main.rs'], { cwd: dir, encoding: 'utf8' });
  if (c.status !== 0) return done({ pass: false, why: 'compile error: ' + (c.stderr || '').split('\n').slice(0, 3).join(' | ') });
  const r = spawnSync(bin, [], { encoding: 'utf8', timeout: 10000 });
  const wanted = want === undefined || [].concat(want).every((w) => (r.stdout || '').includes(w)); // project steps: `want` = text the test output must hold (the page checks it too)
  return done({ pass: r.status === 0 && wanted, why: `exit ${r.status}${wanted ? '' : ' (want ' + JSON.stringify(want) + ' missing)'} ${(r.stdout || '').slice(-200)}` });
}

// expect: 'ok' | 'E0xxx' | 'err' | 'err:text' | { stdout } ; symCheck = [name part, count of machine-code copies] (nm on the binary)
function symCount(res, pattern) {
  const nm = res.nm != null ? res.nm : (spawnSync('nm', [res.bin], { encoding: 'utf8' }).stdout || '');
  return nm.split('\n').filter((l) => / [tT] /.test(l) && l.includes(pattern) && !l.includes('{{closure}}')).length;
}
function mismatch(res, expect) {
  if (NO_RUSTC) return '';
  if (expect === 'ok') return res.ok ? '' : 'expected ok, got error:\n' + res.err;
  if (typeof expect === 'string') {
    if (res.ok) return `expected ${expect}, but it compiled`;
    if (expect === 'err') return '';
    if (expect.startsWith('err:')) return res.err.includes(expect.slice(4)) ? '' : `expected "${expect.slice(4)}" in:\n${res.err}`;
    return res.err.includes(`error[${expect}]`) ? '' : `expected ${expect}, got:\n${res.err}`;
  }
  if (!res.ok) return 'expected a run, got a compile error:\n' + res.err;
  if (expect.stdout !== undefined) return res.stdout === expect.stdout ? '' : `stdout ${JSON.stringify(res.stdout)} != ${JSON.stringify(expect.stdout)}`;
  return 'unknown expect';
}
const must = (label, res, expect) => { const bad = mismatch(res, expect); if (bad) failures.push(`${label}\n    ${bad.replace(/\n/g, '\n    ')}`); };
const need = (label, cond, msg) => { if (!cond) failures.push(`${label}: ${msg}`); };
function mustSym(label, res, sym) {
  if (!sym || NO_RUSTC || !res.ok) return;
  const n = symCount(res, sym[0]);
  if (n !== sym[1]) failures.push(`${label} (symbols)\n    symbols "${sym[0]}": ${n} != ${sym[1]}`);
}

function applyPatch(code, patch, label) {
  let s = code;
  for (const [a, b] of patch) {
    if (!s.includes(a)) { failures.push(`${label}: patch text not found: ${JSON.stringify(a)}`); return s; }
    s = s.replace(a, b);
  }
  return s;
}
const out = (res) => (res.ok ? res.stdout || '' : res.err);

// ---- cards
function mcq(label, q) {
  const n = (q.options || []).length;
  if (PARTIAL) {
    need(label, Array.isArray(q.options) && n >= 2, 'an MCQ needs at least 2 options');
    if (n !== 4) relax('MCQ needs exactly 4 options (rule 5): 2-3 options allowed', 1);
  } else need(label, n === 4, 'an MCQ needs exactly 4 options (rule 5)');
  need(label, Number.isInteger(q.answer) && q.answer >= 0 && q.answer < n, 'answer must be a valid option index');
  if (PARTIAL) { if (!q.say) relax('every predict card needs a `say`: empty say allowed'); } else need(label, q.say, 'every predict card needs a `say`');
}
function buildCard(q, label, { withOptions }) {
  if (q.text) return { ...q, ok: true, out: null };
  pageProgs++;
  const res = compile(copts(q));
  must(label, res, q.expect);
  if (q.symCheck) mustSym(label, res, q.symCheck);
  if (withOptions && q.options) mcq(label, q);
  if (q.autoOptions && !NO_RUSTC) need(label, q.answer === (res.ok ? 0 : 1), 'the will-it-compile answer does not match the real result');
  const { symCheck, autoOptions, ...keep } = q;
  return { ...keep, ok: res.ok, out: NO_RUSTC ? '' : out(res) };
}
function buildBug(b, label) {
  pageProgs++;
  const base = compile(copts(b));
  must(label + ' (bug as shown)', base, b.expect);
  need(label, typeof b.expect === 'string' && b.expect !== 'ok', 'a bug card must fail to compile as shown');
  need(label, b.options && b.options.length === 4, 'a bug card needs 4 patches');
  const opts = (b.options || []).map((op, i) => {
    const patched = applyPatch(b.code, op.patch || [], `${label} option ${i}`);
    // Template section 1 (owner, 2026-11-12): only the broken program and the correct fix are compiled (2 programs). A wrong option is text with a `why`
    // and no `expect`: the error codes in those `why` lines were checked by the old build (before the cut) and are kept as written.
    need(`${label} option ${i}`, op.expect !== undefined || !op.correct, 'the correct patch needs an `expect`');
    const res = op.expect === undefined ? null : compile({ ...copts(b), code: patched, expect: op.expect });
    if (res) { pageProgs++; must(`${label} option ${i}`, res, op.expect); }
    need(`${label} option ${i}`, op.why, 'every patch needs a `why`');
    return { label: op.label, why: op.why, correct: !!op.correct, ok: res ? res.ok : null, out: res ? (NO_RUSTC ? '' : out(res)) : null, patched };
  });
  need(label, opts.filter((x) => x.correct).length === 1, 'need exactly one correct patch');
  need(label, opts.every((x) => !x.correct || x.ok), 'the correct patch must compile');
  need(label, !opts[0] || !opts[0].correct, 'the right patch must not be listed first (rule: write them in a random order)');
  return { id: b.id, title: b.title, brief: b.brief, code: b.code, err: base.err, options: opts, ...(b.src ? { src: b.src } : {}) };
}
function buildEx(e, label, level) {
  need(label, e.goal && e.hint && e.starter && e.patch, 'needs goal, hint, starter, patch');
  const solution = applyPatch(e.starter, e.patch, label);
  pageProgs += 2;
  const bad = testRun(e.starter, e.want), good = testRun(solution, e.want);
  if (!NO_RUSTC) {
    if (!good.pass) failures.push(`${label}: the solution does not pass (${good.why})`);
    if (bad.pass) failures.push(`${label}: the starter already passes`);
  }
  return { level, name: e.name, goal: e.goal, hint: e.hint, starter: e.starter, solution, ...(e.want ? { want: e.want } : {}) };
}
function buildPart(p) {
  const L = p.id;
  need(L, p.title && p.focus && p.brown, 'title, focus and brown are required');
  if (PARTIAL) { if (!p.hook) relax('a hook card is required (part has none yet)'); if (!p.worked) relax('worked example (was optional only when the hook is guessable)'); }
  else { need(L, p.hook && p.hook.ask && p.hook.code, 'a hook card with `ask` and `code` is required'); }
  need(L, Array.isArray(p.predict) && p.predict.length >= 1, 'at least 1 predict card');
  if (PARTIAL) {
    need(L, Array.isArray(p.rules) && p.rules.length >= 2 && p.rules.length <= (p.from ? 10 : 6), 'rules sheet: 2-6 lines (merged part: both halves, up to 10)');
    if (p.rules.length > 5) { relax('rules sheet <= 5 lines'); console.log(`WARN ${L}: ${p.rules.length} rules lines (the template says 5)${p.from ? ' (merged part: both rules sheets kept as written)' : ''}`); }
  } else need(L, Array.isArray(p.rules) && p.rules.length >= 2 && p.rules.length <= 5, 'rules sheet: 2-5 lines');
  need(L, !p.interview, 'no interview text inside a part (rule 9)');
  need(L, p.sum && p.sum.ask && p.sum.ref && p.sum.points && p.sum.points.length >= 2, '"in your words" needs ask, ref and 2+ points');
  const ex = EXS[p.id];
  if (PARTIAL) { need(L, ex && (ex.easy || ex.medium), 'exercises: one exercise (medium where a ladder exists, else easy)'); relax('exercises need easy AND hard (one exercise allowed: quota 9)'); }
  else need(L, ex && ex.easy && ex.hard, 'exercises.js needs easy and hard for this part');
  const exs = ['easy', 'medium', 'hard'].filter((k) => ex && ex[k]).map((k) => ({ ...buildEx(ex[k], `${L} exercise ${k} ${ex[k].name}`, k), src: ex[k].src, keys: ex[k].keys, st: ex[k].st }));
  const W = p.worked || [];
  const hook = p.hook ? (need(L, p.hook.ask && p.hook.code && !p.hook.text, 'a hook card is one compiled program with `ask` and `code`'), buildCard(p.hook, `${L}/hook`, { withOptions: false })) : null;
  W.forEach((w) => {
    need(`${L}/worked ${w.id}`, Array.isArray(w.read) && w.read.length === 3, 'a worked example has exactly 3 "read it this way" lines');
    // a trace card is text: it must not claim anything rustc would check (no error codes, no "does not compile")
    if (w.text) need(`${L}/worked ${w.id}`, !/E0\d{3}|does not compile|will not compile|rustc|compiler (says|rejects|refuses)/i.test(w.code + ' ' + w.read.join(' ')), 'a trace (text) card must not claim a compiler result');
  });
  if (p.hook) {
    need(L, W.filter((w) => !w.text).length >= 1 && W.filter((w) => w.text).length === 1, 'worked = 1+ compiled example (extra ones: a verified trap, expect = its error code) + 1 text trace card');
    const predErr = p.predict.map((q) => q.expect).filter((e) => typeof e === 'string' && e !== 'ok');
    need(L, !predErr.includes(p.bug.expect), `the bug error (${p.bug.expect}) is also the error of a predict card`);
    need(L, p.predict[0].twin, 'the part needs its twin');
  }
  const ids = [p.hook, ...W, ...p.predict, p.predict[0] && p.predict[0].twin].filter(Boolean).map((q) => q.id);
  need(L, new Set(ids).size === ids.length, 'card ids must be unique inside a part');
  return {
    id: p.id, brown: p.brown, title: p.title, focus: p.focus,
    ...(hook ? { hook } : {}),
    ...(W.length ? { worked: W.map((w) => buildCard(w, `${L}/worked ${w.id}`, { withOptions: false })) } : {}),
    predict: p.predict.map((q, i) => {
      if (STRICT) need(`${L}/predict ${q.id}`, q.twin, 'every predict card needs a twin (rule 13)');
      else if (i === 0 && !q.twin) relax('a twin for the first predict card (rule 13): parts he has not reached have none yet');
      const { twin, ...card } = q;
      const built = buildCard(card, `${L}/predict ${q.id}`, { withOptions: true });
      if (twin) { need(`${L}/twin ${twin.id}`, i === 0, 'the twin sits on the first predict card (one per part)'); built.twin = buildCard(twin, `${L}/twin ${twin.id}`, { withOptions: true }); }
      return built;
    }),
    rules: p.rules, codes: p.codes || [],
    bug: buildBug(p.bug, `${L}/bug ${p.bug.id}`),
    ex: exs, sum: p.sum, exKeys: p.exKeys, ...(p.from ? { from: p.from } : {}),
  };
}

const built = PARTS.map((p, i) => ({ no: i + 1, ...buildPart(p) })); // `no` = the number the page shows (1-18); `id` stays for progress keys
// relaxed counters were counted per card/part: collapse the per-part ones to one line each in the report
const ids = built.map((p) => p.id);
if (new Set(ids).size !== ids.length) failures.push('duplicate part ids');

// Exam: 15 questions. Code questions are compiled; `text: true` = no code (the options are the question). Then the answer-key checks.
need('exam', EXAM.length === 15, 'the exam has exactly 15 questions');
const exam = EXAM.map((q) => {
  if (q.text) { mcq(`exam ${q.id}`, q); return { ...q, ok: true, out: null }; }
  pageProgs++;
  const res = compile(copts(q));
  must(`exam ${q.id}`, res, q.expect);
  if (q.symCheck) mustSym(`exam ${q.id}`, res, q.symCheck);
  mcq(`exam ${q.id}`, q);
  const { symCheck, ...keep } = q;
  return { ...keep, ok: res.ok, out: NO_RUSTC ? '' : out(res) };
});
// Mini-project (project.js, optional: the build works without it): 4-6 steps, each = worked read cards (compiled, exactly 3 "read it this way" lines)
// + one exercise with shipped tests (starter fails, solution passes, the test output holds `want`). Page: ../page/engine.js projectView() (unchanged).
let project = null;
if (PROJECT) {
  need('project', PROJECT.steps && PROJECT.steps.length >= 4 && PROJECT.steps.length <= 6, 'a project has 4-6 steps');
  need('project', PROJECT.title && PROJECT.intro, 'a project needs a title and an intro');
  project = { title: PROJECT.title, intro: PROJECT.intro, steps: PROJECT.steps.map((e, i) => {
    const step = buildEx(e, `project step ${i + 1} ${e.name}`, 'project');
    need(`project step ${i + 1}`, e.want, 'a project step needs `want` (text the test output must contain)');
    const W = e.worked ? [].concat(e.worked) : [];
    need(`project step ${i + 1}`, W.length >= 1, 'a project step needs a worked read card');
    W.forEach((w) => need(`project step ${i + 1} read ${w.id}`, Array.isArray(w.read) && w.read.length === 3, 'a read card has exactly 3 "read it this way" lines'));
    return { ...step, ...(W.length ? { worked: W.map((w) => buildCard(w, `project step ${i + 1} read ${w.id}`, { withOptions: false })) } : {}) };
  }) };
}
let examChecked = 0;
for (const c of conv.examChecks) {
  if (c.bad) { failures.push(`exam ${c.label}`); continue; }
  examChecked++;
  must(`exam check ${c.label}`, compile({ code: c.code, expect: c.expect }), c.expect);
}

// Prerequisite check (taught.json): a card may not use a concept before it is taught. Known old uses live in check-baseline.json.
const early = TC.check(), known = TC.baseline();
const fresh = early.filter((v) => !known.has(v.key));
for (const v of fresh) failures.push(`${v.part} ${v.path}: "${v.concept}" is used before it is taught (${v.why}): ...${v.snippet}...`);
console.log(`taught check: ${early.length} early uses, ${early.length - fresh.length} still in the baseline (to fix), ${fresh.length} new`);
// The same check on the FINAL data (old cards + shared/new-cards.js hook, worked, twins): check-taught.js --dir=<dump>. The default check above reads the old lesson-m*.js only.
{
  const d = fs.mkdtempSync(path.join(work, 'taught-'));
  dump(d);
  const r = spawnSync('node', [path.join(__dirname, 'check-taught.js'), '--dir=' + d], { encoding: 'utf8' });
  const text = ((r.stdout || '') + (r.stderr || '')).trim();
  console.log('taught check (final data incl. new cards): ' + text.split('\n').pop());
  if (r.status !== 0) failures.push('taught check on the final data:\n    ' + text.replace(/\n/g, '\n    '));
}
for (const w of conv.stats.warn) failures.push('convert: ' + w);

// --dump=DIR: the converted data in the file layout engine/count-programs.js reads
const dumpArg = process.argv.find((x) => x.startsWith('--dump='));
function dump(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const w = (f, d) => fs.writeFileSync(path.join(dir, f), 'module.exports = ' + JSON.stringify(d) + ';\n');
  w('lesson.js', PARTS); w('exercises.js', EXS); w('exam.js', EXAM);
  if (PROJECT) w('project.js', PROJECT); // the gate counts it (2 per step); check-taught.js scans it as a pseudo part
}
if (dumpArg) dump(path.resolve(dumpArg.slice(7)));
if (process.argv.includes('--write-parked')) {
  const head = '// PARKED 2026-11-12 by build-shared.js --write-parked: everything the SHARED ch10 build cuts (spare predict cards, the bug card and the exercises of a merged half,\n// easy and hard exercises where a ladder exists, the cards that became twin sources). The old files lesson-m*.js and exercises-m2.js still hold all of it unchanged.\n// `parked.predict[part]` = cards cut from the lesson path; `twinSources[part]` = the spare card each twin was copied from; `merged` = old ids per new part.\n';
  fs.writeFileSync(path.join(__dirname, 'parked/shared-cuts.js'), head + 'module.exports = ' + JSON.stringify(cut.parked, null, 1) + ';\n');
  console.log('parked cuts written: parked/shared-cuts.js');
}
fs.rmSync(work, { recursive: true, force: true });
if (failures.length) {
  console.error(`FAILED (${failures.length}) after ${compiled} compiles:\n`);
  for (const f of failures) console.error('- ' + f + '\n');
  process.exit(1);
}

const DATA = { chapter: 10, roadmapChapter: 10, title: 'Generics, Traits and Lifetimes', programs: compiled, parts: built, ...(project ? { project } : {}), exam };
// --html[=file]: the chapter data file + the thin shell (page/shell.html); --data=file overrides the data path (check-all)
const htmlArg = process.argv.find((x) => x === '--html' || x.startsWith('--html='));
if (htmlArg) {
  const shellFile = htmlArg.includes('=') ? path.resolve(htmlArg.slice(7)) : undefined;
  const dataArg = process.argv.find((x) => x.startsWith('--data='));
  const out = pageOutput.writeAll(CFG, DATA, { shell: shellFile, data: dataArg ? path.resolve(dataArg.slice(7)) : undefined });
  console.log('data written: ' + path.relative(process.cwd(), out.data));
  console.log('shell written: ' + path.relative(process.cwd(), out.shell));
}
if (process.argv.includes('--keep')) fs.writeFileSync(path.join(__dirname, 'ch10.built.json'), JSON.stringify(DATA, null, 1));
if (PARTIAL) {
  console.log('RELAXED checks (partial / ported chapter; --strict turns them back on):');
  for (const [k, v] of Object.entries(relaxed)) console.log(`  - ${k}: ${v}x`);
}
const nPred = built.reduce((n, p) => n + p.predict.length, 0), nEx = built.reduce((n, p) => n + p.ex.length, 0);
console.log(`OK${NO_RUSTC ? ' (structure only, --no-rustc)' : ''}: ${built.length} parts, ${nPred} predict cards, ${nEx} exercises, exam (15). Programs: ${pageProgs} shown on the page (cards, bug programs, exercise starters + solutions, exam) + ${examChecked} answer-key checks (not shown)${NO_RUSTC ? '; nothing compiled' : `; ${compiled} rustc runs in all${cached ? ' (' + cached + ' from cache)' : ''}`}.`);
