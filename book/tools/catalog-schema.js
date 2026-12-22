#!/usr/bin/env node
// The shapes of the book-side catalog (TECH-SPEC 5.1), the tag files (5.2) and placement.json (5.1/11.2).
// One place for the rules; catalog-build.js, check-tags.js and catalog-check.js all use it. No npm, no model, no files read here
// except the ones a caller hands in (the one exception is readData, which parses a built dist/data file).
//
// Rules this file enforces (a string list comes back; empty = valid):
//   catalog:  schema 1; book; hash = sha256 of the canonical content; chapters in order; unique ids everywhere;
//             part kind/role/skim_check; question kind/tier (tier required for quiz/exercise/review); no answer text in the
//             public catalog (placement content stays in placement.json); words questions carry model_answer; one exam part
//             with its 15 questions (ch12/ch21: 5/10), project/live steps, cards = the planner time count.
//   tags:     one entry for every part (data parts, or the live-step names of ch12/ch21); one role; the cards map covers every
//             predict, bug and exercise card exactly, with a tier; no other card ids.
//   placement: 20 scored items (4 per group A-E) + 8 or more spares; pos 1-4; 4 options; answer = the index of the option that
//             contains `check`; a part that exists in the catalog.
const crypto = require('crypto');

const SCHEMA = 1;
const BOOK = 'rust';
const ROLES = ['core', 'bridge', 'refresher', 'skimmable', 'deep-dive'];
const PART_KINDS = ['part', 'exam', 'project', 'live'];
const STEP_KINDS = ['hook', 'worked', 'rules', 'step', 'crate', 'live'];
const Q_KINDS = ['quiz', 'exam', 'review', 'exercise', 'placement', 'words'];
const TIERS = ['basic', 'standard', 'stretch'];
const TIER_RANK = { basic: 0, standard: 1, stretch: 2 };
const GROUPS = [1, 2, 3, 4];
const PGROUPS = ['A', 'B', 'C', 'D', 'E'];

// ---- small helpers -------------------------------------------------------------------------------------------------
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const isInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && (hi === undefined || v <= hi);
const arr = (v) => (Array.isArray(v) ? v : []);
const dup = (list) => list.filter((x, i) => list.indexOf(x) !== i);
const uniqPairs = (a) => [...new Set(a)];

// Canonical JSON (sorted keys) is what the catalog hash covers: same content -> same hash, on every machine.
function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (isObj(value)) return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  return JSON.stringify(value);
}
const hashOf = (content) => crypto.createHash('sha256').update(canonical(content)).digest('hex');

// window.DATA = {...};  -> the object
function readData(file) {
  const s = require('fs').readFileSync(file, 'utf8');
  const m = /^window\.DATA\s*=\s*([\s\S]*?);?\s*$/.exec(s.trim());
  if (!m) throw new Error(`${file}: not a window.DATA file`);
  return JSON.parse(m[1]);
}

// Exercise card ids follow the permanent slot of the exercise (engine/progress-keys.js), not its place in the list.
const slotOf = (x, i) => (x && x.slot != null ? x.slot : i);
const exId = (x, i) => 'ex' + (slotOf(x, i) + 1);

// The card ids of one built part, by kind. Used by catalog-build (question ids) and check-tags (coverage).
// tierNeeded = the cards that must carry a tier: predict (quiz), bug (quiz), exercise. hook/worked/words never do.
function partCards(p) {
  const worked = arr(p.worked).filter((w) => w);
  const predict = arr(p.predict).filter((q) => q);
  const ex = arr(p.ex).filter((x) => x);
  return {
    worked,
    predict,
    bug: p.bug || null,
    ex,
    tierNeeded: [...predict.map((q) => q.id), ...(p.bug ? [p.bug.id] : []), ...ex.map((x, i) => exId(x, i))],
    hook: p.hook || null,
    words: p.sum ? 'words' : null,
    // the planner time count, the same formula as runner/learn.js partCards() (kept in step on purpose)
    count: (p.hook ? 1 : 0) + worked.length + predict.length + (p.bug ? 1 : 0) + ex.length + 1,
  };
}

