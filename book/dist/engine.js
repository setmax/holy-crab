window.BB_BACKEND = "local";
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

// The API adapter (TECH-SPEC 13.1, P4): one small module between the page and the backend. The page calls domain methods
// (state, send, plannerPlan, run...), never a URL. The backend is chosen at build time: `local` = today's runner routes,
// `public` = TECH-SPEC section 9. Both backends return the same shapes, so the engine has one codebase.
// The public backend never calls a model: agents/explain/grade exist only in `local` (D25, D32).
// Plain browser script, no modules, no npm. The build writes window.BB_BACKEND before this file.
(function () {
  'use strict';
  const BACKEND = (typeof window !== 'undefined' && window.BB_BACKEND) || 'local';
  const chapterId = () => 'rust:ch' + (window.DATA && window.DATA.chapter ? window.DATA.chapter : '?');

  async function request(path, opts) {
    const o = opts || {};
    const r = await fetch(path, {
      method: o.method || 'GET',
      headers: o.body ? { 'Content-Type': 'application/json', 'X-BB': '1' } : undefined,
      body: o.body ? JSON.stringify(o.body) : undefined,
      keepalive: !!o.keepalive,
      cache: o.method && o.method !== 'GET' ? 'no-store' : 'no-store',
    });
    if (!r.ok) {
      let j = {};
      try { j = await r.json(); } catch (e) { /* not JSON */ }
      if (r.status === 401 && !/\/login/.test(location.pathname)) { location.href = '/login'; }
      throw Object.assign(new Error((j.error && j.error.message) || 'HTTP ' + r.status), { status: r.status, body: j });
    }
    return r.json();
  }

  // One v7-shaped id: time-ordered, so the server's ordering and idempotency rows stay sane.
  function uuidv7() {
    const hex = Date.now().toString(16).padStart(12, '0').slice(-12);
    const rnd = (n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-7' + rnd(3) + '-8' + rnd(3) + '-' + rnd(12);
  }

  const LOCAL = {
    backend: 'local',
    state(topic) { return request('/api/learn/state?topic=' + encodeURIComponent(topic)); },
    send(type, body) {
      const path = { progress: '/api/learn/progress', note: '/api/learn/note', review: '/api/learn/review' }[type];
      if (!path) throw new Error('local: unknown item type ' + type);
      return request(path, { method: 'POST', body });
    },
    catalog() { return request('/learn-assets/catalog.json'); },
    group() { return request('/api/learn/group'); },
    setGroup(group) { return request('/api/learn/group', { method: 'POST', body: { group } }); },
    plannerState() { return request('/api/learn/planner/state'); },
    plannerMode(mode) { return request('/api/learn/planner/mode', { method: 'POST', body: { mode } }); },
    plannerPlan(minutes) { return request('/api/learn/planner/plan', { method: 'POST', body: { minutes } }); },
    plannerItem(id, action) { return request('/api/learn/planner/item', { method: 'POST', body: { id, action } }); },
    plannerContinue() { return request('/api/learn/planner/continue', { method: 'POST', body: {} }); },
    plannerRun(row, beacon) {
      const body = JSON.stringify(row);
      if (beacon && navigator.sendBeacon) {
        try { navigator.sendBeacon('/api/learn/planner/run', new Blob([body], { type: 'application/json' })); return Promise.resolve(); } catch (e) { /* fall back */ }
      }
      return request('/api/learn/planner/run', { method: 'POST', body: row, keepalive: true });
    },
    run(body) { return request('/api/learn/run', { method: 'POST', body }); },
    agents() { return request('/api/learn/agents'); },
    explain(body) { return request('/api/learn/explain', { method: 'POST', body }); },
    // the page's own saved state, copied to the runner so the automatic backup can include it
    pageState(key, state) { return request('/api/learn/page-state', { method: 'POST', body: { key, state }, keepalive: true }); },
  };

  // public (section 9): writes are one /sync item; the server owns dates and stages.
  let CAT = null;
  const chapterNum = () => (window.DATA && window.DATA.chapter);
  async function catalogPublic() { if (!CAT) CAT = await request('/catalog'); return CAT; }
  function catalogChapter(cat) { return ((cat && cat.chapters) || []).find((c) => Number(c.number) === Number(chapterNum())); }
  function catalogPart(cat, id) { const ch = catalogChapter(cat); return ch && (ch.parts || []).find((p) => String(p.id).split(':').pop() === id); }
  const localPart = (id) => String(id || '').split(':').pop();

  async function stepIdFor(partId, key) {
    const m = /^(p\d+)-(hook|worked|rules)$/.exec(String(key || ''));
    if (!m) return null;
    const part = catalogPart(await catalogPublic(), partId);
    const step = part && (part.steps || []).find((x) => x.kind === m[2]);
    return step ? step.id : null;
  }
  async function answerItem(body) {
    const m = /^(p\d+):(.+)$/.exec(String(body.key || ''));
    if (!m) return null;
    const rest = /^ex:(\d+)$/.exec(m[2]) ? 'ex' + (Number(/^ex:(\d+)$/.exec(m[2])[1]) + 1) : m[2];
    const cid = chapterId();
    return { id: uuidv7(), type: 'answer', at: new Date().toISOString(), data: {
      question_id: cid + ':' + m[1] + ':' + rest, context: body.context || 'lesson', picked: String(body.picked == null ? '' : body.picked).slice(0, 2000),
      correct: body.correct ? 1 : 0, attempt_no: Number(body.attempt_no) || 1, seconds: body.seconds == null ? null : Number(body.seconds),
      band: body.band == null ? null : Number(body.band) } };
  }
  function noteItem(body) {
    return { id: uuidv7(), type: 'note', at: new Date().toISOString(), data: {
      kind: body.kind || (body.gotcha ? 'gotcha' : 'words'), key: chapterId() + ':' + body.key,
      body: String(body.text == null ? '' : body.text), context: body.context || '' } };
  }
  function reviewItem(body) {
    return { id: uuidv7(), type: 'review', at: new Date().toISOString(), data: {
      part_id: chapterId() + ':' + body.key, stage_before: body.stage_before, right: body.right, total: body.total,
      band: body.band == null ? null : Number(body.band), run_id: body.run_id, mode: body.mode } };
  }
  function partDoneItem(body) {
    return { id: uuidv7(), type: 'part_done', at: new Date().toISOString(), data: { part_id: chapterId() + ':' + body.key } };
  }

  const PUBLIC = {
    backend: 'public',
    async state() {
      const [j, cat] = await Promise.all([request('/api/v1/chapters/' + chapterId() + '/state'), catalogPublic().catch(() => null)]);
      return normalizeState(j, cat);
    },
    async send(type, body) {
      let item = null;
      if (type === 'progress') {
        const partId = String(body.key || '').split('-')[0];
        const stepId = await stepIdFor(partId, body.key);
        if (stepId) item = { id: uuidv7(), type: 'step', at: new Date().toISOString(), data: { step_id: stepId, checked: body.checked !== false } };
      } else if (type === 'answer') item = await answerItem(body);
      else if (type === 'note') item = noteItem(body);
      else if (type === 'review') { if (body.stage_before == null || body.total == null) return { ok: true }; item = reviewItem(body); }
      else if (type === 'part_done') item = partDoneItem(body);
      if (!item) return { ok: true }; // a page step with no server row (rules/card marks) is kept in the browser only
      const j = await request('/api/v1/sync', { method: 'POST', body: { items: [item] } });
      const res = (j && j.results && j.results[0]) || { status: 'ok' };
      if (res.status === 'conflict' || res.status === 'rejected') throw Object.assign(new Error(res.error || res.status), { status: 409, body: j });
      return j;
    },
    catalog() { return request('/catalog'); },
    group() { return Promise.resolve({ group: null }); },
    setGroup() { return Promise.reject(new Error('the public build sets the group on the server')); },
    plannerState() { return request('/api/v1/planner/state'); },
    plannerMode(mode) { return request('/api/v1/planner/mode', { method: 'POST', body: { mode } }); },
    plannerPlan(minutes) { return request('/api/v1/planner/plan', { method: 'POST', body: { minutes } }); },
    plannerItem(id, action) { return request('/api/v1/planner/item', { method: 'POST', body: { id, action } }); },
    plannerContinue() { return request('/api/v1/planner/continue', { method: 'POST', body: {} }); },
    plannerRun(row) { return request('/api/v1/planner/run', { method: 'POST', body: row, keepalive: true }); },
    run(body) { return request('/api/v1/code/run', { method: 'POST', body }); },
    agents() { return Promise.resolve({ list: [] }); },
    explain() { return Promise.reject(Object.assign(new Error('the public build has no model help'), { status: 403 })); },
    pageState() { return Promise.resolve(); }, // public: the server already holds everything
    get hidden() { return true; },
  };

  // The server's state shape (9.4) -> the shape the page already uses in local mode. Catalog names let a step id and an
  // answered question become the page's own step keys.
  const TIER_TABLE = {
    1: { exercise: ['basic', 'standard'], review: ['basic', 'standard'] },
    2: { exercise: ['basic', 'standard'], review: ['standard'] },
    3: { exercise: ['standard', 'stretch'], review: ['standard', 'stretch'] },
    4: { exercise: ['stretch', 'standard'], review: ['stretch', 'standard'] },
  };
  const TIER_RANK = { basic: 0, standard: 1, stretch: 2 };
  const TIER_DOWN = { basic: 'basic', standard: 'basic', stretch: 'standard' };
  // 11.4, the same table and fallback the page uses: the state's group and the chapter's tier shift decide the cards.
  function allowedTiers(group, kind, shift) {
    const base = ((TIER_TABLE[Number(group)] || TIER_TABLE[1])[kind === 'exercise' ? 'exercise' : 'review']).slice();
    if (!(Number(shift) < 0)) return base;
    const down = [...new Set(base.map((t) => TIER_DOWN[t]))].filter((t) => base.includes(t));
    return down.length ? down : base;
  }
  function shownQuestions(list, group, kind, shift) {
    const qs = (list || []).filter((q) => q && q.id);
    if (!qs.length) return [];
    const allow = allowedTiers(group, kind, shift);
    const vis = qs.filter((q) => !q.tier || allow.includes(q.tier));
    if (vis.length) return vis;
    const tiers = qs.map((q) => q.tier).filter(Boolean);
    let best = null, bestD = Infinity;
    for (const t of tiers) for (const a of allow) {
      const d = Math.abs(TIER_RANK[t] - TIER_RANK[a]);
      if (d < bestD || (d === bestD && TIER_RANK[t] < TIER_RANK[best])) { best = t; bestD = d; }
    }
    const near = qs.filter((q) => q.tier === best);
    return near.length ? near : qs.slice(0, 1);
  }
  function normalizeState(j, cat) {
    const s = j || {};
    const done = {};
    const ch = cat ? catalogChapter(cat) : null;
    for (const stepId of s.steps_done || []) {
      const id = String(stepId);
      if (!ch) continue;
      for (const p of ch.parts || []) {
        const st = (p.steps || []).find((x) => x.id === id);
        if (st) done[localPart(p.id) + ':' + st.kind] = 1;
      }
    }
    const answers = s.answers || {};
    if (ch) for (const p of ch.parts || []) {
      const key = localPart(p.id), qs = p.questions || [];
      const answered = (q) => Object.prototype.hasOwnProperty.call(answers, q.id);
      const group = Number(s.group_no) || 1, shift = Number(s.tier_shift) || 0;
      const quiz = qs.filter((q) => q.kind === 'quiz'), ex = qs.filter((q) => q.kind === 'exercise'), words = qs.find((q) => q.kind === 'words');
      const predictQs = shownQuestions(quiz.filter((q) => !/:b\d+$/.test(q.id)), group, 'review', shift);
      const bugQ = quiz.find((q) => /:b\d+$/.test(q.id));
      const exShown = shownQuestions(ex, group, 'exercise', shift);
      if (predictQs.length && predictQs.every(answered)) done[key + ':predict'] = 1;
      if (bugQ && shownQuestions([bugQ], group, 'review', shift).length && answered(bugQ)) done[key + ':bug'] = 1;
      if (exShown.length && exShown.some((q) => answers[q.id] && (answers[q.id].first_try === 1 || answers[q.id].now === 1))) done[key + ':build'] = 1;
      if (words && answered(words)) done[key + ':words'] = 1;
    }
    const review = {};
    for (const r of s.reviews || []) review[localPart(r.part_id)] = { stage: Number(r.stage), due: r.due || '', anchor: r.anchor || '', last: r.last || '', chain: r.chain || 'full' };
    const notes = {};
    for (const n of s.notes || []) notes[strip(n.key)] = { text: n.body || '', gotcha: n.kind === 'gotcha', kind: n.kind || 'words' };
    const plan = {}, planReason = {};
    for (const p of s.plan || []) { plan[localPart(p.part_id)] = p.status; planReason[localPart(p.part_id)] = p.reason || ''; }
    return { done, review, notes, plan, planReason, tier_shift: Number(s.tier_shift) || 0, group_no: s.group_no == null ? null : Number(s.group_no) };
  }
  const strip = (k) => String(k || '').replace(/^rust:ch\d+:/, '');

  const api = BACKEND === 'public' ? PUBLIC : LOCAL;
  api.isLocal = api.backend === 'local';
  api.uuidv7 = uuidv7;
  window.BB = api;
})();

// One copy of the live-step checks, used by the ch12/ch21 builds and by the page engine.
// The build requires this file (module.exports); the page gets it as the first part of dist/engine.js (window globals).
// Whole-line checks: `lines` (stdout) and `errLines` (stderr) = lines that must appear as WHOLE lines, in this order (blank lines ignored).
// `only` / `errOnly` = nothing else may be printed there. `stderrEmpty` = stderr must be empty. The message names the exact line.
(function (root) {
  'use strict';
  function lineJudge(want, text, only, name) {
    const got = (text || '').split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim() !== '');
    const n = want.length, k = got.length;
    // best alignment of the expected lines with the printed lines (longest common subsequence): one missing line does not spoil the rest
    const L = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = k - 1; j >= 0; j--) L[i][j] = want[i] === got[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const missing = [], extra = [];
    let i = 0, j = 0;
    while (i < n && j < k) { if (want[i] === got[j]) { i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) missing.push(want[i++]); else extra.push(got[j++]); }
    while (i < n) missing.push(want[i++]);
    while (j < k) extra.push(got[j++]);
    const m = [], used = new Set();
    for (const w of missing) {
      const near = extra.find((e) => e.includes(w) || w.includes(e) || e.slice(0, 8) === w.slice(0, 8));
      if (near !== undefined && used.has(near)) continue; // the same printed line was already named above
      if (near !== undefined) used.add(near);
      m.push(`${name} should have the line “${w}”` + (near !== undefined ? `, but you printed “${near}”` : ''));
    }
    if (only) for (const e of extra) if (!used.has(e)) m.push(`${name} has an extra line: “${e}”. This step asks for no other output there`);
    return m.length > 4 ? [...m.slice(0, 4), `…and ${m.length - 4} more line problems in ${name.toLowerCase()}`] : m;
  }
  function judgeRun(ex, r) {
    const m = [], out = r.stdout || '', err = r.stderr || '';
    if (ex.lines) m.push(...lineJudge(ex.lines, out, ex.only, 'The output (stdout)'));
    if (ex.errLines) m.push(...lineJudge(ex.errLines, err, ex.errOnly, 'The error output (stderr)'));
    if (ex.either) m.push(...lineJudge(ex.either, out + '\n' + err, ex.only, 'The output (stdout and stderr together)'));
    if (ex.stderrEmpty && err.trim() !== '') m.push('stderr should be empty, but it has “' + err.trim().split('\n')[0] + '”');
    for (const w of ex.stdout || []) if (!out.includes(w)) m.push('The output should contain “' + w + '”');
    for (const w of ex.notStdout || []) if (out.includes(w)) m.push('The output should not contain “' + w + '”');
    for (const w of ex.stdoutMatch || []) if (!new RegExp(w).test(out)) m.push('The output should match /' + w + '/');
    if (ex.stdoutEmpty && out.trim() !== '') m.push('The output (stdout) should be empty');
    for (const w of ex.stderr || []) if (!err.includes(w)) m.push('The error output (stderr) should contain “' + w + '”');
    for (const w of ex.notStderr || []) if (err.includes(w)) m.push('The error output (stderr) should not contain “' + w + '”');
    if (ex.code !== undefined && r.code !== ex.code) m.push('The exit code should be ' + ex.code + ', it is ' + (r.timedOut ? 'a timeout' : r.code));
    return m;
  }
  function sourceFails(source, code) {
    return (source || []).filter((q) => code.split(q.has).length - 1 < (q.min || 1)).map((q) => 'Your code should contain “' + q.has + '”' + (q.min > 1 ? ' ' + q.min + ' times' : ''));
  }
  // One live step as a whole: the source checks plus every run. `opts.prefix` names the run in build logs.
  function judgeLive(step, code, res, opts) {
    const m = sourceFails(step.source, code);
    if (res.compileError) return m.concat(['does not compile: ' + res.compileError.split('\n')[0]]);
    (step.runs || []).forEach((r, i) => { for (const x of judgeRun(r.expect, (res.runs || [])[i] || {})) m.push((opts && opts.prefix ? 'run ' + (i + 1) + ': ' : '') + x); });
    return m;
  }
  const api = { lineJudge, judgeRun, sourceFails, judgeLive };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.lineJudge = lineJudge; root.judgeRun = judgeRun; root.sourceFails = sourceFails; root.judgeLive = judgeLive; }
})(typeof globalThis !== 'undefined' ? globalThis : this);

