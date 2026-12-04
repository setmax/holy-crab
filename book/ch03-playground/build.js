#!/usr/bin/env node
// Content check for the opening chapter (ch1-3 "Start"). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md.
// The build itself is shared: ../engine/chapter-build.js (settings below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 3, title: 'Start: your first Rust program', page: 'rust_chapter03_start.html',
  roadmapChapter: 1, runTimeout: 10000, predict: [1, 99, 'at least 1 predict card (easy chapter)'], projectSteps: [4, 6],
});