// ---- catalog -------------------------------------------------------------------------------------------------------
function validateCatalog(cat, opts = {}) {
  const e = [];
  const push = (m) => e.push(m);
  if (!isObj(cat)) return ['catalog: not an object'];
  if (cat.schema !== SCHEMA) push(`catalog.schema must be ${SCHEMA}`);
  if (cat.book !== BOOK) push(`catalog.book must be "${BOOK}"`);
  if (!isStr(cat.rust_version)) push('catalog.rust_version must be a non-empty string');
  if (!isStr(cat.built_at) || isNaN(Date.parse(cat.built_at))) push('catalog.built_at must be an ISO date');
  const chapters = arr(cat.chapters);
  if (!chapters.length) push('catalog.chapters is empty');
  const aliases = arr(cat.aliases);
  if (cat.hash !== hashOf({ chapters, aliases })) push('catalog.hash does not match the content (run catalog-build)');

  const chapterIds = [], numbers = [], partIds = [], stepIds = [], questionIds = [];
  for (const c of chapters) {
    const where = `chapter ${c && c.id}`;
    if (!isStr(c.id) || !/^rust:ch\d+$/.test(c.id)) { push(`${where}: bad id`); continue; }
    chapterIds.push(c.id);
    if (!isInt(c.number, 1, 99)) push(`${where}: bad number`);
    else numbers.push(c.number);
    if (!isStr(c.title)) push(`${where}: bad title`);
    if (!isStr(c.slug) || !/^[a-z0-9-]+$/.test(c.slug)) push(`${where}: slug must be lower-case a-z0-9-`);
    if (!isInt(c.program_count, 0)) push(`${where}: program_count must be 0 or more`);
    const parts = arr(c.parts);
    if (!parts.length) push(`${where}: no parts`);
    const kinds = parts.map((p) => p && p.kind);
    if (!kinds.includes('exam')) push(`${where}: no exam part`);
    if (kinds.filter((k) => k === 'exam').length > 1) push(`${where}: more than one exam part`);
    const needExam = /^rust:ch(12|21)$/.test(c.id) ? null : 15;
    for (const p of parts) {
      const pw = `${where} ${p && p.id}`;
      if (!isStr(p.id) || !p.id.startsWith(c.id + ':')) { push(`${pw}: id must start with ${c.id}:`); continue; }
      partIds.push(p.id);
      if (!isInt(p.number, 1) || p.number > 99) push(`${pw}: bad number`);
      if (!isStr(p.title)) push(`${pw}: bad title`);
      if (!PART_KINDS.includes(p.kind)) push(`${pw}: kind must be one of ${PART_KINDS.join('/')}`);
      if (!ROLES.includes(p.role)) push(`${pw}: role must be one of ${ROLES.join('/')}`);
      if (!isInt(p.cards, 0)) push(`${pw}: cards must be 0 or more`);
      if (p.skim_check !== null && p.skim_check !== undefined && !isStr(p.skim_check)) push(`${pw}: skim_check must be null or an id`);
      const steps = arr(p.steps), qs = arr(p.questions);
      for (const s of steps) {
        if (!isStr(s.id) || !s.id.startsWith(p.id + ':')) push(`${pw}: step id must start with ${p.id}:`);
        else stepIds.push(s.id);
        if (!STEP_KINDS.includes(s.kind)) push(`${pw} step ${s && s.id}: kind must be one of ${STEP_KINDS.join('/')}`);
      }
      for (const q of qs) {
        const qw = `${pw} ${q && q.id}`;
        if (!isStr(q.id) || !q.id.startsWith(p.id + ':')) { push(`${qw}: question id must start with ${p.id}:`); continue; }
        questionIds.push(q.id);
        if (!Q_KINDS.includes(q.kind)) push(`${qw}: kind must be one of ${Q_KINDS.join('/')}`);
        if (q.tier !== null && q.tier !== undefined && !TIERS.includes(q.tier)) push(`${qw}: tier must be null or one of ${TIERS.join('/')}`);
        if (['quiz', 'exercise', 'review'].includes(q.kind) && !TIERS.includes(q.tier)) push(`${qw}: a ${q.kind} question needs a tier`);
        if (q.kind === 'words' && !isStr(q.model_answer)) push(`${qw}: a words question needs model_answer`);
        if (q.kind === 'placement' && (q.prompt || q.options || q.answer !== undefined)) push(`${qw}: placement content must stay out of the public catalog`);
        for (const k of ['prompt', 'options', 'answer', 'expect']) if (q[k] !== undefined && q.kind !== 'placement') push(`${qw}: "${k}" does not belong in the public catalog`);
      }
      const quiz = qs.filter((q) => q.kind === 'quiz' || q.kind === 'review');
      if (p.skim_check != null) {
        const q = qs.find((x) => x.id === p.skim_check);
        if (!q) push(`${pw}: skim_check ${p.skim_check} is not a question of this part`);
        else if (!quiz.includes(q)) push(`${pw}: skim_check must be a predict or fix-the-bug (quiz/review) question`);
      }
      if (p.kind === 'exam') {
        const ex = qs.filter((q) => q.kind === 'exam').length;
        if (!ex) push(`${pw}: the exam part has no questions`);
        if (needExam !== null && ex !== needExam) push(`${pw}: the chapter exam has ${ex} questions, expected ${needExam}`);
      }
      if (p.kind === 'project' && !steps.length && !qs.length && !p.cards) push(`${pw}: a project part needs steps, questions or cards`);
      if (p.kind === 'live' && !steps.length && !qs.length && !p.cards) push(`${pw}: a live part needs steps, questions or cards`);
      if (p.kind === 'part' && p.skim_check != null && !['core', 'skimmable'].includes(p.role)) push(`${pw}: only core and skimmable parts need a skim_check`);
    }
  }
  for (const [name, list] of [['chapter id', chapterIds], ['chapter number', numbers], ['part id', partIds], ['step id', stepIds], ['question id', questionIds]]) {
    const d = dup(list);
    if (d.length) push(`duplicate ${name}(s): ${uniqPairs(d).slice(0, 5).join(', ')}`);
  }
  for (const a of aliases) {
    if (!isObj(a) || !isStr(a.old) || !isStr(a.new)) push('alias needs old and new ids');
    else if (a.old === a.new) push(`alias ${a.old} points at itself`);
    else if (!partIds.includes(a.new) && !questionIds.includes(a.new) && !chapterIds.includes(a.new) && !stepIds.includes(a.new)) push(`alias ${a.old} -> ${a.new}: the new id is not in the catalog`);
  }
  const dAlias = dup(aliases.map((a) => a && a.old));
  if (dAlias.length) push(`duplicate alias old id(s): ${uniqPairs(dAlias).join(', ')}`);
  if (opts.expectChapters !== undefined) {
    const n = opts.expectChapters;
    if (chapters.length !== n) push(`catalog has ${chapters.length} chapters, expected ${n}`);
  }
  return e;
}

