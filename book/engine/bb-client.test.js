#!/usr/bin/env node
// Adapter contract test (P4): page/bb-client.js maps the page's domain calls to the local routes and to the public
// TECH-SPEC 9 routes, and both backends answer in the page's shape. No server, no Chrome: fetch is a stub.
// Run: node --test engine/bb-client.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'page', 'bb-client.js'), 'utf8');

function load(backend) {
  const calls = [];
  const responses = {
    '/api/v1/sync': { results: [{ status: 'ok' }] },
    '/catalog': { chapters: [{ number: 4, parts: [{
      id: 'rust:ch4:p1',
      steps: [{ id: 'rust:ch4:p1:h1', kind: 'hook' }, { id: 'rust:ch4:p1:w1', kind: 'worked' }],
      questions: [
        { id: 'rust:ch4:p1:q1', kind: 'quiz' }, { id: 'rust:ch4:p1:b1', kind: 'quiz' },
        { id: 'rust:ch4:p1:ex1', kind: 'exercise' }, { id: 'rust:ch4:p1:words', kind: 'words' },
      ],
    }] }] },
    '/api/v1/chapters/rust:ch4/state': {
      steps_done: ['rust:ch4:p1:h1'],
      reviews: [{ part_id: 'rust:ch4:p1', stage: 2, due: '2026-11-08', anchor: '2026-11-01', last: '2026-11-01', chain: 'short' }],
      notes: [{ kind: 'stuck', key: 'rust:ch4:p1-stuck', body: 'stuck here' }],
      plan: [{ part_id: 'rust:ch4:p1', status: 'skim' }],
      answers: { 'rust:ch4:p1:q1': { first_try: 1 }, 'rust:ch4:p1:b1': { first_try: 1 } },
    },
  };
  const window = { BB_BACKEND: backend, DATA: { chapter: 4 } };
  const sandbox = {
    window, console, JSON, Math, Date, Promise, String, Number, Array, Object, Blob,
    navigator: {},
    fetch: async (url, opts) => {
      calls.push({ url, opts });
      const body = responses[url] || { ok: true };
      return { ok: true, status: 200, json: async () => body };
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return { BB: window.BB, calls };
}

test('local: the page calls the runner routes it used before', async () => {
  const { BB, calls } = load('local');
  assert.strictEqual(BB.backend, 'local');
  await BB.send('progress', { key: 'p1-hook', checked: true });
  await BB.send('note', { key: 'p1-words', text: 'x', kind: 'words' });
  await BB.send('review', { key: 'p1', stage: 1, due: '2026-11-02', anchor: '2026-11-01' });
  assert.deepStrictEqual(calls.map((c) => c.url), ['/api/learn/progress', '/api/learn/note', '/api/learn/review']);
  await BB.plannerPlan(60);
  assert.strictEqual(calls[3].url, '/api/learn/planner/plan');
  await BB.run({ code: 'fn main(){}' });
  assert.strictEqual(calls[4].url, '/api/learn/run');
  assert.strictEqual((await BB.explain({ text: 'x' })).ok, true);
  assert.strictEqual(calls[5].url, '/api/learn/explain');
});

test('public: writes become /sync items with global ids, reads use /chapters/{id}/state', async () => {
  const { BB, calls } = load('public');
  const syncs = () => calls.filter((c) => c.url === '/api/v1/sync').map((c) => JSON.parse(c.opts.body).items[0]);
  assert.strictEqual(BB.backend, 'public');
  await BB.send('note', { key: 'p1-words', text: 'mine', kind: 'words' });
  const note = syncs()[0];
  assert.strictEqual(note.type, 'note');
  assert.strictEqual(note.data.key, 'rust:ch4:p1-words');
  assert.strictEqual(note.data.kind, 'words');
  assert.match(note.id, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
  await BB.send('progress', { key: 'p1-hook', checked: true });
  const step = syncs()[1];
  assert.strictEqual(step.type, 'step');
  assert.strictEqual(step.data.step_id, 'rust:ch4:p1:h1');
  const before = calls.length;
  const noStep = await BB.send('progress', { key: 'p1-predict', checked: true });
  assert.strictEqual(JSON.stringify(noStep), '{"ok":true}', 'a card step stays in the browser');
  assert.strictEqual(calls.length, before, 'no request for a card step');
  await BB.send('answer', { key: 'p1:q1', picked: '7', correct: true, attempt_no: 1 });
  const ans = syncs()[2];
  assert.strictEqual(ans.type, 'answer');
  assert.strictEqual(ans.data.question_id, 'rust:ch4:p1:q1');
  await BB.send('answer', { key: 'p1:ex:0', picked: '', correct: true });
  assert.strictEqual(syncs()[3].data.question_id, 'rust:ch4:p1:ex1');
  await BB.send('part_done', { key: 'p1' });
  assert.strictEqual(syncs()[4].data.part_id, 'rust:ch4:p1');
  const beforeRow = calls.length;
  await BB.send('review', { key: 'p1', stage: 2, due: '2026-12-01', anchor: '2026-11-01' });
  assert.strictEqual(calls.length, beforeRow, 'a local review row without facts sends nothing');
  await BB.send('review', { key: 'p1', stage_before: 3, right: 4, total: 5, band: 75 });
  const rev = syncs()[5];
  assert.strictEqual(rev.type, 'review');
  assert.strictEqual(rev.data.part_id, 'rust:ch4:p1');
  assert.strictEqual(rev.data.stage_before, 3);
  assert.strictEqual(rev.data.band, 75);
  const state = await BB.state('Rust/Ownership');
  assert.ok(calls.some((c) => c.url === '/api/v1/chapters/rust:ch4/state'));
  assert.ok(calls.some((c) => c.url === '/catalog'));
  assert.strictEqual(JSON.stringify(state.done), JSON.stringify({ 'p1:hook': 1, 'p1:predict': 1, 'p1:bug': 1 }));
  assert.strictEqual(state.review.p1.chain, 'short');
  assert.strictEqual(state.notes['p1-stuck'].kind, 'stuck');
  assert.strictEqual(state.plan.p1, 'skim');
  await BB.run({ code: 'fn main(){}' });
  assert.ok(calls.some((c) => c.url === '/api/v1/code/run'));
  await assert.rejects(() => BB.explain({ text: 'x' }));
  assert.strictEqual((await BB.agents()).list.length, 0);
});
