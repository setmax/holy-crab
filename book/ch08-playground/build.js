#!/usr/bin/env node
// Content check for chapter 8 (Common Collections). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings and the word guard below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 8, title: 'Common Collections', page: 'rust_chapter08_collections.html', practical: true,
  gate: ['--cap', '95', '--part-quota', '10', '--fixed', '25'],
  // word -> first part where it may appear (0 = anywhere): [regex, first part, message, last part (optional)]
  words: [
  // [regex, first part where it may appear, message, last part where it may appear (optional; the exam and project, parts 7, are exempt)]
  [/\bfor\s+\w+\s+in\s+&|\.iter(?:_mut)?\(\)\s*\{|\bdereferenc|\*\w+\s*[+\-*]?=/, 2, 'a loop over &v / &mut v / * on a loop variable (from p2)'],
  [/\.push_str\(/, 3, '.push_str (from p3)'],
  [/\.chars\(\)|\.bytes\(\)|\bUTF-8\b|\bgrapheme|\bscalar value|\bchar boundary/i, 4, 'chars / bytes / UTF-8 / grapheme (from p4)'],
  [/\bHashMap\b|\bhash ?maps?\b/i, 5, 'HashMap (from p5)'],
  [/\.entry\(|\bor_insert\b/, 6, 'entry / or_insert (from p6)'],
  [/\.unwrap\(|\.expect\(|\bResult\b|\bOk\(|\bErr\(|\.unwrap_or/, 99, 'unwrap / expect / Result (chapter 9)'],
  [/\.map\(|\.collect\(|\.count\(\)|\.sum\(|\.copied\(|\.cloned\(|\.filter\(|\.sort|or_insert_with|\.fold\(|\.rev\(\)/, 99, 'iterator adapters / sort / or_insert_with (later chapters)'],
  [/\b[A-Z]\w*(?:::\w+)?\s*[!=]=\s*[A-Z]\w*::|\bassert_eq!\(\s*[A-Z]\w*::/, 99, '== on enum values / assert_eq! on an enum (needs PartialEq, chapter 10)'],
  [/\bimpl\s+\w+\s+for\b/, 99, 'impl Trait for (chapter 10)'],
  [/(?<![\w'])'a\b(?!')|\blifetime|\bgeneric/, 99, 'lifetimes / generic (chapter 10)'],
  [/\bdbg!/, 99, 'dbg! (a rules line at most)'],
  [/\.parse\b|(?:^|\n)\s*use\s+(?!super::\*|std::collections::HashMap;)/, 99, 'parse / use (only use std::collections::HashMap; and use super::*;)'],
  [/(?<!\|)\|\s*\w+\s*\|(?!\|)/, 99, 'closures (later chapter)'],
  ],
});