// ---- tags ----------------------------------------------------------------------------------------------------------
// data = one chapter's built DATA. `partKeys` = the keys a tag file may use: data parts, or live-step names for ch12/ch21.
function tagPartKeys(data) {
  const parts = arr(data.parts);
  if (parts.length) return parts.map((p) => ({ key: p.id, part: p }));
  const steps = arr(data.project && data.project.steps);
  return steps.map((s) => ({ key: s.name, part: s }));
}
function validateTags(tags, data, chapter) {
  const e = [];
  const push = (m) => e.push(`ch${String(chapter).padStart(2, '0')} tags: ${m}`);
  if (!isObj(tags)) return [...e, 'tags: the file must be one object { "<part id>": { role, cards } }'];
  const keys = tagPartKeys(data);
  const known = new Set(keys.map((k) => k.key));
  for (const k of Object.keys(tags)) if (!known.has(k)) push(`unknown part "${k}" (this chapter has: ${[...known].join(', ')})`);
  for (const { key, part } of keys) {
    const t = tags[key];
    const where = `part ${key}`;
    if (!isObj(t)) { push(`${where}: missing (every part needs one entry)`); continue; }
    if (!ROLES.includes(t.role)) push(`${where}: role must be one of ${ROLES.join('/')}`);
    const extra = Object.keys(t).filter((k) => !['role', 'cards', 'skim_check'].includes(k));
    if (extra.length) push(`${where}: unknown key(s) ${extra.join(', ')}`);
    const cards = t.cards;
    if (!isObj(cards)) { push(`${where}: cards must be an object`); continue; }
    // live steps have no predict/bug/ex cards; their tags only carry the role
    const have = partCards(part);
    const need = new Set(have.tierNeeded);
    for (const [id, tier] of Object.entries(cards)) {
      if (!need.has(id)) push(`${where}: card "${id}" is not a predict, bug or exercise card (this part has: ${[...need].join(', ') || 'none'})`);
      if (!TIERS.includes(tier)) push(`${where}: card "${id}" tier must be one of ${TIERS.join('/')}`);
    }
    for (const id of need) if (!(id in cards)) push(`${where}: card "${id}" has no tier`);
    const reviewIds = [...have.predict.map((q) => q.id), ...(have.bug ? [have.bug.id] : [])];
    if (t.skim_check !== undefined) {
      if (!isStr(t.skim_check)) push(`${where}: skim_check must be a card id`);
      else if (!reviewIds.includes(t.skim_check)) push(`${where}: skim_check "${t.skim_check}" is not a predict or bug card of this part`);
      else if (!['core', 'skimmable'].includes(t.role)) push(`${where}: only core and skimmable parts carry skim_check (role is ${t.role})`);
      else {
        const top = Math.max(...reviewIds.map((id) => (id in cards ? TIER_RANK[cards[id]] : -1)));
        if (TIER_RANK[cards[t.skim_check]] !== top) push(`${where}: skim_check must sit at the highest tier of this part's predict/bug cards`);
      }
    }
    if (['core', 'skimmable'].includes(t.role) && !t.skim_check && reviewIds.length) push(`${where}: a ${t.role} part with predict/bug cards needs a skim_check`);
  }
  return e;
}

