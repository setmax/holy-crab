#!/usr/bin/env node
// Content check for chapter 21 (final project, web server). Plan: the chapter plan (private). Copied from ../ch12-playground/build.js. Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
//   node build.js            compile + run every program with rustc, check each expectation, run the taught-only check
//   node build.js --html     also write rust_chapter21_web_server.html: the chapter data file + the thin shell (page/shell.html). It runs exercises through the runner
//                            (POST /api/learn/run), so open it from there; without the runner everything but 'Run tests' works
//   node build.js --keep     also write ch21.built.json (the checked data with real compiler output) for a page renderer
// No npm packages, no model. Needs rustc on PATH. Exit 1 on any failure.
//
// part = { id, brown, title, focus,
//          hook:    { id, code, expect, ask },                           1 card: the learner can guess from earlier parts
//          worked:  one { id, code, expect, read:[3 lines], words:[[term, plain line]] } or an array of them (one per new idea); optional when the hook is guessable
//          predict: [ { id, code, expect, ask, options:[4], answer, say, twin:{ code, expect, ask, options:[4], answer, say } } ]
//          rules:   [<= 5 lines],
//          bug:     { id, title, brief, code, expect, options:[4 x { label, why, patch, expect, correct? }] },
//          sum:     { ask, ref, points:[2+] } }
// exercises.js: { pN: { easy: ex, hard: ex } }   ex = { name, goal, hint, starter, patch }   (tests FAIL on the starter, PASS on the solution)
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
const cache = require('../engine/rustc-cache');
const pageOutput = require('../engine/page-output');
const { judgeLive } = require('../engine/live-judge');
const CFG = { dir: __dirname, chapter: 21, title: 'Final project: web server', page: 'rust_chapter21_web_server.html' };
if (process.argv.includes('--shell-only')) { pageOutput.copyEngine(); console.log('shell written: ' + pageOutput.writeShell(CFG) + ' (no data change, no rustc)'); return; }
pageOutput.copyEngine();

process.env.TAUGHT_MAP = process.env.TAUGHT_MAP || path.join(__dirname, '../plans/concept-map-all-chapters.json');
process.env.TAUGHT_CHAPTER = process.env.TAUGHT_CHAPTER || '21';
process.env.TAUGHT_DIR = __dirname;
const TC = require('../ch10-playground/check-taught.js');

const PARTS = require('./lesson.js');
const EXS = fs.existsSync(path.join(__dirname, 'exercises.js')) ? require('./exercises.js') : {};
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ch21-'));
const failures = [];
let compiled = 0, cached = 0;

