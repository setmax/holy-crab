#!/usr/bin/env node
// Content check for chapter 15 (Smart pointers). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 15, title: 'Smart pointers', page: 'rust_chapter15_smart_pointers.html', practical: true,
  runTimeout: 10000, predict: [2, 3, '2 predict cards (3 at most): template section 1, owner 2026-11-12'], ladder: ['easy', 'medium', 'hard'], projectSteps: [4, 6],
});
