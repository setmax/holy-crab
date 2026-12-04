#!/usr/bin/env node
// Content check for chapter 17 (Async). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings and the word guard below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 17, title: 'Async', page: 'rust_chapter17_async.html',
  gate: ['--cap', '160', '--part-quota', '12'],
  examPart: 11, edition: '2024', trpl: true, predict: [2, 3, '2 predict cards (3 at most): template section 1, owner 2026-11-12'], projectSteps: [4, 6],
  // word -> first part where it may appear (0 = anywhere): [regex, first part, message, last part (optional)]
  words: [
  [/\basync\b|\bawait\b/, 1, 'async / await (p1)'],
  [/\bdyn\b/, 11, 'dyn (only in p11, with its early note)'],
  [/\bunsafe\b/, 99, 'unsafe (never in this chapter)'],
  ],
});
