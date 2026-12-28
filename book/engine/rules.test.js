#!/usr/bin/env node
// Golden tests for book/engine/rules.js (P4). The vectors in book/golden/plan.json and book/golden/review.json were written
// from TECH-SPEC.md by hand before the rules existed; this file only compares. Run: node --test book/engine/rules.test.js
// No npm, no model, no rustc, no clock: every case carries its own dates.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = require('./rules');

const GOLDEN = path.join(__dirname, '..', 'golden');
const plan = JSON.parse(fs.readFileSync(path.join(GOLDEN, 'plan.json'), 'utf8'));
const review = JSON.parse(fs.readFileSync(path.join(GOLDEN, 'review.json'), 'utf8'));

const section = (c) => `${c.id} (${c.from})`;

// Compact picks -> the item shape the rule sees: r = right, w = wrong, i = I don't know, null = unanswered.
function itemsOf(picks) {
  const out = [];
  for (const [pgroup, list] of Object.entries(picks || {})) {
    list.forEach((v, i) => {
      if (v == null) return;
      out.push({ pgroup, spare: 0, pos: i + 1, picked: v === 'r' ? 0 : v === 'w' ? 1 : v === 'i' ? 'idk' : null, answer: 0 });
    });
  }
  return out;
}

test('golden files name the spec section for every case and cover each rule at least 5 times', () => {
  const all = [...plan.groups, ...plan.placement, ...plan.planDefaults, ...plan.tiers, ...plan.plannerList, ...review.cases];
  for (const c of all) assert.ok(c.from && c.from.trim(), `case ${c.id} has no spec section`);
  assert.ok(plan.groups.length >= 5, 'facts -> group cases');
  assert.ok(plan.placement.length >= 5, 'placement cases');
  assert.ok(plan.planDefaults.length >= 5, 'plan default cases');
  assert.ok(plan.tiers.length >= 5, 'tier cases');
  assert.ok(plan.plannerList.length >= 5, 'planner cases');
  assert.ok(review.cases.length >= 5, 'review cases');
  assert.ok(review.cases.filter((c) => c.result.band != null).length >= 5, 'D32 band cases');
  assert.ok(review.cases.filter((c) => (c.row.chain || 'full') === 'short').length >= 5, 'short chain cases');
});

test('11.1 facts -> levels -> group', () => {
  for (const c of plan.groups) {
    const got = R.groupFromFacts(c.facts);
    assert.deepStrictEqual([got.programming, got.rust, got.group], [c.expect.programming, c.expect.rust, c.expect.group], section(c));
  }
});

test('11.2 placement scoring and the group move', () => {
  for (const c of plan.placement) {
    const score = R.scorePlacement(itemsOf(c.picks));
    assert.ok(Math.abs(score.overall - c.expect.overall) < 1e-9, `${section(c)}: overall ${score.overall} != ${c.expect.overall}`);
    assert.strictEqual(score.completeGroups, c.expect.completeGroups, `${section(c)}: complete groups`);
    const move = R.placementMove(score, { factsGroup: c.factsGroup, programming: c.programming });
    assert.strictEqual(move.group, c.expect.group, `${section(c)}: group`);
    assert.strictEqual(move.move, c.expect.move, `${section(c)}: move`);
  }
});

test('11.3 plan statuses per group (exam/project always include, live follows its role)', () => {
  for (const c of plan.planDefaults) {
    const got = R.buildPlan(c.parts, c.group);
    for (const [id, status] of Object.entries(c.expect)) assert.strictEqual(got[id], status, `${section(c)}: ${id}`);
  }
});

test('11.4 card tier per group (fallback to the nearest tier)', () => {
  for (const c of plan.tiers) assert.strictEqual(R.tierFor(c.group, c.kind, c.tiers), c.expect, section(c));
});

