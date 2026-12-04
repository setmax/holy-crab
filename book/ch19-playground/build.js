#!/usr/bin/env node
// Content check for chapter 19 (Patterns and matching). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings and the word guard below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 19, title: 'Patterns and matching', page: 'rust_chapter19_patterns.html',
  gate: ['--cap', '95', '--part-quota', '10', '--fixed', '18'],
  examPart: 8, predict: [1, 2, 'easy chapter: 1 predict card (2 at most), template section 2'],
  // word -> first part where it may appear (0 = anywhere): [regex, first part, message, last part (optional)]
  words: [
  [/\basync\b|\bawait\b|\bthread\b|\bunsafe\b|\bdyn\b|\bRc\b|\bRefCell\b|\bArc\b/, 99, 'async / thread / unsafe / dyn / Rc / RefCell / Arc (never in this chapter)'],
  [/\bref\s+(?:mut\s+)?\w/, 99, 'the ref keyword (never taught: use & instead)'],
  [/\bwhile\s+let\b/, 1, 'while let (from p1)'],
  [/\.\.=/, 4, 'range patterns ..= (from p4)'],
  [/\w\s*@\s*[\w.]/, 8, 'the @ binding (from p8)'],
  ],
});