// ---- page engine ----
// Page engine for every chapter (P0 split, 2026-11-29).
// The exercise difficulty rule (easy = one line, medium = ~3-6 lines, hard = 6+ and real thinking) is in book/README.md.
(function () {
'use strict';
const root = document.getElementById('main');
// P5d: the public chapter page gets the same top bar and rail as the app; the local runner keeps its own shell.
const PUBLIC = (typeof window !== 'undefined' && window.BB_BACKEND === 'public');
document.documentElement.dataset.backend = PUBLIC ? 'public' : 'local';
if (typeof DATA === 'undefined' || DATA.schema !== 1) { root.innerHTML = '<div class="card"><h2>Reload the page</h2><p>The chapter file and the engine do not match. Reload the page. If it stays, rebuild the chapter (<code>node build.js --html</code>).</p></div>'; return; }
// P3: the shell carries a reading version for search engines and a no-JS reader; the engine replaces it now.
{ const reading = document.getElementById('reading'); if (reading) reading.remove(); }

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// tiny markdown: `code`, **bold**, [[green mark]], [[b:blue mark]], blank line = new paragraph. A mark may hold `code`.
// Inside `code` a mark is drawn only around a name, as in `s.[[push_str]](x)`, so a Rust array like [[1, 2]] stays as written.
const CODE_MARK = /\[\[(b:)?([A-Za-z_][^\[\],]*)\]\]/g;
// code spans are set aside while the rest is read (a mark or bold around `code` must see both its ends), then put back
const codeAside = (t, prose, code) => { const held = []; const rest = String(t).replace(/`[^`]+`/g, (c) => '\u0000' + (held.push(code(c)) - 1) + '\u0000'); return prose(rest).replace(/\u0000(\d+)\u0000/g, (m, i) => held[i]); };
const mdInline = (t) => codeAside(esc(t),
  (s) => s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/&lt;&lt;(.+?)&gt;&gt;/g, '<mark class="pr">$1</mark>').replace(/\[\[b:([^\]]+)\]\]/g, '<mark class="b">$1</mark>').replace(/\[\[([^\]]+)\]\]/g, '<mark class="g">$1</mark>'),
  (c) => '<code>' + c.slice(1, -1).replace(CODE_MARK, (m, b, x) => '<mark class="' + (b ? 'b' : 'g') + '">' + x + '</mark>') + '</code>');
const md = (s) => String(s || '').split(/\n\n+/).map((p) => '<p>' + mdInline(p).replace(/\n/g, '<br>') + '</p>').join('');
function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
const KEY = 'course-ch' + DATA.chapter + '-v1';
let S = { picks: {}, code: {}, tries: {}, done: {}, words: {}, guess: {}, view: 'p1' };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* storage may be blocked */ }
// The number of an exercise or project step in its saved keys (p1:ex:<n>): its permanent slot, not its place in the list (engine/progress-keys.js).
const slotOf = (x, i) => (x && x.slot != null ? x.slot : i);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } pushState(); };
// Local build only: copy the saved page state to the runner (a few seconds after the last change), so the automatic backup has it.
let pushTimer = 0;
const pushState = () => { if (!BB.isLocal || !ONLINE) return; clearTimeout(pushTimer); pushTimer = setTimeout(() => { try { BB.pageState(KEY, S).catch(() => {}); } catch (e) { /* ignore */ } }, 3000); };
const pre = (code, cls) => el('pre', { class: cls || null }, el('code', { text: String(code).replace(/\n$/, '') }));
const outBlock = (text, ok) => pre(text && text.trim() ? text : '(no output)', 'out ' + (ok ? 'ok' : 'err'));

// seeded shuffle so a saved pick still matches the same order on the next visit
function perm(n, seed) {
  let h = 2166136261; for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) + i; h ^= h >>> 13; const j = Math.abs(h) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

['queue', 'rv', 'gotchas', 'why', 'grades', 'bands', 'stuck', 'noteText', 'overrides', 'plan', 'skimPassed', 'ansCount', 'opened', 'planReason', 'coldSeen', 'qSeen'].forEach((k) => { S[k] = S[k] || {}; });
S.cold = Array.isArray(S.cold) ? S.cold : []; // parts made by "Reviews only" without reading (server list); they get bigger reviews
S.tierShift = Number(S.tierShift) || 0;
S.groupNo = Number(S.groupNo) || 0;

// ---- ch10: one-time move of progress from the old mastery page (only when DATA.chapter === 10; inert everywhere else).
// Two sources, both additive (a tick is added, never removed, nothing is overwritten):
//   A. the browser: key ch10-mastery-v1 (read once, never changed or deleted): ticks, picks, why-boxes, exercise code, own-words text + grade, review, unsent queue (notes, reviews)
//   B. the vault, on every load, through /api/learn/state: ticks and the own-words note (key pN-sum-note)
// Old key -> new step: pN-pre + pN-learn -> predict; pN-learn -> rules; pN-bug -> bug; pN-ex -> build + ex:0; pN-sum -> words; exam -> exam.
// Dropped: m*-lab, rl-*, m*-b*, m*-s*, m*-senior*, m*-g* (drills), exam best score.
// MERGED parts (p1+p2 -> p1, p3+p4 -> p3, p14+p15 -> p14; part `from` lists the old ids): a step counts only if BOTH old halves had it.
// The review schedule keeps the earlier due date once; Gotchas keys follow the old names through gid().
const OLD_KEY = 'ch10-mastery-v1';
const ch10Halves = (p) => p.from || [p.id];
function ch10MapDone(d) {
  const has = (k) => !!d[k];
  for (const p of DATA.parts) {
    const id = p.id, hs = ch10Halves(p), all = (f) => hs.every(f);
    if (all((h) => has(h + '-pre') && has(h + '-learn'))) S.done[id + ':predict'] = 1;
    if (all((h) => has(h + '-learn'))) S.done[id + ':rules'] = 1;
    if (all((h) => has(h + '-bug'))) S.done[id + ':bug'] = 1;
    p.ex.forEach((x, i) => { if ((x.keys || []).some(has)) S.done[id + ':ex:' + slotOf(x, i)] = 1; });
    if (p.ex.length && p.ex.every((x, i) => S.done[id + ':ex:' + slotOf(x, i)]) && all((h) => ((p.exKeys || {})[h] || []).some(has))) S.done[id + ':build'] = 1;
    if (all((h) => has(h + '-sum'))) S.done[id + ':words'] = 1;
  }
  if (has('exam') && DATA.exam) S.done.exam = 1;
}
function ch10FromVault(j) {
  ch10MapDone(j.done || {});
  const notes = j.notes || {};
  for (const p of DATA.parts) {
    const key = p.id + ':words';
    if (S.words[key] || S.queue['note:' + p.id + '-words']) continue;
    const texts = ch10Halves(p).map((h) => (notes[h + '-sum-note'] || {}).text).filter(Boolean);
    if (texts.length) S.words[key] = texts.join('\n\n');
  }
}
// rv = { partId: {stage, due, anchor} } as the old page or the vault had it. Merged parts: both halves had a schedule -> the earlier due date, once (S.rvMerged);
// the half keys are dropped; a merged part whose steps are not all done has no schedule yet.
function ch10MergeRv(rv) {
  for (const p of DATA.parts) {
    if (!p.from) continue;
    const rs = p.from.map((h) => rv[h]), all = stepsOf(p).every(([s]) => isDone(p.id, s));
    if (!S.rvMerged && rs.every(Boolean)) {
      const k = (r) => r.due || '9999-12-31';
      const r = Object.assign({}, rs.slice().sort((a, b) => (k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : a.stage - b.stage))[0]);
      rv[p.id] = r;
      enqueue('rv:' + p.id, 'review', { topic: TOPIC, key: p.id, label: 'Part ' + partNo(p) + ': ' + p.title, stage: r.stage, due: r.due, anchor: r.anchor, chain: r.chain || 'full' });
    } else if (!all) delete rv[p.id];
    p.from.forEach((h) => { if (h !== p.id) delete rv[h]; });
  }
  S.rvMerged = 1;
}
function ch10FromOldPage() {
  if (S.mig10 || S.fresh) return; // once; and never after the owner pressed Reset progress on this page
  let o = null;
  try { o = JSON.parse(localStorage.getItem(OLD_KEY)); } catch (e) { /* storage blocked or bad json: nothing to move */ }
  if (!o || typeof o !== 'object') return;
  ch10MapDone(o.cp || {});
  const qz = o.qz || {}, rl = o.rl || {}, dr = o.drills || {};
  for (const p of DATA.parts) {
    const id = p.id;
    p.predict.forEach((q) => {
      const op = q.src || id, oc = q.oid || q.id;
      const rec = qz[op + '-pre-' + oc] || qz[op + '-learn-' + oc], key = id + ':' + q.id;
      if (!rec || !Number.isInteger(rec.pick) || rec.pick < 0 || rec.pick >= q.options.length) return;
      if (S.picks[key] == null) S.picks[key] = rec.pick;
      if (rec.pick === q.answer) S.done[key] = 1;
      if (Array.isArray(rec.why) && rec.why.length && !S.why[key]) S.why[key] = rec.why.filter((r) => r && r.reply).map((r) => ({ ask: r.ask || '', agent: r.agent, model: r.model, good: r.reply.good, mistake: r.reply.mistake, explanation: r.reply.explanation, rule: r.reply.rule, tip: r.reply.tip }));
    });
    const bk = id + ':' + p.bug.id;
    if (((o.cp || {})[(p.bug.src || id) + '-bug']) && S.picks[bk] == null) S.picks[bk] = p.bug.options.findIndex((x) => x.correct);
    p.ex.forEach((x, i) => {
      const st = rl[x.st], key = id + ':ex:' + slotOf(x, i);
      if (st && typeof st.code === 'string' && st.code.trim() && S.code[key] == null) S.code[key] = st.code;
    });
    const sms = ch10Halves(p).map((h) => dr[h + ':sum']).filter(Boolean);
    const texts = sms.filter((sm) => typeof sm.answer === 'string' && sm.answer.trim()).map((sm) => sm.answer);
    if (texts.length && !S.words[id + ':words']) S.words[id + ':words'] = texts.join('\n\n');
    const grades = sms.filter((sm) => sm.result && typeof sm.result === 'object').map((sm) => sm.result);
    if (grades.length && !S.grades[id]) { const r = grades.slice().sort((a, b) => (typeof a.score === 'number' ? a.score : 100) - (typeof b.score === 'number' ? b.score : 100))[0]; S.grades[id] = { score: r.score, verdict: r.verdict, correction: r.correction, analysis: r.analysis, next: r.next, agent: r.agent, model: r.model }; }
  }
  const rvOld = {};
  for (const [id, r] of Object.entries(o.rv || {})) if (r && r.due !== undefined) rvOld[id] = { stage: r.stage, due: r.due, anchor: r.anchor };
  ch10MergeRv(rvOld);
  for (const [id, r] of Object.entries(rvOld)) if (DATA.parts.some((p) => p.id === id) && !S.rv[id]) S.rv[id] = r;
  for (const [id, job] of Object.entries(o.queue || {})) if ((id.indexOf('note:') === 0 || id.indexOf('rv:') === 0) && !S.queue[id] && job && job.path && job.body) S.queue[id] = job; // never sent by the old page
  S.mig10 = { from: OLD_KEY, at: new Date().toISOString(), merged: 1 };
  save();
}


// ---------- vault sync (through the runner). Progress, review schedule and notes go to your notes folder; a queue keeps them when it is down.
const ONLINE = location.protocol === 'http:' || location.protocol === 'https:';
const TOPIC = (() => { try { const q = decodeURIComponent(location.pathname).split('/').filter(Boolean); return q[0] === 'learn' && q.length >= 4 ? q.slice(2, -1).join('/') : ''; } catch (e) { return ''; } })();
const SYNC = ONLINE && (!!TOPIC || (window.BB && !window.BB.isLocal));
let syncing = false, syncErr = '', rerun = false;
// Every backend call goes through window.BB (page/bb-client.js): local = the runner routes, public = TECH-SPEC section 9.
const BB = window.BB;
const RULES = window.BBRules;

// P4: the chapter catalog (roles, skim checks, tiers) + the local preview group. `local` picks a group from ?group=1..4
// (kept in localStorage); `public` gets the plan statuses from the server state instead.
const GROUP = (() => {
  if (!BB.isLocal) return null;
  try {
    const q = new URLSearchParams(location.search).get('group');
    if (q && /^[1-4]$/.test(q)) { localStorage.setItem('bb-group', q); return +q; }
    const s = localStorage.getItem('bb-group');
    return s && /^[1-4]$/.test(s) ? +s : 1;
  } catch (e) { return 1; }
})();
let CAP = null; // the catalog chapter: { parts: { <local id>: {role, kind, skim_check, ...} } }
function catalogPart(p) { return p && CAP && CAP.parts ? CAP.parts[p.id] : null; }
// The plan status of one part: the server plan in public, the catalog roles + group in local.
function planStatus(p) {
  if (!p) return 'include';
  if (S.plan && S.plan[p.id]) return S.plan[p.id];
  const c = catalogPart(p);
  if (!c) return 'include';
  return RULES.buildPlan([{ id: p.id, role: c.role, kind: c.kind || 'part' }], GROUP || 1)[p.id] || 'include';
}
const skimCardId = (p) => { const c = catalogPart(p); return c && c.skim_check ? String(c.skim_check).split(':').pop() : ''; };
const isSkim = (p) => planStatus(p) === 'skim' && !(S.overrides && S.overrides[p.id]);
const isSkipped = (p) => planStatus(p) === 'skip' && !(S.overrides && S.overrides[p.id]);
// 11.4: the group (and a low placement score) decides which card tiers this learner sees. The catalog carries the tiers.
const TIER_DOWN = { basic: 'basic', standard: 'basic', stretch: 'standard' };
const pageGroup = () => (BB.isLocal ? (GROUP || 1) : (S.groupNo || 1));
function allowedCardTiers(kind) {
  const all = RULES.ALLOWED_TIERS[pageGroup()] || RULES.ALLOWED_TIERS[1];
  const base = (all[kind === 'exercise' ? 'exercise' : 'review'] || []).slice();
  if (BB.isLocal || S.tierShift >= 0) return base;
  // one step down, but only to a tier the group allows; if none is left the low score changes nothing (11.4 round 2)
  const down = [...new Set(base.map((t) => TIER_DOWN[t]))].filter((t) => base.includes(t));
  return down.length ? down : base;
}
const cardKind = (q) => (q.kind === 'exercise' ? 'exercise' : q.kind === 'words' ? 'words' : 'review');
const catalogQuestion = (p, id) => ((catalogPart(p) && catalogPart(p).questions) || []).find((q) => String(q.id).split(':').pop() === String(id));
function visibleCardId(p, id) {
  const q = catalogQuestion(p, id);
  if (!q || !q.tier) return true;
  return allowedCardTiers(cardKind(q)).includes(q.tier);
}
// A part always keeps at least one card of a kind (11.4): when the filter hides all of them, the nearest tier is shown.
function pickCards(p, list, kind) {
  if (!list || !list.length) return [];
  const shown = list.filter((x) => visibleCardId(p, x.id));
  if (shown.length) return shown;
  const tiers = list.map((x) => { const q = catalogQuestion(p, x.id); return q && q.tier; }).filter(Boolean);
  const target = RULES.tierFor(pageGroup(), kind, tiers);
  const near = list.filter((x) => { const q = catalogQuestion(p, x.id); return q && q.tier === target; });
  return near.length ? near : list.slice(0, 1);
}
const shownPredicts = (p) => pickCards(p, p.predict || [], 'review');
const exIds = (p) => (p.ex || []).map((x, i) => ({ id: 'ex' + (slotOf(x, i) + 1), x }));
const shownEx = (p) => pickCards(p, exIds(p), 'exercise').map((o) => o.x);
const showsBug = (p) => !!p.bug && (visibleCardId(p, p.bug.id) || !(p.predict || []).length);
// P5d: the chapter page takes the same tint as its Learn card (the nine-tone cycle), from the books data.
async function loadTint() {
  if (!PUBLIC) return;
  try {
    const r = await fetch('/api/v1/books');
    if (!r.ok) return;
    const j = await r.json();
    for (const book of j.books || []) {
      const at = (book.chapters || []).findIndex((c) => Number(c.number) === Number(DATA.chapter));
      if (at === -1) continue;
      const tones = book.tones || [];
      if (!tones.length) return;
      const t = tones[at % tones.length];
      document.documentElement.style.setProperty('--ch-h', String(t.h));
      document.documentElement.style.setProperty('--ch-s', Number(t.s) + '%');
      return;
    }
  } catch (e) { /* keep the default tint */ }
}
async function loadCatalog() {
  try {
    const cat = await BB.catalog();
    const ch = (cat.chapters || []).find((x) => Number(x.number) === Number(DATA.chapter));
    if (!ch) return;
    const parts = {};
    for (const p of ch.parts || []) parts[String(p.id).split(':').pop()] = p;
    CAP = { parts };
    if (BB.isLocal && GROUP) {
      S.plan = RULES.buildPlan((ch.parts || []).map((p) => ({ id: String(p.id).split(':').pop(), role: p.role, kind: p.kind })), GROUP);
      S.groupNo = GROUP;
      save();
      BB.setGroup(GROUP).catch(() => {}); // the local planner uses the same group as the page
    }
    paintNav();
    if (S.view && DATA.parts.some((p) => p.id === S.view)) go(S.view);
  } catch (e) { /* no catalog (an old build): every part is include */ }
}
const TYPE_BY_PATH = { '/api/learn/progress': 'progress', '/api/learn/note': 'note', '/api/learn/review': 'review' };
const jobType = (job) => job.type || TYPE_BY_PATH[job.path] || 'note';
function paintSync() {
  const n = Object.keys(S.queue).length, b = document.getElementById('sync');
  b.textContent = !SYNC ? 'Notes: browser only' : syncErr ? 'Notes: ' + syncErr : n ? 'Notes: ' + n + ' waiting' : '● Notes saved';
}
async function flush() {
  if (!SYNC) return;
  if (syncing) { rerun = true; return; }
  syncing = true; let failed = false;
  try {
    do {
      rerun = false;
      for (const id of Object.keys(S.queue)) {
        const job = S.queue[id];
        if (job.at && Date.now() - job.at > 7 * 24 * 60 * 60 * 1000) { delete S.queue[id]; syncErr = 'some changes from a long offline period could not be saved'; save(); continue; }
        try { await BB.send(jobType(job), job.body); syncErr = ''; if (S.queue[id] === job) delete S.queue[id]; }
        catch (e) { if (e.status && e.status < 500) { syncErr = e.message; delete S.queue[id]; } else { syncErr = ''; failed = true; break; } }
        save();
      }
    } while (rerun && !failed);
  } finally { syncing = false; paintSync(); }
}
function enqueue(id, type, body) { S.queue[id] = { type, body, at: Date.now() }; save(); paintSync(); flush(); }
setInterval(flush, 20000);
window.addEventListener('online', flush);

// ---------- E4: planner return bar + the small item timer. Every part and review run is logged (one planner/run call).
const FROM_PLANNER = (() => { try { return new URLSearchParams(location.search).get('from') === 'planner'; } catch (e) { return false; } })();
const RUN_MODE = FROM_PLANNER ? 'planner' : 'free';
// A dashboard review link opens the chapter at `#review/<part>`; finishing it there goes back to /learn (flow C).
// A review started from the chapter's own Review tab has no part hash and stays on the chapter's review list.
const HASH_REVIEW_START = (() => { try { const h = location.hash.slice(1).split('/'); return h[0] === 'review' && !!h[1]; } catch (e) { return false; } })();
const RETURN_TO_LEARN = !FROM_PLANNER && HASH_REVIEW_START;
let itemTimer = null, plannerState = null, plannerReviewPid = '', returning = false;
function startItemTimer(kind, partId, stage) {
  if (!SYNC) return;
  const key = kind + '|' + partId + '|' + (kind === 'review' ? stage : '');
  if (itemTimer && itemTimer.key === key) return;
  stopItemTimer(false);
  const at = new Date();
  itemTimer = { key, kind, partId, stage: kind === 'review' ? Number(stage) : null, mode: RUN_MODE, startedAt: at.toISOString(), lastTick: at.getTime(), lastActive: at.getTime(), activeMs: 0, sent: false };
  itemTimer.interval = setInterval(() => {
    if (!itemTimer || itemTimer.sent) return;
    const now = Date.now(), delta = Math.max(0, now - itemTimer.lastTick);
    itemTimer.lastTick = now;
    if (!document.hidden && now - itemTimer.lastActive < 180000) itemTimer.activeMs += delta; // 3 minutes with no key, click or scroll = idle
  }, 1000);
}
function markActive() { if (itemTimer && !itemTimer.sent) itemTimer.lastActive = Date.now(); }
for (const ev of ['keydown', 'pointerdown', 'click', 'scroll']) document.addEventListener(ev, markActive, { passive: true });
document.addEventListener('visibilitychange', () => { if (itemTimer && !itemTimer.sent) itemTimer.lastActive = Date.now(); });
function sendPlannerRun(row, beacon) {
  const once = () => BB.plannerRun(row, false);
  if (beacon) return BB.plannerRun(row, true).catch(() => once()).catch(() => { /* never block the page (spec 8.3) */ });
  return once().catch(() => once()).catch(() => { /* never block the page (spec 8.3) */ });
}
function stopItemTimer(completed, beacon) {
  if (!itemTimer) return Promise.resolve();
  const t = itemTimer;
  itemTimer = null;
  clearInterval(t.interval);
  if (t.sent) return Promise.resolve();
  t.sent = true;
  const now = Date.now(), delta = Math.max(0, now - t.lastTick);
  if (!beacon && !document.hidden && now - t.lastActive < 180000) t.activeMs += delta;
  return sendPlannerRun({ kind: t.kind, partId: 'ch' + (DATA.chapter || '?') + ':' + t.partId, stage: t.stage, mode: t.mode, startedAt: t.startedAt, endedAt: new Date().toISOString(), activeSeconds: Math.round(t.activeMs / 1000), completed: !!completed, ...(t.planStatus ? { planStatus: t.planStatus } : {}) }, beacon);
}
function waitForSync(ms) {
  if (!SYNC) return Promise.resolve();
  return new Promise((resolve) => {
    const end = Date.now() + ms;
    (function poll() {
      if (!syncing && !Object.keys(S.queue).length) return resolve();
      if (Date.now() > end) return resolve();
      setTimeout(poll, 60);
    })();
  });
}
// One completed/abandoned item: planner mode returns to /planner (Today on the public copy) after the run and the page sync are saved; free mode stays.
function finishRun(completed) {
  if (!FROM_PLANNER) { stopItemTimer(completed); return; }
  if (returning) return;
  returning = true;
  stopItemTimer(completed).then(() => waitForSync(4000)).then(() => { location.href = '/planner'; });
}
window.addEventListener('pagehide', () => { if (itemTimer) stopItemTimer(false, true); });
function plannerItemForView() {
  const items = (plannerState && plannerState.items) || [];
  if (S.view === 'review') {
    const pid = plannerReviewPid || ((items.find((x) => x.kind === 'review' && x.state === 'open') || {}).partId || '');
    return items.find((x) => x.kind === 'review' && x.partId === pid) || null;
  }
  if (S.view === 'exam') return items.find((x) => x.kind === 'exam') || null;
  return items.find((x) => x.kind === 'part' && x.partId === S.view) || null;
}
function paintPlannerBar() {
  if (!FROM_PLANNER) return;
  const bar = document.getElementById('plannerbar');
  if (!bar) return;
  bar.style.display = '';
  const box = el('div', { class: 'box' });
  const item = plannerItemForView(), items = (plannerState && plannerState.items) || [];
  const at = item ? items.indexOf(item) : -1;
  box.append(el('span', { text: item ? `Planner · item ${at + 1} of ${items.length} · about ${item.minutes} min` : 'Planner' }));
  const back = el('a', { href: '/planner', text: 'Back to planner' });
  back.addEventListener('click', () => { stopItemTimer(false); });
  box.append(back);
  bar.replaceChildren(box);
}
function loadPlannerBar() {
  if (!FROM_PLANNER) return;
  BB.plannerState()
    .then((ps) => { plannerState = ps; paintPlannerBar(); })
    .catch(() => { plannerState = null; paintPlannerBar(); });
}
const localKey = (k) => k.replace(/-/g, ':'); // server key p1-ex-0 <-> local key p1:ex:0
async function pull() {
  if (!SYNC) return;
  try {
    const j = await BB.state(TOPIC);
    if (!j) return;
    // after "Reset progress" the vault log is kept but not read back (S.fresh), or the reset would undo itself
    if (!S.fresh) for (const k of Object.keys(j.done || {})) S.done[localKey(k)] = 1;
    for (const [k, v] of Object.entries(j.notes || {})) { S.noteText[k] = { text: v.text || '', kind: v.kind || (v.gotcha ? 'gotcha' : 'words') }; if (v.gotcha && (/^g-/.test(k) || (DATA.chapter === 10 && /^p\d+-mis-/.test(k)))) S.gotchas[k] = 1; }
    if (Array.isArray(j.cold)) S.cold = j.cold; // the public server sends none: keep what is there
    if (j.plan) S.plan = Object.assign({}, S.plan, j.plan);
    if (j.planReason) S.planReason = Object.assign({}, S.planReason, j.planReason);
    if (j.tier_shift != null) S.tierShift = Number(j.tier_shift) || 0;
    if (j.group_no != null) S.groupNo = Number(j.group_no) || 0;
    for (const [id, rv0] of Object.entries(j.review || {})) if (rv0 && rv0.band != null) S.bands[id] = rv0.band;
    for (const [k, v] of Object.entries(j.notes || {})) { const m = /^(p\d+)-words$/.exec(k); if (m && !S.words[m[1] + ':words'] && !S.queue['note:' + k]) S.words[m[1] + ':words'] = ownAnswer(v.text); }
    if (!S.fresh && DATA.chapter === 10) ch10FromVault(j);
    const rv = S.fresh ? Object.assign({}, S.rv) : Object.assign({}, j.review || {});
    if (!S.fresh && DATA.chapter === 10) ch10MergeRv(rv);
    for (const id of Object.keys(S.queue)) if (id.indexOf('rv:') === 0) { const b = S.queue[id].body; rv[b.key] = { stage: b.stage, due: b.due, anchor: b.anchor, last: b.last }; }
    S.rv = rv; save(); pulled = true; go(S.view, S.view === 'review' ? wantStart : undefined);
  } catch (e) { /* runner down: keep what is local */ }
}
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayStr = () => ymd(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const SEC = (p) => (String(p && p.brown).match(/\d{1,2}\.\d{1,2}/) || ['3.1'])[0];
const partNo = (p) => (p.no != null ? p.no : p.id.slice(1)); // ch10 shows parts 1-18; its ids (p1, p3 ... p23) stay for keys
function checkpoint(key, label) {
  const [d, t] = totals();
  enqueue('cp:' + key, 'progress', { topic: TOPIC, key, label, checked: true, done: d, total: t, chapter: DATA.roadmapChapter || 0, complete: d === t });
}
function note(key, section, context, text, kind) { enqueue('note:' + key, 'note', { topic: TOPIC, section, key, context, text, kind: kind || 'words' }); }
// Public mode only: every answered card goes to the server as one answer item (the local runner has no answers table).
function sendAnswer(key, info) {
  if (BB.isLocal || !SYNC) return;
  const n = (S.ansCount[key] || 0) + 1;
  S.ansCount[key] = n; save();
  enqueue('an:' + key + ':' + Date.now() + ':' + Math.random().toString(36).slice(2, 6), 'answer', Object.assign({ topic: TOPIC, key, attempt_no: n, context: 'lesson' }, info));
}

// ---------- progress: a step is done when its cards have been answered (right or wrong: a wrong answer goes to Gotchas and Review, it never blocks the tick) or opened (read-only steps)
const stepsOf = (p) => [
  ...(p.hook ? [['hook', 'Guess']] : []), ...(p.worked ? [['worked', 'Read']] : []), ...(shownPredicts(p).length ? [['predict', 'Predict']] : []), ['rules', 'Rules'],
  ...(showsBug(p) ? [['bug', 'Fix the bug']] : []), ...(shownEx(p).length ? [['build', 'Build']] : []), ['words', 'In your words'], // only the cards this learner's group shows are steps; a words-only part (ch16 p0) has no bug card and no exercises
];
const isDone = (pid, step) => !!S.done[pid + ':' + step];
let stepsLeftPaint = null; // set by partView: repaints the "steps left" box when a step is marked
function mark(pid, step) {
  const k = pid + ':' + step;
  if (S.done[k]) return;
  S.done[k] = 1; save(); paintNav();
  if (stepsLeftPaint) stepsLeftPaint();
  const p = DATA.parts.find((x) => x.id === pid);
  if (!p) return;
  checkpoint(pid + '-' + step, 'Part ' + partNo(p) + ' · ' + (stepsOf(p).find(([s]) => s === step) || [0, step])[1] + ': ' + p.title);
  if (stepsOf(p).every(([s]) => isDone(pid, s))) { scheduleFirst(p); finishRun(true); }
}
function totals() {
  let d = 0, t = 0;
  for (const p of DATA.parts) for (const [s] of stepsOf(p)) { t++; if (isDone(p.id, s)) d++; }
  if (DATA.project) { t++; if (S.done['project']) d++; }
  if (DATA.exam) { t++; if (S.done['exam']) d++; }
  return [d, t];
}

// ---------- score (after the Fable review, 2026-11-14). Only steps AFTER the teaching count: Fix the bug and the exercises.
// Guess and Predict never count (a wrong guess there is the plan). first = the first answer; now = the latest answer, so a review can win points back.
// Shown per part as "x of y" (a small part makes a harsh percent) and as a percent for the whole chapter. The tick never depends on the score.
const scItems = (p) => [...(p.bug ? ['bug'] : []), ...p.ex.map((x, i) => 'ex:' + slotOf(x, i))];
function scFirst(p, it) {
  const k = p.id + ':' + it, f = S.sc && S.sc.first ? S.sc.first[k] : null;
  if (f != null) return f;
  if (it === 'bug') { const pk = S.picks[p.id + ':' + p.bug.id]; return pk == null ? null : p.bug.options[pk].correct ? 1 : 0; }
  return S.done[k] ? ((S.tries[k] || 0) <= 1 ? 1 : 0) : (S.tries[k] || 0) > 0 ? 0 : null; // old progress: a passed exercise with one run = first try
}
function scNow(p, it) {
  const f = scFirst(p, it);
  if (f == null) return null;
  const v = S.sc && S.sc.now ? S.sc.now[p.id + ':' + it] : null;
  return v != null ? v : it === 'bug' ? f : S.done[p.id + ':' + it] ? 1 : 0;
}
function scSet(kind, pid, it, ok) {
  S.sc = S.sc || {}; S.sc.first = S.sc.first || {}; S.sc.now = S.sc.now || {};
  const k = pid + ':' + it;
  if (kind === 'first') { if (S.sc.first[k] == null) S.sc.first[k] = ok ? 1 : 0; } else S.sc.now[k] = ok ? 1 : 0;
  save(); paintNav();
}
function partScore(p) {
  if (!isDone(p.id, 'bug') || !isDone(p.id, 'build')) return null; // shown once the part is finished
  const its = scItems(p);
  let first = 0, now = 0;
  for (const it of its) { first += scFirst(p, it) || 0; now += scNow(p, it) || 0; }
  return { first, now, of: its.length };
}
function chapterScore() {
  let f = 0, n = 0, t = 0;
  for (const p of DATA.parts) { const s = partScore(p); if (s) { f += s.first; n += s.now; t += s.of; } }
  return t ? { first: Math.round((100 * f) / t), now: Math.round((100 * n) / t) } : null;
}
let curScore = null;
function scoreBox(p) {
  const box = el('div', { class: 'muted small', style: 'margin:16px 0 0' });
  curScore = { p, box };
  return box;
}
function paintPartScore() {
  if (!curScore) return;
  const s = partScore(curScore.p);
  curScore.box.replaceChildren(...(s ? [el('b', { text: 'Score for this part: now ' + s.now + ' of ' + s.of }), document.createTextNode(' · first try ' + s.first + ' of ' + s.of + '. "Now" rises when you get a question right in a review. Guess and Predict are not scored.')] : []));
}

// ---------- cards
function card(...kids) { return el('section', { class: 'card' }, ...kids); }
function head(tag, title, extra) { return el('div', { class: 'row', style: 'margin-bottom:6px' }, el('span', { class: 'tag', text: tag }), el('h3', { html: mdInline(title), style: 'margin:0' }), extra || null); }

// ---------- optional model help ("Why was I wrong?", "Grade with model"). The page works without it: with no runner or no model the buttons hide or say so in one line.
const AI = { list: [], id: '', loaded: false };
const AG_KEY = 'course-agent';
try { AI.id = localStorage.getItem(AG_KEY) || ''; } catch (e) { /* ignore */ }
const aiAgent = () => AI.list.find((a) => a.id === AI.id && a.ready) || null;
function aiStatus() {
  if (!ONLINE || !AI.loaded) return { ok: false, text: '' }; // opened as a file, or still checking: show nothing
  if (!AI.list.length) return { ok: false, text: 'Model help is off: no model is set up yet.', settings: true };
  if (!aiAgent()) return { ok: false, text: 'Model help is off: no model is ready' + (AI.list[0].note ? ' (' + AI.list[0].note.replace(/\.$/, '') + ')' : '') + '.', settings: true };
  return { ok: true, text: '' };
}
const aiSlots = [];
// wraps an optional model UI: shown when a model is ready, else hidden or replaced by one short line
function aiSlot(ui) {
  const d = el('div'), line = el('p', { class: 'muted small', style: 'margin:6px 0 0' });
  d.append(ui, line);
  const sync = () => { const s = aiStatus(); ui.style.display = s.ok ? '' : 'none'; line.textContent = s.text; if (s.text && s.settings && BB.isLocal) line.append(' ', el('a', { href: '/learn/settings', text: 'Open Settings' })); line.style.display = s.text ? '' : 'none'; };
  const slot = { d, sync, seen: false }; aiSlots.push(slot); sync();
  return d;
}
function aiSyncAll() {
  for (let i = aiSlots.length - 1; i >= 0; i--) { const s = aiSlots[i]; if (s.d.isConnected) s.seen = true; else if (s.seen) { aiSlots.splice(i, 1); continue; } s.sync(); }
  const sel = document.getElementById('agent'), ready = AI.list.filter((a) => a.ready);
  sel.style.display = ONLINE && ready.length ? '' : 'none';
  sel.replaceChildren(...ready.map((a) => el('option', { value: a.id, text: a.label + (a.model ? ' · ' + a.model : '') })));
  if (aiAgent()) sel.value = AI.id;
}
async function loadAgents() {
  if (!ONLINE) return;
  if (!BB.isLocal) { AI.list = []; AI.loaded = true; aiSyncAll(); return; } // public: no model calls (D25, D32)
  try {
    const j = await BB.agents();
    AI.list = (j && j.agents) || [];
  } catch (e) { AI.list = []; }
  if (!aiAgent()) { const first = AI.list.find((a) => a.id === 'local' && a.ready) || AI.list.find((a) => a.ready); AI.id = first ? first.id : ''; }
  AI.loaded = true; aiSyncAll();
}
document.getElementById('agent').addEventListener('change', (e) => { AI.id = e.target.value; try { localStorage.setItem(AG_KEY, AI.id); } catch (err) { /* ignore */ } });
const waitNote = () => (AI.id === 'local' ? 'A local model can take up to a minute.' : 'This usually takes a few seconds.');
async function aiPost(path, body) { return BB.explain(Object.assign({ agent: AI.id }, body)); }
const oneLine = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
// lesson strings hold no HTML: <String> in Vec<String> is part of the text and stays
const plain = (s) => String(s == null ? '' : s);
// Gotcha text for the notes folder: a string stays one line; an object {code, question, picked, right, why} becomes a block the learner can read in 2 weeks.
// Marks [[x]] / [[b:x]] are dropped (a Markdown notes app would show them as links); code is kept as written (no tag stripping).
const dropMarks = (s) => codeAside(plain(s), (x) => x.replace(/\[\[(?:b:)?([^\]]*)\]\]/g, '$1'), (c) => c.replace(CODE_MARK, '$2'));
const unmark = (s) => dropMarks(s).replace(/\s+/g, ' ').trim();
const unmarkKeep = (s) => dropMarks(s).split('\n').map((l) => l.trim()).join('\n').trim();
const gq = (t) => String(t).split('\n').map((l) => '> ' + l).join('\n');
// A Gotcha entry in the vault = 3 boxes: Question / My answer / Why it was wrong (the right answer is its first line); the code sits in a closed box.
const gtext = (x) => {
  if (typeof x === 'string') return unmark(x);
  const code = String(x.code || '').replace(/\s+$/, '');
  const why = (x.right ? '**Right answer:** ' + unmark(x.right).replace(/\.$/, '') + '.\n' : '') + unmarkKeep(x.why);
  return ['@block', '> [!question] Question', gq(unmark(x.question)), '', '> [!failure] My answer (me, ' + todayStr() + ')', gq(unmarkKeep(x.picked)), '', '> [!tip] Why it was wrong (Claude)', gq(why),
    ...(code ? ['', '> [!example]- Code (click to open)', gq('```rust\n' + code + '\n```')] : [])].join('\n');
};

// ---------- Gotchas. A wrong answer goes in by itself; a later right answer to the same question takes it out again.
// One entry per question, key g-<question key>, so the automatic entry and the old button write the same one.
const gid = (key) => {
  // ch10: the old page's keys (pN-mis-a1, pN-mis-bug, pN-mis-sum; cards of a merged half keep their old part number) map to the same entry, so old Gotchas are replaced, not doubled
  if (DATA.chapter === 10) {
    const m = /^(p\d+):(.+)$/.exec(key);
    if (m) {
      const P = DATA.parts.find((x) => x.id === m[1]) || {};
      let pid = m[1], c = m[2], h;
      if ((h = /^(p\d+)_(.+)$/.exec(c))) { pid = h[1]; c = h[2]; }
      else if (c === 'words') { c = 'sum'; pid = (P.sum && P.sum.src) || pid; }
      else if (/^b\d+$/.test(c)) { c = 'bug'; pid = (P.bug && P.bug.src) || pid; }
      return pid + '-mis-' + c.replace(/[^A-Za-z0-9._-]/g, '-');
    }
  }
  return 'g-' + key.replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 60);
};
function autoGotcha(key, section, context, text, wrong) {
  if (!SYNC) return; // nothing is marked here unless the runner can really keep it
  const id = gid(key);
  if (wrong) { if (S.gotchas[id]) return; S.gotchas[id] = 1; save(); note(id, section, context, gtext(text), 'gotcha'); }
  else if (S.gotchas[id]) { delete S.gotchas[id]; save(); note(id, section, context, '', 'gotcha'); } // empty text = remove the entry
}
function gotchaBtn(key, section, context, text) {
  const id = gid(key);
  const b = el('button', { class: 'btn', type: 'button', text: SYNC ? 'Add to my Gotchas' : 'Add to my Gotchas (needs the runner)', style: 'margin-top:6px' });
  b.disabled = !SYNC || !!S.gotchas[id];
  if (S.gotchas[id]) b.textContent = '✔ In your Gotchas';
  b.addEventListener('click', () => { S.gotchas[id] = 1; save(); note(id, section, context, gtext(text), 'gotcha'); b.disabled = true; b.textContent = '✔ In your Gotchas'; });
  return b;
}
// "Why was I wrong?": optional. The learner writes what they thought (or nothing); the model explains. Follow-ups allowed. Saved per question.
function whyBox(key, info) {
  const rounds = (S.why[key] || []).slice();
  const thread = el('div'), msg = el('p', { class: 'muted small', style: 'margin:6px 0 0' });
  const ta = el('textarea', { class: 'words', dir: 'auto', 'aria-label': 'What you were thinking', style: 'min-height:60px', placeholder: 'Optional: I thought … because …' });
  const ask = el('button', { class: 'btn primary', type: 'button' });
  const sec = (t, body) => (body ? el('div', { class: 'rsec' }, el('b', { text: t }), el('div', { html: md(body) })) : null);
  const persist = () => { S.why[key] = rounds; save(); };
  function paint() {
    thread.replaceChildren(...rounds.map((r, n) => el('div', { class: 'round' },
      r.ask ? el('div', { class: 'rsec' }, el('b', { text: 'You wrote' }), el('div', { text: r.ask })) : null,
      el('div', { class: 'verdict info' }, sec('Right in your idea', r.good), sec('Where it went wrong', r.mistake), sec('The right explanation', r.explanation), sec('Rule to look up', r.rule), sec('Spot it next time', r.tip),
        el('div', { class: 'muted small', style: 'margin-top:8px; font-weight:400', text: 'Explained by ' + r.agent + (r.model ? ' · ' + r.model : '') })),
      el('button', { class: 'btn small', type: 'button', style: 'margin-top:6px', text: 'Remove this answer', onclick: () => { rounds.splice(n, 1); persist(); paint(); } }))));
    ask.textContent = rounds.length ? 'Ask again' : 'Explain my mistake';
    ta.placeholder = rounds.length ? 'Ask a follow-up question about this.' : 'Optional: I thought … because …';
  }
  ask.addEventListener('click', async () => {
    const text = ta.value.trim();
    ask.disabled = true; ask.textContent = 'Asking…'; msg.textContent = 'Waiting for the model. ' + waitNote();
    try {
      const history = rounds.map((r) => ({ ask: r.ask || '(no words)', reply: oneLine([r.good, r.mistake, r.explanation, r.rule && 'Rule: ' + r.rule, r.tip].filter(Boolean).join(' ')) }));
      const j = await aiPost('/api/learn/explain', Object.assign({ text: text || 'I do not know why I picked it. Please explain my mistake.', history }, info()));
      rounds.push({ ask: text, agent: j.agent, model: j.model, good: j.good, mistake: j.mistake, explanation: j.explanation, rule: j.rule, tip: j.tip });
      ta.value = ''; msg.textContent = ''; persist();
    } catch (e) { msg.textContent = 'Could not explain: ' + e.message + '. Your text is kept. Try again, or pick another model at the top.'; }
    ask.disabled = false; paint();
  });
  const panel = el('div', { style: rounds.length ? '' : 'display:none' }, el('p', { class: 'muted small', style: 'margin:4px 0 6px', text: 'Write what you were thinking, or leave it empty. The model points at the exact step that went wrong.' }), thread, ta, el('div', { class: 'row', style: 'margin-top:8px' }, ask), msg);
  const open = el('button', { class: 'btn', type: 'button', style: 'margin-top:6px', text: 'Why was I wrong?', onclick: () => { panel.style.display = panel.style.display === 'none' ? '' : 'none'; } });
  paint();
  return aiSlot(el('div', { class: 'why' }, open, panel));
}
function mcq(key, q, onRight, opts = {}) {
  const order = perm(q.options.length, key);
  const two = order.every((oi) => String(q.options[oi]).length <= 34);
  const box = el('div', { class: 'opts' + (two ? ' two' : ''), role: 'group', 'aria-label': 'Choose one answer' });
  const result = el('div', { 'aria-live': 'polite' });
  const buttons = order.map((oi, pos) => {
    const b = el('button', { class: 'opt', type: 'button', 'data-i': oi });
    b.append(el('span', { class: 'pref', 'aria-hidden': 'true', text: String.fromCharCode(65 + pos) }), el('span', { html: mdInline(q.options[oi]) }));
    return b;
  });
  const reveal = (picked, replay) => { // replay = the saved pick drawn again on open/reload: it must not touch Gotchas (a later right answer may have removed the entry)
    buttons.forEach((b) => { const i = +b.dataset.i; b.disabled = true; if (i === q.answer) b.classList.add('right'); else if (i === picked) b.classList.add('wrong'); });
    const right = picked === q.answer;
    if (!opts.ephemeral && q.options && q.ask) sendAnswer(key, { picked: q.options[picked], correct: right });
    const gt = opts.gotcha ? { code: q.code, question: q.ask, picked: q.options[picked], right: q.options[q.answer], why: q.say } : '';
    if (opts.gotcha && !replay) autoGotcha(opts.gk || key, opts.gotcha.section, opts.gotcha.context, gt, !right);
    result.replaceChildren(el('div', { class: 'verdict ' + (right ? 'good' : 'bad'), text: right ? 'Right.' : 'Not quite.' }),
      ...(q.say ? [el('div', { class: 'say', html: md(q.say) })] : []),
      ...(opts.showOut && q.out != null ? [el('div', { class: 'muted small', text: q.ok ? 'Real output (run with rustc):' : 'Real compiler message (rustc):' }), outBlock(q.out, q.ok)] : []),
      ...(!right && opts.gotcha && !opts.ephemeral ? [gotchaBtn(key, opts.gotcha.section, opts.gotcha.context, gt)] : []),
      ...(!right && opts.gotcha && !opts.ephemeral ? [whyBox(key, () => ({ code: q.code || '', question: q.ask, chosen: q.options[picked], right: q.options[q.answer], output: q.out || '', note: q.say || '' }))] : []));
    if (right && onRight) onRight();
    if (opts.onAnswer) opts.onAnswer(right);
  };
  buttons.forEach((b) => b.addEventListener('click', () => { if (!opts.ephemeral) { S.picks[key] = +b.dataset.i; save(); } reveal(+b.dataset.i, false); }));
  box.append(...buttons);
  if (!opts.ephemeral && S.picks[key] != null) reveal(S.picks[key], true);
  return el('div', null, box, result);
}

function hookCard(p) {
  const h = p.hook;
  mark(p.id, 'hook'); // no button: opening the part is the guess step; the real output is shown before the worked cards
  return card(head('Guess', 'Look first'), codeCard(h.code), el('div', { html: md(h.ask) }),
    el('p', { class: 'muted small', style: 'margin:10px 0 0', text: 'Think of the answer, then go to the next step.' }));
}
// The guess step has no button any more. Its real output (or compiler message) is the first thing in the next step.
const hookAnswer = (p) => (p.hook && p.hook.out != null
  ? el('div', { style: 'margin:0 0 12px' }, el('div', { class: 'muted small', text: 'The guess program really does this (run with rustc):' }), outBlock(p.hook.out, p.hook.ok))
  : null);

// text traces: mark ordinals (1st, 2nd, 3rd) so the drop order stands out
const hlOrd = (code) => el('pre', null, el('code', { html: esc(String(code).replace(/\n$/, '')).replace(/\b(\d+(?:st|nd|rd|th))\b/g, '<mark class="ord">$1</mark>') }));

function workedCard(w, title) {
  const demo = (d) => el('div', { class: 'runbox' }, el('div', { class: 'cmdline', text: '$ ' + Object.entries(d.env || {}).map(([k, v]) => k + '=' + v + ' ').join('') + 'minigrep' + (d.args || []).map((a) => ' ' + a).join('') }),
    el('div', { class: 'lbl', text: 'stdout' }), pre(d.stdout && d.stdout.length ? d.stdout : '(empty)', 'out'), ...(d.stderr ? [el('div', { class: 'lbl', text: 'stderr' }), pre(d.stderr, 'out')] : []),
    el('div', { class: 'row', style: 'margin-top:6px' }, el('span', { class: 'chip', text: 'exit code: ' + d.code })));
  const c = card(head('Example', title), w.text ? hlOrd(w.code) : codeCard(w.code, !!w.demos),
    w.text ? el('div', { class: 'muted small', text: 'A file or a command, shown as text. It is not run here.' }) : el('div', { class: 'muted small', text: w.demos ? 'Run with rustc, once for each command below (real output):' : 'Output (run with rustc):' }), w.text ? null : w.demos ? el('div', null, ...w.demos.map(demo)) : outBlock(w.out, w.ok),
    el('b', { text: 'Read it this way' }), el('ol', { class: 'read' }, ...w.read.map((r) => el('li', { html: md(r).replace(/^<p>|<\/p>$/g, '') }))),
    w.words && w.words.length ? el('ul', { class: 'words' }, ...w.words.map(([t, d]) => el('li', { html: '<b>' + esc(t) + '</b>: ' + md(d).replace(/^<p>|<\/p>$/g, '') }))) : null);
  c.classList.add('type-worked');
  return c;
}
// A code block with a Copy button (the button sits outside the <pre>, so the code text stays unchanged).
function codeCard(code, hl) {
  const wrap = el('div', { class: 'codecard' });
  const preEl = hl ? el('pre', { class: 'hl' }, el('code', { html: rustHL(code) })) : pre(code);
  const copy = el('button', { class: 'copy', type: 'button', text: 'Copy', 'aria-label': 'Copy this code' });
  copy.addEventListener('click', () => {
    const done = () => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1400); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(String(code)).then(done, () => { copy.textContent = 'Press ⌘C'; });
      else { const ta = el('textarea', { style: 'position:fixed;left:-9999px' }); ta.value = String(code); document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); }
    } catch (e) { copy.textContent = 'Press ⌘C'; }
  });
  wrap.append(preEl, copy);
  return wrap;
}

