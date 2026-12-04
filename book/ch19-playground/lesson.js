// Chapter 19 "Patterns and matching" (Brown 19.1-19.3). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md.
// One file per part in lesson/ (shape: see build.js). 8 parts, no p0, easy chapter.
const fs = require('fs');
// ONLY=p3 builds one part; ONLY=exam or ONLY=project builds no part (so parallel writers do not break each other)
const ONLY = process.env.ONLY;
module.exports = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => (!ONLY || ONLY === 'p' + n) && fs.existsSync(__dirname + '/lesson/p' + n + '.js')).map((n) => require('./lesson/p' + n + '.js'));