test('11.5 D27 planner list (budgets, brake, forward day, exam day, late order, edges)', () => {
  for (const c of plan.plannerList) {
    const got = R.plannerList({ minutes: c.minutes, reviews: c.reviews, newItems: c.newItems, runs: c.runs, events: c.events, today: c.today });
    assert.deepStrictEqual(got.items.map((it) => it.id), c.expect.ids, `${section(c)}: items`);
    for (const k of ['R', 'N', 'forward', 'brake']) assert.strictEqual(got.stats[k], c.expect[k], `${section(c)}: ${k}`);
  }
});

test('9.5.1 / 9.5.2 review stage, fail, late pass, short chain, D32 bands', () => {
  for (const c of review.cases) {
    const got = R.nextReview(c.row, c.today, c.result);
    for (const k of ['stage', 'due', 'anchor', 'last', 'chain']) assert.strictEqual(got[k], c.expect[k], `${section(c)}: ${k}`);
  }
});

test('9.5.1 first schedules and the band list', () => {
  const full = R.firstSchedule('full', '2026-11-01');
  assert.deepStrictEqual([full.stage, full.due, full.anchor, full.chain], [0, '2026-11-02', '2026-11-01', 'full']);
  const short = R.firstSchedule('short', '2026-11-01');
  assert.deepStrictEqual([short.stage, short.due, short.anchor, short.chain], [2, '2026-11-08', '2026-11-01', 'short']);
  assert.deepStrictEqual(R.BANDS, [0, 25, 50, 75, 90, 100]);
  assert.throws(() => R.nextReview({ stage: 1, due: '2026-11-04', anchor: '2026-11-01', chain: 'full' }, '2026-11-04', { band: 33 }));
});

test('the local runner can require the same rules file (no DOM)', () => {
  assert.strictEqual(typeof R.plannerList, 'function');
  assert.strictEqual(typeof globalThis.BBRules, 'object');
  assert.strictEqual(globalThis.BBRules.tierFor, R.tierFor);
});

// ---- cold review (COLD-REVIEW-DESIGN.md B, C, D) ----
const mk = (o = {}) => ({
  id: 'p2',
  predict: [{ id: 'q1', twin: { id: 't1' }, options: [] }, { id: 'q2', options: [] }],
  bug: { id: 'b1' },
  ex: [{ level: 'easy' }, { level: 'hard' }],
  sum: { ask: 'x' },
  ...o,
});
const exam = [1, 2, 3, 4, 5, 6].map((n) => ({ id: 'e' + n, options: ['a', 'b'] }));
const refs = (cards) => cards.map((c) => c.ref);

test('cold Day 1 is a fixed deck: look, twin, every predict, bug, one easy exercise, words = 6 questions', () => {
  const c = R.pickColdCards({ part: mk(), stage: 0, exam });
  assert.deepStrictEqual(refs(c), ['look', 'twin:q1', 'predict:q1', 'predict:q2', 'bug', 'ex:0', 'words']);
  assert.strictEqual(c.filter((x) => x.type !== 'look').length, 6);
  assert.strictEqual(c.find((x) => x.ref === 'twin:q1').gk, 'p2:q1'); // a twin shares the Gotchas key of its predict card
  assert.strictEqual(R.coldMinutes(c), 16.5);
});

test('cold Day 1 uses a medium exercise when there is no easy one, and skips cards the part does not have', () => {
  const c = R.pickColdCards({ part: mk({ ex: [{ level: 'medium' }, { level: 'hard' }], bug: null, sum: null }), stage: 0 });
  assert.deepStrictEqual(refs(c), ['look', 'twin:q1', 'predict:q1', 'predict:q2', 'ex:0']);
  const none = R.pickColdCards({ part: mk({ ex: [], predict: [], bug: null, sum: null }), stage: 0 });
  assert.deepStrictEqual(refs(none), ['look']);
});