function workedCards(p) {
  const list = el('div');
  (p.worked || []).forEach((w, i) => list.append(workedCard(w, 'Worked example ' + (i + 1) + ' of ' + p.worked.length)));
  list.append(el('div', { class: 'row', style: 'margin:0 0 16px' }, el('button', { class: 'btn primary', type: 'button', text: 'I read them', onclick: (e) => { mark(p.id, 'worked'); e.target.textContent = '✔ Read'; } })));
  if (isDone(p.id, 'worked')) list.lastChild.firstChild.textContent = '✔ Read';
  return list;
}

function predictCards(p, list) {
  const cards = list || p.predict;
  const wrap = el('div'), info = el('p', { class: 'muted small' });
  const paintInfo = () => { // information only: Predict is a guess before the teaching, so it is not scored
    const got = cards.filter((x) => S.picks[p.id + ':' + x.id] != null);
    info.textContent = got.length === cards.length ? 'Predict: ' + got.filter((x) => S.picks[p.id + ':' + x.id] === x.answer).length + ' of ' + cards.length + ' right. These are guesses, so they are not scored.' : '';
  };
  cards.forEach((q, i) => {
    const key = p.id + ':' + q.id;
    const pc = card(head('Your turn', 'Question ' + (i + 1) + ' of ' + cards.length), q.code ? codeCard(q.code) : null, el('p', { class: 'askq', html: md(q.ask) }),
      mcq(key, q, null, { onAnswer: () => { S.done[key] = 1; paintInfo(); if (cards.every((x) => S.done[p.id + ':' + x.id])) mark(p.id, 'predict'); else save(); }, showOut: true, gotcha: { section: SEC(p), context: 'Mistake · Part ' + partNo(p) + ' · ' + p.title } }));
    pc.classList.add('type-ask');
    wrap.append(pc);
  });
  wrap.append(info); paintInfo();
  return wrap;
}

