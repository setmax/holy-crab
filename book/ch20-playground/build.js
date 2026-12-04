#!/usr/bin/env node
// Content check for chapter 20 (Advanced features). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings and the word guard below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 20, title: 'Advanced features', page: 'rust_chapter20_advanced_features.html',
  gate: ['--cap', '160', '--part-quota', '10', '--fixed', '24'],
  examPart: 13, predict: [1, 3, 'hard chapter: 1-3 predict cards (an MCQ text card is free)'],
  // word -> first part where it may appear (0 = anywhere): [regex, first part, message, last part (optional)]
  words: [
  [/\basync\b|\bawait\b/, 99, 'async / await (never in this chapter)'],
  [/\bunsafe\b/, 1, 'unsafe (from p1)'],
  [/\bextern\b|\bstatic\s+mut\b|\bstatic\s+[A-Z_]+\s*:/, 3, 'extern / static (from p3)'],
  [/\bimpl\s+(?:std::ops::)?Add\b|\bOutput\b/, 5, 'Add / Output (from p5; p4 may use `type Item`)'],
  [/<\s*\w+\s+as\s+\w+\s*>/, 6, '<Type as Trait> (from p6)'],
  [/\bnewtype\b/i, 8, 'newtype (from p8)'],
  [/\?Sized\b|\bSized\b/, 10, 'Sized / ?Sized (from p10)'],
  [/\bmacro_rules!|\$\w+\s*:\s*(?:expr|ident|ty|tt)\b/, 12, 'macro_rules! (from p12)'],
  ],
});
