#!/usr/bin/env node
// Content check for chapter 11 (Testing). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 11, title: 'Testing', page: 'rust_chapter11_testing.html',
  gate: ['--part-quota', '13'],
  runTimeout: 10000, predict: [1, 2, '1-2 predict cards (template section 1, owner 2026-11-12)'], ladderRequired: ['hard'], projectSteps: [4, 6],
});