function rulesCard(p) {
  const btn = el('button', { class: 'btn primary', type: 'button', text: isDone(p.id, 'rules') ? '✔ Got it' : 'Got it', onclick: (e) => { mark(p.id, 'rules'); e.target.textContent = '✔ Got it'; } });
  const c = card(head('Rules', 'What to remember'), el('ul', { class: 'rules' }, ...p.rules.map((r) => el('li', { html: md(r).replace(/^<p>|<\/p>$/g, '') }))),
    ...((p.codes || []).length ? [el('p', { class: 'muted small', style: 'margin:10px 0 4px', text: 'Error codes in this part' }), el('ul', { class: 'rules codes' }, ...p.codes.map((r) => el('li', { html: md(r).replace(/^<p>|<\/p>$/g, '') })))] : []), btn);
  c.classList.add('type-rules');
  return c;
}

function bugCard(p, ro = {}) {
  const b = p.bug, key = ro.review ? 'rv:' + p.id + ':' + b.id + ':' + Math.random() : p.id + ':' + b.id;
  const fixOpt = b.options.find((x) => x.correct), gctx = 'Mistake · Part ' + partNo(p) + ' · ' + p.title;
  const order = perm(b.options.length, key);
  const result = el('div', { 'aria-live': 'polite' });
  const bTwo = order.every((oi) => String(b.options[oi].label).length <= 30);
  const buttons = order.map((oi, pos) => {
    const bt = el('button', { class: 'opt', type: 'button', 'data-i': oi });
    bt.append(el('span', { class: 'pref', 'aria-hidden': 'true', text: String.fromCharCode(65 + pos) }), el('span', { html: mdInline(b.options[oi].label) }));
    return bt;
  });
  const reveal = (picked, replay) => { // replay: see mcq(); a saved pick drawn again must not touch Gotchas
    buttons.forEach((bt) => { const i = +bt.dataset.i; bt.disabled = true; if (b.options[i].correct) bt.classList.add('right'); else if (i === picked) bt.classList.add('wrong'); });
    const o = b.options[picked];
    if (!ro.review) sendAnswer(key, { picked: o.label, correct: o.correct });
    const gt = { code: b.code, question: b.brief + ' Which change fixes it?', picked: o.label, right: fixOpt.label, why: o.why };
    if (!ro.review) { if (!replay) autoGotcha(key, SEC(p), gctx, gt, !o.correct); }
    else if (ro.gk) autoGotcha(ro.gk, SEC(p), gctx, gt, !o.correct); // a review answer for the same question: wrong adds, right removes
    result.replaceChildren(el('div', { class: 'verdict ' + (o.correct ? 'good' : 'bad'), text: o.correct ? 'That fixes it.' : 'That does not fix it.' }),
      el('div', { class: 'say', html: md(o.why) }),
      ...(o.out == null ? [] : [el('div', { class: 'muted small', text: 'What the compiler says after your change (rustc):' }), outBlock(o.out, o.ok)]),
      ...(o.correct ? [] : [el('div', { class: 'say', html: '<b>The fix that works:</b> ' + md(b.options.find((x) => x.correct).label).replace(/^<p>|<\/p>$/g, '') + md(b.options.find((x) => x.correct).why) })]),
      ...(!o.correct && !ro.review ? [gotchaBtn(key, SEC(p), gctx, gt)] : []),
      ...(!o.correct && !ro.review ? [whyBox(key, () => ({ code: b.code, question: plain(b.brief) + ' Which change fixes it?', chosen: o.label, right: fixOpt.label, output: b.err + (o.out != null ? '\n\nAfter the picked change, rustc says:\n' + o.out : ''), note: o.why || '' }))] : []));
    if (!ro.review) mark(p.id, 'bug'); // answered = done; the score keeps whether it was right
    if (ro.onResult) ro.onResult(o.correct);
  };
  buttons.forEach((bt) => bt.addEventListener('click', () => { if (!ro.review) { S.picks[key] = +bt.dataset.i; save(); } reveal(+bt.dataset.i, false); }));
  const c = card(head(ro.review ? 'Review' : 'Fix the bug', b.title), el('div', { html: md(b.brief) }), el('div', { class: 'muted small', text: b.runtime ? 'The program says when it runs (read this first):' : 'The compiler says (read this first):' }), outBlock(b.err, false), pre(b.code),
    el('p', { text: 'Which change fixes it?' }), el('div', { class: 'opts' + (bTwo ? ' two' : '') }, ...buttons), result);
  c.classList.add('type-bug');
  if (!ro.review && S.picks[key] != null) reveal(S.picks[key], true);
  return c;
}

async function runCode(code, mode = 'test') {
  return BB.run({ code, mode });
}

function exerciseCard(pid, x, idx, onPass, ro = {}) {
  const persist = !ro.review, key = pid + ':ex:' + idx, T = persist ? S.tries : {};
  let passedNow = false;
  const ta = el('textarea', { 'aria-label': 'Code for ' + x.name, spellcheck: 'false' });
  ta.value = persist && S.code[key] != null ? S.code[key] : x.starter;
  ta.rows = Math.min(24, x.starter.split('\n').length + 1);
  ta.addEventListener('input', () => { if (persist) { S.code[key] = ta.value; save(); } });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); } });
  const out = el('div', { 'aria-live': 'polite' }), hint = el('p', { class: 'muted', style: 'display:none', html: '<b>Hint:</b> ' + md(x.hint).replace(/^<p>|<\/p>$/g, '') }), sol = el('div');
  const passed = el('span');
  const paintPassed = () => passed.replaceChildren((persist ? S.done[key] : passedNow) ? el('span', { class: 'chip', text: '✔ passed' }) : '');
  paintPassed();
  const run = el('button', { class: 'btn primary', type: 'button', text: 'Run tests' });
  const solBtn = el('button', { class: 'btn', type: 'button', text: 'Show solution' });
  const paintSol = () => { solBtn.disabled = !(T[key] > 0); solBtn.title = T[key] > 0 ? '' : 'Try once first'; };
  paintSol();
  run.addEventListener('click', async () => {
    run.disabled = true; run.textContent = 'Running…';
    T[key] = (T[key] || 0) + 1; if (persist) save(); paintSol();
    try {
      let j = await runCode(ta.value, x.doctest ? 'doctest' : 'test');
      const text = [j.stdout, j.stderr].filter((t) => t && t.trim()).join('\n');
      // `want` (text the test output must contain) and `mutants` (patches: your tests must FAIL on each buggy copy) come from build.js
      let why = '', lines = [];
      if (j.ok && x.want && ![].concat(x.want).every((w) => text.includes(w))) { j = { ...j, ok: false }; why = 'The code builds, but the tests you were asked to make did not run or did not pass: expected "' + [].concat(x.want).join('", "') + '" in the output.'; }
      if (j.ok && x.mutants && /(^|\D)0 passed/.test(text)) { j = { ...j, ok: false }; why = 'Your tests check nothing yet: 0 tests ran. Write at least one #[test] inside mod tests.'; }
      if (j.ok && x.mutants) {
        let missed = 0;
        for (let mi = 0; mi < x.mutants.length; mi++) {
          let code = ta.value, applies = true;
          for (const [a, b] of x.mutants[mi]) { if (!code.includes(a)) { applies = false; break; } code = code.replace(a, () => b); }
          let caught = false;
          if (applies) { try { const r = await runCode(code); caught = !r.ok; } catch (e) { caught = false; } }
          if (!caught) missed++;
          lines.push('Bug ' + (mi + 1) + ' of ' + x.mutants.length + (x.mutantLabels && x.mutantLabels[mi] ? ' (' + x.mutantLabels[mi] + ')' : '') + ': ' + (caught ? '✔ your tests caught it' : applies ? '✘ your tests did not notice it' : '✘ could not plant it (did you change the function?)'));
        }
        if (missed) { j = { ...j, ok: false }; why = 'Your tests pass on the real code, but ' + missed + ' bug' + (missed > 1 ? 's' : '') + ' got through. Add or tighten a test.'; }
      }
      out.replaceChildren(el('div', { class: 'verdict ' + (j.ok ? 'good' : 'bad'), text: j.ok ? '✔ Every check passed.' : why || (j.stage === 'compile' ? 'It does not compile yet.' : 'The tests do not pass yet.') }),
        ...(lines.length ? [el('ul', { class: 'small' }, ...lines.map((l) => el('li', { text: l })))] : []),
        el('div', { class: 'muted small', text: (j.stage === 'compile' ? 'rustc says' : 'Test output') + ' (run on this Mac):' }), outBlock(text, j.ok));
      if (!ro.review && pid !== 'project') sendAnswer(key, { picked: '', correct: j.ok }); // public: every run is one answer
      if (persist && pid !== 'project' && T[key] === 1) scSet('first', pid, 'ex:' + idx, j.ok);
      if (j.ok) {
        passedNow = true;
        if (persist && pid !== 'project') scSet('now', pid, 'ex:' + idx, true);
        if (persist) { S.done[key] = 1; save(); checkpoint(key.replace(/:/g, '-'), pid === 'project' ? 'Project · ' + x.name : 'Part ' + partNo(DATA.parts.find((x) => x.id === pid) || { id: pid }) + ' · exercise ' + x.name); }
        paintPassed(); onPass && onPass(); if (ro.onResult && !ro.reported) { ro.reported = true; ro.onResult(true); }
      }
    } catch (e) {
      out.replaceChildren(el('div', { class: 'verdict bad', text: 'Could not run the code here.' }), el('p', { class: 'small muted', text: 'Open this page from the local learning server so the code can be compiled on this Mac. (' + e.message + ')' }));
    }
    run.disabled = false; run.textContent = 'Run tests';
  });
  solBtn.addEventListener('click', () => {
    if (sol.firstChild) { sol.replaceChildren(); solBtn.textContent = 'Show solution'; return; }
    sol.replaceChildren(el('div', { class: 'muted small', text: 'One possible solution:' }), pre(x.solution)); solBtn.textContent = 'Hide solution';
  });
  // BUG-001: Give up must look taken on the card, not only in the bottom finish box (after the words card).
  const giveNote = el('div', { class: 'muted small', style: 'display:none', 'aria-live': 'polite', text: 'Counted as a miss. This card is done.' });
  // D30/13.1: public v1 has no runner, so the learner self-checks an exercise. The result is one answer item.
  let selfPass = null, selfFail = null;
  if (!BB.isLocal && !ro.review) {
    selfPass = el('button', { class: 'btn primary', type: 'button', text: 'I ran it: tests passed' });
    selfFail = el('button', { class: 'btn', type: 'button', text: 'I did not get it to pass' });
    const self = (ok) => {
      selfPass.disabled = selfFail.disabled = true;
      sendAnswer(key, { picked: '', correct: ok });
      if (ok) { S.done[key] = 1; save(); paintPassed(); checkpoint(key.replace(/:/g, '-'), 'Part ' + partNo(DATA.parts.find((x) => x.id === pid) || { id: pid }) + ' · exercise ' + x.name); onPass && onPass(); }
    };
    selfPass.addEventListener('click', () => self(true));
    selfFail.addEventListener('click', () => self(false));
  }
  const give = ro.review ? el('button', { class: 'btn', type: 'button', text: 'Give up (counts as a miss)' }) : null;
  if (give) give.addEventListener('click', () => {
    if (give.disabled) return;
    give.disabled = true; give.textContent = 'Counted as a miss.';
    giveNote.style.display = '';
    if (!ro.reported) { ro.reported = true; ro.onResult(false); }
  });
  const c = card(head(ro.review ? 'Review' : x.level === 'easy' ? 'Easy' : x.level === 'medium' ? 'Medium' : x.level === 'hard' ? 'Hard' : 'Step', x.name, passed), el('div', { html: md(x.goal) }), ta,
    el('div', { class: 'row', style: 'margin-top:8px' }, ...(BB.isLocal ? [run] : [selfPass, selfFail]), el('button', { class: 'btn', type: 'button', text: 'Hint', onclick: () => { hint.style.display = hint.style.display === 'none' ? 'block' : 'none'; } }), solBtn,
      el('button', { class: 'btn', type: 'button', text: 'Reset code', onclick: () => { ta.value = x.starter; if (persist) { S.code[key] = x.starter; save(); } } }),
      give), giveNote, hint, out, sol);
  c.classList.add('type-ex');
  return c;
}

