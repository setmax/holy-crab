#!/usr/bin/env node
// Content check for chapter 5 (Structs). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings and the word guard below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 5, title: 'Structs', page: 'rust_chapter05_structs.html', practical: true,
  gate: ['--cap', '95', '--part-quota', '10', '--fixed', '25'],
  // word -> first part where it may appear (0 = anywhere): [regex, first part, message, last part (optional)]
  words: [
  // [regex, first part where it may appear, message, last part where it may appear (optional; the exam and project, parts 7, are exempt)]
  [/\.\.\w+\s*\}|\bstruct update\b/i, 2, 'struct update syntax ..other (from p2)'],
  [/(?:^|\n)\s*(?:pub\s+)?struct\s+[A-Z]\w*\s*[(;]|\btuple struct|\bunit-like/, 2, 'tuple struct / unit-like struct (from p2)'],
  [/#\[derive|\bderive\b|\bDebug\b|\{:#\?\}/, 3, 'derive / Debug / {:#?} (from p3)'],
  [/\bDisplay\b/, 3, 'Display (only p3: its bug card and rules line)', 3],
  [/(?:^|\n)\s*impl\s+[A-Z]|&mut self\b|&self\b|\bmethods?\b/, 4, 'impl block / &self / &mut self / method (from p4)'],
  [/\bfn\s+\w+\s*\(\s*(?:mut\s+)?self\b/, 5, 'a method that takes self by value (from p5)'],
  [/\bSelf\b|\bassociated function|\bType::/, 6, 'Self / associated function (from p6)'],
  [/\bimpl\s+\w+\s+for\b/, 99, 'impl Trait for (chapter 10)'],
  [/'a\b|\blifetime/, 99, 'lifetimes (chapter 10)'],
  [/\bdbg!/, 99, 'dbg! (a rules line at most)'],
  [/\.parse\b|(?:^|\n)\s*use\s+(?!super::\*)/, 99, 'parse / use (not in this chapter)'],
  [/\|\w*\|/, 99, 'closures (later chapter)'],
  ],
});
