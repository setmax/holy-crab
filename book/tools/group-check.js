#!/usr/bin/env node
// Starting-level test: Settings has a level picker; choosing level 4 makes chapter 4 part 1 a quick check, level 1 makes it a full part,
// and the choice is kept after a reload and is also known to the planner (the runner's group). Needs Chrome. Throwaway folder and port.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const BOOK = path.join(__dirname, '..');
const CHROME = process.env.CHROME || ({ darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' }[process.platform] || 'google-chrome');
const FLAGS = process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox', '--disable-setuid-sandbox'] : [];
const PORT = 3094, DEBUG = 9341;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, step = 150) { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(step); } }
function cdp(wsUrl) { const ws = new WebSocket(wsUrl); let id = 0; const p = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id); } }; const open = new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (x) => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error('eval: ' + ((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text)); return r.result.result.value; }; return { open, send, evaluate }; }
(async () => {
  const book = JSON.parse(fs.readFileSync(path.join(BOOK, 'chapters.json'), 'utf8'));
  const topic = book.domains[0].sections.flatMap((s) => s.chapters).find((c) => /^Ch 4\b/.test(c.title)).topics[0];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'group-check-'));
  const data = path.join(tmp, 'notes'), tdir = path.join(data, 'Concepts', 'Rust', topic);
  fs.mkdirSync(tdir, { recursive: true });
  fs.writeFileSync(path.join(tdir, 'In my words.md'), '# test\n');
  const dir = path.join(BOOK, 'ch04-playground');
  fs.copyFileSync(path.join(dir, fs.readdirSync(dir).find((f) => /^rust_chapter.*\.html$/.test(f))), path.join(tdir, 'page.html'));
  if (await fetch(`http://127.0.0.1:${PORT}/learn`).then(() => true, () => false)) { console.error(`port ${PORT} is in use`); process.exit(1); }
  const runner = spawn(process.execPath, [path.join(BOOK, 'runner', 'serve.js')], { env: { ...process.env, BOOK_DATA: data, BOOK_STATE: path.join(tmp, 'state'), BOOK_BACKUPS: 'off', PORT: String(PORT), TOPIC_ROOTS: 'Concepts' }, stdio: 'ignore' });
  const chrome = spawn(CHROME, [...FLAGS, '--headless=new', '--disable-gpu', '--no-first-run', '--remote-allow-origins=*', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${path.join(tmp, 'p')}`, 'about:blank'], { stdio: 'ignore' });
  const stop = () => { try { chrome.kill(); runner.kill(); } catch { /* gone */ } };
  process.on('SIGINT', () => { stop(); process.exit(130); }); process.on('SIGTERM', () => { stop(); process.exit(143); });
  let failed = 0;
  const check = (n, ok, x = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${x ? ' ' + x : ''}`); if (!ok) failed++; };
  try {
    await until(async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/learn`)).ok; } catch { return false; } }, 15000);
    await until(async () => { try { return await (await fetch(`http://127.0.0.1:${DEBUG}/json/version`)).json(); } catch { return null; } }, 15000);
    const tab = await (await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' })).json();
    const pg = cdp(tab.webSocketDebuggerUrl); await pg.open; await pg.send('Runtime.enable'); await pg.send('Page.enable');
    const B = `http://127.0.0.1:${PORT}`;
    const nav = async (u, ready) => { await pg.send('Page.navigate', { url: u }); await until(() => pg.evaluate(`document.readyState==='complete' && (${ready})`).catch(() => false), 15000); await sleep(600); };
    await nav(`${B}/learn`, 'true'); await pg.evaluate(`localStorage.setItem('bb-login','1')`);
    await nav(`${B}/learn/settings`, `!!document.getElementById('level')`);
    const opts = await pg.evaluate(`[...document.getElementById('level').options].map((o) => o.value).join(',')`);
    check('Settings has a starting-level picker with four levels', opts === '1,2,3,4', `(${opts})`);
    check('the default is level 1 (read everything)', (await pg.evaluate(`document.getElementById('level').value`)) === '1');
    const chapter = `${B}/learn/Concepts/Rust/${encodeURIComponent(topic)}/page.html`;
    const quick = () => pg.evaluate(`!![...document.querySelectorAll('h2,h3,h1')].find((h) => /One question, from memory/.test(h.textContent))`);
    await pg.evaluate(`(() => { const s = document.getElementById('level'); s.value = '4'; s.dispatchEvent(new Event('change')); })()`);
    await sleep(500);
    check('the choice is kept in the browser', (await pg.evaluate(`localStorage.getItem('bb-group')`)) === '4');
    await nav(`${chapter}#part/p1`, `document.querySelectorAll('section.card').length>0`);
    await pg.evaluate(`(() => { const b = [...document.querySelectorAll('.lpmode .lpbtn')].find((x) => x.textContent.trim() === 'Free'); if (b) b.click(); })()`); await sleep(500);
    check('level 4: part 1 of chapter 4 is a quick check', await quick());
    check('the planner (runner) knows the level too', (await (await fetch(`${B}/api/learn/group`)).json()).group === 4);
    await nav(`${B}/learn/settings`, `!!document.getElementById('level')`);
    check('Settings shows the saved level after a reload', (await pg.evaluate(`document.getElementById('level').value`)) === '4');
    await pg.evaluate(`(() => { const s = document.getElementById('level'); s.value = '1'; s.dispatchEvent(new Event('change')); })()`); await sleep(500);
    await nav(`${chapter}#part/p1`, `document.querySelectorAll('section.card').length>0`);
    check('level 1: part 1 of chapter 4 is read in full', !(await quick()));
  } catch (e) { check('test run', false, e.message); }
  finally { stop(); await sleep(300); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
})();
