#!/usr/bin/env node
// Phone-size check: opens every chapter page (reading view, a part view, the exam) and the app pages at 390x844 in headless Chrome,
// and fails when a page scrolls sideways, throws an error or loads a broken file. Starts the book with start.js on a throwaway folder.
//   node tools/mobile-check.js [ch04 ch05 ...]      (default: all chapters; SHOTS=<dir> saves a few screenshots)
// Needs Chrome (set CHROME=... when it is not in the usual place). Nothing of yours is touched.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const BOOK = path.join(__dirname, '..');
const START = path.join(BOOK, '..', 'start.js');
const CHROME = process.env.CHROME || ({ darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' }[process.platform] || 'google-chrome');
const FLAGS = process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox', '--disable-setuid-sandbox'] : [];
const PORT = 3096, DEBUG = 9337, W = 390, H = 844;
const SHOTS = process.env.SHOTS || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, step = 150) { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(step); } }
function cdp(wsUrl, onEvent) {
  const ws = new WebSocket(wsUrl); let id = 0; const pending = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else onEvent(m); };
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
  const want = process.argv.slice(2);
  const chapters = [];
  const book = JSON.parse(fs.readFileSync(path.join(BOOK, 'chapters.json'), 'utf8'));
  let no = 3;
  for (const dom of book.domains) for (const sec of dom.sections || []) for (const ch of sec.chapters || []) {
    const id = 'ch' + String(no++).padStart(2, '0');
    if (want.length && !want.includes(id)) continue;
    const dir = path.join(BOOK, id + '-playground');
    const page = fs.readdirSync(dir).find((f) => /^rust_chapter.*\.html$/.test(f) && f !== 'template.html');
    if (page) chapters.push({ id, domain: dom.id, topic: ch.topics[0], page });
  }
  if (await fetch(`http://127.0.0.1:${PORT}/learn`).then(() => true, () => false)) { console.error(`port ${PORT} is already in use (a leftover test server?). Stop it and run again.`); process.exit(1); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-check-'));
  const srv = spawn(process.execPath, [START, '--notes', path.join(tmp, 'notes'), '--backups', 'x', '--port', String(PORT), '--no-open'], { env: { ...process.env, BOOK_BACKUPS: 'off' }, stdio: 'ignore' });
  const chrome = spawn(CHROME, [...FLAGS, '--headless=new', '--disable-gpu', '--no-first-run', '--remote-allow-origins=*', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${path.join(tmp, 'profile')}`, 'about:blank'], { stdio: 'ignore' });
  const stop = () => { try { chrome.kill(); srv.kill(); } catch { /* gone */ } };
  process.on('SIGINT', () => { stop(); process.exit(130); }); process.on('SIGTERM', () => { stop(); process.exit(143); });
  let failed = 0, checked = 0;
  const problems = [];
  const report = (name, bad) => { checked++; if (bad.length) { failed++; console.log(`FAIL ${name}\n       ${bad.join('\n       ')}`); } else console.log(`ok   ${name}`); };
  try {
    await until(async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/learn`)).ok; } catch { return false; } }, 15000);
    const ver = await until(async () => { try { return await (await fetch(`http://127.0.0.1:${DEBUG}/json/version`)).json(); } catch { return null; } }, 15000);
    if (!ver) throw new Error('Chrome did not start (set CHROME=...)');
    const tab = await (await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' })).json();
    const page = cdp(tab.webSocketDebuggerUrl, (m) => {
      if (m.method === 'Runtime.exceptionThrown') problems.push('exception: ' + String((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text).slice(0, 120));
      if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && !/favicon/.test(m.params.response.url)) problems.push(`HTTP ${m.params.response.status} ${m.params.response.url.replace(/^https?:\/\/[^/]+/, '')}`);
    });
    await page.open;
    await page.send('Runtime.enable'); await page.send('Page.enable'); await page.send('Network.enable');
    await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const shot = async (name) => { if (!SHOTS) return; const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64')); };
    const visit = async (name, url, ready, shotName) => {
      problems.length = 0;
      await page.send('Page.navigate', { url });
      await until(() => page.evaluate(`document.readyState === "complete" && (${ready})`).catch(() => false), 15000);
      await sleep(500);
      const wide = await page.evaluate(`(() => { const vw = document.documentElement.clientWidth; const over = document.documentElement.scrollWidth - vw; if (over <= 1) return ''; const bad = [...document.querySelectorAll('body *')].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > vw + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('pre, .code, table, [style*="overflow"], #navwrap'); }); return 'scrolls sideways by ' + over + 'px' + (bad ? ' (' + bad.tagName.toLowerCase() + (bad.className ? '.' + String(bad.className).split(' ')[0] : '') + ')' : ''); })()`);
      const bad = [...problems];
      if (wide) bad.unshift(wide);
      report(name, bad);
      if (shotName) await shot(shotName);
    };
    const base = `http://127.0.0.1:${PORT}`;
    await visit('/learn (first screen)', `${base}/learn`, 'document.body.textContent.length > 50', 'm-learn');
    await visit('/ (Today)', `${base}/`, `document.getElementById('act-label') && document.getElementById('act-label').textContent.length > 3`, 'm-today');
    await visit('/practice', `${base}/practice`, `!!document.querySelector('.prac-stand-row')`, 'm-practice');
    await visit('/learn/settings', `${base}/learn/settings`, `!!document.getElementById('ai-prov')`, 'm-settings');
    await visit('/donate', `${base}/donate`, 'document.body.textContent.includes("Solana")', 'm-donate');
    for (const c of chapters) {
      const u = `${base}/learn/${encodeURIComponent('Concepts')}/${encodeURIComponent(c.domain)}/${encodeURIComponent(c.topic)}/${encodeURIComponent(c.page)}`;
      const ready = 'document.querySelectorAll("section.card").length > 0';
      await visit(`${c.id} reading view`, u, ready, c.id === 'ch04' ? 'm-ch04-part' : '');
      await visit(`${c.id} the first part`, u + '#part/p1', ready, '');
      await visit(`${c.id} exam`, u + '#exam', ready, c.id === 'ch04' ? 'm-ch04-exam' : '');
    }
  } catch (e) { failed++; console.log('FAIL test run: ' + e.message); }
  finally { chrome.kill(); srv.kill(); await sleep(300); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(failed ? `\n${failed} of ${checked} page checks failed` : `\nall ${checked} page checks passed (${W}x${H} phone size)`);
  process.exit(failed ? 1 : 0);
})();
