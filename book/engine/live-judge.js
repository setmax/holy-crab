// One copy of the live-step checks, used by the ch12/ch21 builds and by the page engine.
// The build requires this file (module.exports); the page gets it as the first part of dist/engine.js (window globals).
// Whole-line checks: `lines` (stdout) and `errLines` (stderr) = lines that must appear as WHOLE lines, in this order (blank lines ignored).
// `only` / `errOnly` = nothing else may be printed there. `stderrEmpty` = stderr must be empty. The message names the exact line.
(function (root) {
  'use strict';
  function lineJudge(want, text, only, name) {
    const got = (text || '').split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim() !== '');
    const n = want.length, k = got.length;
    // best alignment of the expected lines with the printed lines (longest common subsequence): one missing line does not spoil the rest
    const L = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = k - 1; j >= 0; j--) L[i][j] = want[i] === got[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const missing = [], extra = [];
    let i = 0, j = 0;
    while (i < n && j < k) { if (want[i] === got[j]) { i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) missing.push(want[i++]); else extra.push(got[j++]); }
    while (i < n) missing.push(want[i++]);
    while (j < k) extra.push(got[j++]);
    const m = [], used = new Set();
    for (const w of missing) {
      const near = extra.find((e) => e.includes(w) || w.includes(e) || e.slice(0, 8) === w.slice(0, 8));
      if (near !== undefined && used.has(near)) continue; // the same printed line was already named above
      if (near !== undefined) used.add(near);
      m.push(`${name} should have the line “${w}”` + (near !== undefined ? `, but you printed “${near}”` : ''));
    }
    if (only) for (const e of extra) if (!used.has(e)) m.push(`${name} has an extra line: “${e}”. This step asks for no other output there`);
    return m.length > 4 ? [...m.slice(0, 4), `…and ${m.length - 4} more line problems in ${name.toLowerCase()}`] : m;
  }
  function judgeRun(ex, r) {
    const m = [], out = r.stdout || '', err = r.stderr || '';
    if (ex.lines) m.push(...lineJudge(ex.lines, out, ex.only, 'The output (stdout)'));
    if (ex.errLines) m.push(...lineJudge(ex.errLines, err, ex.errOnly, 'The error output (stderr)'));
    if (ex.either) m.push(...lineJudge(ex.either, out + '\n' + err, ex.only, 'The output (stdout and stderr together)'));
    if (ex.stderrEmpty && err.trim() !== '') m.push('stderr should be empty, but it has “' + err.trim().split('\n')[0] + '”');
    for (const w of ex.stdout || []) if (!out.includes(w)) m.push('The output should contain “' + w + '”');
    for (const w of ex.notStdout || []) if (out.includes(w)) m.push('The output should not contain “' + w + '”');
    for (const w of ex.stdoutMatch || []) if (!new RegExp(w).test(out)) m.push('The output should match /' + w + '/');
    if (ex.stdoutEmpty && out.trim() !== '') m.push('The output (stdout) should be empty');
    for (const w of ex.stderr || []) if (!err.includes(w)) m.push('The error output (stderr) should contain “' + w + '”');
    for (const w of ex.notStderr || []) if (err.includes(w)) m.push('The error output (stderr) should not contain “' + w + '”');
    if (ex.code !== undefined && r.code !== ex.code) m.push('The exit code should be ' + ex.code + ', it is ' + (r.timedOut ? 'a timeout' : r.code));
    return m;
  }
  function sourceFails(source, code) {
    return (source || []).filter((q) => code.split(q.has).length - 1 < (q.min || 1)).map((q) => 'Your code should contain “' + q.has + '”' + (q.min > 1 ? ' ' + q.min + ' times' : ''));
  }
  // One live step as a whole: the source checks plus every run. `opts.prefix` names the run in build logs.
  function judgeLive(step, code, res, opts) {
    const m = sourceFails(step.source, code);
    if (res.compileError) return m.concat(['does not compile: ' + res.compileError.split('\n')[0]]);
    (step.runs || []).forEach((r, i) => { for (const x of judgeRun(r.expect, (res.runs || [])[i] || {})) m.push((opts && opts.prefix ? 'run ' + (i + 1) + ': ' : '') + x); });
    return m;
  }
  const api = { lineJudge, judgeRun, sourceFails, judgeLive };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.lineJudge = lineJudge; root.judgeRun = judgeRun; root.sourceFails = sourceFails; root.judgeLive = judgeLive; }
})(typeof globalThis !== 'undefined' ? globalThis : this);