function buildCards(p, list) {
  const wrap = el('div');
  const cards = list || p.ex;
  const check = () => { if (cards.every((x) => S.done[p.id + ':ex:' + slotOf(x, p.ex.indexOf(x))])) mark(p.id, 'build'); };
  for (const x of cards) wrap.append(exerciseCard(p.id, x, slotOf(x, p.ex.indexOf(x)), check));
  return wrap;
}

// Score colours for the optional model grade: under 30 red (with a "review first" chip), 30-49 yellow, 50-69 blue, 70+ green.
const gradeScore = (j) => (typeof j.score === 'number' ? j.score : j.verdict === 'correct' ? 85 : j.verdict === 'partial' ? 55 : 20);
const gradeTone = (n) => (n < 30 ? { cls: 'bad', head: 'Weak' } : n < 50 ? { cls: 'warn', head: 'Shaky' } : n < 70 ? { cls: 'info', head: 'Fair' } : { cls: 'good', head: '✔ Solid' });
function gradeBox(j) {
  const n = gradeScore(j), t = gradeTone(n);
  const sec = (h, body) => (body ? el('div', { class: 'rsec' }, el('b', { text: h }), el('div', { html: md(body) })) : null);
  return el('div', { class: 'verdict ' + t.cls }, el('b', { text: t.head }), el('span', { class: 'vscore', text: n + '/100' }), n < 30 ? el('span', { class: 'chip bad', style: 'margin-left:8px', text: 'review first' }) : null,
    sec('Correction', j.correction), sec('Analysis', j.analysis), sec('Next', j.next),
    n < 30 ? el('div', { class: 'urgent', text: 'This part is not understood yet. Read it again before you go on.' }) : null,
    SYNC ? el('div', { class: 'muted small', style: 'margin-top:8px; font-weight:400', text: n < 70 ? 'Saved to your Gotchas.' : 'Saved to In my words.' }) : null,
    el('div', { class: 'muted small', style: 'margin-top:8px; font-weight:400', text: 'Graded by ' + j.agent + (j.model ? ' · ' + j.model : '') + '. Your own check below still counts.' }));
}

// ---------- "In your words" entry in the vault: Question / My answer / Check, readable a year later.
// codeWrap only adds backticks round code words (and fixes the reversed "[test]#"); his words stay as typed.
function codeWrap(text) {
  const rules = [[/#\[[^\]\n]*\]/g, '`$&`'], [/\bcargo test\b/g, '`$&`'], [/\b[A-Za-z_]\w*<[^<>\n]{1,30}>/g, '`$&`'], [/\b[A-Za-z_][A-Za-z0-9_]*!/g, '`$&`'],
    [/(^|[^\w])([a-z][a-z0-9]*(?:_[a-z0-9]+)+)(?![\w])/g, '$1`$2`'], [/\b(?:[A-Z][a-z]+){2,}\b|\b(?:Debug|Display)\b/g, '`$&`']];
  let t = String(text).replace(/\[(test|cfg\([^)]*\)|should_panic[^\]]*|ignore)\]#/g, '#[$1]');
  for (const [re, to] of rules) t = t.split(/(`[^`]*`)/).map((seg, i) => (i % 2 ? seg : seg.replace(re, to))).join(''); // never inside backticks already there
  return t;
}
const quoted = (t) => String(t).replace(/\r/g, '').trim().split('\n').map((l) => '> ' + l).join('\n');
function wordsBlock(p, answer, g) {
  const out = ['@block', '> [!question] Question (from the page)', quoted(codeWrap(p.sum.ask)), '', '> [!note] My answer (me, ' + todayStr() + ')', quoted(codeWrap(answer))];
  if (g && g.band != null) out.push('', '> [!check] My rating (me, ' + todayStr() + '): ' + g.band + ' (' + RULES.BAND_LABEL[g.band] + ')', '> Self-rated. This never counts for points, ranks or badges; it only moves my next review.');
  return out.join('\n');
}
// What the student typed, taken back out of a saved entry (old one-line entries and the new blocks).
function ownAnswer(text) {
  const m = /> \[!note\] My answer[^\n]*\n((?:>[^\n]*(?:\n|$))*)/.exec(text);
  if (!m) return text.replace(/^\*\*.*?\*\*\s*—\s*/, '');
  return m[1].split('\n').map((l) => l.replace(/^> ?/, '')).join('\n').replace(/`/g, '').trim();
}

