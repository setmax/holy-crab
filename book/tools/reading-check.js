#!/usr/bin/env node
// P3 check: the chapter text is in the shell HTML itself (part titles, worked examples, rules) and survives with JavaScript off.
//   node tools/reading-check.js --static [ch04 ...]   files only: every built page carries its reading block (no Chrome)
//   node tools/reading-check.js [ch04]                static for every page + headless Chrome for the given chapters (default ch04)
// In Chrome it opens the page with script execution DISABLED (the text must be readable, no cards), then enables scripts,
// reloads (the engine must remove #reading and draw the cards) and clicks a part in the nav (a real click).
// No npm packages. Leaves nothing behind: the runner uses a temp notes folder; Chrome a temp profile.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const PO = require('../engine/page-output.js');

const BOOK = path.join(__dirname, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FLAGS = process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox', '--disable-setuid-sandbox'] : [];
const PORT = 3109, DEBUG = 9335; // not 3100: the live Holy Crab server may be running there
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, step = 200) { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(step); } }
function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl); let id = 0; const pending = new Map(), handlers = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else handlers.forEach((h) => h(m)); };
  const open = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    const ex = r.result && r.result.exceptionDetails;
    if (ex) throw new Error('eval: ' + ((ex.exception && ex.exception.description) || ex.text));
    return r.result.result.value;
  };
  return { open, send, evaluate, on: (h) => handlers.push(h), close: () => ws.close() };
}
const staticOnly = process.argv.includes('--static');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));

function pages() {
  const out = [];
  for (const d of fs.readdirSync(BOOK).filter((x) => /^ch\d\d-playground$/.test(x)).sort()) {
    const dir = path.join(BOOK, d);
    const file = fs.readdirSync(dir).find((f) => /^rust_chapter.*\.html$/.test(f) && f !== 'template.html');
    if (file) out.push({ c: d.slice(0, 4), file: path.join(dir, file) });
  }
  return out;
}

function staticCheck() {
  let bad = 0, n = 0;
  for (const { c, file } of pages()) {
    const html = fs.readFileSync(file, 'utf8');
    const data = PO.readDistData(Number(c.slice(2)));
    const problems = [];
    if (!data) problems.push('no built data file');
    if (!html.includes('<section id="reading"')) problems.push('no #reading block');
    if (/\{\{[A-Z]+\}\}/.test(html)) problems.push('unreplaced {{PLACEHOLDER}}');
    if (!html.includes(`data/ch${c.slice(2)}.data.js`) || !html.includes('engine.js')) problems.push('data/engine script missing');
    if (data) {
      const parts = data.parts || [];
      for (const p of parts) {
        const want = '<h2>Part ' + (p.no != null ? p.no : parts.indexOf(p) + 1) + ' · ' + PO.esc(PO.plainText(p.title)) + '</h2>';
        if (!html.includes(want)) problems.push('missing part title: ' + p.title);
      }
      const first = parts.find((p) => p.worked && (Array.isArray(p.worked) ? p.worked[0] : p.worked));
      if (first) {
        const w = Array.isArray(first.worked) ? first.worked[0] : first.worked;
        const line = String(w.code || '').split('\n').find((l) => l.trim());
        if (line && !html.includes(PO.esc(line))) problems.push('missing a worked code line');
      }
      const rulePart = parts.find((p) => p.rules && p.rules.length);
      if (rulePart && !html.includes(PO.esc(PO.plainText(rulePart.rules[0])))) problems.push('missing a rule line');
    }
    n++;
    if (problems.length) { bad++; console.log(`FAIL ${c}: ${[...new Set(problems)].slice(0, 4).join('; ')}`); }
    else console.log(`ok   ${c}: reading HTML present (${fs.statSync(file).size} bytes)`);
  }
  console.log(`${n} pages checked, ${bad} failed`);
  return bad === 0;
}

