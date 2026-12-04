// Cut + merge for the SHARED ch10 build (owner + Fable, 2026-11-12). Input: the converted old data (shared/convert.js) and shared/plan.json.
// Output: the parts as the shared page gets them (2 predict cards, 1 bug, 1 exercise per part; 3 pairs merged; twins attached), plus everything that was cut.
// It READS the old data and never changes it. No npm packages, no model, no rustc. Problems are returned in `problems` (the build fails on them).
//
// Merged part (plan `merge: ['p1','p2']`): id = the first id; title/brown from the plan; focus, rules, own-words question joined; `from` = the old ids.
//   A card of the second half gets id '<oldPart>_<oldCard>' plus `src` + `oid`, so the old picks and Gotchas keys can still be found (see MIGRATION_JS in build-shared.js).
// Exercise: parts with a ladder keep the MEDIUM one (easy and hard are parked), the others keep their only (easy) one. `keys` = the old checkpoint keys that mean "passed".
// Bug: wrong options lose their `expect` (text only, no rustc run, template section 1); the correct fix keeps it. The `why` text is untouched.
const path = require('path');

const FIELD_ORDER = ['id', 'brown', 'title', 'focus'];

// same expectation shape: a twin of a will-it-compile card must fail/pass the same way (same error code), a stdout twin must print something else
function sameShape(a, b) {
  if (typeof a === 'string') return a === b;
  return b && typeof b === 'object' && b.stdout !== undefined && b.stdout !== a.stdout;
}

