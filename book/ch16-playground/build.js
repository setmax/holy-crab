#!/usr/bin/env node
// Content check for chapter 16 (Fearless concurrency). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md. Based on ../ch03-playground/build.js.
// The build itself is shared: ../engine/chapter-build.js (settings and the word guard below belong to this chapter).
//   node build.js [--html] [--keep]     see the header of ../engine/chapter-build.js
require('../engine/chapter-build')({
  dir: __dirname, chapter: 16, title: 'Fearless concurrency', page: 'rust_chapter16_concurrency.html', practical: true,
  gate: ['--cap', '160', '--part-quota', '13', '--quota-two-worked', '14'],
  examPart: 9, runTimeout: 10000, deterministicIf: /\bspawn\b|\bmpsc\b/, predict: [2, 3, '2 predict cards (3 at most): template section 1, owner 2026-11-12'], ladder: ['easy', 'medium', 'hard'], projectSteps: [4, 6],
  // word -> first part where it may appear (0 = anywhere): [regex, first part, message, last part (optional)]
  words: [
  [/\bthread::|\bspawn\b|\bJoinHandle\b|\bthreads?\b/i, 1, 'thread / spawn'],
  [/\bmpsc\b|\.send\(|\.recv\(|\btry_recv\b|\bchannels?\b|\btx\b|\brx\b/, 4, 'channel words'],
  [/\bMutex\b|\.lock\(\)|\bdeadlock|\bpoison|\bMutexGuard\b/, 6, 'Mutex words'],
  [/\bArc\b|\batomic/i, 7, 'Arc'],
  [/\bSend\b|\bSync\b/, 9, 'Send / Sync'],
  [/\bsync_channel\b|\bSyncSender\b|\btry_send\b/, 5, 'bounded channel (sync_channel / try_send)'],
  [/\basync\b|\bawait\b|\bFuture\b|\bdyn\b|\bunsafe\b/, 99, 'async / dyn / unsafe (later chapters)'],
  ],
});
