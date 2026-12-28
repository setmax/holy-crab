// The v1 learning rules, in one pure module: TECH-SPEC 9.5.1 (review stages, fail, late pass, D28 short chain), 9.5.2 (D32
// band-to-stage), 11.1 (facts -> levels -> group), 11.2 (placement scoring and the group move), 11.3 (plan statuses),
// 11.4 (card tiers) and 11.5 (D27 planner policy p2). No DOM, no files, no clock: every function takes its dates.
// Used by the browser engine (local and public builds) and, from M4 on, by the server's core/. No npm packages.
// Plain script so it can be prepended to the engine bundle; also module.exports for node --test and the local runner.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.BBRules = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const INTERVALS = [1, 3, 7, 14, 30];          // Day 1, 3, 7, 14, 30
  const STAGE_NAME = ['Day 1', 'Day 3', 'Day 7', 'Day 14', 'Day 30'];
  const BANDS = [0, 25, 50, 75, 90, 100];       // under 25, 25-50, 50-75, 75-90, over 90, 100
  const BAND_LABEL = { 0: 'under 25', 25: '25-50', 50: '50-75', 75: '75-90', 90: 'over 90', 100: '100' };
  const ROLES = ['core', 'bridge', 'refresher', 'skimmable', 'deep-dive'];
  const GROUPS = [1, 2, 3, 4];

  // TECH-SPEC 11.5: the constants of planner policy p2. One place; bump policy_version when a number changes.
  const PLANNER_POLICY = {
    version: 'p2',
    NEW_SHARE: 0.4,            // new lessons' share of the day when the 7-day review pass rate is BRAKE_RATE or more
    NEW_SHARE_MIN: 0.2,        // and when it is RATE_MIN or less; a straight line in between
    RATE_MIN: 0.5,
    SLACK: 10,
    SMALL_DAY: 30,
    FORWARD_GAP: 2,
    BRAKE_RATE: 0.8,
    BRAKE_MIN_REVIEWS: 10,
    BRAKE_WINDOW: 7,
    SHORT_CHAIN_GAP: 23,       // Day 7 -> Day 30 in a short chain
    SHORT_CHAIN_FROM: 2,       // a short chain starts at the Day 7 review
    VERSION_OF_REVIEW_RULES: 'd27',
  };

  // ---- dates (YYYY-MM-DD, UTC noon: no DST surprises) -------------------------------------------------------------
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  const parse = (s) => { const d = new Date(String(s) + 'T12:00:00Z'); return isNaN(d) ? null : d; };
  function addDays(s, n) { const d = parse(s); if (!d) return ''; d.setUTCDate(d.getUTCDate() + Number(n)); return ymd(d); }
  function diffDays(a, b) { const x = parse(a), y = parse(b); if (!x || !y) return 0; return Math.round((x - y) / 86400000); }
  const maxDate = (a, b) => (a > b ? a : b);

  // ---- 11.1 facts -> levels -> group -------------------------------------------------------------------------------
  const yes = (f, k) => f && f[k] === true;
  function levelsFromFacts(facts) {
    const f = facts || {};
    const P1 = yes(f, 'P1'), P2 = yes(f, 'P2'), P3 = yes(f, 'P3');
    const R1 = yes(f, 'R1'), R2 = yes(f, 'R2'), R3 = yes(f, 'R3'), R4 = yes(f, 'R4');
    const programming = !P1 ? 'none' : P1 && P2 && P3 ? 'working' : (P2 || P3) ? 'some' : 'beginner';
    const rust = !R1 ? 'none' : !R2 ? 'beginner' : !R3 ? 'some' : !R4 ? 'working' : 'advanced';
    return { programming, rust };
  }
  function groupFromLevels(programming, rust) {
    if (rust === 'advanced') return 4;
    if (rust === 'some' || rust === 'working') return 3;
    if ((rust === 'none' || rust === 'beginner') && ['some', 'working', 'advanced'].includes(programming)) return 2;
    return 1;
  }
  function groupFromFacts(facts) { const l = levelsFromFacts(facts); return { ...l, group: groupFromLevels(l.programming, l.rust) }; }

  // ---- 11.2 placement scoring and the group move -------------------------------------------------------------------
  // items: [{pgroup, spare, picked, answer}]. `picked` = an option index, 'idk', or null. Only complete groups score.
  function scorePlacement(items) {
    const groups = {};
    for (const g of ['A', 'B', 'C', 'D', 'E']) groups[g] = { right: 0, answered: 0, complete: false };
    for (const it of items || []) {
      if (!it || it.spare) continue;
      const g = groups[it.pgroup];
      if (!g || it.picked == null) continue;
      g.answered++;
      if (it.picked !== 'idk' && Number(it.picked) === Number(it.answer)) g.right++;
    }
    for (const g of Object.values(groups)) g.complete = g.answered === 4;
    const completeGroups = Object.values(groups).filter((g) => g.complete).length;
    const right = Object.values(groups).filter((g) => g.complete).reduce((n, g) => n + g.right, 0);
    return { groups, completeGroups, right, overall: completeGroups ? right / (4 * completeGroups) : 0 };
  }
  // D28: the move always starts from the facts group, needs 3 complete groups, and groups 1/2 never move down.
  function placementMove(result, opts) {
    const factsGroup = Number(opts && opts.factsGroup) || 1;
    const programming = (opts && opts.programming) || 'none';
    const r = result || {};
    if ((r.completeGroups || 0) < 3) return { group: factsGroup, move: null };
    if (r.overall >= 0.8) {
      if (factsGroup <= 2) return { group: 3, move: 'up' };
      if (factsGroup === 3 && r.groups && r.groups.E && r.groups.E.complete && r.groups.E.right >= 3) return { group: 4, move: 'up' };
      return { group: factsGroup, move: null };
    }
    if (r.overall <= 0.3) {
      if (factsGroup === 4) return { group: 3, move: 'down' };
      if (factsGroup === 3) return { group: ['some', 'working', 'advanced'].includes(programming) ? 2 : 1, move: 'down' };
    }
    return { group: factsGroup, move: null };
  }

  // ---- 11.3 plan statuses ------------------------------------------------------------------------------------------
  const STATUS = {
    1: { core: 'include', bridge: 'skip', refresher: 'include', skimmable: 'include', 'deep-dive': 'skip' },
    2: { core: 'include', bridge: 'include', refresher: 'skim', skimmable: 'skim', 'deep-dive': 'skip' },
    3: { core: 'include', bridge: 'skip', refresher: 'skip', skimmable: 'skim', 'deep-dive': 'include' },
    4: { core: 'skim', bridge: 'skip', refresher: 'skip', skimmable: 'skip', 'deep-dive': 'include' },
  };
  // parts: [{id, role, kind}]. exam and project are always include; a live part follows its role.
  function buildPlan(parts, group) {
    const g = GROUP_OK(group);
    const out = {};
    for (const p of parts || []) {
      if (!p || !p.id) continue;
      // exam and project are always include; a live step is an editor and is never skimmed or hidden (P4 decision)
      out[p.id] = (p.kind === 'exam' || p.kind === 'project' || p.kind === 'live') ? 'include' : ((STATUS[g] || STATUS[1])[p.role] || 'include');
    }
    return out;
  }
  function GROUP_OK(g) { const n = Number(g); return GROUPS.includes(n) ? n : 1; }

  // ---- 11.4 card tiers ----------------------------------------------------------------------------------------------
  const ALLOWED_TIERS = {
    1: { exercise: ['basic', 'standard'], review: ['basic', 'standard'] },
    2: { exercise: ['basic', 'standard'], review: ['standard'] },
    3: { exercise: ['standard', 'stretch'], review: ['standard', 'stretch'] },
    4: { exercise: ['stretch', 'standard'], review: ['stretch', 'standard'] },
  };
  const TIER_RANK = { basic: 0, standard: 1, stretch: 2 };
  // A part keeps one card for every group: an allowed tier if it has one, else the nearest tier (G4 falls back to standard).
  function tierFor(group, kind, tiers) {
    const list = (tiers || []).filter((t) => t in TIER_RANK);
    if (!list.length) return null;
    const allowed = (ALLOWED_TIERS[GROUP_OK(group)] || ALLOWED_TIERS[1])[kind === 'review' ? 'review' : 'exercise'];
    for (const a of allowed) if (list.includes(a)) return a;
    let best = list[0], bestD = Infinity;
    for (const t of list) {
      const d = Math.min(...allowed.map((a) => Math.abs(TIER_RANK[t] - TIER_RANK[a])));
      if (d < bestD || (d === bestD && TIER_RANK[t] < TIER_RANK[best])) { best = t; bestD = d; }
    }
    return best;
  }

  // ---- 9.5.1 / 9.5.2 review stages ----------------------------------------------------------------------------------
  function firstSchedule(chain, today) {
    if (chain === 'short') return { stage: PLANNER_POLICY.SHORT_CHAIN_FROM, due: addDays(today, 7), anchor: today, last: '', chain: 'short' };
    return { stage: 0, due: addDays(today, 1), anchor: today, last: '', chain: 'full' };
  }
  function failMove(row, today) {
    const s = Number(row.stage) || 0;
    const stage = Math.max(0, s - 2);
    return { stage, due: addDays(today, INTERVALS[stage]), anchor: today, last: today, chain: 'full', becameFull: row.chain === 'short' };
  }
  function passMove(row, today, strong) {
    const s = Number(row.stage) || 0;
    const chain = row.chain === 'short' ? 'short' : 'full';
    if (s >= 4) return { stage: 5, due: '', anchor: row.anchor, last: today, chain };
    if (chain === 'short') {
      // short chain: Day 7 -> Day 30, then mastered
      const due = maxDate(addDays(row.anchor, INTERVALS[4]), addDays(today, PLANNER_POLICY.SHORT_CHAIN_GAP));
      return { stage: 4, due, anchor: row.anchor, last: today, chain };
    }
    const gap = INTERVALS[s + 1] - INTERVALS[s];
    const late = (row.due ? Math.max(0, diffDays(today, row.due)) : 0) >= gap;
    const stage = strong || late ? Math.min(s + 2, 4) : s + 1;
    const due = (strong || late)
      ? maxDate(addDays(row.anchor, INTERVALS[stage]), addDays(today, INTERVALS[stage] - INTERVALS[stage - 1]))
      : maxDate(addDays(row.anchor, INTERVALS[stage]), addDays(today, gap));
    return { stage, due, anchor: row.anchor, last: today, chain };
  }
  // row: {stage, due, anchor, chain}; today: YYYY-MM-DD; result: {passed:boolean} or {band:0|25|50|75|90|100}
  function nextReview(row, today, result) {
    const r = row || {};
    const res = result || {};
    if (Number(r.stage) >= 5) return { stage: 5, due: '', anchor: r.anchor, last: r.last || '', chain: r.chain || 'full', rejected: true };
    if (res.band != null) {
      const band = Number(res.band);
      if (!BANDS.includes(band)) throw new Error('bad band: ' + res.band);
      if (band === 0) return failMove(r, today);
      if (band === 25) return { stage: Number(r.stage) || 0, due: addDays(today, INTERVALS[Number(r.stage) || 0]), anchor: r.anchor, last: today, chain: r.chain === 'short' ? 'short' : 'full' };
      return passMove(r, today, band >= 75);
    }
    if (res.passed) return passMove(r, today, false);
    return failMove(r, today);
  }

  // ---- cold review ("reviews only", part never read): ideas/bigbook/COLD-REVIEW-DESIGN.md B, C, D ----------------------
  // Minutes per card are first guesses; the run log should correct them later. Only a part set to cold uses this.
  const COLD = {
    CARD_MINUTES: { look: 2, question: 1.5, bug: 2, words: 3, easy: 5, medium: 10, hard: 15 },
    NEW_PER_STAGE: [0, 3, 4, 5, 5],      // new cards on Day 3, 7, 14, 30 (Day 1 is a fixed deck)
    LEVELS: [['easy', 'medium', 'hard'], ['easy', 'medium', 'hard'], ['medium', 'hard', 'easy'], ['hard', 'medium', 'easy'], ['hard', 'medium', 'easy']],
    WORDS_STAGES: [0, 2, 4],             // stages that end with the "say it again" card
    BUG_STAGES: [0, 1],
    MISTAKE_CAP: 6,
    PASS_SHARE: 2 / 3,
  };
  // A cold Day 1 passes at 2 of 3 right: "all right" would loop a beginner who has not read the part.
  function coldPassed(right, total) { return Number(total) > 0 && Number(right) / Number(total) >= COLD.PASS_SHARE; }
  function coldMinutes(cards) { return Math.round((cards || []).reduce((n, c) => n + (Number(c.minutes) || 0), 0) * 10) / 10; }
  // ---- variants: never ask the same question again after it was answered right (owner, 2026-12-10) ----------------------
  // A predict question with a `twin` has two variants (the card and its twin: same idea, different program).
  // hist = {last: 'predict'|'twin', ok: boolean} for that question, or none. First time: the twin (as before).
  // Right last time -> the OTHER variant; wrong last time -> the same one again.
  function pickVariant(q, hist) {
    if (!q || !q.twin) return { ref: 'predict', card: q };
    const h = hist && (hist.last === 'predict' || hist.last === 'twin') ? hist : null;
    const which = !h ? 'twin' : h.ok === false ? h.last : (h.last === 'twin' ? 'predict' : 'twin');
    return { ref: which, card: which === 'twin' ? q.twin : q };
  }
  // The questions a normal Day 1 / Day 3 review asks for a part: one variant per twinned question (as the old twinsOf);
  // a part with no twins asks 2 predict cards, a missed one first, then one never asked, then a right one.
  // Returns [{q, base, key, ref}]; `key` = 'pid:qid' (the history key), `ref` = 'predict'|'twin'.
  function pickReviewQuestions(part, qHist) {
    const preds = Array.isArray(part && part.predict) ? part.predict : [];
    const H = qHist || {};
    const key = (q) => String(part.id) + ':' + q.id;
    const twinned = preds.filter((q) => q.twin);
    if (twinned.length) return twinned.map((q) => { const v = pickVariant(q, H[key(q)]); return { q: v.card, base: q, key: key(q), ref: v.ref }; });
    const rank = (q) => { const h = H[key(q)]; return !h ? 1 : h.ok === false ? 0 : 2; };
    return preds.map((q, i) => ({ q, i })).sort((a, b) => rank(a.q) - rank(b.q) || b.i - a.i).slice(0, 2).sort((a, b) => a.i - b.i)
      .map(({ q }) => ({ q, base: q, key: key(q), ref: 'predict' }));
  }

  // input: {part, stage 0..4, practical, openGotchas [keys 'pid:qid'], failedNow ['bug','ex:0'], seen [refs], exam [questions]}.
  // Returns [{type: look|question|bug|exercise|words, ref, minutes, gk?, level?}]. Pure and deterministic.
  // Refs: 'look', 'predict:<id>', 'twin:<id>' (the twin of predict <id>), 'bug', 'ex:<slot>' (the exercise's permanent number, engine/progress-keys.js), 'words', 'exam:<id>'.
  // `gk` = the Gotchas key a wrong answer is saved under (a twin shares the key of its predict card).
  function pickColdCards(input) {
    const inp = input || {};
    const part = inp.part || {};
    const stage = Math.max(0, Math.min(4, Math.round(Number(inp.stage) || 0)));
    const pid = String(part.id || '');
    const predict = Array.isArray(part.predict) ? part.predict : [];
    const exs = Array.isArray(part.ex) ? part.ex : [];
    const exRef = (i) => 'ex:' + (exs[i].slot != null ? exs[i].slot : i);
    const exam = (Array.isArray(inp.exam) ? inp.exam : []).filter((q) => q && q.id && Array.isArray(q.options));
    const open = new Set(inp.openGotchas || []);
    const failed = new Set(inp.failedNow || []);
    const seen = new Set(inp.seen || []);
    const qHist = inp.qHist || {};
    const M = COLD.CARD_MINUTES;
    const out = [], have = new Set();
    const push = (c) => { if (!c || have.has(c.ref)) return false; have.add(c.ref); out.push(c); return true; };
    const qCard = (q, twin) => ({ type: 'question', ref: (twin ? 'twin:' : 'predict:') + q.id, gk: pid + ':' + q.id, minutes: M.question });
    const bugCard = () => (part.bug ? { type: 'bug', ref: 'bug', gk: pid + ':' + part.bug.id, minutes: M.bug } : null);
    const wordsCard = () => (part.sum ? { type: 'words', ref: 'words', minutes: M.words } : null);
    const examCard = (q) => ({ type: 'question', ref: 'exam:' + q.id, gk: 'exam:' + q.id, minutes: M.question });
    const exCard = (i) => { const level = exs[i].level || 'medium'; return { type: 'exercise', ref: exRef(i), level, minutes: M[level] || M.medium }; };
    // The next exercise at the wanted level (an unseen one first); a later level only when the wanted one is missing.
    const pickEx = (order) => {
      for (const lv of order) {
        const at = [];
        exs.forEach((x, i) => { if ((x.level || 'medium') === lv && !have.has(exRef(i))) at.push(i); });
        if (at.length) return at.find((i) => !seen.has(exRef(i))) ?? at[0];
      }
      return -1;
    };
    const addEx = (order) => { const i = pickEx(order); return i < 0 ? false : push(exCard(i)); };

    if (stage === 0) {
      push({ type: 'look', ref: 'look', minutes: M.look });
      for (const q of predict) if (q.twin) push(qCard(q, true));
      for (const q of predict) push(qCard(q, false));
      push(bugCard());
      addEx(COLD.LEVELS[0]);
      push(wordsCard());
      return out;
    }

    // 1) mistakes first: every open gotcha of this part (its twin when it has one), then a failed bug or exercise
    const mistakes = [];
    for (const q of predict) if (open.has(pid + ':' + q.id)) mistakes.push(qCard(q, pickVariant(q, qHist[pid + ':' + q.id]).ref === 'twin'));
    if (part.bug && open.has(pid + ':' + part.bug.id)) mistakes.push(bugCard());
    if (failed.has('bug') && part.bug) mistakes.push(bugCard());
    exs.forEach((x, i) => { if (failed.has(exRef(i))) mistakes.push(exCard(i)); });
    for (const q of exam) if (open.has('exam:' + q.id)) mistakes.push(examCard(q)); // a missed chapter-exam question comes back in this chapter's reviews
    for (const m of mistakes.slice(0, COLD.MISTAKE_CAP)) push(m);

    // 2) new cards: the stage's own kind first (bug / exercise / words), then questions
    const target = COLD.NEW_PER_STAGE[stage];
    let fresh = 0;
    const add = (c) => { if (fresh < target && push(c)) fresh++; };
    const order = COLD.LEVELS[stage];
    if (COLD.BUG_STAGES.includes(stage) && !seen.has('bug')) add(bugCard()); // a bug card already shown is not shown again (a missed one comes back as a mistake above)
    if (fresh < target) { const i = pickEx(order); if (i >= 0) add(exCard(i)); }
    if (inp.practical && fresh < target) { const i = pickEx(stage <= 2 ? ['medium', 'hard', 'easy'] : ['hard', 'medium', 'easy']); if (i >= 0) add(exCard(i)); }
    if (COLD.WORDS_STAGES.includes(stage)) add(wordsCard());
    const pool = [];
    // one variant per question (never the card and its twin in the same review); the one not asked last time, unless it was missed
    for (const q of predict) pool.push(qCard(q, pickVariant(q, qHist[pid + ':' + q.id]).ref === 'twin'));
    for (const q of exam) pool.push(examCard(q));
    for (const c of pool.filter((x) => !seen.has(x.ref))) add(c);
    for (const c of pool.filter((x) => seen.has(x.ref))) add(c);
    return out;
  }

  // ---- 11.5 D27 planner policy p2 -----------------------------------------------------------------------------------
  // reviews: [{id, stage, due, minutes}]; newItems: [{id, kind, minutes}] in book order; runs: [{day, kind, completed}];
  // events: [{day, passed}]. Returns {items, stats}; every number in stats is logged later (11.5.3).
  function plannerList(input) {
    const P = Object.assign({}, PLANNER_POLICY, (input && input.policy) || {});
    const today = input.today;
    const M = Math.max(0, Math.round(Number(input.minutes) || 0));
    const ordered0 = (input.reviews || []).map((r) => ({ ...r, minutes: Number(r.minutes) || 0, daysLate: Math.max(0, diffDays(today, r.due)) }));
    const newItems = (input.newItems || []).map((n) => ({ ...n, minutes: Number(n.minutes) || 0 }));

    const events = (input.events || []).filter((e) => e && e.day && diffDays(today, e.day) >= 0 && diffDays(today, e.day) < P.BRAKE_WINDOW);
    const passed = events.filter((e) => e.passed).length;
    const rate = events.length ? passed / events.length : 1;
    const brake = events.length >= P.BRAKE_MIN_REVIEWS && rate < P.BRAKE_RATE; // weak reviews: a smaller new share, never zero
    const share = brake ? P.NEW_SHARE_MIN + (P.NEW_SHARE - P.NEW_SHARE_MIN) * Math.max(0, rate - P.RATE_MIN) / (P.BRAKE_RATE - P.RATE_MIN) : P.NEW_SHARE;
    const gap = brake ? P.FORWARD_GAP + 1 : P.FORWARD_GAP;
    const forward = !(input.runs || []).some((r) => r && r.completed && ['part', 'exam', 'project'].includes(r.kind) && diffDays(today, r.day) >= 0 && diffDays(today, r.day) < gap);

    const byDue = (a, b) => String(a.due).localeCompare(String(b.due)) || Number(b.stage) - Number(a.stage) || String(a.id).localeCompare(String(b.id));
    const latePile = ordered0.some((r) => r.daysLate >= 1);
    const ordered = latePile
      ? [...ordered0.filter((r) => Number(r.stage) <= 1).sort(byDue), ...ordered0.filter((r) => Number(r.stage) >= 2).sort(byDue)]
      : ordered0.slice().sort(byDue);

    const normal = M >= P.SMALL_DAY;
    const N = normal ? Math.round(share * M) : 0;
    const R = M - N;
    const stats = { policy: P.version, R, N, share: Math.round(share * 100), pass_rate: events.length ? Math.floor((100 * passed) / events.length) : null, forward, brake, latePile, review_min_due: ordered0.reduce((n, r) => n + r.minutes, 0), late_count: ordered0.filter((r) => r.daysLate >= 1).length };
    if (!(M > 0)) return { items: [], stats: { ...stats, new_min_planned: 0, reviews_planned: 0 } };
    const items = [];
    let used = 0, ri = 0;

    function addReviews(limit, onlyYoung, skip) {
      while (ri < ordered.length) {
        const r = ordered[ri];
        if (skip && skip.includes(r)) { ri++; continue; }
        if (onlyYoung && Number(r.stage) > 1) { ri++; continue; }
        if (used + r.minutes > limit) {
          if (!items.length) { used += r.minutes; items.push(r); ri++; } // 5a: one review always fits
          break;
        }
        used += r.minutes; items.push(r); ri++;
      }
    }
    // nothing due: new work fills the day (E4 6.2 rule 4 for the first item)
    if (!ordered.length) {
      for (const n of newItems) {
        if (items.length && used + n.minutes > M) break;
        items.push(n); used += n.minutes;
      }
      stats.new_min_planned = items.reduce((n, it) => n + (it.kind && it.kind !== 'review' ? it.minutes : 0), 0);
      stats.reviews_planned = 0;
      return { items, stats };
    }
    // step 6: the new item first, whole, then reviews fill M - its time (exam/project: only Day 1 and Day 3)
    function step6(n0) {
      items.length = 0; used = 0; ri = 0;
      const exam = n0.kind === 'exam' || n0.kind === 'project';
      // an exam/project is advised after its own chapter's due reviews (the chapter page says so), so those go first
      const own = exam && n0.topic != null ? ordered.filter((r) => r.topic === n0.topic) : [];
      for (const r of own) { items.push(r); used += r.minutes; }
      items.push(n0); used += n0.minutes;
      const room = M - used;
      if (room > 0) addReviews(room, exam, own);
      else {
        const r = ordered.find((x) => Number(x.stage) <= 1 && !own.includes(x));
        if (r) { items.push(r); used += r.minutes; }
      }
      fillLeft();
      return finish();
    }
    // time left (owner, 2026-12-22): first every other due review that fits, then new parts, on every day; an exam/project is never
    // pulled in here, it is skipped so it does not block the parts behind it
    function fillLeft() {
      for (const r of ordered) if (!items.includes(r) && used + r.minutes <= M) { items.push(r); used += r.minutes; }
      for (const nx of newItems) {
        if (nx.kind === 'exam' || nx.kind === 'project' || items.some((it) => it.id === nx.id)) continue;
        if (used + nx.minutes > M + P.SLACK) break;
        items.push(nx); used += nx.minutes;
      }
    }
    function finish() {
      stats.new_min_planned = items.reduce((n, it) => n + (it.kind && it.kind !== 'review' ? it.minutes : 0), 0);
      stats.reviews_planned = items.filter((it) => it.kind === 'review' || it.stage != null).length;
      return { items, stats };
    }

    if (!normal) {
      if (forward && newItems.length) return step6(newItems[0]);
      addReviews(M);
      return finish();
    }
    // step 5: the next new item is guaranteed when it fits in the day; one longer than the whole day waits for a forward day
    const isNew = (it) => it.kind && it.kind !== 'review';
    const n0 = newItems[0];
    if (n0 && (n0.minutes <= M + P.SLACK || forward)) {
      // an exam/project keeps its own order; a part too big for its share comes first on a forward day
      if (n0.kind === 'exam' || n0.kind === 'project') return step6(n0);
      if (forward && n0.minutes > N + P.SLACK) return step6(n0);
      // the new block: that part, then more parts while they fit in the new share. Reviews get the rest of the day.
      const block = [n0];
      let nleft = N - n0.minutes;
      for (let ni = 1; ni < newItems.length; ni++) {
        const nx = newItems[ni];
        if (nx.kind === 'exam' || nx.kind === 'project' || nx.minutes > nleft + P.SLACK) break;
        block.push(nx); nleft -= nx.minutes;
      }
      addReviews(M - block.reduce((n, it) => n + it.minutes, 0));
      for (const it of block) { items.push(it); used += it.minutes; }
    }
    addReviews(M); // step 5c: minutes the new side did not use go back to reviews
    if (items.some(isNew)) fillLeft(); // and minutes the reviews did not use go to new parts
    return finish();
  }

  return {
    INTERVALS, STAGE_NAME, BANDS, BAND_LABEL, ROLES, GROUPS, PLANNER_POLICY, STATUS, ALLOWED_TIERS, TIER_RANK,
    addDays, diffDays, levelsFromFacts, groupFromLevels, groupFromFacts, scorePlacement, placementMove,
    buildPlan, tierFor, firstSchedule, nextReview, plannerList,
    COLD, coldPassed, coldMinutes, pickColdCards, pickVariant, pickReviewQuestions,
  };
});