const RUSTC_ARGS = ['--edition', '2021', '-A', 'warnings', '--color=never'];
const trimErr = (e) => {
  let err = (e || '').replace(/\/Users\/[^\s/]+\/\.rustup\/toolchains\/[^\s/]+/g, '<toolchain>').replace(/\/Users\/[^\s/]+\/\.cargo\/registry\/src\/[^\s/]+\//g, '<registry>/').replace(/\/var\/folders\/[^\s/]+\/[^\s/]+\/T\//g, '<tmp>/').split('\n').filter((l) => !l.startsWith('error: aborting due to') && !l.startsWith('For more information about this error')).join('\n').trim();
  const lines = err.split('\n');
  return lines.length > 32 ? lines.slice(0, 32).join('\n') + '\n...' : err;
};
const norm = (t) => (t || '').replace(/; finished in [\d.]+s/g, '');

// q = { code, test, args, lib, libName } -> { ok, err, stdout, stderr, status }
function compile(q) {
  const ck = q.hang ? null : cache.key({ kind: 'compile', code: q.code, test: !!q.test, args: q.args || null, lib: q.lib || null, libName: q.libName || null, flags: q.flags || null, edition: '2021', trpl: false });
  if (ck) { const hit = cache.get(ck); if (hit) { cached++; compiled++; return hit; } }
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
  if (ck) cache.set(ck, res);
  return res;
}
const copts = (q) => ({ code: q.code, test: q.test, args: q.args, lib: q.lib, libName: q.libName });

// Exercises: compile with --test and run (no args, like the page). pass = exit 0 and every `want` text is in the output.
function testRun(code, want) {
  const ck = cache.key({ kind: 'testrun', code, want: want || null, edition: '2021', trpl: false });
  const hit = cache.get(ck);
  if (hit) { cached++; compiled++; return hit; }
  const done = (r) => { cache.set(ck, r); return r; };
  const dir = fs.mkdtempSync(path.join(work, 'x-'));
  fs.writeFileSync(path.join(dir, 'main.rs'), code);
  const bin = path.join(dir, 'out');
  compiled++;
  const c = spawnSync('rustc', [...RUSTC_ARGS, '--test', '-o', bin, 'main.rs'], { cwd: dir, encoding: 'utf8' });
  if (c.status !== 0) return done({ pass: false, why: 'compile error: ' + (c.stderr || '').split('\n').slice(0, 3).join(' | ') });
  const r = spawnSync(bin, [], { encoding: 'utf8', timeout: 10000 });
  const text = (r.stdout || '') + (r.stderr || '');
  const missing = [].concat(want || []).filter((w) => !text.includes(w));
  return done({ pass: r.status === 0 && !missing.length, why: `exit ${r.status}${missing.length ? ', missing ' + JSON.stringify(missing) : ''} ${(r.stdout || '').slice(-200)}` });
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
// Read-card demos: compile the card code once, run it once per demo { args, env }, keep the real stdout / stderr / exit code.
function runDemos(q, label) {
  const dir = fs.mkdtempSync(path.join(work, 'd-'));
  fs.writeFileSync(path.join(dir, 'main.rs'), q.code);
  compiled++;
  const c = spawnSync('rustc', [...RUSTC_ARGS, '-C', 'opt-level=0', '-o', path.join(dir, 'out'), 'main.rs'], { cwd: dir, encoding: 'utf8' });
  if (c.status !== 0) { failures.push(`${label}: demo code does not compile:\n    ${trimErr(c.stderr)}`); return []; }
  return q.demos.map((d) => {
    const env = { ...process.env, ...(d.env || {}) };
    if (!d.env) delete env.DEMO_SWITCH;
    const x = spawnSync(path.join(dir, 'out'), d.args || [], { cwd: dir, env, encoding: 'utf8', input: '', timeout: 10000 });
    return { args: d.args || [], ...(d.env ? { env: d.env } : {}), stdout: norm(x.stdout), stderr: norm(x.stderr), code: x.status };
  });
}
function buildCard(q, label, { withOptions }) {
  if (q.text) return { ...q, ok: true, out: null }; // a file or a command shown as text, never compiled
  const res = compile(copts(q));
  must(label, res, q.expect);
  if (withOptions && q.options) mcq(label, q);
  return { ...q, code: show(q, q.code), ok: res.ok, out: out(res), ...(q.demos ? { demos: runDemos(q, label) } : {}) };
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
  need(L, Array.isArray(p.predict) && p.predict.length >= 1, 'at least 1 predict card (easy chapter)');
  need(L, Array.isArray(p.rules) && p.rules.length >= 2 && p.rules.length <= 5, 'rules sheet: 2-5 lines');
  need(L, !p.interview, 'no interview text inside a part (rule 9)');
  need(L, p.sum && p.sum.ask && p.sum.ref && p.sum.points && p.sum.points.length >= 2, '"in your words" needs ask, ref and 2+ points');
  const W = p.worked ? [].concat(p.worked) : [];
  W.forEach((w) => need(`${L}/worked ${w.id}`, Array.isArray(w.read) && w.read.length === 3, 'a worked example has exactly 3 "read it this way" lines'));
  const ex = EXS[p.id];
  need(L, ex && ex.easy && ex.hard, 'exercises.js needs easy and hard for this part');
  const exs = ['easy', 'hard'].filter((k) => ex && ex[k]).map((k) => buildEx(ex[k], `${L} exercise ${k} ${ex[k].name}`, k));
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

// Crate steps (project.js, kind 'crate'): the learner builds ONE real crate in a terminal. For each command, copy crate/<dir> to a temp
// folder (one copy per dir inside a step, so `> output.txt` then `cat output.txt` works), run it with cargo, check `contains`, keep the REAL output.
const CRATES = path.join(__dirname, 'crate');
const CARGO_NOISE = /^\s*(Compiling|Finished|Running|Doc-tests|Blocking|Fresh|Downloaded|Locking) /;
function buildCrate(e, label) {
  need(label, e.title && e.goal && e.hint && e.after, 'a crate step needs title, goal, hint and after');
  need(label, Array.isArray(e.cmds) && e.cmds.length >= 2, 'a crate step needs 2+ commands');
  need(label, Array.isArray(e.files) && e.files.length >= 1, 'a crate step needs files to show');
  const copies = new Map();
  const dirFor = (d) => {
    if (!copies.has(d)) {
      need(label, fs.existsSync(path.join(CRATES, d)), `crate/${d} does not exist`);
      const t = fs.mkdtempSync(path.join(work, 'c-'));
      fs.cpSync(path.join(CRATES, d), t, { recursive: true });
      copies.set(d, t);
    }
    return copies.get(d);
  };
  const env = { ...process.env, CARGO_TERM_COLOR: 'never', RUSTFLAGS: '-A warnings', CARGO_TARGET_DIR: path.join(work, 'cargo-target'), PATH: `${path.join(os.homedir(), '.cargo', 'bin')}:${process.env.PATH || '/usr/bin:/bin'}` };
  const cmds = e.cmds.map((c, i) => {
    compiled++;
    const r = spawnSync('sh', ['-c', `(${c.cmd}) 2>&1`], { cwd: dirFor(c.dir), env, encoding: 'utf8', timeout: 120000 });
    const outText = norm((r.stdout || '').split('\n').filter((l) => !CARGO_NOISE.test(l)).join('\n')).replace(/^\n+|\n+$/g, '');
    for (const w of c.contains || []) if (!outText.includes(w)) failures.push(`${label} cmd ${i + 1} (${c.cmd}): output lacks ${JSON.stringify(w)}:\n    ${outText.replace(/\n/g, '\n    ')}`);
    for (const w of c.notContains || []) if (outText.includes(w)) failures.push(`${label} cmd ${i + 1} (${c.cmd}): output must not contain ${JSON.stringify(w)}`);
    need(`${label} cmd ${i + 1}`, outText.length > 0, 'the command printed nothing');
    return { cmd: c.show || c.cmd, out: outText.split('\n').length > 40 ? outText.split('\n').slice(0, 40).join('\n') + '\n...' : outText };
  });
  const read = (f) => {
    const fp = path.join(CRATES, f.dir, f.path);
    need(label, fs.existsSync(fp), `${f.dir}/${f.path} does not exist`);
    return { path: f.path, ...(f.note ? { note: f.note } : {}), code: fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8').replace(/\n$/, '') : '' };
  };
  const W = e.worked ? [].concat(e.worked) : [];
  W.forEach((w) => need(`${label} read ${w.id}`, Array.isArray(w.read) && w.read.length === 3, 'a read card has exactly 3 "read it this way" lines'));
  return { kind: 'crate', level: 'project', name: e.name, title: e.title, goal: e.goal, hint: e.hint, after: e.after, cmds, files: e.files.map(read), ...(e.inputs ? { inputs: e.inputs.map(read) } : {}), ...(W.length ? { worked: W.map((w) => buildCard(w, `${label} read ${w.id}`, { withOptions: false })) } : {}) };
}


// Live steps (project.js, kind 'live'): the learner edits main.rs IN THE PAGE and presses Run; the page sends { code, files, runs } to /api/learn/run.
// Here we run the same way: live/stepN.rs (the reference) must pass the step, and the reference of step N-1 (step 1: the starter) must FAIL it.
const LIVE = path.join(__dirname, 'live');
// The live-step checks are shared with the page engine: ../engine/live-judge.js (one copy, one test file).
function runLive(step, code) {
  const full = code + (step.append || '');
  const dir = fs.mkdtempSync(path.join(work, 'l-'));
  fs.writeFileSync(path.join(dir, 'main.rs'), full);
  const exes = {};
  for (const kind of ['normal', 'test']) {
    if (!step.runs.some((r) => !!r.test === (kind === 'test'))) continue;
    compiled++;
    const bin = path.join(dir, kind === 'test' ? 'main-test' : 'main');
    const c = spawnSync('rustc', [...RUSTC_ARGS, '-C', 'opt-level=0', ...(kind === 'test' ? ['--test'] : []), '-o', bin, 'main.rs'], { cwd: dir, encoding: 'utf8' });
    if (c.status !== 0) return { compileError: trimErr(c.stderr) };
    exes[kind] = bin;
  }
  const runs = step.runs.map((r) => {
    for (const [n, f] of Object.entries(step.files || {})) fs.copyFileSync(path.join(LIVE, f), path.join(dir, n));
    const env = { ...process.env }; delete env.IGNORE_CASE;
    Object.assign(env, r.env || {});
    const x = spawnSync(exes[r.test ? 'test' : 'normal'], r.test ? ['--test-threads=1'] : r.args || [], { cwd: dir, env, encoding: 'utf8', input: '', timeout: 10000 });
    return { stdout: norm(x.stdout), stderr: norm(x.stderr), code: x.status };
  });
  return { runs };
}
function buildLive(e, label, idx, all) {
  need(label, e.title && (e.goal || (e.about && e.todo && e.todo.length)) && e.hint && e.after, 'a live step needs title, goal (or about + todo), hint and after');
  need(label, Array.isArray(e.runs) && e.runs.length >= 1 && e.runs.length <= 5, 'a live step has 1-5 runs');
  const read = (n) => { const f = path.join(LIVE, `step${n}.rs`); need(label, fs.existsSync(f), `live/step${n}.rs does not exist`); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; };
  const n = idx + 1;
  const solution = read(n);
  const start = idx === 0 ? e.starter : read(n - 1);
  need(label, start, 'step 1 needs a `starter`');
  const good = runLive(e, solution);
  const bad = judgeLive(e, solution, good, { prefix: true });
  if (bad.length) failures.push(`${label}: the reference does NOT pass:\n    ${bad.join('\n    ')}\n    ${(good.compileError || '').replace(/\n/g, '\n    ')}`);
  const before = judgeLive(e, start, runLive(e, start), { prefix: true });
  if (process.env.LIVE_DEBUG) console.log(`${label}: step before fails with:\n   ${before.join('\n   ')}`);
  if (!before.length) failures.push(`${label}: the code from the step before ALREADY passes this step (the check is too weak)`);
  const W = e.worked ? [].concat(e.worked) : [];
  W.forEach((w) => need(`${label} read ${w.id}`, Array.isArray(w.read) && w.read.length === 3, 'a read card has exactly 3 "read it this way" lines'));
  return {
    kind: 'live', level: 'project', name: e.name, title: e.title, goal: e.goal || '', ...(e.about ? { about: e.about } : {}), ...(e.know ? { know: e.know } : {}), ...(e.todo ? { todo: e.todo } : {}), ...(e.note ? { note: e.note } : {}), hint: e.hint, after: e.after, ...(e.job ? { job: e.job } : {}), ...(e.tools ? { tools: e.tools } : {}),
    start, solution, ...(e.append ? { append: e.append } : {}), ...(e.source ? { source: e.source } : {}),
    files: Object.fromEntries(Object.entries(e.files || {}).map(([nm, f]) => [nm, fs.readFileSync(path.join(LIVE, f), 'utf8')])),
    runs: e.runs, expected: good.runs || [],
    ...(W.length ? { worked: W.map((w) => buildCard(w, `${label} read ${w.id}`, { withOptions: false })) } : {}),
  };
}

const built = PARTS.map(buildPart);

// Mini-project (steps, each with its own test box) and exam (15 questions, compiled).
const opt = (f) => (fs.existsSync(path.join(__dirname, f)) ? require('./' + f) : null);
const PROJECT = opt('project.js');
const EXAM = opt('exam.js');
let project = null, exam = null;
if (PROJECT) {
  need('project', PROJECT.steps && PROJECT.steps.length >= 4 && PROJECT.steps.length <= 13, 'a project has 4-13 steps');
need('lesson', PARTS.length === 0, 'a project chapter has no parts');
  project = { title: PROJECT.title, intro: PROJECT.intro, steps: PROJECT.steps.map((e, i) => {
    if (e.kind === 'crate') return buildCrate(e, `project step ${i + 1} ${e.name}`);
    if (e.kind === 'live') return buildLive(e, `project step ${i + 1} ${e.name}`, i, PROJECT.steps);
    const step = buildEx(e, `project step ${i + 1} ${e.name}`, 'project');
    const W = e.worked ? [].concat(e.worked) : [];
    W.forEach((w) => need(`project step ${i + 1} read ${w.id}`, Array.isArray(w.read) && w.read.length === 3, 'a read card has exactly 3 "read it this way" lines'));
    return { ...step, ...(W.length ? { worked: W.map((w) => buildCard(w, `project step ${i + 1} read ${w.id}`, { withOptions: false })) } : {}) };
  }) };
}
if (EXAM) {
  need('exam', EXAM.length === 10, 'the ch21 exam has exactly 10 questions');
  exam = EXAM.map((q) => {
    if (q.text) { mcq(`exam ${q.id}`, q); return { ...q, ok: true, out: null }; }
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
const DATA = { chapter: 21, roadmapChapter: 21, title: 'Final project: web server', programs: compiled, parts: TC.expandEarly(built), project: TC.expandEarly(project), exam: TC.expandEarly(exam) };
// --html[=file]: the chapter data file + the thin shell (page/shell.html); --data=file overrides the data path (check-all)
const htmlArg = process.argv.find((x) => x === '--html' || x.startsWith('--html='));
if (htmlArg) {
  const shellFile = htmlArg.includes('=') ? path.resolve(htmlArg.slice(7)) : undefined;
  const dataArg = process.argv.find((x) => x.startsWith('--data='));
  const out = pageOutput.writeAll(CFG, DATA, { shell: shellFile, data: dataArg ? path.resolve(dataArg.slice(7)) : undefined });
  console.log('data written: ' + path.relative(process.cwd(), out.data));
  console.log('shell written: ' + path.relative(process.cwd(), out.shell));
}
if (process.argv.includes('--keep')) fs.writeFileSync(path.join(__dirname, 'ch21.built.json'), JSON.stringify(DATA, null, 1));
console.log(`OK: ${built.length} parts${project ? `, project (${project.steps.length} steps)` : ''}${exam ? ', exam (' + exam.length + ')' : ''}, ${compiled} programs checked${cached ? ' (' + cached + ' from cache)' : ''}.`);
