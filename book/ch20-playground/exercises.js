// Exercise ladder per part (easy + hard); one file per part in ex/. Tests FAIL on the starter and PASS on the solution.
const fs = require('fs');
const ONLY = process.env.ONLY;
module.exports = Object.assign({}, ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].filter((n) => (!ONLY || ONLY === 'p' + n) && fs.existsSync(__dirname + '/ex/p' + n + '.js')).map((n) => require('./ex/p' + n + '.js')));