// D32: no model grading. The learner writes, then presses "Show the answer" (the only way it appears), then self-rates in
// six bands. The band is stored with self_rated = 1 and only moves the learner's own review schedule.
function wordsCard(p) {
  const key = p.id + ':words', ta = el('textarea', { class: 'words', dir: 'auto', 'aria-label': 'Your answer', placeholder: 'Write in your own words…' });
  ta.value = S.words[key] || '';
  ta.addEventListener('input', () => { S.words[key] = ta.value; save(); });
  const ref = el('div'), pickHost = el('div'), msg = el('span', { class: 'muted small' });
  const answer = () => ta.value.trim();
  const persist = (band) => {
    if (band != null) S.bands[p.id] = band;
    save();
    note(p.id + '-words', SEC(p), 'Part ' + partNo(p) + ' · ' + plain(p.title) + ' · In my words', wordsBlock(p, codeWrap(answer()), { band: S.bands[p.id] }), 'words');
    if (band != null) sendAnswer(p.id + ':words', { picked: answer(), correct: S.bands[p.id] >= 50, band: S.bands[p.id] });
    mark(p.id, 'words');
    paintBands();
  };
  const buttons = RULES.BANDS.map((b) => el('button', { class: 'btn band', type: 'button', text: RULES.BAND_LABEL[b], onclick: () => { persist(b); msg.textContent = 'Saved. The band moves your next review; it never counts for points.'; } }));
  const paintBands = () => buttons.forEach((btn, i) => { const on = S.bands[p.id] === RULES.BANDS[i]; btn.classList.toggle('primary', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  const showBtn = el('button', { class: 'btn primary', type: 'button', text: 'Show the answer' });
  const show = () => {
    ref.replaceChildren(el('div', { class: 'say', html: '<b>One good answer:</b> ' + md(p.sum.ref).replace(/^<p>|<\/p>$/g, '') }), el('b', { text: 'Does your answer cover these?' }), el('ul', null, ...p.sum.points.map((pt) => el('li', { html: md(pt).replace(/^<p>|<\/p>$/g, '') }))));
    pickHost.replaceChildren(el('b', { text: 'How close was your answer?' }), el('div', { class: 'row bands', role: 'group', 'aria-label': 'Rate your answer' }, ...buttons),
      el('div', { class: 'muted small', text: 'No band is picked for you. Under 25 goes back two review days; 25-50 stays on the same day; 50 and up moves on; 75 and up skips a day.' }));
    paintBands(); showBtn.disabled = true; showBtn.textContent = 'Answer shown';
  };
  showBtn.addEventListener('click', show);
  const saveBtn = el('button', { class: 'btn', type: 'button', text: 'Save note', onclick: () => { persist(null); msg.textContent = 'Saved to In my words.'; } });
  const c = card(head('In your words', 'Say it yourself'), el('div', { html: md(p.sum.ask) }), ta,
    el('div', { class: 'row', style: 'margin-top:8px' }, showBtn, saveBtn, msg), ref, pickHost);
  if (isDone(p.id, 'words')) show();
  c.classList.add('type-words');
  return c;
}

// Feedback box (shows only in Developer mode, see /learn/settings). Key = ch<N>/<part>/<section>; saved in the runner, not in the vault.
const fb = (key, label) => (window.LearnDev ? window.LearnDev.widget('ch' + DATA.chapter + '/' + key, label) : document.createComment('no feedback'));

// D28: a skimmed part is one summary card + its quick check. Pass on the first try = the short chain (Day 7, then Day 30);
// a miss makes the part full for this learner (plan_overrides include) and starts the full chain when it is finished.
function skimView(p) {
  const host = el('div'), cid = skimCardId(p);
  function passed() {
    S.skimPassed[p.id] = 1;
    for (const [step] of stepsOf(p)) S.done[p.id + ':' + step] = 1;
    save(); checkpoint(p.id + '-skim', 'Part ' + partNo(p) + ' · quick check: ' + p.title);
    if (!S.rv[p.id]) saveReview(p, RULES.firstSchedule('short', todayStr()));
    paintNav();
    host.replaceChildren(el('div', { class: 'verdict good', text: 'Quick check passed on the first try. The part is done, and its reviews are short: Day 7, then Day 30.' }),
      el('div', { class: 'row', style: 'margin-top:10px' }, el('button', { class: 'btn primary', type: 'button', text: 'Back to the chapter', onclick: () => go(DATA.parts.length ? DATA.parts[0].id : 'review') })));
  }
  function missed() {
    S.overrides[p.id] = 1; save();
    host.replaceChildren(el('div', { class: 'verdict bad', text: 'Not this time. The full part is open now and it starts the normal review chain when you finish it.' }),
      el('div', { class: 'row', style: 'margin-top:10px' }, el('button', { class: 'btn primary', type: 'button', text: 'Open the full part', onclick: () => go(p.id) })));
  }
  let check = null;
  if (cid) {
    const q = (p.predict || []).find((x) => x.id === cid);
    if (q) check = card(head('Quick check', 'One question, from memory'), ...(q.code ? [pre(q.code)] : []), el('p', { html: mdInline(q.ask) }),
      mcq('skim:' + p.id, q, null, { ephemeral: true, showOut: true, onAnswer: (ok) => (ok ? passed() : missed()) }));
    else if (p.bug && p.bug.id === cid) check = bugCard(p, { review: true, onResult: (ok) => (ok ? passed() : missed()) });
  }
  host.append(card(head('Quick check', 'Part ' + partNo(p) + ' · ' + p.title, el('span', { class: 'chip', text: 'quick check' })),
    el('div', { html: md(p.focus) }),
    el('p', { class: 'muted small', text: 'Your level lets you check this part quickly. One question; pass it on the first try and the part is done with a short review chain. A miss makes it a full part.' }),
    el('div', { class: 'row' }, el('button', { class: 'btn', type: 'button', text: 'Open the full part anyway', onclick: () => { S.overrides[p.id] = 1; save(); go(p.id); } }))),
    check || el('p', { class: 'muted', text: 'This part has no quick-check card in the catalog; open the full part.' }));
  return host;
}

// 11.3: a skipped part is collapsed with "Skipped for your level. Open anyway". Opening it is always allowed and sets no override.
function skipView(p) {
  return card(head('Skipped for your level', 'Part ' + partNo(p) + ' · ' + p.title, el('span', { class: 'chip', text: 'hidden for your level' })),
    el('div', { html: md(p.focus) }),
    el('p', { class: 'muted small', text: (S.planReason && S.planReason[p.id]) || 'This part comes later in your path. You can open it any time.' }),
    el('div', { class: 'row' }, el('button', { class: 'btn', type: 'button', text: 'Open the part anyway', onclick: () => { S.opened[p.id] = 1; save(); go(p.id); } })));
}

// D34/P4: a place to write down where you stopped. Saved as a `stuck` note next to In my words and Gotchas.
function stuckCard(p, keyOverride, labelOverride) {
  const key = keyOverride || (p.id + '-stuck'), slot = keyOverride ? 'chapter' : p.id;
  const label = labelOverride || ('Part ' + partNo(p) + ' · ' + plain(p.title));
  const ta = el('textarea', { class: 'words', dir: 'auto', 'aria-label': 'Where I got stuck', placeholder: 'What blocked you? One line is enough.' });
  ta.value = S.stuck[slot] || '';
  const msg = el('span', { class: 'muted small' });
  const saveBtn = el('button', { class: 'btn', type: 'button', text: 'Save where I got stuck', onclick: () => {
    S.stuck[slot] = ta.value; save();
    note(key, SEC(p), label + ' · Where I got stuck', ta.value, 'stuck');
    msg.textContent = ta.value.trim() ? 'Saved. It is on My notes.' : 'Cleared.';
  } });
  const c = card(head('Where I got stuck', 'A note for later'), el('p', { class: 'muted small', text: 'Not a gotcha: just the place you stopped. It goes to Where I got stuck.md in your notes.' }), ta, el('div', { class: 'row' }, saveBtn, msg));
  c.classList.add('type-stuck');
  return c;
}

// The three per-chapter lists (13.1 item 13), from the notes the page already saved.
// M8a: the local page's quiz picks are not on disk; this button downloads them for `bbctl import-owner --picks`.
function exportLocalPicks() {
  const questionOf = (key) => {
    let m = /^(p\d+):([A-Za-z0-9]+)$/.exec(key);
    if (m) {
      const part = DATA.parts.find((p) => p.id === m[1]);
      if (!part) return null;
      return (part.predict || []).find((x) => x.id === m[2]) || (part.bug && part.bug.id === m[2] ? part.bug : null);
    }
    m = /^exam:([A-Za-z0-9]+)$/.exec(key);
    if (m) return (DATA.exam || []).find((x) => x.id === m[1]) || null;
    return null;
  };
  const picks = {};
  for (const [key, picked] of Object.entries(S.picks || {})) {
    if (picked == null) continue;
    const q = questionOf(key);
    if (!q) continue;
    picks[key] = { picked: Number(picked), correct: Number(picked) === Number(q.answer) };
  }
  const blob = new Blob([JSON.stringify({ format: 'bb-picks', chapter: DATA.chapter, exported_at: new Date().toISOString(), picks }, null, 1)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob), download: 'bb-picks-ch' + DATA.chapter + '.json' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function notesView() {
  const rows = (kind) => Object.entries(S.noteText).filter(([, v]) => v && v.kind === kind && String(v.text || '').trim()).map(([k, v]) => ({ key: k, text: v.text }));
  const rowsFor = { words: rows('words'), gotcha: rows('gotcha'), stuck: rows('stuck') };
  // a draft that is not saved yet still shows (it is in this browser)
  if (!rowsFor.stuck.length) for (const [k, v] of Object.entries(S.stuck)) if (String(v || '').trim()) rowsFor.stuck.push({ key: k, text: v });
  if (!rowsFor.words.length) for (const [k, v] of Object.entries(S.words)) if (String(v || '').trim()) rowsFor.words.push({ key: k, text: v });
  const box = (title, list, empty) => el('div', { style: 'margin-top:18px' }, el('h3', { text: title }),
    ...(list.length ? list.map((r) => card(el('div', { class: 'muted small', text: r.key }), el('div', { html: md(String(r.text).slice(0, 4000)) }))) : [el('p', { class: 'muted', text: empty })]));
  return el('div', null, el('h2', { text: 'My notes' }), el('p', { class: 'muted', text: 'This chapter only. The full text is in your notes folder (In my words.md, Gotchas.md, Where I got stuck.md).' }),
    ...(false ? [el('div', { class: 'row', style: 'margin:8px 0' }, el('button', { class: 'btn', type: 'button', text: 'Export my answers for import', onclick: exportLocalPicks }),
      el('span', { class: 'muted small', text: 'A JSON file for bbctl import-owner --picks.' }))] : []),
    box('In my words', rowsFor.words, 'Nothing yet: the own-words card saves here.'),
    box('Gotchas', rowsFor.gotcha, 'Nothing yet: a wrong answer adds one.'),
    box('Where I got stuck', rowsFor.stuck, 'Nothing yet: use the card at the end of a part.'));
}

function partView(p) {
  if (isSkipped(p) && !S.opened[p.id]) return skipView(p);
  if (isSkim(p) && !stepsOf(p).every(([s]) => isDone(p.id, s))) return skimView(p);
  // P5d: every part is one section of the tall reading panel: a tab + tinted header, then a white body.
  const v = el('article', { class: 'part' });
  const headEl = el('header', { class: 'part-head' });
  headEl.append(el('span', { class: 'part-tab', text: p.no != null ? String(p.no) : partNo(p) }), el('h2', { class: 'part-title' }, accentTitle(p.title)),
    el('p', { class: 'part-focus', html: md(p.focus) }), el('p', { class: 'part-meta', text: 'Brown book ' + p.brown }));
  if (!BB.isLocal && S.planReason && S.planReason[p.id]) headEl.append(el('p', { class: 'part-meta', text: 'Why? ' + S.planReason[p.id] }));
  const body = el('div', { class: 'part-body' });
  // 11.4: only the tiers this learner's group allows are shown; a part always keeps one review card and one exercise.
  const visPredict = shownPredicts(p), bugOn = showsBug(p), exList = shownEx(p);
  const L = 'Part ' + partNo(p) + ' · ';
  const anchors = {}; // step -> its element, so the "steps left" box can scroll to it
  const tag = (step, node) => { anchors[step] = node; return node; };
  if (p.hook) body.append(tag('hook', hookCard(p)), fb(p.id + '/1-hook', L + 'Hook'));
  if (p.worked) body.append(...(hookAnswer(p) ? [hookAnswer(p)] : []), tag('worked', workedCards(p)), fb(p.id + '/2-worked', L + 'Worked examples'));
  else body.append(...(hookAnswer(p) ? [hookAnswer(p)] : []));
  body.append(...(visPredict.length ? [tag('predict', predictCards(p, visPredict)), fb(p.id + '/3-predict', L + 'Predict')] : []), tag('rules', rulesCard(p)), fb(p.id + '/4-rules', L + 'Rules'),
    ...(bugOn ? [tag('bug', bugCard(p)), fb(p.id + '/5-bug', L + 'Fix the bug')] : []),
    ...(p.ex && p.ex.length ? [el('h3', { class: 'build-head', text: 'Build it' }), tag('build', buildCards(p, exList)), fb(p.id + '/6-build', L + 'Build it')] : []), tag('words', wordsCard(p)), fb(p.id + '/7-words', L + 'In your words'), stuckCard(p),
    el('p', { class: 'muted small part-note', text: 'Your review of this part opens tomorrow in the Review tab.' }), scoreBox(p));
  // A part saves and returns to the planner only when every step is done. If one is still open, say which, right above the next-part card.
  const left = el('div', { class: 'advice warn steps-left' });
  stepsLeftPaint = () => {
    const open = stepsOf(p).filter(([st]) => !isDone(p.id, st));
    left.hidden = !open.length;
    left.replaceChildren(el('strong', { text: (open.length === 1 ? '1 step left' : open.length + ' steps left') + ' in this part: ' + open.map(([, lab]) => lab).join(', ') + '. ' }),
      el('span', { text: 'The part is saved when all steps are done.' }),
      el('div', { class: 'row', style: 'margin-top:8px' }, ...open.map(([st, lab]) => el('button', { class: 'btn', type: 'button', text: 'Go to ' + lab, onclick: () => { const n = anchors[st]; if (n) n.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }))));
  };
  stepsLeftPaint();
  body.append(left);
  const at = DATA.parts.indexOf(p), next = at >= 0 ? DATA.parts[at + 1] : null;
  if (next) body.append(nextPartCard(next, next.no != null ? next.no : at + 2));
  v.append(headEl, body);
  return v;
}

// A title with its last word in the display italic (the one italic accent the look uses).
function accentTitle(text) {
  const words = String(text || '').trim().match(/(?:`[^`]*`|[^\s`]|`)+/g) || [];
  const span = el('span');
  if (!words.length) return span;
  const last = words.pop();
  if (words.length) { span.append(el('span', { html: mdInline(words.join(' ')) }), ' '); }
  span.append(el('em', { html: mdInline(last) }));
  return span;
}

// The tinted card that takes the reader to the next part (the sample's "Next lesson").
function nextPartCard(next, no) {
  const a = el('a', { class: 'next-card', href: '#part/' + next.id });
  const art = el('div', { class: 'next-art', 'aria-hidden': 'true' }, el('span', { class: 'next-num', text: String(no).padStart(2, '0') }));
  const copy = el('div', { class: 'next-copy' }, el('span', { class: 'kicker', text: 'NEXT PART' }), el('p', { class: 'next-title', html: mdInline(next.title) }), el('p', { class: 'next-sub', html: md(next.focus) }));
  const cta = el('span', { class: 'btn', text: 'Start part ' + no });
  a.append(art, copy, cta);
  a.addEventListener('click', (e) => { e.preventDefault(); go(next.id); });
  return a;
}

// ---------- Live steps (ch12 minigrep): edit main.rs in the page, press Run, the runner compiles and runs it on this Mac.
// rustHL = a tiny Rust colourer (no library). The editor is a transparent textarea over a coloured <pre> (same font, same scroll).
const RUST_KW = new Set('as break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while'.split(' '));
const RUST_TY = new Set('bool char str i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64'.split(' '));
function rustHL(src) {
  const re = /(\/\/[^\n]*)|("(?:[^"\\]|\\[\s\S])*"?)|(#!?\[[^\]\n]*\]?)|('[a-z_]\w*(?!'))|(\b\d[\d_]*(?:\.\d+)?\b)|(\b[A-Za-z_]\w*!)|(\b[A-Za-z_]\w*\b)|([\s\S])/g;
  let out = '', m;
  while ((m = re.exec(src))) {
    const t = m[0]; let c = '';
    if (m[1]) c = 'c'; else if (m[2]) c = 's'; else if (m[3]) c = 'a'; else if (m[4] || m[5]) c = 'n'; else if (m[6]) c = 'm';
    else if (m[7]) c = RUST_KW.has(t) ? 'k' : RUST_TY.has(t) || /^[A-Z]/.test(t) ? 't' : src[re.lastIndex] === '(' ? 'f' : '';
    out += c ? '<span class="' + c + '">' + esc(t) + '</span>' : esc(t);
  }
  return out;
}
function codeEditor(label, onInput, onRun) {
  const code = el('code'), hl = el('pre', { class: 'hl', 'aria-hidden': 'true' }, code);
  const ta = el('textarea', { 'aria-label': label, spellcheck: 'false', wrap: 'off', autocapitalize: 'off', autocorrect: 'off' });
  // The textarea shows scrollbars (a long line, many lines) that the coloured <pre> does not have, so at the end of the scroll the pre could reach
  // up to one scrollbar less than the textarea and the colours slid away from the real text (clicks landed on another line). Fix: give the pre
  // the same padding as the scrollbars take, so both scroll the same distance.
  const fit = () => { hl.style.paddingBottom = (10 + Math.max(0, ta.offsetHeight - ta.clientHeight)) + 'px'; hl.style.paddingRight = (10 + Math.max(0, ta.offsetWidth - ta.clientWidth)) + 'px'; hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; };
  const sync = () => { code.innerHTML = rustHL(ta.value) + '\n'; ta.rows = Math.max(12, Math.min(42, ta.value.split('\n').length + 1)); fit(); };
  ta.addEventListener('input', () => { sync(); onInput(ta.value); });
  ta.addEventListener('scroll', () => { hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; });
  if (window.ResizeObserver) new ResizeObserver(fit).observe(ta);
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); onRun(); return; }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); return; }
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey && ta.selectionStart === ta.selectionEnd) { // keep the indent of the line; one more level after "{"
      e.preventDefault();
      const at = ta.selectionStart, line = ta.value.slice(ta.value.lastIndexOf('\n', at - 1) + 1, at), ind = /^ */.exec(line)[0];
      ta.setRangeText('\n' + ind + (/\{\s*$/.test(line) ? '    ' : ''), at, at, 'end'); ta.dispatchEvent(new Event('input'));
    }
  });
  return { box: el('div', { class: 'ed' }, hl, ta), ta, set: (v) => { ta.value = v; sync(); }, get: () => ta.value };
}
// Live-step checks live in engine/live-judge.js (shared with the ch12/ch21 builds): dist/engine.js starts with it.
// This page uses the globals judgeRun(expect, result) and sourceFails(source, code).
function liveCmd(r) {
  if (r.test) return '$ cargo test';
  return '$ ' + Object.entries(r.env || {}).map(([k, v]) => k + '=' + v + ' ').join('') + 'minigrep' + (r.args || []).map((a) => ' ' + a).join('');
}
// One run: the command line, stdout, stderr, exit code, and (if `fails` is given) what is wrong.
function liveRunBox(r, res, fails) {
  const lab = (t) => el('div', { class: 'lbl', text: t });
  const body = (t) => el('pre', { class: 'out' }, el('code', { text: t && t.length ? t.replace(/\n$/, '') : '(empty)' }));
  return el('div', { class: 'runbox' }, el('div', { class: 'cmdline', text: liveCmd(r) }), lab('stdout (standard output)'), body(res.stdout), lab('stderr (standard error)'), body(res.stderr),
    el('div', { class: 'row', style: 'margin-top:6px' }, el('span', { class: 'chip' + (fails && fails.length ? ' bad' : ''), text: 'exit code: ' + (res.timedOut ? 'timeout' : res.code) }), fails ? el('span', { class: 'chip' + (fails.length ? ' bad' : ''), text: fails.length ? '✘ not yet' : '✔ ok' }) : null),
    fails && fails.length ? el('ul', { class: 'fails' }, ...fails.map((f) => el('li', { text: f }))) : null);
}
async function liveRun(code, x) {
  return BB.run({ code, files: x.files, runs: x.runs.map((q) => ({ args: q.args || [], env: q.env || {}, test: !!q.test })) });
}
// The text of a live step: a short line, "Good to know" bullets, "Your task" numbered. Falls back to the old single `goal` text.
function goalBlock(x) {
  if (!x.todo) return el('div', { html: md(x.goal) });
  const li = (t) => el('li', { html: md(t).replace(/^<p>|<\/p>$/g, '') });
  return el('div', { class: 'goal' }, x.about ? el('div', { html: md(x.about) }) : null,
    x.know && x.know.length ? el('h4', { text: 'Good to know' }) : null, x.know && x.know.length ? el('ul', null, ...x.know.map(li)) : null,
    el('h4', { text: 'Your task' }), el('ol', null, ...x.todo.map(li)), x.note ? el('p', { class: 'muted small', html: md(x.note).replace(/^<p>|<\/p>$/g, '') }) : null);
}
// Returns { node, init }. init() runs when the step opens: it loads the saved code, or the code you finished the step before.
function liveCard(x, idx, onDone, openNext) {
  S.good = S.good || {}; S.fails = S.fails || {};
  const stepKey = (i) => 'project:ex:' + slotOf(DATA.project.steps[i], i);
  const key = stepKey(idx), prevKey = stepKey(idx - 1), nth = idx + 1;
  let busy = false;
  const state = el('span'), out = el('div', { 'aria-live': 'polite' }), hint = el('p', { class: 'muted', style: 'display:none', html: '<b>Hint:</b> ' + md(x.hint).replace(/^<p>|<\/p>$/g, '') }), sol = el('div'), after = el('div');
  const paint = () => state.replaceChildren(S.done[key] ? el('span', { class: 'chip', text: '✔ passed' }) : '');
  const run = el('button', { class: 'btn primary', type: 'button', text: 'Run' });
  const hintBtn = el('button', { class: 'btn', type: 'button', text: 'Hint', onclick: () => { hint.style.display = hint.style.display === 'none' ? 'block' : 'none'; } });
  const solBtn = el('button', { class: 'btn', type: 'button', text: 'Show solution' });
  const paintSol = () => { const ok = (S.fails[key] || 0) >= 2 || S.done[key]; solBtn.disabled = !ok; solBtn.title = ok ? '' : 'Available after 2 runs that did not pass'; };
  const ed = codeEditor('Code for step ' + nth, (v) => { S.code[key] = v; save(); }, () => run.click());
  const showAfter = () => after.replaceChildren(el('div', { class: 'say', html: '<b>Done.</b> ' + md(x.after).replace(/^<p>|<\/p>$/g, '') }), openNext ? el('button', { class: 'btn', type: 'button', text: 'Next step ↓', onclick: () => openNext() }) : null);
  const init = () => { ed.set(S.code[key] != null ? S.code[key] : idx > 0 && S.good[prevKey] != null ? S.good[prevKey] : x.start); if (S.done[key]) showAfter(); };
  run.addEventListener('click', async () => {
    if (busy) return;
    busy = true; run.disabled = true; run.textContent = 'Running…';
    S.tries[key] = (S.tries[key] || 0) + 1; save();
    const code = ed.get();
    try {
      const j = await liveRun(code + (x.append || ''), x);
      if (j.stage === 'compile') {
        out.replaceChildren(el('div', { class: 'verdict bad', text: 'It does not compile yet.' }), el('div', { class: 'muted small', text: 'rustc says (run on this Mac):' }), outBlock(j.stderr, false));
        S.fails[key] = (S.fails[key] || 0) + 1;
      } else {
        const per = x.runs.map((q, i) => judgeRun(q.expect, j.runs[i])), src = sourceFails(x.source, code), bad = per.some((f) => f.length) || src.length;
        out.replaceChildren(el('div', { class: 'verdict ' + (bad ? 'bad' : 'good'), text: bad ? 'Not yet. Read the red lines below, change the code, run again.' : '✔ Step ' + nth + ' passed.' }),
          ...(src.length ? [el('ul', { class: 'fails' }, ...src.map((f) => el('li', { text: f })))] : []), ...x.runs.map((q, i) => (q.hidden ? (per[i].length ? el('div', { class: 'runbox' }, el('div', { class: 'cmdline', text: 'Extra check: other inputs' }), el('p', { class: 'small', style: 'margin:6px 0', html: mdInline(q.why || 'The program gave a wrong result for other inputs.') }), el('div', { class: 'row' }, el('span', { class: 'chip bad', text: '✘ not yet' }))) : null) : liveRunBox(q, j.runs[i], per[i]))));
        if (bad) S.fails[key] = (S.fails[key] || 0) + 1;
        else { S.good[key] = code; S.done[key] = 1; save(); checkpoint(key.replace(/:/g, '-'), 'Project · ' + x.title); paint(); showAfter(); onDone && onDone(); }
      }
      save(); paintSol();
    } catch (e) {
      out.replaceChildren(el('div', { class: 'verdict bad', text: 'Could not run the code here.' }), el('p', { class: 'small muted', text: 'Open this page from the local learning server so the code can be compiled on this Mac. (' + e.message + ')' }));
    }
    busy = false; run.disabled = false; run.textContent = 'Run';
  });
  solBtn.addEventListener('click', () => {
    if (sol.firstChild) { sol.replaceChildren(); solBtn.textContent = 'Show solution'; return; }
    sol.replaceChildren(el('div', { class: 'muted small', style: 'margin-top:8px', text: 'One possible solution:' }), el('pre', { class: 'hl' }, el('code', { html: rustHL(x.solution) })),
      el('div', { class: 'muted small', text: 'What a correct run prints:' }), ...x.runs.map((q, i) => (q.hidden ? null : liveRunBox(q, x.expected[i]))));
    solBtn.textContent = 'Hide solution';
  });
  const files = Object.entries(x.files || {});
  const left = el('div', null, head('Step ' + nth, x.title, state), x.job ? el('div', { class: 'muted small', style: 'margin:-2px 0 8px', html: mdInline(x.job) }) : null, goalBlock(x),
    x.tools && x.tools.length ? el('div', { class: 'say' }, el('b', { text: 'Tools for this step' }), ...x.tools.map(([n, t]) => el('div', { class: 'small', style: 'margin-top:4px', html: '<code>' + esc(n) + '</code>: ' + md(t).replace(/^<p>|<\/p>$/g, '') }))) : null,
    ...files.map(([n, c]) => el('details', { style: 'margin:8px 0' }, el('summary', { class: 'small', text: n + ' (next to your program)' }), pre(c))),
    el('p', { class: 'muted small', style: 'margin:10px 0 0', text: 'When you press Run, the page runs:' }), ...x.runs.filter((q) => !q.hidden).map((q) => el('div', { class: 'small', style: 'font-family: ui-monospace, Menlo, monospace', text: liveCmd(q) })), hint, after);
  const right = el('div', null, ed.box, el('div', { class: 'row', style: 'margin-top:8px' }, run, hintBtn, solBtn,
    el('button', { class: 'btn', type: 'button', text: 'Load reference start', title: 'Replace the editor with a clean copy of the code this step starts from', onclick: () => { if (ed.get() === x.start || confirm('Replace your code with the reference code this step starts from?')) { ed.set(x.start); S.code[key] = x.start; save(); } } })), out, sol);
  paint(); paintSol();
  return { node: card(el('div', { class: 'live' }, left, right)), init };
}

// A crate step (ch12 minigrep): the learner builds ONE real crate in a terminal. The card shows the goal, the commands and the REAL output
// (build.js ran them with cargo). Hint first, then Show code. "My output matched" ticks the step (nothing is run here).
function crateCard(x, idx, onDone) {
  const key = 'project:ex:' + slotOf(x, idx), state = el('span');
  const paint = () => state.replaceChildren(S.done[key] ? el('span', { class: 'chip', text: '✔ done' }) : '');
  paint();
  const hint = el('p', { class: 'muted', style: 'display:none', html: '<b>Hint:</b> ' + md(x.hint).replace(/^<p>|<\/p>$/g, '') }), code = el('div');
  const hintBtn = el('button', { class: 'btn', type: 'button', text: 'Hint' }), codeBtn = el('button', { class: 'btn', type: 'button', text: 'Show code' }), doneBtn = el('button', { class: 'btn primary', type: 'button', text: 'My output matched' });
  codeBtn.disabled = true; codeBtn.title = 'Read the hint first';
  hintBtn.addEventListener('click', () => { hint.style.display = 'block'; codeBtn.disabled = false; codeBtn.title = ''; });
  codeBtn.addEventListener('click', () => { code.replaceChildren(...x.files.map((f) => el('div', { style: 'margin-top:8px' }, el('div', { class: 'muted small', text: f.path + (f.note ? ' · ' + f.note : '') }), pre(f.code)))); codeBtn.disabled = true; });
  doneBtn.addEventListener('click', () => { S.done[key] = 1; save(); checkpoint(key.replace(/:/g, '-'), 'Project · ' + x.title); paint(); onDone && onDone(); });
  return card(head('Checkpoint', x.title, state), el('div', { html: md(x.goal) }),
    ...(x.inputs || []).flatMap((f) => [el('div', { class: 'muted small', style: 'margin-top:8px', text: f.path + (f.note ? ' · ' + f.note.replace(/`/g, '') : '') }), pre(f.code)]),
    el('p', { style: 'margin:12px 0 4px' }, el('b', { text: 'Run these in your minigrep folder, and compare:' })),
    el('div', { class: 'muted small', text: 'Cargo also prints Compiling and Finished lines first. Ignore them. Only the lines below matter.' }),
    ...x.cmds.flatMap((c) => [pre('$ ' + c.cmd), outBlock(c.out, true)]),
    el('p', { class: 'muted', html: md(x.after).replace(/^<p>|<\/p>$/g, '') }),
    el('div', { class: 'row', style: 'margin-top:8px' }, hintBtn, codeBtn, doneBtn), hint, code);
}

