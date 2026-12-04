// Chapter 18 "OOP and trait objects" (Brown 18.1-18.3). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md.
// One file per part in lesson/ (shape: see build.js). 11 parts, no p0.
const fs = require('fs');
module.exports = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((n) => fs.existsSync(__dirname + '/lesson/p' + n + '.js')).map((n) => require('./lesson/p' + n + '.js'));
