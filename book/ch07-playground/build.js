#!/usr/bin/env node
// Content check for chapter 7 (Packages, crates, modules). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings and the word guard below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 7, title: 'Packages, crates, modules', page: 'rust_chapter07_packages_crates_modules.html',
  gate: ['--cap', '95', '--part-quota', '10', '--fixed', '25'],
  // word -> first part where it may appear (0 = anywhere): [regex, first part, message, last part (optional)]
  words: [
  [/\bpub\s*\((?:crate|super|in)\b/, 99, 'pub(crate) / pub(super) (named in a text rule at most)'],
  [/\bmod\b/, 1, 'mod (from p1)'],
  [/\bcrate::|\bsuper::(?!\*)|\bself::/, 2, 'crate:: / super:: / self:: paths (from p2)'],
  [/\bpub\s+(?:struct|enum)\b|\bpub\s+\w+\s*:|\bE0616\b/, 3, 'pub on struct / fields / E0616 (from p3)'],
  [/(?:^|\n)[ \t]*use\s+(?!super::\*;)/, 4, 'use line (from p4)'],
  [/\buse\s+[\w:]+\s+as\s+\w+|\bE0252\b/, 4, 'use ... as (from p4)'],
  [/\bpub\s+use\b|\bglob\b|\bre-?export/i, 5, 'pub use / glob / re-export (from p5)'],
  [/::\{/, 5, 'nested use path (from p5)'],
  [/\bmod\.rs\b|\bsrc\/(?!main\.rs\b)\w+\.rs\b/, 6, 'mod.rs / src/name.rs (from p6)'],
  ],
});