test('a missed chapter-exam question comes back first in a later review of the chapter', () => {
  const c = R.pickColdCards({ part: mk(), stage: 1, exam, openGotchas: ['exam:e4'] });
  assert.strictEqual(refs(c)[0], 'exam:e4');
  assert.strictEqual(new Set(refs(c)).size, c.length);
});

test('later days: every open mistake comes first, then new cards, never twice', () => {
  const c = R.pickColdCards({ part: mk(), stage: 1, exam, openGotchas: ['p2:q2', 'p2:b1', 'p9:q1'], failedNow: ['bug', 'ex:1'] });
  assert.deepStrictEqual(refs(c).slice(0, 3), ['predict:q2', 'bug', 'ex:1']);
  assert.strictEqual(new Set(refs(c)).size, c.length);
  // twin of a mistake is asked when the predict card has one
  const t = R.pickColdCards({ part: mk(), stage: 3, exam, openGotchas: ['p2:q1'] });
  assert.strictEqual(refs(t)[0], 'twin:q1');
});

test('later days add NEW cards: 3, 4, 5, 5 on Day 3, 7, 14, 30', () => {
  for (const [stage, n] of [[1, 3], [2, 4], [3, 5], [4, 5]]) {
    const c = R.pickColdCards({ part: mk(), stage, exam });
    assert.strictEqual(c.length, n, 'stage ' + stage);
  }
  // a mistake does not use up the new-card budget
  const c = R.pickColdCards({ part: mk(), stage: 2, exam, openGotchas: ['p2:q2'] });
  assert.strictEqual(c.length, 5);
});

test('difficulty ramp: easy exercise early, hard exercise late; medium wanted first on Day 7', () => {
  const p = mk({ ex: [{ level: 'easy' }, { level: 'medium' }, { level: 'hard' }] });
  const ex = (stage) => R.pickColdCards({ part: p, stage, exam }).filter((c) => c.type === 'exercise').map((c) => c.level);
  assert.deepStrictEqual(ex(1), ['easy']);
  assert.deepStrictEqual(ex(2), ['medium']);
  assert.deepStrictEqual(ex(3), ['hard']);
  assert.deepStrictEqual(ex(4), ['hard']);
  assert.ok(R.pickColdCards({ part: p, stage: 2, exam }).some((c) => c.type === 'words'));
  assert.ok(R.pickColdCards({ part: p, stage: 4, exam }).some((c) => c.type === 'words'));
  assert.ok(!R.pickColdCards({ part: p, stage: 3, exam }).some((c) => c.type === 'words'));
});

test('an exercise is named by its permanent slot, not by its place in the list', () => {
  const p = mk({ ex: [{ level: 'easy', slot: 2 }, { level: 'easy', slot: 0 }, { level: 'hard', slot: 1 }] }); // slot 2 was added in front later
  const ex = (o) => R.pickColdCards({ part: p, stage: 1, exam, ...o }).filter((c) => c.type === 'exercise').map((c) => c.ref);
  assert.deepStrictEqual(ex({}), ['ex:2']);
  assert.deepStrictEqual(ex({ seen: ['ex:2'] }), ['ex:0']);
  assert.ok(ex({ failedNow: ['ex:1'] }).includes('ex:1'));
});

test('a practical chapter adds one more medium/hard exercise from Day 3 (and one fewer question), never on Day 1', () => {
  const p = mk({ ex: [{ level: 'easy' }, { level: 'medium' }, { level: 'hard' }] });
  const count = (stage, practical) => R.pickColdCards({ part: p, stage, practical, exam }).filter((c) => c.type === 'exercise').length;
  assert.strictEqual(count(0, true), 1);
  for (const s of [1, 2, 3, 4]) assert.strictEqual(count(s, true), count(s, false) + 1, 'stage ' + s);
  assert.strictEqual(R.pickColdCards({ part: p, stage: 3, practical: true, exam }).length, 5);
  // more minutes, ordered by difficulty
  const base = R.coldMinutes(R.pickColdCards({ part: p, stage: 3, exam }));
  assert.ok(R.coldMinutes(R.pickColdCards({ part: p, stage: 3, practical: true, exam })) > base);
});

