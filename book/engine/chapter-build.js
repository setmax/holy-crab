#!/usr/bin/env node
// Shared chapter build: compiles and runs every program of a chapter folder with rustc, checks each expectation,
// runs the taught-only check and the size gate, and (with --html) writes dist/data/chNN.data.js and the thin shell (page/shell.html).
// A chapter's build.js only calls it with its own settings:
//   require('../engine/chapter-build')({ dir: __dirname, chapter, title, page, words, gate, ...optional });
//   cfg.words       word guard list (see below)               cfg.gate         args of count-programs.js (size gate)
//   cfg.lastPart    last part number for a word's `to` bound (default 6)       cfg.examPart  part number the guard uses for project + exam (default 7)
//   cfg.edition     rustc edition (default 2021)             cfg.trpl         true = build with the local trpl-lite crate
//   cfg.runTimeout  ms per compiled program (default 5000)   cfg.deterministicIf  regex: matching programs run 5 times (default /\btrpl::/)
//   cfg.predict     [min, max, message] predict cards per part (default [1, 3, ...])    cfg.ladder  exercise ladder (default easy + hard)
//   cfg.projectSteps [min, max] project steps (default [3, 6])   cfg.roadmapChapter  roadmap number when it differs from chapter (ch03 = 1)
//   cfg.practical   true = hands-on chapter (structs, errors, closures...): cold reviews get one more medium/hard exercise from Day 3; goes into DATA.practical (unset = the runner guesses from the exercise levels)
//   cfg.ladderRequired rungs that must exist (default = all of cfg.ladder; the rest are optional)   cfg.gate / cfg.words are optional (no size gate / no word guard)
//   node build.js            compile + run every program with rustc, check each expectation, run the taught-only check
//   node build.js --html     also write dist/data/chNN.data.js and the chapter shell (the page file); it runs exercises through the runner
//   node build.js --shell-only  rewrite only the chapter shell + copy dist/engine.* (no rustc, no data change)
//   node build.js --keep     also write chN.built.json (the checked data with real compiler output)
//   --html=FILE writes the shell there; --data=FILE writes the data file there (check-all uses both with temp paths)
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
const cache = require('./rustc-cache');

