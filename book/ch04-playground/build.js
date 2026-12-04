#!/usr/bin/env node
// Content check for chapter 4 (Ownership). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings and the word guard below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 4, title: 'Ownership', page: 'rust_chapter04_ownership.html',
  gate: ['--cap', '160', '--part-quota', '12', '--fixed', '25'],
  lastPart: 11,
  // word -> first part where it may appear (0 = anywhere): [regex, first part, message, last part (optional)]
  words: [
  // [regex, first part where it may appear, message, last part where it may appear (optional; the exam and project, parts 7, are exempt)]
  [/\.unwrap\(|\.expect\(|\bResult\b|\bOk\(|\bErr\(|\bOption\b|\bSome\(|\bNone\b/, 99, 'Option / unwrap / Result (chapters 6 and 9)'],
  [/\.map\(|\.collect\(|\.count\(\)|\.sum\(|\.copied\(|\.cloned\(|\.filter\(|\.sort|\.fold\(|\.rev\(\)|\.iter\(\)|\.chars\(\)|\.bytes\(\)/, 99, 'iterator methods / chars (later chapters)'],
  [/\bimpl\b|\btrait\b|\bstruct\b|\benum\b|\bdyn\b|\bRc\b|\bArc\b|\bthread::|\bunsafe\b/, 99, 'impl / trait / struct / enum / dyn / Rc / thread (later chapters)'],
  [/(?<![\w'])'a\b(?!')|\bgeneric|<\s*T\s*>/, 99, "the 'a syntax / generics (chapter 10)"],
  [/\bdbg!|\.parse\b|(?:^|\n)\s*use\s+(?!super::\*)/, 99, 'dbg! / parse / use (not in this chapter)'],
  [/(?<!\|)\|\s*\w+\s*\|(?!\|)/, 99, 'closures (later chapter)'],
  [/\bmatch\b|\bif\s+let\b|\bwhile\s+let\b/, 99, 'match / if let (chapter 6)'],
  ],
});
