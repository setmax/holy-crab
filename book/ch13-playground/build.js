#!/usr/bin/env node
// Content check for chapter 13 (Closures and iterators). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 13, title: 'Closures and iterators', page: 'rust_chapter13_closures_iterators.html', practical: true,
  gate: ['--part-quota', '13', '--quota-two-worked', '14'],
  runTimeout: 10000, predict: [2, 3, '2 predict cards (3 at most): template section 1, owner 2026-11-12'], ladder: ['easy', 'medium', 'hard'], ladderRequired: ['medium', 'hard'], projectSteps: [4, 6],
});