module.exports = function runChapter(cfg) {
  const pageOutput = require('./page-output');
  // --shell-only: the page file and the shared engine, nothing else (no lesson data, no rustc)
  if (process.argv.includes('--shell-only')) {
    pageOutput.copyEngine();
    const shell = pageOutput.writeShell(cfg);
    console.log(`shell written: ${path.relative(process.cwd(), shell)} (no data change, no rustc)`);
    return;
  }
  pageOutput.copyEngine(); // cheap, every build: an engine edit never needs a chapter rebuild
  const dir = cfg.dir;
  const RUN_MS = cfg.runTimeout || 5000;                                   // run limit of one compiled program
  const DETERMINISTIC_IF = cfg.deterministicIf || /\btrpl::/;               // programs matching this run 5 times and must print the same
  const PREDICT = cfg.predict || [1, 3, 'easy chapter: 1-3 predict cards (an MCQ text card is free)'];
  const EXAM_PART = cfg.examPart || 7;                                      // part number used by the word guard for the project and the exam
  const STEPS = cfg.projectSteps || [3, 6];


  process.env.TAUGHT_MAP = process.env.TAUGHT_MAP || path.join(__dirname, '../plans/concept-map-all-chapters.json');
  process.env.TAUGHT_CHAPTER = process.env.TAUGHT_CHAPTER || String(cfg.chapter);
  process.env.TAUGHT_DIR = dir;
  const TC = require('../ch10-playground/check-taught.js');

  const PARTS = require(path.join(dir, 'lesson.js'));
  // word -> first part where it may appear (0 = anywhere). Scans every text and code string of a part (ids and expectations skipped).
  // cfg.words = [ [regex, first part where it may appear, message, last part where it may appear (optional)], ... ]
  const WORDS = cfg.words || [];
  const strings = (o, out = []) => { if (typeof o === 'string') out.push(o); else if (Array.isArray(o)) o.forEach((x) => strings(x, out)); else if (o && typeof o === 'object') for (const k of Object.keys(o)) if (!['id', 'brown', 'expect', 'name', 'want'].includes(k)) strings(o[k], out); return out; };
  function wordGuard(label, n, obj) {
    for (const t of strings(obj)) for (const [rx, from, name, to] of WORDS) if ((n < from || (to && n > to && n <= (cfg.lastPart || 6))) && rx.test(t)) failures.push(label + ': "' + name + '" is used before part p' + from + ': ...' + (t.match(rx) ? t.slice(Math.max(0, t.search(rx) - 25), t.search(rx) + 40).replace(/\s+/g, ' ') : '') + '...');
  }
  const EXS = fs.existsSync(path.join(dir, 'exercises.js')) ? require(path.join(dir, 'exercises.js')) : {};
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ch' + cfg.chapter + '-'));
  const failures = [];
  let compiled = 0, cached = 0;

  const RUSTC_ARGS = ['--edition', cfg.edition || '2021', '-A', 'warnings', '--color=never', ...(cfg.trpl ? require('./trpl').flags() : [])];
  const trimErr = (e) => {
    let err = (e || '').replace(/\/Users\/[^\s/]+\/\.rustup\/toolchains\/[^\s/]+/g, '<toolchain>').replace(/\/Users\/[^\s/]+\/\.cargo\/registry\/src\/[^\s/]+\//g, '<registry>/').replace(/\/var\/folders\/[^\s/]+\/[^\s/]+\/T\//g, '<tmp>/').split('\n').filter((l) => !l.startsWith('error: aborting due to') && !l.startsWith('For more information about this error')).join('\n').trim();
    const lines = err.split('\n');
    return lines.length > 32 ? lines.slice(0, 32).join('\n') + '\n...' : err;
  };
  const norm = (t) => (t || '').replace(/; finished in [\d.]+s/g, '');

  // q = { code, test, args, lib, libName, flags, doctest } -> { ok, err, stdout, stderr, status }
  //   flags:   extra rustc flags for the main crate, e.g. ['-O'] or ['-C', 'overflow-checks=off'] (the release cards of p1)
  //   doctest: `code` is a library (crate name `lesson`); the card runs `rustdoc --test` on it, like the page's mode "doctest".
  //            ok = rustdoc ran (exit 0 or 101); use expect { test: { summary: '1 passed' } } or { test: { summary: '1 failed' } }
  function docTest(q, dir) {
    fs.writeFileSync(path.join(dir, 'lib.rs'), q.code);
    const rlib = path.join(dir, 'liblesson.rlib');
    const l = spawnSync('rustc', [...RUSTC_ARGS, '--crate-type', 'lib', '--crate-name', 'lesson', '-o', rlib, 'lib.rs'], { cwd: dir, encoding: 'utf8' });
    compiled++;
    if (l.status !== 0) return { ok: false, err: trimErr(l.stderr) };
    const d = spawnSync('rustdoc', ['--test', '--edition', '2021', '--crate-name', 'lesson', '--extern', `lesson=${rlib}`, '-L', dir, 'lib.rs'], { cwd: dir, encoding: 'utf8', timeout: 60000, env: { ...process.env, TMPDIR: dir } });
    compiled++;
    return { ok: d.status === 0 || d.status === 101, err: trimErr(d.stderr), stdout: norm(d.stdout), stderr: norm(d.stderr), status: d.status };
  }
  function compile(q) {
    const ck = q.hang ? null : cache.key({ kind: 'compile', code: q.code, test: !!q.test, args: q.args || null, lib: q.lib || null, libName: q.libName || null, flags: q.flags || null, doctest: !!q.doctest, edition: cfg.edition || '2021', trpl: !!cfg.trpl });
    if (ck) { const hit = cache.get(ck); if (hit) { cached++; compiled++; return hit; } }
    const dir = fs.mkdtempSync(path.join(work, 'p-'));
    if (q.doctest) { const r = docTest(q, dir); if (ck) cache.set(ck, r); return r; }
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
    const p = spawnSync('rustc', [...RUSTC_ARGS, '-C', 'opt-level=0', ...(q.flags || []), ...(q.test ? ['--test'] : []), ...extra, '-o', bin, 'main.rs'], { cwd: dir, encoding: 'utf8' });
    compiled++;
    const res = { ok: p.status === 0, err: trimErr(p.stderr) };
    if (res.ok) {
      const run = spawnSync(bin, q.test ? q.args || ['--test-threads=1'] : [], { encoding: 'utf8', timeout: q.hang ? 3000 : RUN_MS });
      Object.assign(res, { stdout: norm(run.stdout), stderr: norm(run.stderr), status: run.status });
      // q.hang: the program must NOT finish inside 3 s (a loop that waits for a sender that never goes away). Killed by the time limit = hung.
      if (q.hang) res.hung = !!(run.error && run.error.code === 'ETIMEDOUT');
      // Chapter 19 rule (plan, engine need 4): output must be the same on every run. A program that uses trpl runs 5 times in all.
      if (!q.test && !q.hang && DETERMINISTIC_IF.test(q.code) && !q.unchecked) {
        for (let i = 0; i < 4; i++) {
          const again = spawnSync(bin, [], { encoding: 'utf8', timeout: RUN_MS });
          if (norm(again.stdout) !== res.stdout || again.status !== res.status) { failures.push('NOT DETERMINISTIC (run ' + (i + 2) + ' differs): ' + JSON.stringify(res.stdout) + ' vs ' + JSON.stringify(norm(again.stdout))); break; }
        }
      }
    }
    if (ck) cache.set(ck, res);
    return res;
  }
  const copts = (q) => ({ hang: q.hang || !!(q.expect && q.expect.hang), code: q.code, test: q.test, args: q.args, lib: q.lib, libName: q.libName, flags: q.flags, doctest: q.doctest });

  // Exercises: compile with --test and run (no args, like the page). pass = exit 0 and every `want` text is in the output.
  function testRun(code, want, doctest) {
    const ck = cache.key({ kind: 'testrun', code, want: want || null, doctest: !!doctest, edition: cfg.edition || '2021', trpl: !!cfg.trpl });
    const hit = cache.get(ck);
    if (hit) { cached++; compiled++; return hit; }
    const done = (r) => { cache.set(ck, r); return r; };
    const dir = fs.mkdtempSync(path.join(work, 'x-'));
    if (doctest) {
      const r = docTest({ code }, dir);
      if (!r.ok) return done({ pass: false, why: 'compile error: ' + (r.err || '').split('\n').slice(0, 3).join(' | ') });
      const text = (r.stdout || '') + (r.stderr || '');
      const missing = [].concat(want || []).filter((w) => !text.includes(w));
      return done({ pass: r.status === 0 && !missing.length, why: `exit ${r.status}${missing.length ? ', missing ' + JSON.stringify(missing) : ''} ${(r.stdout || '').slice(-200)}` });
    }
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
    if (expect.hang) return res.hung ? '' : 'expected the program to hang (still running after 3 s), but it finished';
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
    // `text: true` = a file or a command shown as text, never compiled (Cargo.toml, cargo publish). The page shows no output block for it.
    if (q.text) { if (withOptions && q.options) mcq(label, q); return { ...q, code: q.code, ok: true, out: null }; }
    const res = compile(copts(q));
    must(label, res, q.expect);
    if (withOptions && q.options) mcq(label, q);
    return { ...q, code: show(q, q.code), ok: res.ok, out: out(res) };
  }

  function buildBug(b, label) {
    const base = compile(copts(b));
    must(label + ' (bug as shown)', base, b.expect);
    // `wantOut`: a bug card that builds and runs but prints the wrong text (chapter 19). expect.stdout = what it prints now, wantOut = what it should print.
    if (b.wantOut !== undefined) need(label, b.expect && b.expect.stdout !== undefined && b.expect.stdout !== b.wantOut, 'wantOut must differ from the stdout the broken program prints');
    const runtime = b.wantOut !== undefined || !!(b.expect && typeof b.expect === 'object' && (b.expect.panic !== undefined || b.expect.hang || (b.expect.test && String(b.expect.test.summary).includes('failed')))); // a bug card may also be a panic at run time (p1)
    need(label, runtime || (typeof b.expect === 'string' && b.expect !== 'ok'), 'a bug card must fail to compile as shown, or panic at run time');
    need(label, b.options && b.options.length === 4, 'a bug card needs 4 patches');
    const opts = (b.options || []).map((op, i) => {
      const patched = applyPatch(b.code, op.patch || [], `${label} option ${i}`);
      const patchedLib = op.libPatch ? applyPatch(b.lib, op.libPatch, `${label} option ${i} (lib)`) : b.lib; // a fix in the library file of a two-crate card
      // Template section 1 (owner, 2026-11-12): only the broken program and the correct fix are compiled; a wrong option is text with a `why` (no `expect`, no error-code claim needed).
      need(`${label} option ${i}`, op.expect !== undefined || !op.correct, 'the correct patch needs an `expect`');
      const res = op.expect === undefined ? null : compile({ ...copts(b), code: patched, lib: patchedLib });
      if (res) must(`${label} option ${i}`, res, op.expect);
      need(`${label} option ${i}`, op.why, 'every patch needs a `why`');
      return { label: op.label, why: op.why, correct: !!op.correct, ok: res ? res.ok : null, out: res ? out(res) : null, patched: show({ ...b, lib: patchedLib }, patched) };
    });
    need(label, opts.filter((x) => x.correct).length === 1, 'need exactly one correct patch');
    need(label, opts.every((x) => !x.correct || x.ok), 'the correct patch must compile');
    need(label, !opts[0] || !opts[0].correct, 'the right patch must not be listed first (rule: write them in a random order)');
    return { id: b.id, title: b.title, brief: b.brief, code: show(b, b.code), err: b.wantOut !== undefined ? 'The program builds and runs, but the output is wrong.\n\nIt prints:\n' + base.stdout + '\nIt should print:\n' + b.wantOut : b.expect && b.expect.hang ? 'The program builds and starts. Then it never stops: it was still running after 3 seconds, so it was stopped.' : runtime ? ((b.doctest ? base.stdout : base.stderr) || '').split('\n').filter((l) => !l.startsWith('note: run with')).join('\n').trim() : base.err, ...(runtime ? { runtime: true } : {}), options: opts };
  }

  function buildEx(e, label, level) {
    need(label, e.goal && e.hint && e.starter && e.patch, 'needs goal, hint, starter, patch');
    const solution = applyPatch(e.starter, e.patch, label);
    const bad = testRun(e.starter, e.want, e.doctest);
    const good = testRun(solution, e.want, e.doctest);
    if (!good.pass) failures.push(`${label}: the solution does not pass (${good.why})`);
    if (!e.mutants) {
      if (bad.pass) failures.push(`${label}: the starter already passes`);
    } else {
      // write-tests exercise: every mutant must be caught by the solution and not by the starter alone
      need(label, e.mutants.length >= 3, 'a write-tests exercise needs 3+ mutants');
      let startCaught = 0;
      e.mutants.forEach((m, i) => {
        const patchMut = (code) => applyPatch(code, m.swap || m.patch || m, `${label} mutant ${i}`);
        if (testRun(patchMut(solution), e.want, e.doctest).pass) failures.push(`${label} mutant ${i}: the solution tests do NOT catch this bug`);
        if (!testRun(patchMut(e.starter), e.want, e.doctest).pass) startCaught++;
      });
      if (startCaught === e.mutants.length) failures.push(`${label}: the starter already catches every mutant`);
    }
    return { level, name: e.name, goal: e.goal, hint: e.hint, starter: e.starter, solution, ...(e.want ? { want: e.want } : {}), ...(e.doctest ? { doctest: true } : {}), ...(e.mutants ? { mutants: e.mutants.map((m) => m.swap || m.patch || m) } : {}) };
  }

  function buildWordsPart(p) {
    const L = p.id;
    need(L, p.title && p.focus && p.brown, 'title, focus and brown are required');
    need(L, p.hook && p.hook.ask && p.hook.code, 'a hook card with `ask` and `code` is required');
    need(L, Array.isArray(p.predict) && p.predict.length === 3 && p.predict.every((q) => q.text), 'a words part has 3 text MCQs');
    need(L, p.predict.filter((q) => q.twin).length >= 1, 'at least one predict card needs a twin (rule 13), a text MCQ here');
    need(L, Array.isArray(p.rules) && p.rules.length >= 2 && p.rules.length <= 5, 'rules sheet: 2-5 lines');
    need(L, p.sum && p.sum.ask && p.sum.ref && p.sum.points && p.sum.points.length >= 2, '"in your words" needs ask, ref and 2+ points');
    const W = p.worked ? [].concat(p.worked) : [];
    W.forEach((w) => need(`${L}/worked ${w.id}`, Array.isArray(w.read) && w.read.length === 3, 'a worked example has exactly 3 "read it this way" lines'));
    wordGuard(L, +p.id.slice(1), p);
    return {
      id: p.id, brown: p.brown, title: p.title, focus: p.focus,
      hook: buildCard(p.hook, `${L}/hook`, { withOptions: !!p.hook.options }),
      ...(W.length ? { worked: W.map((w) => buildCard(w, `${L}/worked ${w.id}`, { withOptions: false })) } : {}),
      predict: p.predict.map((q) => {
        const card = buildCard(q, `${L}/predict ${q.id}`, { withOptions: true });
        if (q.twin) { need(`${L}/twin ${q.id}`, q.twin.text && q.twin.code !== q.code, 'a words-part twin is a text card with new wording'); card.twin = buildCard(q.twin, `${L}/twin ${q.id}`, { withOptions: true }); }
        return card;
      }),
      rules: p.rules, codes: p.codes || [], ex: [], sum: p.sum,
    };
  }

  function buildPart(p) {
    if (p.words) return buildWordsPart(p);
    const L = p.id;
    wordGuard(L, +p.id.slice(1), p);
    { const exf = EXS[p.id]; if (exf) wordGuard(L + ' exercises', +p.id.slice(1), exf); }
    need(L, p.title && p.focus && p.brown, 'title, focus and brown are required');
    need(L, p.hook && p.hook.ask && p.hook.code, 'a hook card with `ask` and `code` is required');
    need(L, Array.isArray(p.predict) && p.predict.length >= PREDICT[0] && p.predict.length <= PREDICT[1], PREDICT[2]);
    need(L, p.predict.filter((q) => q.twin).length >= 1, 'at least one predict card needs a twin (rule 13)');
    need(L, Array.isArray(p.rules) && p.rules.length >= 2 && p.rules.length <= 5, 'rules sheet: 2-5 lines');
    need(L, !p.interview, 'no interview text inside a part (rule 9)');
    need(L, p.noBug ? !p.bug : !!p.bug, p.noBug ? 'this part has no bug card (noBug)' : 'a bug card is required');
    need(L, p.sum && p.sum.ask && p.sum.ref && p.sum.points && p.sum.points.length >= 2, '"in your words" needs ask, ref and 2+ points');
    const W = p.worked ? [].concat(p.worked) : [];
    W.forEach((w) => need(`${L}/worked ${w.id}`, Array.isArray(w.read) && w.read.length === 3, 'a worked example has exactly 3 "read it this way" lines'));
    const ex = EXS[p.id];
    const ladder = p.ladder || cfg.ladder || ['easy', 'hard'];   // 12 parts: the medium exercise is dropped (template section 7.1)
    const need_ = p.ladderRequired || cfg.ladderRequired || ladder;   // rungs that must exist; the other rungs of `ladder` are optional
    need(L, ex && need_.every((k) => ex[k]) && Object.keys(ex).every((k) => ladder.includes(k)), `exercises.js needs ${need_.join(' + ')} for this part${need_.length < ladder.length ? ' (optional: ' + ladder.filter((k) => !need_.includes(k)).join(', ') + ')' : ''}`);
    const exs = ladder.filter((k) => ex && ex[k]).map((k) => buildEx(ex[k], `${L} exercise ${k} ${ex[k].name}`, k));
    const ids = [p.hook, ...W, ...p.predict].filter(Boolean).map((q) => q.id);
    need(L, new Set(ids).size === ids.length, 'card ids must be unique inside a part');
    return {
      id: p.id, brown: p.brown, title: p.title, focus: p.focus,
      hook: buildCard(p.hook, `${L}/hook`, { withOptions: !!p.hook.options }),
      ...(W.length ? { worked: W.map((w, i) => buildCard(w, `${L}/worked ${w.id}`, { withOptions: false })) } : {}),
      predict: p.predict.map((q) => {
        const card = buildCard(q, `${L}/predict ${q.id}`, { withOptions: true });
        if (q.twin) {
          card.twin = buildCard(q.twin, `${L}/twin ${q.id}`, { withOptions: true });
          need(`${L}/twin ${q.id}`, q.twin.code !== q.code, 'the twin must use new code');
        }
        return card;
      }),
      rules: p.rules,
      codes: p.codes || [],
      ...(p.bug ? { bug: buildBug(p.bug, `${L}/bug ${p.bug.id}`) } : {}),
      ex: exs,
      sum: p.sum,
    };
  }

  // a chapter that starts at p0 still shows parts from 1: `no` is the shown number, `id` stays for saved progress
  const built = PARTS.map((p, i) => ({ ...(PARTS[0].id === 'p0' ? { no: i + 1 } : {}), ...buildPart(p) }));

  // Mini-project (steps, each with its own test box) and exam (15 questions, compiled).
  const ONLY = process.env.ONLY;
  const opt = (f) => (fs.existsSync(path.join(dir, f)) && (!ONLY || ONLY === f.replace('.js', '')) ? require(path.join(dir, f)) : null);
  const PROJECT = opt('project.js');
  const EXAM = opt('exam.js');
  if (PROJECT) wordGuard('project', EXAM_PART, PROJECT);
  if (EXAM) wordGuard('exam', EXAM_PART, EXAM);
  let project = null, exam = null;
  if (PROJECT) {
    need('project', PROJECT.steps && PROJECT.steps.length >= STEPS[0] && PROJECT.steps.length <= STEPS[1], `a project has ${STEPS[0]}-${STEPS[1]} steps`);
    project = { title: PROJECT.title, intro: PROJECT.intro, steps: PROJECT.steps.map((e, i) => buildEx(e, `project step ${i + 1} ${e.name}`, 'project')) };
  }
  if (EXAM) {
    need('exam', ONLY || EXAM.length === 15, 'the exam has exactly 15 questions');
    exam = EXAM.map((q) => {
      if (q.text) { mcq(`exam ${q.id}`, q); return { ...q, ok: true, out: null }; } // a file or a command shown as text, not compiled
      const res = compile(copts(q));
      must(`exam ${q.id}`, res, q.expect);
      mcq(`exam ${q.id}`, q);
      return { ...q, code: show(q, q.code), ok: res.ok, out: out(res) };
    });
  }
  const ids = built.map((p) => p.id);
  if (new Set(ids).size !== ids.length) failures.push('duplicate part ids');

  if (!ONLY && cfg.gate) { const cp = spawnSync('node', [path.join(__dirname, 'count-programs.js'), dir, ...cfg.gate], { encoding: 'utf8' }); process.stdout.write(cp.stdout); if (cp.status !== 0) failures.push('size gate (count-programs.js) failed:\n' + cp.stdout + cp.stderr); }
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
  const DATA = { chapter: cfg.chapter, roadmapChapter: cfg.roadmapChapter || cfg.chapter, title: cfg.title, programs: compiled, ...(cfg.practical != null ? { practical: !!cfg.practical } : {}), parts: TC.expandEarly(built), project: TC.expandEarly(project), exam: TC.expandEarly(exam) };
  // --html[=file]: the chapter data file + the thin shell (page/shell.html); --data=file overrides the data path (check-all)
  const htmlArg = process.argv.find((x) => x === '--html' || x.startsWith('--html='));
  if (htmlArg) {
    const shellFile = htmlArg.includes('=') ? path.resolve(htmlArg.slice(7)) : undefined;
    const dataArg = process.argv.find((x) => x.startsWith('--data='));
    const out = pageOutput.writeAll(cfg, DATA, { shell: shellFile, data: dataArg ? path.resolve(dataArg.slice(7)) : undefined });
    console.log(`data written: ${path.relative(process.cwd(), out.data)}`);
    console.log(`shell written: ${path.relative(process.cwd(), out.shell)}`);
  }
  if (process.argv.includes('--keep')) fs.writeFileSync(path.join(dir, 'ch' + cfg.chapter + '.built.json'), JSON.stringify(DATA, null, 1));
  console.log(`OK: ${built.length} parts${project ? `, project (${project.steps.length} steps)` : ''}${exam ? ', exam (15)' : ''}, ${compiled} programs checked${cached ? ` (${cached} from cache)` : ''}.`);

};