(async () => {
  const ok = staticCheck();
  if (staticOnly) process.exit(ok ? 0 : 1);
  const want = (args.length ? args : ['ch04']).map((c) => c.slice(0, 4));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reading-check-'));
  const data = path.join(tmp, 'notes');
  const jobs = [];
  for (const c of want) {
    const dir = path.join(BOOK, c + '-playground');
    const file = fs.readdirSync(dir).find((f) => /^rust_chapter.*\.html$/.test(f) && f !== 'template.html');
    const topic = 'Reading-' + c;
    const tdir = path.join(data, 'Concepts', 'Rust', topic);
    fs.mkdirSync(tdir, { recursive: true });
    fs.writeFileSync(path.join(tdir, 'In my words.md'), '# test\n');
    fs.copyFileSync(path.join(dir, file), path.join(tdir, 'page.html'));
    jobs.push({ c, topic });
  }
  const runner = spawn('node', [path.join(BOOK, 'runner', 'serve.js')], { env: { ...process.env, BOOK_DATA: data, BOOK_STATE: path.join(tmp, 'state'), PORT: String(PORT), TOPIC_ROOTS: 'Concepts' }, stdio: 'ignore' });
  const chrome = spawn(CHROME, [...FLAGS, '--headless=new', '--disable-gpu', '--no-first-run', '--remote-allow-origins=*', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${path.join(tmp, 'profile')}`, 'about:blank'], { stdio: 'ignore' });
  let failed = 0;
  const check = (name, good, extra = '') => { console.log(`${good ? 'ok  ' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}`); if (!good) failed++; };
  try {
    const ver = await until(async () => { try { return await (await fetch(`http://127.0.0.1:${DEBUG}/json/version`)).json(); } catch { return null; } }, 15000);
    if (!ver) throw new Error('Chrome did not start (set CHROME=...)');
    for (const { c, topic } of jobs) {
      const tab = await (await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' })).json();
      const page = cdp(tab.webSocketDebuggerUrl); await page.open;
      const problems = [];
      page.on((m) => {
        if (m.method === 'Runtime.exceptionThrown') problems.push('exception');
        if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push('console.error');
        if (m.method === 'Network.loadingFailed' && !m.params.canceled) problems.push('request failed');
      });
      await page.send('Runtime.enable'); await page.send('Network.enable'); await page.send('Page.enable');
      // 1) no JavaScript: the text is the page
      await page.send('Emulation.setScriptExecutionDisabled', { value: true });
      const url = `http://127.0.0.1:${PORT}/learn/Concepts/Rust/${encodeURIComponent(topic)}/page.html`;
      await page.send('Page.navigate', { url });
      await until(() => page.evaluate(`location.href === ${JSON.stringify(url)} && document.readyState === "complete"`).catch(() => false), 20000);
      await sleep(300);
      const nojs = await page.evaluate(`(() => ({
        heads: [...document.querySelectorAll('#reading h2')].map((h) => h.textContent),
        cards: document.querySelectorAll('section.card').length,
        body: document.body.innerText,
      }))()`);
      const d = PO.readDistData(Number(c.slice(2)));
      const parts = (d && d.parts) || [];
      check(`${c} with JavaScript off: the chapter text is readable (${nojs.heads.length} part headings)`, nojs.heads.length >= Math.max(1, parts.length) && nojs.cards === 0);
      check(`${c} with JavaScript off: a part title, a worked code line and a rule are visible`,
        Boolean(d) && parts.every((p) => nojs.body.includes(PO.plainText(p.title))) && parts.some((p) => p.rules && p.rules.length && nojs.body.includes(PO.plainText(p.rules[0]))));
      // 2) JavaScript on: the engine replaces the reading block and the cards work
      await page.send('Emulation.setScriptExecutionDisabled', { value: false });
      await page.send('Page.reload');
      await until(() => page.evaluate('document.readyState === "complete" && document.querySelectorAll("section.card").length > 0').catch(() => false), 20000);
      await sleep(300);
      const on = await page.evaluate(`({ reading: !!document.getElementById('reading'), cards: document.querySelectorAll('section.card').length })`);
      check(`${c} with JavaScript on: the reading block is removed and the cards are drawn`, on.reading === false && on.cards > 0, `(${on.cards} cards)`);
      // 3) a real click in the nav opens another part
      await sleep(500);
      const clicked = await page.evaluate(`(() => { const b = [...document.querySelectorAll('#nav button')].find((x) => /^Part 2(?!\\d)/.test(x.textContent.trim())); if (!b) return false; b.click(); return true; })()`);
      await sleep(600);
      const title = await page.evaluate('document.querySelector("#main h2") && document.querySelector("#main h2").textContent');
      const view = await page.evaluate(`(() => { try { return JSON.parse(localStorage.getItem('course-ch' + window.DATA.chapter + '-v1') || '{}').view; } catch (e) { return null; } })()`);
      const want2 = d && d.parts && d.parts[1] ? PO.plainText(d.parts[1].title) : '';
      check(`${c}: clicking "Part 2" in the nav opens its page`, !!clicked && view === 'p2' && !!title && title.includes(want2), title ? `("${String(title).slice(0, 40)}", view ${view})` : '');
      check(`${c}: no console errors or failed requests`, problems.length === 0, problems.length ? problems.slice(0, 3).join(', ') : '');
      page.close();
      await fetch(`http://127.0.0.1:${DEBUG}/json/close/${tab.id}`).catch(() => {});
    }
  } finally {
    runner.kill();
    await new Promise((r) => { chrome.once('exit', r); chrome.kill(); setTimeout(r, 4000); });
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
  process.exit(!ok || failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