function projectView() {
  const P = DATA.project;
  // P5d: a project chapter is one part-like section too (tinted header, tab, white body).
  const v = el('article', { class: 'part' });
  const headEl = el('div', { class: 'part-head' });
  headEl.append(el('span', { class: 'part-tab', text: 'P' }), el('h2', { class: 'part-title' }, accentTitle('Mini-project: ' + P.title)),
    el('p', { class: 'part-focus', text: 'A hands-on project, step by step.' }));
  const wrap = el('div', { class: 'part-body' });
  wrap.append(el('div', { class: 'project-intro' }, el('div', { html: md(P.intro) })));
  const check = () => { if (!S.done['project'] && P.steps.every((x, i) => S.done['project:ex:' + slotOf(x, i)])) { S.done['project'] = 1; save(); paintNav(); checkpoint('project', 'Project: ' + P.title); } };
  const gated = P.steps.some((x) => x.kind === 'live'); // live projects open one step at a time
  const wraps = [];
  const open = (i) => { const w = wraps[i]; if (!w || w.opened) return; w.opened = true; w.ph.remove(); w.body.style.display = ''; if (w.init) w.init(); };
  const scrollTo = (i) => { open(i); if (wraps[i]) wraps[i].body.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  P.steps.forEach((x, i) => {
    const body = el('div'), ph = el('div', { class: 'locked', text: '🔒 Step ' + (i + 1) + ' opens when step ' + i + ' passes.' });
    (x.worked || []).forEach((w, j) => body.append(workedCard(w, gated ? 'Before step ' + (i + 1) + ': ' + (w.title || 'a new thing') : 'Step ' + (i + 1) + ' · read ' + (j + 1) + ' of ' + x.worked.length)));
    const w = { body, ph, opened: false };
    const nextOpen = () => { open(i + 1); };
    if (x.kind === 'live') { const lc = liveCard(x, i, () => { check(); nextOpen(); }, () => scrollTo(i + 1)); body.append(lc.node); w.init = lc.init; }
    else body.append(x.kind === 'crate' ? crateCard(x, i, () => { check(); }) : exerciseCard('project', x, slotOf(x, i), check));
    body.append(fb('project/step' + (i + 1), 'Project · step ' + (i + 1)));
    wraps.push(w);
    wrap.append(ph, body);
    body.style.display = 'none';
  });
  P.steps.forEach((x, i) => { if (!gated || i === 0 || S.done['project:ex:' + slotOf(P.steps[i - 1], i - 1)] || S.done['project:ex:' + slotOf(x, i)]) open(i); }); // a step already passed stays open when a new one was added before it
  wrap.append(stuckCard({ id: 'chapter', title: DATA.title, brown: '0.0' }, 'chapter-stuck', 'Chapter · ' + plain(DATA.title)));
  v.append(headEl, wrap);
  return v;
}

// advice above the exam: looks at unfinished parts and due reviews. Advice only; the exam is never locked.
function examAdvice() {
  if (!DATA.parts.length) return null;
  const t = todayStr(), late = dueIds(), open = DATA.parts.filter((p) => !isSkipped(p) && !stepsOf(p).every(([s]) => isDone(p.id, s))); // a part hidden for this level is not required (the planner skips it too)
  const fresh = Object.keys(S.rv).filter((id) => DATA.parts.some((p) => p.id === id) && S.rv[id].anchor === t);
  const days = late.length ? Math.round((new Date(t + 'T12:00:00') - new Date(S.rv[late[0]].due + 'T12:00:00')) / 864e5) : 0;
  let kind, title, text, btn;
  if (open.length) { kind = 'warn'; title = 'Advice: finish the parts first'; text = open.length + (open.length === 1 ? ' part is' : ' parts are') + ' not finished yet (' + open.slice(0, 4).map((p) => 'Part ' + partNo(p)).join(', ') + (open.length > 4 ? ', ...' : '') + '). The exam checks the whole chapter.'; }
  else if (late.length) { kind = 'warn'; title = 'Advice: do your reviews first'; text = late.length + (late.length === 1 ? ' review is due' : ' reviews are due') + (days > 0 ? ' (the oldest is ' + days + (days === 1 ? ' day' : ' days') + ' late)' : '') + '. Catch up, then take the exam 1-3 days later. Today the score would show missed reviews, not what you know.'; btn = true; }
  else if (fresh.length) { kind = 'info'; title = 'Advice: wait a day or two'; text = 'You reviewed or finished a part today. Give it 1-3 days, then the exam shows what really stuck.'; }
  else { kind = 'good'; title = 'Advice: good time for the exam'; text = 'No part is open and no review is due. Take it now or in the next 1-3 days.'; }
  return el('div', { class: 'advice ' + (kind === 'info' ? '' : kind), role: 'note' }, el('b', { text: title }), el('span', { text }),
    btn ? el('div', { class: 'row' }, el('button', { class: 'btn primary', type: 'button', text: 'Go to reviews', onclick: () => go('review', late[0]) })) : null);
}

// Exam policy (owner + review, 2026-12-11): the FIRST finished try is the score that counts. Any finished first try ticks the exam and logs it.
// 75% is only a label: "Solid" (12 of 15 or more) or "Needs review". A low score blocks nothing: the missed questions are Gotchas that come first
// in this chapter's reviews, and this chapter's next review moves to tomorrow. "Practice again" is practice only: logged as a retake, never replaces the first score.
const EXAM_SOLID = 0.75;
const examNeed = () => Math.ceil(DATA.exam.length * EXAM_SOLID - 1e-9);
const examLabel = (r) => (r >= examNeed() ? 'Solid' : 'Needs review');
function examRight() { return DATA.exam.filter((q) => S.picks['exam:' + q.id] === q.answer).length; }
function moveNextReviewToTomorrow() { // the chapter's soonest review that is not due yet comes tomorrow
  const t = todayStr(), tomorrow = addDays(t, 1);
  const later = Object.keys(S.rv).filter((id) => S.rv[id].due && S.rv[id].due > tomorrow && DATA.parts.some((p) => p.id === id)).sort((x, y) => S.rv[x].due.localeCompare(S.rv[y].due));
  if (!later.length) return;
  const p = DATA.parts.find((x) => x.id === later[0]);
  saveReview(p, Object.assign({}, S.rv[p.id], { due: tomorrow }));
}
function examView() {
  const v = el('div'), n = DATA.exam.length, need = examNeed();
  let loading = true, ended = false, countdown = null;
  v.append(el('h2', { text: 'Chapter exam', style: 'margin:0 0 4px' }), el('p', { class: 'muted', text: n + ' questions. Answer them all, then see your score.' }),
    el('div', { class: 'advice', role: 'note' }, el('b', { text: 'Take it when you are ready' }),
      el('span', { text: 'Your first score counts: ' + need + ' of ' + n + ' or more is "Solid", less is "Needs review". Nothing is blocked either way. The questions you miss come back first in this chapter\'s reviews.' })), examAdvice());
  const result = el('div', { style: 'display:none' });
  const stay = () => { if (countdown) { clearInterval(countdown); countdown = null; } };
  const toPlanner = (sent) => { stay(); sent.then(() => waitForSync(4000)).then(() => { location.href = '/planner'; }); };
  const practiceBtn = () => el('div', { class: 'row' }, el('button', { class: 'btn', type: 'button', text: 'Practice again (not counted)', onclick: () => { stay(); DATA.exam.forEach((q) => { delete S.picks['exam:' + q.id]; }); save(); go('exam'); } }));
  const firstTry = (r, quiet) => { // the first finished try: counts, ticks the exam, logs a completed run
    S.examFirst = { score: r, of: n, day: todayStr() }; S.done['exam'] = 1; save(); paintNav();
    checkpoint('exam', 'Chapter exam: ' + r + ' / ' + n + ' · ' + examLabel(r));
    if (r < need) moveNextReviewToTomorrow();
    const sent = stopItemTimer(true);
    if (!FROM_PLANNER || quiet) return;
    let left = 6; returning = true;
    const line = el('span', { class: 'muted small', text: 'Back to the planner in ' + left + ' s...' });
    const stayBtn = el('button', { class: 'btn', type: 'button', text: 'Stay here', onclick: () => { stay(); returning = false; line.textContent = ''; stayBtn.remove(); } });
    result.append(el('div', { class: 'row' }, el('button', { class: 'btn primary', type: 'button', text: 'Back to planner', onclick: () => toPlanner(sent) }), stayBtn, line));
    countdown = setInterval(() => { left--; if (left <= 0) toPlanner(sent); else line.textContent = 'Back to the planner in ' + left + ' s...'; }, 1000);
  };
  const update = () => {
    const done = DATA.exam.filter((q) => S.picks['exam:' + q.id] != null).length;
    if (done < n) { result.style.display = 'none'; return; }
    const r = examRight();
    if (!S.examFirst && S.done['exam']) { S.examFirst = { score: r, of: n, day: todayStr() }; save(); } // ticked by the old page: no first score was kept, this try stands in for it
    const first = S.examFirst, liveNow = !loading, practice = !!S.done['exam'] && liveNow;
    result.style.display = 'block';
    if (first && (loading || practice)) {
      result.replaceChildren(
        ...(practice ? [el('p', { class: 'verdict info', text: 'Practice score: ' + r + ' / ' + n + ' (not counted)' })] : []),
        el('p', { class: 'verdict ' + (first.score >= need ? 'good' : 'warn'), text: 'Your first score: ' + first.score + ' / ' + first.of + ' · ' + examLabel(first.score) }), practiceBtn());
      if (practice && !ended) { ended = true; if (itemTimer) itemTimer.planStatus = 'retake'; stopItemTimer(false); }
      return;
    }
    result.replaceChildren(el('p', { class: 'verdict ' + (r >= need ? 'good' : 'warn'), text: 'Score: ' + r + ' / ' + n + ' · ' + examLabel(r) }),
      el('p', { class: 'muted', text: r >= n ? 'Nothing missed. Well done.' : r >= need ? 'The questions you missed come back in this chapter\'s reviews.' : 'No problem. The questions you missed come back first in this chapter\'s reviews, and the next review is moved to tomorrow.' }), practiceBtn());
    if (!ended) { ended = true; firstTry(r, loading); }
    if (liveNow) result.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  DATA.exam.forEach((q, i) => v.append(card(head('Question', (i + 1) + ' of ' + n), ...(q.code ? [pre(q.code)] : []), el('p', { html: mdInline(q.ask) }), mcq('exam:' + q.id, q, null, { showOut: true, onAnswer: update, gotcha: { section: SEC(DATA.parts[DATA.parts.length - 1]), context: 'Mistake · Exam' } })), fb('exam/' + q.id, 'Exam · question ' + (i + 1))));
  v.append(result); update(); loading = false;
  return v;
}

// ---------- review: the D27 rules (9.5.1) and D32 bands (9.5.2) live in engine/rules.js, shared with the server later.
const STAGE_NAME = RULES.STAGE_NAME;
function saveReview(p, r, extra = {}) {
  S.rv[p.id] = r; save();
  enqueue('rv:' + p.id, 'review', { topic: TOPIC, key: p.id, label: 'Part ' + partNo(p) + ': ' + p.title, stage: r.stage, due: r.due, anchor: r.anchor, last: r.last || '', chain: r.chain || 'full',
    stage_before: extra.stage_before, right: extra.right, total: extra.total, band: extra.band == null ? null : extra.band, self_rated: extra.band != null ? 1 : 0, run_id: extra.run_id, mode: RUN_MODE, chapter: 'ch' + DATA.chapter });
  paintNav();
}
function scheduleFirst(p) {
  if (S.rv[p.id]) return;
  const t = todayStr();
  if (!BB.isLocal) {
    S.rv[p.id] = RULES.firstSchedule('full', t); save(); paintNav();
    enqueue('pd:' + p.id, 'part_done', { topic: TOPIC, key: p.id, label: 'Part ' + partNo(p) + ': ' + p.title });
    return; // the server decides the chain (include or skim); its state replaces this guess on the next load
  }
  const chain = S.skimPassed[p.id] ? 'short' : 'full';
  saveReview(p, RULES.firstSchedule(chain, t));
}
const byNum = (a, b) => a.localeCompare(b, undefined, { numeric: true });
const dueIds = () => Object.keys(S.rv).filter((id) => DATA.parts.some((p) => p.id === id) && S.rv[id].due && S.rv[id].due <= todayStr()).sort((a, b) => S.rv[a].due.localeCompare(S.rv[b].due) || byNum(a, b));
const shuffled = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const reviewQs = (p) => RULES.pickReviewQuestions(p, S.qSeen); // the questions a normal Day 1 / Day 3 review asks: the variant not asked last time (RULES.pickVariant)

// D32: a review answer is self-rated in the same six bands. The band decides the move; no model is called.
function wordsReview(p, onResult) {
  const ta = el('textarea', { class: 'words', dir: 'auto', 'aria-label': 'Your answer', placeholder: 'From memory, in your own words…' });
  const rest = el('div'); let sent = false;
  const finish = (band) => { if (sent) return; sent = true; onResult({ ok: band >= 50, band, partId: p.id }); rest.replaceChildren(el('p', { class: 'muted small', text: band >= 50 ? 'Counted as a pass (' + band + ').' : 'Counted as a miss (' + band + ').' })); };
  return card(head('Review', 'Part ' + partNo(p) + ': say it again'), el('div', { html: md(p.sum.ask) }), ta,
    el('div', { class: 'row', style: 'margin-top:8px' }, el('button', { class: 'btn primary', type: 'button', text: 'Show the answer', onclick: () => {
      rest.replaceChildren(el('div', { class: 'say', html: '<b>One good answer:</b> ' + md(p.sum.ref).replace(/^<p>|<\/p>$/g, '') }), el('b', { text: 'Be honest: how close did you get?' }),
        el('ul', null, ...p.sum.points.map((pt) => el('li', { html: md(pt).replace(/^<p>|<\/p>$/g, '') }))),
        el('div', { class: 'row bands' }, ...RULES.BANDS.map((b) => el('button', { class: 'btn band', type: 'button', text: RULES.BAND_LABEL[b], onclick: () => finish(b) }))));
    } })), rest);
}

// A review never asks about a lesson the reader has not had. A part counts when every step is done or it has a review schedule,
// but a "Reviews only" part waits for its first review (that one shows the lesson before it asks).
const taught = (x) => stepsOf(x).every(([s]) => isDone(x.id, s)) || (!!S.rv[x.id] && (!S.cold.includes(x.id) || !!S.coldSeen[x.id]));
// Exam questions are not tied to a part: they join the reviews only after the exam was taken AND every part was taught, also the
// parts hidden for this level (the exam asks about those too).
const reviewExam = () => (S.done['exam'] && DATA.exam && DATA.parts.every(taught) ? DATA.exam : []);

function runReview(host, pid, back) {
  const p = DATA.parts.find((x) => x.id === pid), r = S.rv[pid], stage = r.stage;
  startItemTimer('review', pid, stage); plannerReviewPid = pid; paintPlannerBar();
  const wrap = el('div'), results = [], finishBox = el('div');
  let count = 0;
  const got = (i, res) => { if (results[i] !== undefined) return; results[i] = res; update(); };
  const add = (build) => { const i = count++; wrap.append(build(i)); };
  // `from` = { gk, section, context } for a question that has a Gotchas entry: wrong here adds it, right removes it
  // `hk` = { key: 'pid:qid', which: 'predict'|'twin' }: remember what was asked and if it was right, so the next review asks the OTHER variant (a miss is asked again)
  const mcqCard = (q, i, lab, from, hk) => card(head('Review', lab), ...(q.code ? [pre(q.code)] : []), el('p', { class: 'askq', html: md(q.ask) }), mcq('rv:' + Math.random(), q, null, { ephemeral: true, showOut: true, onAnswer: (ok) => { if (hk) { S.qSeen[hk.key] = { last: hk.which, ok: !!ok }; save(); } got(i, { ok }); }, ...(from ? { gk: from.gk, gotcha: { section: from.section, context: from.context } } : {}) }));
  const doneParts = DATA.parts.filter(taught);
  // Cold part ("Reviews only", never read): a bigger review built by RULES.pickColdCards. Mistakes first, then new cards; a pass is 2 of 3 right.
  const cold = S.cold.includes(pid);
  let coldCards = [];
  if (cold) {
    const keys = [...p.predict.map((q) => p.id + ':' + q.id), ...(p.bug ? [p.id + ':' + p.bug.id] : [])];
    const now = (S.sc && S.sc.now) || {};
    const practical = DATA.practical != null ? !!DATA.practical : DATA.parts.reduce((n, x) => n + x.ex.filter((e) => e.level === 'medium' || e.level === 'hard').length, 0) / Math.max(1, DATA.parts.length) >= 1.5;
    coldCards = RULES.pickColdCards({ part: p, stage, practical, exam: reviewExam(), qHist: S.qSeen,
      seen: [...(S.coldSeen[pid] || []), ...Object.values(S.coldSeen).flat().filter((r) => /^exam:/.test(r))], // an exam question shown in ANY part's review counts as seen (else every part's Day 3 got the same first one)
      openGotchas: [...keys, ...reviewExam().map((q) => 'exam:' + q.id)].filter((k) => S.gotchas[gid(k)]),
      failedNow: [...(p.bug && now[p.id + ':bug'] === 0 ? ['bug'] : []), ...p.ex.map(slotOf).filter((i) => now[p.id + ':ex:' + i] === 0).map((i) => 'ex:' + i)] });
    const nq = coldCards.filter((c) => c.type !== 'look').length;
    let qn = 0;
    const lastSec = SEC(DATA.parts[DATA.parts.length - 1]);
    const lab = (c) => (c.type === 'question' ? 'Question ' + (++qn) + ' · Part ' + partNo(p) : 'Part ' + partNo(p));
    coldCards.forEach((c) => {
      const from = { gk: c.gk, section: SEC(p), context: 'Mistake · Part ' + partNo(p) + ' · ' + p.title };
      if (c.type === 'look') {
        wrap.append(card(head('Look first', 'Part ' + partNo(p) + ': ' + p.title), el('div', { html: md(p.focus) }), el('p', { class: 'muted small', text: 'You have not read this part yet. Read this and the examples, then answer. A wrong answer is fine: it goes to your Gotchas.' })),
          ...(p.worked || []).map((w, j) => workedCard(w, 'Example ' + (j + 1) + ' of ' + p.worked.length)));
      } else if (c.type === 'question') {
        let q, f = from;
        if (/^exam:/.test(c.ref)) { q = (DATA.exam || []).find((x) => 'exam:' + x.id === c.ref); f = { gk: c.gk, section: lastSec, context: 'Mistake · Exam' }; }
        else { const pq = p.predict.find((x) => x.id === c.gk.split(':')[1]); q = c.ref.startsWith('twin:') ? pq && pq.twin : pq; }
        const hk = /^exam:/.test(c.ref) ? null : { key: c.gk, which: c.ref.startsWith('twin:') ? 'twin' : 'predict' };
        if (q) add((i) => mcqCard(q, i, lab(c), f, hk));
      } else if (c.type === 'bug') add((i) => bugCard(p, { review: true, gk: c.gk, onResult: (ok) => { scSet('now', p.id, 'bug', ok); got(i, { ok }); } }));
      else if (c.type === 'exercise') { const idx = +c.ref.slice(3), x = p.ex.find((e, i) => slotOf(e, i) === idx); add((i) => exerciseCard(p.id, x, 'r', null, { review: true, onResult: (ok) => { scSet('now', p.id, 'ex:' + idx, ok); got(i, { ok }); } })); }
      else if (c.type === 'words') add((i) => wordsReview(p, (res) => got(i, res)));
    });
    if (nq) wrap.prepend(el('p', { class: 'muted small', text: nq + ' cards · about ' + Math.round(RULES.coldMinutes(coldCards)) + ' min · 2 of 3 right is a pass.' }));
  }
  if (cold) { /* built above */ }
  else if (stage === 0) reviewQs(p).forEach((it, k, all) => add((i) => mcqCard(it.q, i, 'Question ' + (k + 1) + ' of ' + all.length + ' · Part ' + partNo(p), null, { key: it.key, which: it.ref })));
  else if (stage === 1) {
    if (p.bug) add((i) => bugCard(p, { review: true, gk: p.id + ':' + p.bug.id, onResult: (ok) => { scSet('now', p.id, 'bug', ok); got(i, { ok }); } }));
    reviewQs(p).forEach((it, k, all) => add((i) => mcqCard(it.q, i, 'Question ' + (k + 1) + ' of ' + all.length + ' · Part ' + partNo(p), null, { key: it.key, which: it.ref })));
  } else if (stage === 2) {
    if (p.ex.length) { const x = p.ex[Math.floor(Math.random() * p.ex.length)];
      add((i) => exerciseCard(p.id, x, 'r', null, { review: true, onResult: (ok) => { scSet('now', p.id, 'ex:' + slotOf(x, p.ex.indexOf(x)), ok); got(i, { ok }); } })); }
    add((i) => wordsReview(p, (res) => got(i, res)));
  } else if (stage === 3) {
    const lastSec = SEC(DATA.parts[DATA.parts.length - 1]);
    // one variant per question (never a card and its twin in the same mix)
    const pool = [...doneParts.flatMap((x) => x.predict.map((q) => { const v = RULES.pickVariant(q, S.qSeen[x.id + ':' + q.id]); return { q: v.card, hk: { key: x.id + ':' + q.id, which: v.ref }, from: { gk: x.id + ':' + q.id, section: SEC(x), context: 'Mistake · Part ' + partNo(x) + ' · ' + x.title } }; })),
      ...reviewExam().map((q) => ({ q, from: { gk: 'exam:' + q.id, section: lastSec, context: 'Mistake · Exam' } }))];
    shuffled(pool).slice(0, 5).forEach((it, k, all) => add((i) => mcqCard(it.q, i, 'Mixed question ' + (k + 1) + ' of ' + all.length, it.from, it.hk)));
  } else {
    const others = shuffled(doneParts.filter((x) => x.id !== pid)).slice(0, 2);
    [p, ...others].forEach((x) => add((i) => wordsReview(x, (res) => got(i, res))));
  }
  function update() {
    const n = results.filter((x) => x !== undefined).length;
    if (n < count) { finishBox.replaceChildren(el('p', { class: 'muted small', text: n + ' of ' + count + ' done.' })); return; }
    const pass = cold ? RULES.coldPassed(results.filter((x) => x && x.ok).length, count) : results.every((x) => x && x.ok);
    const mine = cold ? null : results.find((x) => x && x.partId === pid && x.band != null); // cold: the 2/3 rule decides, no self-rating
    const band = mine ? mine.band : null;
    const sim = RULES.nextReview(r, todayStr(), band != null ? { band } : { passed: pass });
    const nextText = sim.stage >= 5 ? 'mastered' : STAGE_NAME[sim.stage] + ' (due ' + sim.due + ')';
    const goneText = sim.stage >= 5 ? 'mastered' : STAGE_NAME[sim.stage];
    finishBox.replaceChildren(el('div', { class: 'verdict ' + (pass ? 'good' : 'bad') },
      pass ? '✔ Review passed. Next: ' + nextText + '.' : '✘ Not this time. This part goes back to ' + goneText + '. The mistakes are in your Gotchas.',
      band != null ? el('div', { class: 'muted small', text: 'You rated this ' + band + ' (' + RULES.BAND_LABEL[band] + '). Self-rated: no points, only your own schedule.' }) : null,
      el('div', { class: 'row', style: 'margin-top:10px' }, el('button', { class: 'btn primary', type: 'button', text: 'Save result', onclick: () => {
        const out = RULES.nextReview(r, todayStr(), band != null ? { band } : { passed: pass });
        if (cold) S.coldSeen[pid] = [...new Set([...(S.coldSeen[pid] || []), ...coldCards.map((c) => c.ref)])]; // these cards are used up; next time new ones come first
        saveReview(p, out, { stage_before: stage, right: results.filter((x) => x && x.ok).length, total: count, band });
        if (FROM_PLANNER) finishRun(true);
        else {
          stopItemTimer(true);
          if (RETURN_TO_LEARN) waitForSync(4000).then(() => { location.href = '/learn'; });
          else back();
        }
      } }))));
  }
  host.replaceChildren(el('div', { class: 'row', style: 'justify-content:space-between' }, el('h2', { style: 'margin:0', html: mdInline('Part ' + partNo(p) + ' · ' + p.title + ' · ' + STAGE_NAME[stage] + ' review') }),
    el('button', { class: 'btn', type: 'button', text: '‹ Back', onclick: () => { stopItemTimer(false); back(); } })), el('p', { class: 'muted', text: cold ? (stage === 0 ? 'First look, then answer. This part is new to you, so this review teaches it.' : 'Your mistakes come first, then new cards. Answer from memory.') + ' A miss goes back two review days (Day 30 → Day 7, Day 14 → Day 3, Day 7 or earlier → Day 1).' : 'No peeking. Answer from memory. A miss goes back two review days (Day 30 → Day 7, Day 14 → Day 3, Day 7 or earlier → Day 1).' }), wrap, finishBox);
  update();
}

function reviewView(startId) {
  const v = el('div'), host = el('div');
  v.append(host);
  function list() {
    const t = todayStr();
    const ids = Object.keys(S.rv).filter((id) => DATA.parts.some((p) => p.id === id)).sort(byNum);
    const due = ids.filter((id) => S.rv[id].due && S.rv[id].due <= t), later = ids.filter((id) => S.rv[id].due && S.rv[id].due > t), mastered = ids.filter((id) => !S.rv[id].due);
    const row = (id, startable) => {
      const q = S.rv[id], p = DATA.parts.find((x) => x.id === id);
      return card(el('div', { class: 'row', style: 'justify-content:space-between' },
        el('div', null, el('b', { html: mdInline('Part ' + partNo(p) + ' · ' + p.title) }), el('div', { class: 'muted small', text: q.stage >= 5 ? 'Mastered' : STAGE_NAME[q.stage] + ' review · due ' + q.due + (q.chain === 'short' ? ' · quick chain' : '') }),
          q.band != null ? el('div', { class: 'muted small', text: 'Your last rating: ' + q.band + ' (' + RULES.BAND_LABEL[q.band] + ')' }) : null),
        startable ? el('button', { class: 'btn primary', type: 'button', text: 'Start review', onclick: () => runReview(host, id, list) }) : el('span', { class: 'chip', text: q.stage >= 5 ? '✔ mastered' : 'not due yet' })));
    };
    host.replaceChildren(el('h2', { text: 'Review', style: 'margin:0 0 4px' }),
      el('p', { class: 'muted', text: 'Every finished part comes back after 1, 3, 7, 14 and 30 days. A pass moves up; a late pass moves up two; a miss goes back two. Answer from memory.' }),
      BB.isLocal && GROUP ? el('p', { class: 'muted small', text: 'Local preview: group ' + GROUP + ' (open the page with ?group=1..4 to change).' }) : null,
      el('h3', { text: 'Due now (' + due.length + ')' }), ...(due.length ? due.map((id) => row(id, true)) : [el('p', { class: 'muted', text: ids.length ? 'Nothing is due today.' : 'No part has started its review yet. Finish all steps of a part and it starts its cycle.' })]),
      ...(later.length ? [el('h3', { text: 'Coming up' }), ...later.map((id) => row(id, false))] : []), ...(mastered.length ? [el('h3', { text: 'Mastered' }), ...mastered.map((id) => row(id, false))] : []));
  }
  list();
  if (startId && S.rv[startId] && DATA.parts.some((p) => p.id === startId)) runReview(host, startId, list);
  return v;
}

// ---------- navigation
const nav = document.getElementById('nav');
function items() {
  const a = DATA.parts.map((p) => ({ id: p.id, label: 'Part ' + partNo(p), sub: p.title, done: () => stepsOf(p).every(([s]) => isDone(p.id, s)), score: () => { const s = partScore(p); return s ? 'now ' + s.now + '/' + s.of : ''; }, flag: () => (S.grades[p.id] && gradeScore(S.grades[p.id]) < 30 ? 'review first' : '') }));
  if (DATA.project) a.push({ id: 'project', label: 'Project', sub: DATA.project.title, done: () => !!S.done['project'] });
  if (DATA.exam) a.push({ id: 'exam', label: 'Exam', sub: DATA.exam.length + ' questions', done: () => !!S.done['exam'] });
  const nd = dueIds().length;
  if (DATA.parts.length) a.push({ id: 'review', label: 'Review', sub: nd ? nd + ' due now' : 'day 1, 3, 7, 14, 30', done: () => false });
  a.push({ id: 'notes', label: 'My notes', sub: 'words · gotchas · stuck', done: () => false });
  return a;
}
function paintNav() {
  nav.replaceChildren(...items().map((it) => {
    const b = el('button', { type: 'button', 'aria-current': S.view === it.id ? 'true' : 'false', onclick: () => go(it.id) },
      el('span', { class: 'tick', text: it.done() ? '✔' : '' }), el('span', null, it.label, el('small', { html: mdInline(it.sub) }), it.flag && it.flag() ? el('span', { class: 'chip bad', text: it.flag() }) : null, it.score && it.score() ? el('span', { class: 'chip', text: it.score() }) : null));
    return b;
  }));
  const [d, t] = totals();
  document.getElementById('barfill').style.width = (t ? (100 * d) / t : 0) + '%';
  const cs = chapterScore();
  document.getElementById('prog').textContent = d + ' / ' + t + ' steps' + (cs ? ' · score now ' + cs.now + ' / 100 (first try ' + cs.first + ')' : '');
  paintPartScore();
  paintDue();
}
// banner above the chapter: how many 1/3/7/14/30-day reviews are due, and a button that starts the first one
function paintDue() {
  const bar = document.getElementById('duebar'), ids = dueIds();
  if (!ids.length || S.view === 'review') { bar.style.display = 'none'; bar.replaceChildren(); return; }
  bar.style.display = '';
  bar.replaceChildren(el('div', { class: 'box' }, el('b', { text: ids.length + (ids.length === 1 ? ' review is due' : ' reviews are due') + ': ' }),
    el('span', { text: ids.slice(0, 4).map((id) => 'Part ' + partNo(DATA.parts.find((x) => x.id === id) || { id })).join(', ') + (ids.length > 4 ? '…' : '') }),
    el('button', { class: 'btn primary', type: 'button', text: ids.length === 1 ? 'Start review' : 'Start reviews', onclick: () => go('review', ids[0]) })));
}
// "Reset progress": clears this page's ticks, answers, code, review schedule and local Gotchas list (browser only).
// The notes and the progress log stay (no server route deletes them), and S.fresh stops the page reading the old log back.
function resetProgress() {
  if (!confirm('Reset all progress for this chapter on this page?\n\nYour answers, ticks, code and review schedule are cleared here. Notes already saved in your notes folder (Gotchas, In my words) stay. This cannot be undone.')) return;
  const queue = {};
  for (const [id, job] of Object.entries(S.queue)) if (id.indexOf('rv:') !== 0 && id.indexOf('cp:') !== 0) queue[id] = job;
  S = { picks: {}, code: {}, tries: {}, done: {}, words: {}, guess: {}, view: DATA.parts.length ? DATA.parts[0].id : DATA.project ? 'project' : 'exam', queue, rv: {}, gotchas: {}, why: {}, grades: {}, fresh: true };
  save(); go(S.view);
}
document.getElementById('reset').addEventListener('click', resetProgress);
// home page links open a chapter at #review or #review/<part>: show the review list now, start that part once the saved state is loaded
let pulled = false, wantStart = '';
function go(id, startId) {
  if (startId) wantStart = '';
  S.view = id; curScore = null; save();
  closeSections();
  const part = DATA.parts.find((p) => p.id === id);
  const lessonLabel = document.getElementById('lesson-label');
  if (lessonLabel) {
    const long = part ? 'Part ' + partNo(part) + ' · ' + part.title : id === 'review' ? 'Review' : id === 'project' ? 'Project' : id === 'exam' ? 'Exam' : 'My notes';
    const short = part ? 'Part ' + partNo(part) : long;
    lessonLabel.replaceChildren(el('span', { class: 'lbl-long', html: mdInline(long) }), el('span', { class: 'lbl-short', text: short }));
  }
  if (part) startItemTimer('part', id, null);
  else if (id === 'review') { if (!itemTimer || itemTimer.kind !== 'review') stopItemTimer(false); }
  else if (id === 'exam' && DATA.exam) startItemTimer('exam', 'exam', null);
  else stopItemTimer(false);
  paintPlannerBar();
  root.replaceChildren(part ? partView(part) : id === 'project' ? projectView() : id === 'review' ? reviewView(startId) : id === 'notes' ? notesView() : examView());
  document.querySelector('.layout').classList.toggle('wide', id === 'project' && !!DATA.project && DATA.project.steps.some((x) => x.kind === 'live'));
  paintNav(); window.scrollTo(0, 0);
}
// P5d: the public chapter page takes the app shell (top bar, search, rail). The local runner keeps its own header.
function wireSections() {
  const btn = document.getElementById('sections-btn'), drawer = document.getElementById('navwrap'), scrim = document.getElementById('sections-scrim');
  if (!btn || !drawer) return;
  btn.addEventListener('click', () => {
    const on = !document.body.classList.contains('sections-open');
    document.body.classList.toggle('sections-open', on);
    btn.setAttribute('aria-expanded', String(on));
    if (scrim) scrim.hidden = !on;
    if (on) { const first = drawer.querySelector('button'); if (first) first.focus(); }
  });
  const x = document.getElementById('sections-close');
  if (x) x.addEventListener('click', closeSections);
  if (scrim) scrim.addEventListener('click', closeSections);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSections(); });
}
// P5d: a real report path on a public chapter page (one line in the server's reports.ndjson). The local runner
// already has the developer feedback boxes, so this control is public-only.
function wireReport() {
  if (!PUBLIC) return;
  const foot = document.querySelector('.lesson-foot');
  if (!foot || document.getElementById('report-open')) return;
  const open = el('button', { class: 'report-open', id: 'report-open', type: 'button', text: 'Report a problem' });
  foot.append(open);
  const dlg = el('dialog', { class: 'report-dialog', id: 'report-dialog', 'aria-labelledby': 'report-h' });
  const ta = el('textarea', { id: 'report-text', 'aria-label': 'What is wrong', rows: '5', maxlength: '4000' });
  const msg = el('p', { class: 'small', id: 'report-msg', role: 'status' });
  const send = el('button', { class: 'btn primary', id: 'report-send', type: 'submit', text: 'Send report' });
  const cancel = el('button', { class: 'btn', type: 'button', text: 'Cancel' });
  const form = el('form', { id: 'report-form' }, el('h2', { id: 'report-h', text: 'Report a problem' }),
    el('p', { class: 'muted small', text: 'Tell us what is wrong on this page: a wrong fact, a code line, a broken control.' }), ta,
    el('div', { class: 'row' }, cancel, send), msg);
  dlg.append(form); document.body.append(dlg);
  cancel.addEventListener('click', () => dlg.close());
  open.addEventListener('click', () => { msg.textContent = ''; ta.value = ''; dlg.showModal(); ta.focus(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = ta.value.trim();
    if (text.length < 3) { msg.className = 'small err'; msg.textContent = 'Write at least a few words.'; return; }
    send.disabled = true; msg.className = 'small muted'; msg.textContent = 'Sending…';
    try {
      const r = await fetch('/api/v1/report', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-BB': '1' },
        body: JSON.stringify({ chapter: 'rust:ch' + DATA.chapter, part: S.view, page: location.pathname + location.hash, text }) });
      if (!r.ok) throw new Error(r.status === 401 ? 'Sign in again to send a report.' : 'Could not send it. Try again later.');
      msg.className = 'small ok'; msg.textContent = 'Thank you. The report is saved.';
      setTimeout(() => dlg.close(), 1000);
    } catch (err) { msg.className = 'small err'; msg.textContent = err.message; }
    send.disabled = false;
  });
}
function closeSections() {
  if (!document.body.classList.contains('sections-open')) return;
  document.body.classList.remove('sections-open');
  const btn = document.getElementById('sections-btn'), scrim = document.getElementById('sections-scrim');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  if (scrim) scrim.hidden = true;
}
if (true) {
  const bar = document.getElementById('appbar');
  if (bar) {
    bar.dataset.pageName = DATA.title || ('Chapter ' + DATA.chapter);
    bar.dataset.crumbs = JSON.stringify([['Learn', '/learn'], ['Chapter ' + pad(DATA.chapter), null], [DATA.title || '', null]]);
    const sc = document.createElement('script'); sc.src = '/learn/app.js'; sc.defer = true; document.head.append(sc);
  }
}
wireSections();
wireReport();
document.getElementById('title').textContent = DATA.title || ('Chapter ' + DATA.chapter);
document.title = DATA.title || ('Chapter ' + DATA.chapter);
// P5: a link back to the app shell on every public chapter page (the local runner is its own app).
if (window.BB_BACKEND === 'public') {
  const row = document.querySelector('.lesson-foot') || document.querySelector('#chapterbar .row');
  if (row && !document.getElementById('bb-home')) {
    const home = document.createElement('a');
    home.id = 'bb-home'; home.className = 'bb-home'; home.href = '/'; home.textContent = 'Home';
    home.setAttribute('aria-label', 'Back to oilamp home');
    row.append(home);
  }
}
document.getElementById('theme').addEventListener('click', () => {
  const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = cur === 'dark' ? 'light' : 'dark';
});
if (!items().some((i) => i.id === S.view)) S.view = DATA.parts.length ? DATA.parts[0].id : DATA.project ? 'project' : 'exam';
// #partno/<N> = the number the page shows ("Part N"). ch10 shows 1-18 but its ids are p1, p3 ... p23, so the Practice links use this form.
function byPartNo(n) { return DATA.parts.find((p) => String(partNo(p)) === String(n)); }
function hashView() {
  const h = location.hash.slice(1).split('/');
  if (h[0] === 'review' && DATA.parts.length) { go('review', h[1] || ''); return; }
  if (h[0] === 'part' && DATA.parts.some((p) => p.id === h[1])) { go(h[1]); return; }
  if (h[0] === 'partno' && byPartNo(h[1])) { go(byPartNo(h[1]).id); return; }
  if (h[0] === 'exam' && DATA.exam) { go('exam'); return; }
  if (h[0] === 'project' && DATA.project) { go('project'); }
}
{ const h = location.hash.slice(1).split('/'); if (h[0] === 'review' && DATA.parts.length) { S.view = 'review'; wantStart = h[1] || ''; } else if (h[0] === 'part' && DATA.parts.some((p) => p.id === h[1])) S.view = h[1]; else if (h[0] === 'partno' && byPartNo(h[1])) S.view = byPartNo(h[1]).id; else if (h[0] === 'exam' && DATA.exam) S.view = 'exam'; else if (h[0] === 'project' && DATA.project) S.view = 'project'; }
window.addEventListener('hashchange', hashView);
if (DATA.chapter === 10) ch10FromOldPage();
go(S.view);
paintSync(); flush(); pull().then(() => { loadCatalog(); loadTint(); }); loadAgents();
loadPlannerBar();
})();
