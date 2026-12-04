#!/usr/bin/env node
// Content check for chapter 9 (Error handling). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings and the word guard below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 9, title: 'Error handling', page: 'rust_chapter09_error_handling.html', practical: true,
  gate: ['--cap', '95', '--part-quota', '10', '--fixed', '25'],
  // word -> first part where it may appear (0 = anywhere): [regex, first part, message, last part (optional)]
  words: [
  [/\bunwrap_or_else\b|\bunwrap_or\b/, 99, 'unwrap_or_else / unwrap_or (closures and defaults wait for later chapters; use match)'],
  [/\bResult\b|\bOk\(|\bErr\(|\.parse\b|\bIntErrorKind\b|\bParseIntError\b/, 2, 'Result / Ok / Err / parse (from p2; p1 has no Result)'],
  [/\.unwrap\(\)|\.expect\(/, 3, 'unwrap / expect (from p3)'],
  [/[)\w]\?;|\)\?\./, 4, 'the ? operator (from p4)'],
  [/\bBox\s*<\s*dyn\b/, 5, 'Box<dyn Error> (from p5)'],
  [/\bimpl\s+From\b|\bFrom\s*</, 99, 'From / impl From (chapter 10)'],
  ],
});