// extra = shared/new-cards.js (hook + worked per part; its twins are passed in `twins` by the caller)
function applyPlan(conv, plan, twins, extra = {}) {
  const problems = [];
  const bad = (m) => problems.push(m);
  const old = new Map(conv.parts.map((p) => [p.id, p]));
  const parts = [], exs = {}, parked = { predict: {}, bugs: {}, exercises: {}, twinSources: {}, merged: {} };
  const seenOld = new Set();

  for (const [id, spec] of Object.entries(plan.parts)) {
    const halves = spec.merge || [id];
    const merged = halves.length > 1;
    if (halves[0] !== id) bad(`${id}: the new id must be the first merged id`);
    const src = halves.map((h) => old.get(h));
    if (src.some((s) => !s)) { bad(`${id}: an old part in ${JSON.stringify(halves)} does not exist`); continue; }
    halves.forEach((h) => seenOld.add(h));
    const ref = (r) => {
      const m = /^(p\d+)\.(.+)$/.exec(r);
      if (merged && !m) { bad(`${id}: card ref "${r}" needs a part prefix (merged part)`); return null; }
      const h = m ? m[1] : id, cid = m ? m[2] : r;
      const part = old.get(h), card = part && halves.includes(h) && part.predict.find((q) => q.id === cid);
      if (!card) { bad(`${id}: card "${r}" not found in ${halves.join('+')}`); return null; }
      return { h, cid, card };
    };
    // ---- predict: keep 2, the first spare may become the twin
    const keep = spec.keep.map(ref), spare = spec.spare.map(ref);
    if (keep.includes(null) || spare.includes(null)) continue;
    const all = new Set([...keep, ...spare].map((x) => x.h + '.' + x.cid));
    const want = halves.flatMap((h) => old.get(h).predict.map((q) => h + '.' + q.id));
    if (all.size !== keep.length + spare.length) bad(`${id}: a card is listed twice`);
    for (const w of want) if (!all.has(w)) bad(`${id}: card ${w} is neither kept nor spare`);
    if (keep.length !== 2) bad(`${id}: keep exactly 2 predict cards (quota 9: predict 2)`);
    const mk = (x) => {
      const q = { ...x.card };
      if (x.h !== id) { q.id = x.h + '_' + x.cid; q.src = x.h; q.oid = x.cid; }
      const ov = (spec.override || {})[merged ? x.h + '.' + x.cid : x.cid];
      return ov ? { ...q, ...ov } : q;
    };
    const predict = keep.map(mk);
    let twinSrc = null;
    if (spec.twin) {
      const t = twins[id];
      twinSrc = spec.twinOf === 'keep0' ? keep[0] : spare[0]; // keep0: the twin copies the first KEPT predict card (p17, p19, p20, p21, p23)
      if (!t) bad(`${id}: plan says twin but shared/twins.js has none`);
      else {
        const want0 = merged ? twinSrc.h + '.' + twinSrc.cid : twinSrc.cid;
        if (t.from !== want0) bad(`${id}: twin must copy the ${spec.twinOf === 'keep0' ? 'first kept' : 'first spare'} card ${want0}, not ${t.from}`);
        const { from, ...card } = t;
        if (card.code === twinSrc.card.code) bad(`${id}: the twin code is the same as ${want0}`);
        if (!sameShape(twinSrc.card.expect, card.expect)) bad(`${id}: the twin expectation ${JSON.stringify(card.expect)} does not fit ${want0} (${JSON.stringify(twinSrc.card.expect)})`);
        if (!card.say) bad(`${id}: the twin needs a say`);
        if (!Array.isArray(card.options) || card.options.length < 2 || !Number.isInteger(card.answer)) bad(`${id}: the twin needs options and an answer`);
        predict[0] = { ...predict[0], twin: card };
        parked.twinSources[id] = twinSrc.card;
      }
    } else if (twins[id]) bad(`${id}: shared/twins.js has a twin but the plan says none`);
    parked.predict[id] = spare.filter((x) => !(spec.twin && x === twinSrc)).map((x) => ({ from: x.h, ...x.card }));

    // ---- bug: one card; wrong options become text
    const bugHalf = merged ? spec.bug : id;
    if (!halves.includes(bugHalf)) bad(`${id}: "bug" must name one of ${halves.join(', ')}`);
    const bsrc = (old.get(bugHalf) || {}).bug;
    const bug = { ...bsrc, ...(bugHalf !== id ? { src: bugHalf } : {}), options: (bsrc ? bsrc.options : []).map((o) => { const { expect, ...rest } = o; return o.correct ? o : rest; }) };
    parked.bugs[id] = halves.filter((h) => h !== bugHalf).map((h) => old.get(h).bug);

    // ---- exercise: one (medium where a ladder exists)
    const exHalf = merged ? spec.ex : id;
    if (!halves.includes(exHalf)) bad(`${id}: "ex" must name one of ${halves.join(', ')}`);
    const ladder = conv.exs[exHalf] || {};
    const level = ladder.medium ? 'medium' : 'easy';
    const exKeys = {};
    halves.forEach((h) => { const hl = (conv.exs[h] || {}).medium; exKeys[h] = hl ? [h + '-ex2', h + '-ex'] : [h + '-ex', h + '-ex1']; });
    if (!ladder[level]) bad(`${id}: no ${level} exercise in ${exHalf}`);
    exs[id] = { [level]: { ...ladder[level], src: exHalf, keys: exKeys[exHalf], st: 'ex-' + exHalf } };
    parked.exercises[id] = [];
    halves.forEach((h) => Object.entries(conv.exs[h] || {}).forEach(([lv, e]) => { if (!(h === exHalf && lv === level)) parked.exercises[id].push({ from: h, level: lv, ...e }); }));

    // ---- text
    const join = (f) => src.map(f);
    const sum = merged
      ? { ask: 'Answer both questions.\n\n' + join((p, i) => `(${i + 1}) ${p.sum.ask}`).join('\n\n'), ref: join((p) => p.sum.ref).join('\n\n'), points: join((p) => p.sum.points).flat(), src: id }
      : { ...src[0].sum };
    // ---- rules: a merged part may list the lines it keeps (old part:index), at most 5
    let rules = join((p) => p.rules).flat();
    if (spec.rules) {
      rules = spec.rules.map((x) => { const m = /^(p\d+):(\d+)$/.exec(x), o = m && old.get(m[1]); if (!o || !halves.includes(m[1]) || !o.rules[+m[2]]) { bad(`${id}: rules ref "${x}" does not exist`); return ''; } return o.rules[+m[2]]; });
      if (rules.length > 5) bad(`${id}: ${rules.length} rules lines (max 5)`);
    }
    const ex2 = extra[id] || {};
    const part = {
      id, brown: merged ? spec.brown : src[0].brown, title: merged ? spec.title : src[0].title,
      focus: join((p) => p.focus).join(' '), ...(ex2.hook ? { hook: ex2.hook } : {}), ...(ex2.worked ? { worked: ex2.worked } : {}), predict, rules, codes: [], bug, sum, exKeys,
      ...(merged ? { from: halves } : {}),
    };
    if (merged) parked.merged[id] = halves;
    parts.push(part);
  }
  for (const h of old.keys()) if (!seenOld.has(h)) bad(`old part ${h} is not in the plan (it would vanish)`);
  return { parts, exs, parked, problems };
}

module.exports = { applyPlan };
