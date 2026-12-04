#!/usr/bin/env node
// Feedback box test: turn the boxes on, write feedback under a lesson section, press "Send as GitHub issue" in real headless Chrome,
// and check the prefilled issue address (title, body, label), that the box is cleared, and the blocked-pop-up and too-short paths.
//   node tools/feedback-check.js [ch04] [--print]       (needs Chrome; --print writes the issue title and body as JSON on the last line)
// The page opens GitHub in a new tab and the person submits it there, so this test never talks to GitHub: window.open is replaced.
// Runs on a throwaway notes folder and port. Nothing of yours is touched.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const BOOK = path.join(__dirname, '..');
const CHROME = process.env.CHROME || ({ darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' }[process.platform] || 'google-chrome');
const FLAGS = process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox', '--disable-setuid-sandbox'] : [];
const PORT = 3095, DEBUG = 9338;
const SHOTS = process.env.SHOTS || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, step = 150) { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(step); } }
function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl); let id = 0; const pending = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const open = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    const ex = r.result && r.result.exceptionDetails;
    if (ex) throw new Error('eval: ' + ((ex.exception && ex.exception.description) || ex.text));
    return r.result.result.value;
  };
  return { open, send, evaluate };
}

(async () => {
  const c = process.argv.slice(2).find((a) => /^ch\d+$/.test(a)) || 'ch04';
  const print = process.argv.includes('--print');
  const n = Number(c.replace(/\D/g, ''));
  const book = JSON.parse(fs.readFileSync(path.join(BOOK, 'chapters.json'), 'utf8'));
  const sec = book.domains[0].sections.find((x) => (x.chapters || []).some((ch) => new RegExp('^Ch ' + n + '\\b').test(ch.title)));
  const topic = sec.chapters.find((ch) => new RegExp('^Ch ' + n + '\\b').test(ch.title)).topics[0];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'feedback-check-'));
  const data = path.join(tmp, 'notes'), tdir = path.join(data, 'Concepts', 'Rust', topic);
  fs.mkdirSync(tdir, { recursive: true });
  fs.writeFileSync(path.join(tdir, 'In my words.md'), '# test\n');
  const dir = path.join(BOOK, c + '-playground');
  fs.copyFileSync(path.join(dir, fs.readdirSync(dir).find((f) => /^rust_chapter.*\.html$/.test(f) && f !== 'template.html')), path.join(tdir, 'page.html'));
  if (await fetch(`http://127.0.0.1:${PORT}/learn`).then(() => true, () => false)) { console.error(`port ${PORT} is already in use. Stop the leftover test server and run again.`); process.exit(1); }
  const runner = spawn(process.execPath, [path.join(BOOK, 'runner', 'serve.js')], { env: { ...process.env, BOOK_DATA: data, BOOK_STATE: path.join(tmp, 'state'), BOOK_BACKUPS: 'off', PORT: String(PORT), TOPIC_ROOTS: 'Concepts' }, stdio: 'ignore' });
  const chrome = spawn(CHROME, [...FLAGS, '--headless=new', '--disable-gpu', '--no-first-run', '--remote-allow-origins=*', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${path.join(tmp, 'profile')}`, 'about:blank'], { stdio: 'ignore' });
  const stop = () => { try { chrome.kill(); runner.kill(); } catch { /* gone */ } };
  process.on('SIGINT', () => { stop(); process.exit(130); }); process.on('SIGTERM', () => { stop(); process.exit(143); });
  let failed = 0, last = null;
  const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}`); if (!ok) failed++; };
  try {
    await until(async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/learn`)).ok; } catch { return false; } }, 15000);
    const ver = await until(async () => { try { return await (await fetch(`http://127.0.0.1:${DEBUG}/json/version`)).json(); } catch { return null; } }, 15000);
    if (!ver) throw new Error('Chrome did not start (set CHROME=...)');
    const tab = await (await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' })).json();
    const page = cdp(tab.webSocketDebuggerUrl); await page.open;
    await page.send('Runtime.enable'); await page.send('Page.enable');
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 1500, deviceScaleFactor: 1, mobile: false });
    // the test address wins over the built-in one, so this also runs in the source repo; window.open is recorded instead of opened
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.BB_ISSUES_URL = 'https://github.com/example/test/issues/new'; window.__opened = []; window.__block = false; window.open = function (u) { window.__opened.push(u); return window.__block ? null : {}; };` });
    const shot = async (name) => { if (!SHOTS) return; const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64')); };
    const base = `http://127.0.0.1:${PORT}`;
    await page.send('Page.navigate', { url: `${base}/learn` });
    await until(() => page.evaluate('document.readyState === "complete"'), 10000);
    await page.evaluate(`localStorage.setItem('bb-login', '1')`);

    // 1. Settings: the switch is called "Feedback boxes" (public wording) or "Developer mode" (source wording) and turns the boxes on
    await page.send('Page.navigate', { url: `${base}/learn/settings` });
    await until(() => page.evaluate(`!!document.getElementById('dev')`), 10000);
    await page.evaluate(`document.getElementById('dev').click()`);
    const devOn = await until(async () => (await (await fetch(`${base}/api/learn/dev`)).json()).devMode === true, 5000);
    check('Settings turns the feedback boxes on', !!devOn);

    // 2. the chapter page: open the first Feedback box under a section
    const url = `${base}/learn/Concepts/Rust/${encodeURIComponent(topic)}/page.html#part/p1`;
    await page.send('Page.navigate', { url });
    await until(() => page.evaluate(`document.readyState === "complete" && document.querySelectorAll("section.card").length > 0`), 20000);
    await page.evaluate(`(() => { const b = [...document.querySelectorAll('.lpmode .lpbtn')].find((x) => x.textContent.trim() === 'Free'); if (b) b.click(); })()`);
    await sleep(800);
    const hasBox = await page.evaluate(`!!document.querySelector('.fbw .fbtn')`);
    check('a Feedback button is under the lesson sections', hasBox);
    await page.evaluate(`(() => { const w = document.querySelector('.fbw'); w.scrollIntoView({ block: 'center' }); w.querySelector('.fbtn').click(); })()`);
    await sleep(300);
    const labels = await page.evaluate(`(() => { const w = document.querySelector('.fbw'); return { head: w.querySelector('.fbox b').textContent, send: [...w.querySelectorAll('.fbox button')].map((b) => b.textContent.trim()) }; })()`);
    check('the box offers "Send as GitHub issue" (and no Save/Edit)', labels.send.length === 1 && /Send as GitHub issue/.test(labels.send[0]), `(${JSON.stringify(labels)})`);

    // 3. too short: nothing opens, the text stays
    await page.evaluate(`(() => { const w = document.querySelector('.fbw'); const t = w.querySelector('textarea'); t.value = 'hi'; w.querySelector('.fbox button').click(); })()`);
    const short = await page.evaluate(`({ opened: window.__opened.length, msg: document.querySelector('.fbw .fbmsg').textContent })`);
    check('a too-short text is refused and nothing opens', short.opened === 0 && /few words/.test(short.msg), `(${short.msg})`);

    // 4. blocked pop-up: the text is kept and the person is told
    await page.evaluate(`(() => { window.__block = true; const w = document.querySelector('.fbw'); w.querySelector('textarea').value = 'TEST (made by the automated test, safe to close): the second example prints the wrong value, I think.\\nSecond line.'; w.querySelector('.fbox button').click(); })()`);
    const blocked = await page.evaluate(`({ kept: document.querySelector('.fbw textarea').value, msg: document.querySelector('.fbw .fbmsg').textContent })`);
    check('a blocked pop-up keeps the text and says what to do', /second example/.test(blocked.kept) && /blocked/.test(blocked.msg), `(${blocked.msg.slice(0, 50)})`);

    // 5. the real path: send
    await page.evaluate(`(() => { window.__block = false; window.__opened.length = 0; document.querySelector('.fbw .fbox button').click(); })()`);
    const opened = await page.evaluate('window.__opened.slice()');
    check('one new tab was opened', opened.length === 1);
    const u = new URL(opened[0] || 'https://invalid/');
    const title = u.searchParams.get('title') || '', body = u.searchParams.get('body') || '';
    last = { title, body, labels: u.searchParams.get('labels') };
    check('it points at the issues page of the repo', u.origin + u.pathname === 'https://github.com/example/test/issues/new');
    check('the title says Feedback, the chapter and the section', /^\[Feedback\] ch4 · /.test(title) && /Hook|Part|Look/.test(title), `(${title})`);
    check('the label is "feedback"', u.searchParams.get('labels') === 'feedback');
    check('the body has chapter, section, place in the book and system', /\*\*Chapter:\*\* 4 · /.test(body) && /\*\*Section:\*\* /.test(body) && /\*\*Where in the book:\*\* `ch4\//.test(body) && /\*\*System:\*\* /.test(body));
    check('the body has the text, both lines, and no local path or key', /second example prints the wrong value/.test(body) && /Second line\./.test(body) && !/\/Users\/|127\.0\.0\.1|localhost|apiKey/.test(body));
    await shot('feedback-sent');
    const after = await page.evaluate(`({ value: document.querySelector('.fbw textarea').value, msg: document.querySelector('.fbw .fbmsg').textContent })`);
    check('after Send the box is cleared and says what to do next', after.value === '' && /Submit new issue/.test(after.msg), `(${after.msg})`);
    const hidden = await until(() => page.evaluate(`document.querySelector('.fbw .fbox').hidden`), 7000);
    check('the box closes by itself a few seconds later', !!hidden);
    const saved = await (await fetch(`${base}/api/learn/dev`)).json();
    check('nothing is kept on this computer after Send', Object.keys(saved.feedback || {}).length === 0);

    // 6. a very long text is cut for the address and says so
    await page.evaluate(`(() => { window.__opened.length = 0; const w = document.querySelector('.fbw'); w.querySelector('.fbtn').click(); w.querySelector('textarea').value = 'x'.repeat(6000); w.querySelector('.fbox button').click(); })()`);
    const longUrl = (await page.evaluate('window.__opened.slice()'))[0] || '';
    check('a very long text is cut so the address stays short enough', longUrl.length > 0 && longUrl.length < 8000 && /cut here/.test(decodeURIComponent(longUrl)), `(${longUrl.length} characters)`);
  } catch (e) { check('test run', false, e.message); }
  finally { stop(); await sleep(300); fs.rmSync(tmp, { recursive: true, force: true }); }
  if (print && last) console.log('ISSUE_JSON ' + JSON.stringify(last));
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
})();
