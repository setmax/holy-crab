// Progress keys stay with their exercise (book/plans/versions-and-updates.md, "Saved progress").
// The page saves a tick, the typed code and the score of an exercise under its number: "p1:ex:0" (server key "p1-ex-0").
// That number used to be the exercise's place in the list, so an exercise added in front of another one took over its tick.
// Now the number is a permanent slot. book/plans/progress-keys.json lists the exercise names of every part in slot order,
// and that list only grows. The first release put every exercise in the slot it already had, so old progress needs no conversion.
// Plain CommonJS, no packages. Used by engine/page-output.js (every chapter build) and tools/version-check.js.
'use strict';
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'plans', 'progress-keys.json');
const chapterKey = (n) => 'ch' + String(n).padStart(2, '0');
const readRegistry = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return { chapters: {} }; } };

// The numbered lists of one chapter: the exercises of every part, and the project steps.
const lists = (DATA) => [
  ...(DATA.parts || []).filter((p) => p && Array.isArray(p.ex)).map((p) => [p.id, p.ex]),
  ...(DATA.project && Array.isArray(DATA.project.steps) ? [['project', DATA.project.steps]] : []),
];

// known = names in slot order. Returns the slot of every item: a known name keeps its slot, a new one gets the next free slot.
function slotsFor(known, items) {
  let next = known.length;
  return items.map((x) => { const at = known.indexOf(x.name); return at >= 0 ? at : next++; });
}

// Writes `slot` on an item only where it differs from its place in the list, so a chapter that did not move is unchanged.
function assignSlots(DATA, registry = readRegistry()) {
  const reg = (registry.chapters || {})[chapterKey(DATA.chapter)] || { ex: {} };
  for (const [id, items] of lists(DATA)) {
    slotsFor((reg.ex || {})[id] || [], items).forEach((slot, i) => { if (slot === i) delete items[i].slot; else items[i].slot = slot; });
  }
  return DATA;
}

module.exports = { FILE, chapterKey, readRegistry, lists, slotsFor, assignSlots };
