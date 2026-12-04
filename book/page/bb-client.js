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
