// Chapter 20 "Advanced features" (Brown 20.1-20.5). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md.
// One file per part in lesson/ (shape: see build.js). 13 parts in 5 modules (p1-p3 unsafe, p4-p7 traits, p8-p10 types, p11 fn/closures, p12-p13 macros).
const fs = require('fs');
// ONLY=p3 builds one part; ONLY=exam or ONLY=project builds no part (so parallel writers do not break each other)
const ONLY = process.env.ONLY;
module.exports = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].filter((n) => (!ONLY || ONLY === 'p' + n) && fs.existsSync(__dirname + '/lesson/p' + n + '.js')).map((n) => require('./lesson/p' + n + '.js'));
