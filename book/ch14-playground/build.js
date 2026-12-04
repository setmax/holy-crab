#!/usr/bin/env node
// Content check for chapter 14 (More about Cargo). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 14, title: 'More about Cargo', page: 'rust_chapter14_cargo.html',
  runTimeout: 10000, predict: [1, 99, 'at least 1 predict card (easy chapter)'], ladder: ['easy', 'medium', 'hard'], ladderRequired: ['easy', 'hard'], projectSteps: [4, 6],
});