// ---- placement -----------------------------------------------------------------------------------------------------
function validatePlacement(pl) {
  const e = [];
  const push = (m) => e.push('placement: ' + m);
  if (!isObj(pl)) return ['placement: not an object'];
  if (pl.schema !== SCHEMA) push(`schema must be ${SCHEMA}`);
  if (pl.book !== BOOK) push(`book must be "${BOOK}"`);
  const items = arr(pl.items);
  if (!items.length) push('items is empty');
  const ids = [];
  const byGroup = Object.fromEntries(PGROUPS.map((g) => [g, { scored: 0, spare: 0 }]));
  for (const it of items) {
    const w = `item ${it && it.id}`;
    if (!isStr(it.id)) { push(`${w}: bad id`); continue; }
    ids.push(it.id);
    if (!PGROUPS.includes(it.pgroup)) push(`${w}: pgroup must be A-E`);
    else byGroup[it.pgroup][it.spare ? 'spare' : 'scored']++;
    if (!isInt(it.pos, 1, 4)) push(`${w}: pos must be 1-4`);
    if (it.spare !== 0 && it.spare !== 1) push(`${w}: spare must be 0 or 1`);
    if (!isStr(it.part)) push(`${w}: part is required`);
    if (!isStr(it.ask)) push(`${w}: ask is required`);
    if (it.code !== undefined && typeof it.code !== 'string') push(`${w}: code must be a string`);
    if (it.expect !== undefined && !isObj(it.expect)) push(`${w}: expect must be an object when present`);
    if (!Array.isArray(it.options) || it.options.length !== 4 || !it.options.every((o) => isStr(o))) push(`${w}: need 4 text options`);
    if (!isInt(it.answer, 0, 3)) push(`${w}: answer must be 0-3`);
    else if (Array.isArray(it.options) && isStr(it.check) && !String(it.options[it.answer] || '').includes(it.check)) push(`${w}: option ${it.answer} does not contain check "${it.check}"`);
    if (!isStr(it.check)) push(`${w}: check is required (the text the right option must contain)`);
    if (!isStr(it.say)) push(`${w}: say (why) is required`);
  }
  const d = dup(ids);
  if (d.length) push(`duplicate id(s): ${uniqPairs(d).join(', ')}`);
  let scored = 0, spares = 0;
  for (const g of PGROUPS) {
    scored += byGroup[g].scored;
    spares += byGroup[g].spare;
    if (byGroup[g].scored !== 4) push(`group ${g} has ${byGroup[g].scored} scored items (need 4)`);
  }
  if (scored !== 20) push(`${scored} scored items (need 20)`);
  if (spares < 8) push(`${spares} spares (need at least 8)`);
  return e;
}

module.exports = {
  SCHEMA, BOOK, ROLES, PART_KINDS, STEP_KINDS, Q_KINDS, TIERS, TIER_RANK, GROUPS, PGROUPS,
  canonical, hashOf, isObj, isStr, isInt, arr, dup, uniqPairs,
  readData, slotOf, exId, partCards, tagPartKeys, validateCatalog, validateTags, validatePlacement,
};