test('seen cards are asked last; when a part runs out of cards the exam fills in', () => {
  const small = mk({ predict: [{ id: 'q1', options: [] }], ex: [], bug: null, sum: null });
  const c = R.pickColdCards({ part: small, stage: 3, exam });
  assert.deepStrictEqual(refs(c), ['predict:q1', 'exam:e1', 'exam:e2', 'exam:e3', 'exam:e4']);
  const later = R.pickColdCards({ part: small, stage: 3, exam, seen: ['predict:q1', 'exam:e1', 'exam:e2', 'exam:e3', 'exam:e4'] });
  assert.deepStrictEqual(refs(later), ['exam:e5', 'exam:e6', 'predict:q1', 'exam:e1', 'exam:e2']);
});

test('mistakes are capped and the result is deterministic', () => {
  const many = mk({ predict: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ id: 'q' + n, options: [] })) });
  const open = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => 'p2:q' + n);
  const a = R.pickColdCards({ part: many, stage: 1, exam, openGotchas: open });
  assert.strictEqual(a.filter((c) => c.type === 'question' && open.includes(c.gk)).length >= R.COLD.MISTAKE_CAP, true);
  assert.deepStrictEqual(R.pickColdCards({ part: many, stage: 1, exam, openGotchas: open }), a);
});

test('cold pass rule: 2 of 3 right', () => {
  assert.strictEqual(R.coldPassed(4, 6), true);
  assert.strictEqual(R.coldPassed(3, 6), false);
  assert.strictEqual(R.coldPassed(2, 3), true);
  assert.strictEqual(R.coldPassed(0, 0), false);
});

// ---- no repeats: same question after a right answer (owner, 2026-12-10) ----
test('pickVariant: first the twin; right -> the other variant; wrong -> the same one again; no twin -> the card', () => {
  const q = { id: 'q1', twin: { id: 'q1t' } };
  assert.strictEqual(R.pickVariant(q, null).ref, 'twin');
  assert.strictEqual(R.pickVariant(q, { last: 'twin', ok: true }).ref, 'predict');
  assert.strictEqual(R.pickVariant(q, { last: 'predict', ok: true }).ref, 'twin');
  assert.strictEqual(R.pickVariant(q, { last: 'twin', ok: false }).ref, 'twin');
  assert.strictEqual(R.pickVariant({ id: 'q2' }, { last: 'twin', ok: true }).ref, 'predict');
});

test('normal review: Day 1 asks the twin, Day 3 the original (after a right answer), a miss comes again', () => {
  const part = mk();
  const day1 = R.pickReviewQuestions(part, {});
  assert.deepStrictEqual(day1.map((x) => x.ref), ['twin']);
  const day3 = R.pickReviewQuestions(part, { 'p2:q1': { last: 'twin', ok: true } });
  assert.deepStrictEqual(day3.map((x) => x.ref), ['predict']);
  assert.strictEqual(day3[0].q, part.predict[0]);
  assert.deepStrictEqual(R.pickReviewQuestions(part, { 'p2:q1': { last: 'twin', ok: false } }).map((x) => x.ref), ['twin']);
});

test('a part with no twins: asks 2 cards, a card answered right yields to one never asked', () => {
  const part = { id: 'p9', predict: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] };
  assert.deepStrictEqual(R.pickReviewQuestions(part, {}).map((x) => x.base.id), ['b', 'c']);
  assert.deepStrictEqual(R.pickReviewQuestions(part, { 'p9:c': { last: 'predict', ok: true }, 'p9:b': { last: 'predict', ok: true } }).map((x) => x.base.id), ['a', 'c']);
  assert.deepStrictEqual(R.pickReviewQuestions(part, { 'p9:a': { last: 'predict', ok: true }, 'p9:c': { last: 'predict', ok: false } }).map((x) => x.base.id), ['b', 'c']); // the missed c stays, a (right) yields to b
});

