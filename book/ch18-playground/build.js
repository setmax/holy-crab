#!/usr/bin/env node
// Content check for chapter 18 (OOP and trait objects). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings and the word guard below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 18, title: 'OOP and trait objects', page: 'rust_chapter18_oop.html',
  gate: ['--cap', '160', '--part-quota', '12'],
  examPart: 11, edition: '2024', trpl: true, predict: [2, 3, '2 predict cards (3 at most): template section 1, owner 2026-11-12'], projectSteps: [4, 6],
  // word -> first part where it may appear (0 = anywhere): [regex, first part, message, last part (optional)]
  words: [
  [/\basync\b|\bawait\b|\bthread\b|\bunsafe\b|\bRc\b|\bRefCell\b|\bArc\b/, 99, 'async / thread / unsafe / Rc / RefCell / Arc (never in this chapter)'],
  [/\bdyn\b/, 4, 'dyn (from p4)'],
  [/\bvtable\b/, 5, 'vtable (from p5)'],
  [/self\s*:\s*Box\s*<\s*Self\s*>/, 8, 'self: Box<Self> (from p8)'],
  [/\.take\(\)/, 9, 'take() (from p9)'],
  [/\.as_ref\(\)/, 10, 'as_ref() (from p10)'],
  ],
});
