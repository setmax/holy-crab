// Tests for the one copy of the live-step checks (engine/live-judge.js).
// The same cases run twice: against the Node module (used by the ch12/ch21 builds) and against the browser copy
// that page-output.js puts at the start of dist/engine.js (used by the page). They must agree.
const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const live = require('./live-judge');
const pageOutput = require('./page-output');

function browserCopy() {
  const src = pageOutput.engineJs();
  const cut = src.indexOf('// ---- page engine ----');
  assert.ok(cut > 0, 'the engine bundle has the page-engine marker');
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(src.slice(0, cut) + '\nthis.__api = { judgeRun, judgeLive, sourceFails, lineJudge };', ctx);
  return ctx.__api;
}

// Every case returns a plain value; both copies must return the same.
function runCases(api) {
  return {
    pass: api.judgeRun({ lines: ['a', 'b'] }, { stdout: 'a\nb\n' }),
    missing: api.judgeRun({ lines: ['a', 'b'] }, { stdout: 'a\n' }),
    near: api.judgeRun({ lines: ['hello world'] }, { stdout: 'hello word\n' }),
    extraOnly: api.judgeRun({ lines: ['a'], only: true }, { stdout: 'a\nb\n' }),
    contains: api.judgeRun({ stdout: ['x'], notStdout: ['y'] }, { stdout: 'x z\n' }),
    containsBad: api.judgeRun({ stdout: ['x'], notStdout: ['y'] }, { stdout: 'y\n' }),
    err: api.judgeRun({ stderr: ['boom'], notStderr: ['fine'] }, { stderr: 'boom\n' }),
    errBad: api.judgeRun({ stderr: ['boom'] }, { stderr: 'none\n' }),
    stderrEmpty: api.judgeRun({ stderrEmpty: true }, { stderr: 'noise\n' }),
    match: api.judgeRun({ stdoutMatch: ['^a\\d+$'] }, { stdout: 'a42' }),
    matchBad: api.judgeRun({ stdoutMatch: ['^a\\d+$'] }, { stdout: 'b42' }),
    empty: api.judgeRun({ stdoutEmpty: true }, { stdout: 'x\n' }),
    code: api.judgeRun({ code: 3 }, { code: 1 }),
    codeTimeout: api.judgeRun({ code: 3 }, { code: 101, timedOut: true }),
    either: api.judgeRun({ either: ['shared'] }, { stdout: '', stderr: 'shared\n' }),
    sourcePass: api.sourceFails([{ has: 'fn main', min: 1 }], 'fn main() {}'),
    sourceMiss: api.sourceFails([{ has: 'pub fn', min: 2 }], 'pub fn a() {}\npub fn b() {}'),
    sourceShort: api.sourceFails([{ has: 'pub fn', min: 3 }], 'pub fn a() {}\npub fn b() {}'),
    livePass: api.judgeLive({ source: [{ has: 'fn main' }], runs: [{ expect: { lines: ['hi'] } }] }, 'fn main() { println!("hi") }', { runs: [{ stdout: 'hi\n' }] }, { prefix: true }),
    liveFail: api.judgeLive({ source: [{ has: 'fn main' }], runs: [{ expect: { lines: ['hi'] } }] }, 'fn main() { println!("bye") }', { runs: [{ stdout: 'bye\n' }] }, { prefix: true }),
    liveCompile: api.judgeLive({ source: [], runs: [{ expect: {} }] }, 'x', { compileError: 'error[E0308]: mismatch\nmore' }, { prefix: false }),
    lineOrder: api.lineJudge(['b', 'c'], 'c\nb\n', false, 'The output (stdout)'),
  };
}

const moduleResults = runCases(live);

test('judgeRun: a correct run has no messages', () => {
  assert.deepStrictEqual(moduleResults.pass, []);
  assert.deepStrictEqual(moduleResults.contains, []);
  assert.deepStrictEqual(moduleResults.err, []);
  assert.deepStrictEqual(moduleResults.match, []);
  assert.deepStrictEqual(moduleResults.either, []);
});

test('judgeRun: a missing line is named, with the near printed line when there is one', () => {
  assert.ok(moduleResults.missing[0].includes('should have the line “b”'));
  assert.ok(moduleResults.near[0].includes('but you printed “hello word”'));
});

test('judgeRun: only / notStdout / notStderr / empty checks', () => {
  assert.ok(moduleResults.extraOnly[0].includes('extra line: “b”'));
  assert.ok(moduleResults.containsBad.join(' ').includes('should not contain “y”'));
  assert.ok(moduleResults.errBad[0].includes('should contain “boom”'));
  assert.ok(moduleResults.stderrEmpty[0].includes('stderr should be empty'));
  assert.ok(moduleResults.empty[0].includes('should be empty'));
});

test('judgeRun: exit code says timeout when the run timed out', () => {
  assert.ok(moduleResults.code[0].includes('should be 3, it is 1'));
  assert.ok(moduleResults.codeTimeout[0].includes('a timeout'));
});

test('sourceFails: counts occurrences and names the minimum', () => {
  assert.deepStrictEqual(moduleResults.sourcePass, []);
  assert.deepStrictEqual(moduleResults.sourceMiss, []);
  assert.ok(moduleResults.sourceShort[0].includes('3 times'));
});

test('judgeLive: prefixes each run and stops at a compile error', () => {
  assert.deepStrictEqual(moduleResults.livePass, []);
  assert.ok(moduleResults.liveFail[0].startsWith('run 1: '));
  assert.ok(moduleResults.liveCompile[0].includes('does not compile: error[E0308]: mismatch'));
});

test('lineJudge: out-of-order lines are reported (the expected order is the contract)', () => {
  assert.ok(moduleResults.lineOrder.length > 0);
});

test('the browser copy in dist/engine.js gives exactly the same results as the module', () => {
  assert.deepStrictEqual(JSON.parse(JSON.stringify(runCases(browserCopy()))), JSON.parse(JSON.stringify(moduleResults)));
});