test('cold later days: the card and its twin are never both asked; a bug card already shown is not shown again', () => {
  const c = R.pickColdCards({ part: mk(), stage: 1, exam, seen: ['bug', 'twin:q1', 'predict:q1', 'predict:q2'], qHist: { 'p2:q1': { last: 'predict', ok: true } } });
  assert.ok(!refs(c).includes('bug'));
  assert.ok(!(refs(c).includes('twin:q1') && refs(c).includes('predict:q1')));
  // every exam question already used in another part is skipped by the caller through `seen`
  const c2 = R.pickColdCards({ part: mk(), stage: 1, exam, seen: ['bug', 'twin:q1', 'predict:q1', 'predict:q2', 'exam:e1', 'exam:e2'] });
  assert.ok(refs(c2).includes('exam:e3') && !refs(c2).includes('exam:e1'));
});

// policy p2: the new share follows the 7-day pass rate, never zero, and a review backlog cannot take the whole day
test('plannerList: new share is 40% down to 20% by review pass rate, and never zero', () => {
  const events = (passed, total) => Array.from({ length: total }, (_, i) => ({ day: '2026-12-10', passed: i < passed }));
  const reviews = Array.from({ length: 30 }, (_, i) => ({ id: 'r' + i, kind: 'review', stage: 0, due: '2026-12-11', minutes: 10 }));
  const newItems = Array.from({ length: 6 }, (_, i) => ({ id: 'n' + i, kind: 'part', minutes: 25 }));
  const run = (ev, minutes = 240) => R.plannerList({ minutes, today: '2026-12-11', runs: [{ day: '2026-12-11', kind: 'part', completed: 1 }], events: ev, reviews, newItems });
  for (const [passed, total, share, n] of [[9, 9, 40, 96], [8, 10, 40, 96], [13, 20, 30, 72], [5, 10, 20, 48], [0, 10, 20, 48]]) {
    const got = run(events(passed, total));
    assert.strictEqual(got.stats.share, share, passed + '/' + total);
    assert.strictEqual(got.stats.N, n, passed + '/' + total);
    const newMin = got.items.filter((it) => it.kind === 'part').reduce((s, it) => s + it.minutes, 0);
    assert.ok(Math.abs(newMin - n) <= 12, passed + '/' + total + ': new minutes ' + newMin);
  }
  assert.ok(run(events(0, 10), 30).items.some((it) => it.kind === 'part'), 'a 30 minute day still gets one new part');
  // a part that fits the day goes in even the day after new work; the reviews make room
  const big = R.plannerList({ minutes: 60, today: '2026-12-11', runs: [{ day: '2026-12-11', kind: 'part', completed: 1 }], events: events(0, 10), reviews, newItems: [{ id: 'big', kind: 'part', minutes: 45 }] });
  assert.deepStrictEqual(big.items.map((it) => it.id), ['r0', 'big']);
});

// an exam goes after its own chapter's due reviews (the chapter page advises that); other chapters' reviews stay after it
test('plannerList: exam goes after its own chapter reviews', () => {
  const rv = (id, topic, stage) => ({ id, topic, kind: 'review', stage, due: '2026-12-11', minutes: 5 });
  const got = R.plannerList({ minutes: 120, today: '2026-12-11', runs: [], events: [],
    reviews: [rv('r-ch14-p3', 'rust/c14', 3), rv('r-ch4', 'rust/c4', 1)],
    newItems: [{ id: 'exam|rust/c14', kind: 'exam', topic: 'rust/c14', minutes: 45 }] });
  assert.deepStrictEqual(got.items.map((it) => it.id), ['r-ch14-p3', 'exam|rust/c14', 'r-ch4']);
});
