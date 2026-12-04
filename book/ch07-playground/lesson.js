// Chapter 7 "Packages, crates, modules" (Brown 7.1-7.5). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md.
// One file per part in lesson/ (shape: see build.js). 6 parts; p6 is text only (words part).
const fs = require('fs');
// ONLY=p3 builds one part; ONLY=exam or ONLY=project builds no part (so parallel writers do not break each other)
const ONLY = process.env.ONLY;
module.exports = [1, 2, 3, 4, 5, 6].filter((n) => (!ONLY || ONLY === 'p' + n) && fs.existsSync(__dirname + '/lesson/p' + n + '.js')).map((n) => require('./lesson/p' + n + '.js'));
