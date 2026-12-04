#!/usr/bin/env node
// Content check for chapter 6 (Enums and match). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings and the word guard below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 6, title: 'Enums and match', page: 'rust_chapter06_enums_match.html', practical: true,
  gate: ['--cap', '95', '--part-quota', '10', '--fixed', '25'],
  // word -> first part where it may appear (0 = anywhere): [regex, first part, message, last part (optional)]
  words: [
  // [regex, first part where it may appear, message, last part where it may appear (optional; the exam and project, parts 7, are exempt)]
  [/\bOption\b|\bSome\b|\bNone\b/, 2, 'Option / Some / None (from p2)'],
  [/\bmatch\s+[&\w(][\w.()]*\s*\{/, 3, 'a match expression (from p3)'],
  [/\b_\s*=>|\bE0004\b|\bexhaustive/i, 4, 'catch-all arm _ / E0004 / exhaustive (from p4)'],
  [/\bOrdering\b|\.cmp\(/, 4, 'Ordering / .cmp (from p4)'],
  [/\bmatch\s+&|\bpartial move/, 5, 'match &x / partial move (from p5)'],
  [/\bif\s+let\b|\blet\s+Some\(.*\belse\b|\bmatches!|\bE0005\b|\brefutable/, 6, 'if let / let...else / matches! / E0005 (from p6)'],
  [/\.unwrap\(|\.expect\(|\bResult\b|\bOk\(|\bErr\(/, 99, 'unwrap / expect / Result (chapter 9)'],
  [/\b[A-Z]\w*(?:::\w+)?\s*[!=]=\s*[A-Z]\w*::|\bassert_eq!\(\s*[A-Z]\w*::/, 99, '== on enum values / assert_eq! on an enum (needs PartialEq, chapter 10)'],
  [/\bimpl\s+\w+\s+for\b/, 99, 'impl Trait for (chapter 10)'],
  [/'a\b|\blifetime|\bgeneric/, 99, 'lifetimes / generic (chapter 10)'],
  [/\bdbg!/, 99, 'dbg! (a rules line at most)'],
  [/\.parse\b|(?:^|\n)\s*use\s+(?!super::\*)/, 99, 'parse / use (not in this chapter)'],
  [/\|\w*\|/, 99, 'closures (later chapter)'],
  ],
});
