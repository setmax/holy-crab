#!/usr/bin/env node
// P4 headless-Chrome test: the real user path for D32 (Show the answer + six bands), the "Where I got stuck" note,
// D28 (skim summary + quick check: pass = short chain, miss = full part), and the local group + plan.
//   node tools/p4-check.js [ch04]      (default ch04; needs Chrome, like ui-check)
// Starts the runner on a throwaway notes folder and a headless Chrome, clicks real buttons, reloads, and reads the saved
// state from the runner. Nothing of yours is touched. Exit 1 if a check fails.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const BOOK = path.join(__dirname, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FLAGS = process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox', '--disable-setuid-sandbox'] : [];
const PORT = 3099, DEBUG = 9334;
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

(async () => {
  const c = process.argv[2] || 'ch04';
  // the planner finds a chapter through the topic names in chapters.json, so the test uses the real topic
  const n = Number(c.replace(/\D/g, ''));
  const book = JSON.parse(fs.readFileSync(path.join(BOOK, 'chapters.json'), 'utf8'));
  const sec = book.domains[0].sections.find((x) => (x.chapters || []).some((ch) => new RegExp('^Ch ' + n + '\\b').test(ch.title)));
  const topic = sec.chapters.find((ch) => new RegExp('^Ch ' + n + '\\b').test(ch.title)).topics[0];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'p4-check-'));
  const data = path.join(tmp, 'notes');
  const tdir = path.join(data, 'Concepts', 'Rust', topic);
  fs.mkdirSync(tdir, { recursive: true });
  fs.writeFileSync(path.join(tdir, 'In my words.md'), '# test\n');
  const dir = path.join(BOOK, c + '-playground');
  const pageFile = fs.readdirSync(dir).find((f) => /^rust_chapter.*\.html$/.test(f) && f !== 'template.html');
  fs.copyFileSync(path.join(dir, pageFile), path.join(tdir, 'page.html'));
  const runner = spawn('node', [path.join(BOOK, 'runner', 'serve.js')], { env: { ...process.env, BOOK_DATA: data, BOOK_STATE: path.join(tmp, 'state'), PORT: String(PORT), TOPIC_ROOTS: 'Concepts' }, stdio: 'ignore' });
  const chrome = spawn(CHROME, [...FLAGS, '--headless=new', '--disable-gpu', '--no-first-run', '--remote-allow-origins=*', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${path.join(tmp, 'profile')}`, 'about:blank'], { stdio: 'ignore' });
  let failed = 0;
  const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}`); if (!ok) failed++; };
  const state = async () => (await (await fetch(`http://127.0.0.1:${PORT}/api/learn/state?topic=${encodeURIComponent('Rust/' + topic)}`)).json());
  try {
    const ver = await until(async () => { try { return await (await fetch(`http://127.0.0.1:${DEBUG}/json/version`)).json(); } catch { return null; } }, 15000);
    if (!ver) throw new Error('Chrome did not start (set CHROME=...)');
    const tab = await (await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' })).json();
    const page = cdp(tab.webSocketDebuggerUrl); await page.open;
    const problems = [];
    page.on((m) => {
      if (m.method === 'Runtime.exceptionThrown') problems.push('exception: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 160));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push('console.error: ' + m.params.args.map((a) => a.value || a.description || '').join(' ').slice(0, 160));
      if (m.method === 'Network.loadingFailed' && !m.params.canceled) problems.push('request failed: ' + m.params.errorText);
    });
    await page.send('Runtime.enable'); await page.send('Network.enable'); await page.send('Page.enable');
    const base = `http://127.0.0.1:${PORT}/learn/Concepts/Rust/${encodeURIComponent(topic)}/page.html`;
    const open = async (url) => {
      await page.send('Page.navigate', { url });
      await until(() => page.evaluate(`location.href === ${JSON.stringify(url)} && document.readyState === "complete" && document.querySelectorAll("section.card").length > 0`).catch(() => false), 20000);
      await sleep(600);
      const popup = await page.evaluate(`(() => { const b = [...document.querySelectorAll('.lpmode .lpbtn')].find((x) => x.textContent.trim() === 'Free'); if (b) { b.click(); return true; } return false; })()`).catch(() => false);
      if (popup) await sleep(300);
    };
    await open(base);

    // D32: Show the answer -> six bands -> click 75-90
    const shown = await page.evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Show the answer'); if (!b) return false; b.click(); return true; })()`);
    const bands = await until(() => page.evaluate(`document.querySelectorAll('.bands .btn.band').length`), 4000);
    check('D32: "Show the answer" reveals the answer and six rating bands', !!shown && bands === 6, `(${bands} bands)`);
    const picked = await page.evaluate(`(() => { const b = [...document.querySelectorAll('.bands .btn.band')].find((x) => x.textContent.trim() === '75-90'); if (!b) return false; b.click(); return true; })()`);
    await sleep(800);
    const st1 = await state();
    const bandNote = Object.values(st1.notes || {}).find((n) => /My rating/.test(n.text || ''));
    check('D32: a band click saves the rating next to "In my words"', !!picked && !!bandNote && st1.notes['p1-words'] && /My rating \(me, \d{4}-\d{2}-\d{2}\): 75/.test(st1.notes['p1-words'].text), bandNote ? '(note has the rating)' : '(no rating in the note)');
    const localBand = await page.evaluate(`(() => { try { const s = JSON.parse(localStorage.getItem('course-ch' + window.DATA.chapter + '-v1') || '{}'); return s.bands && s.bands.p1; } catch (e) { return null; } })()`);
    check('D32: the band is written to the page state (self_rated local row)', localBand === 75, `(band ${localBand})`);

    // Where I got stuck: type, save, reload, still there
    const typed = await page.evaluate(`(() => { const t = document.querySelector('textarea[aria-label="Where I got stuck"]'); if (!t) return false; t.value = 'I lost the borrow rule at p6'; t.dispatchEvent(new Event('input', { bubbles: true })); const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Save where I got stuck'); if (!b) return false; b.click(); return true; })()`);
    await sleep(900);
    const st2 = await state();
    const stuck = Object.values(st2.notes || {}).find((n) => n.kind === 'stuck' && /borrow rule/.test(n.text || ''));
    check('P4: "Where I got stuck" is saved as a stuck note', !!typed && !!stuck);
    await open(base);
    const kept = await page.evaluate(`(() => { const t = document.querySelector('textarea[aria-label="Where I got stuck"]'); return t ? t.value : ''; })()`);
    check('P4: the stuck note survives a reload', /borrow rule/.test(kept || ''));

    // D32 reload: the rating stays visible (band marked, no default added)
    await open(base);
    const marked = await page.evaluate(`(() => { const b = [...document.querySelectorAll('.bands .btn.band')].find((x) => x.textContent.trim() === '75-90'); return b ? b.getAttribute('aria-pressed') : null; })()`);
    check('D32: after a reload the saved band is marked (and no band is defaulted)', marked === 'true', `(aria-pressed ${marked})`);

    // My notes: the three per-chapter lists
    const notes = await page.evaluate(`(() => { const b = [...document.querySelectorAll('#nav button')].find((x) => /My notes/.test(x.textContent)); if (!b) return null; b.click(); return true; })()`);
    await sleep(400);
    const lists = await page.evaluate(`(() => { const h = [...document.querySelectorAll('h3')].map((x) => x.textContent); return h.filter((x) => /^(In my words|Gotchas|Where I got stuck)$/.test(x)); })()`);
    const noteText = await page.evaluate('/borrow rule/.test(document.body.textContent)');
    check('P4: My notes shows the three per-chapter lists with the saved text', !!notes && lists && lists.length === 3 && noteText, `(${JSON.stringify(lists)})`);
    // M8a: the local page can download its quiz picks for `bbctl import-owner --picks`
    const picksExport = await page.evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Export my answers for import/.test(x.textContent)); if (!b) return false; b.click(); return true; })()`);
    /* the owner-only export button is not in the public copy */

    // D28: group 4 makes p1 a quick check; a right first answer = short chain
    await open(base + '?group=4#part/p1');
    const skim = await page.evaluate(`(() => { const c = [...document.querySelectorAll('section.card')].find((x) => /One question, from memory/.test(x.textContent)); return c ? c.querySelector('p').textContent : ''; })()`);
    check('D28: group 4 shows a quick-check card for a core part', !!skim, skim ? `("${skim.slice(0, 40)}…")` : '(no quick check)');
    const right = await page.evaluate(`(() => { const card = [...document.querySelectorAll('section.card')].find((x) => /One question, from memory/.test(x.textContent)); if (!card) return 'no card'; const ask = card.querySelector('p').textContent; const p = window.DATA.parts.find((x) => x.id === 'p1'); const q = (p.predict || []).find((x) => String(x.ask).replace(/\x60/g, '') === ask.replace(/\x60/g, '')); if (!q) return 'no question'; const b = card.querySelector('.opt[data-i="' + q.answer + '"]'); if (!b) return 'no button'; b.click(); return 'clicked'; })()`);
    await sleep(900);
    const st3 = await state();
    const rv = (st3.review || {}).p1 || {};
    const passedMsg = await page.evaluate(`/Quick check passed/.test(document.body.textContent)`);
    check('D28: the first-try pass shows the short chain and schedules Day 7', right === 'clicked' && passedMsg && rv.chain === 'short' && rv.stage === 2, `(chain ${rv.chain}, stage ${rv.stage})`);

    // D28: a miss on another skimmed part makes it full (p1 was just passed, so use p2)
    await open(base + '?group=4#part/p2');
    const miss = await page.evaluate(`(() => { const card = [...document.querySelectorAll('section.card')].find((x) => /One question, from memory/.test(x.textContent)); if (!card) return 'no card'; const ask = card.querySelector('p').textContent; const p = window.DATA.parts.find((x) => x.id === 'p2'); const q = (p.predict || []).find((x) => String(x.ask).replace(/\x60/g, '') === ask.replace(/\x60/g, '')); if (!q) return 'no question'; const wrong = [...card.querySelectorAll('.opt')].find((b) => +b.dataset.i !== q.answer); if (!wrong) return 'no wrong'; wrong.click(); return 'clicked'; })()`);
    await sleep(600);
    const fullBtn = await page.evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Open the full part'); if (!b) return false; b.click(); return true; })()`);
    await sleep(500);
    const override = await page.evaluate(`(() => { try { return JSON.parse(localStorage.getItem('course-ch' + window.DATA.chapter + '-v1') || '{}').overrides; } catch (e) { return null; } })()`);
    const fullCards = await page.evaluate('document.querySelectorAll("section.card").length');
    const diag = await page.evaluate(`({ text: document.body.innerText.slice(0, 160), view: (JSON.parse(localStorage.getItem('course-ch' + window.DATA.chapter + '-v1') || '{}').view) })`);
    check('D28: a miss makes the part full (override include) and opens the full part', miss === 'clicked' && !!fullBtn && !!(override && override.p2) && fullCards > 1, `(${fullCards} cards, view ${diag.view}, overrides ${JSON.stringify(override)}, text "${String(diag.text).replace(/\s+/g, ' ').slice(0, 70)}")`);

    // local group + plan: the planner sees the group and at least one skim item
    const g = await (await fetch(`http://127.0.0.1:${PORT}/api/learn/group`)).json();
    const plan = await (await fetch(`http://127.0.0.1:${PORT}/api/learn/planner/plan`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: `http://127.0.0.1:${PORT}` }, body: JSON.stringify({ minutes: 60 }) })).json();
    const skimItems = (plan.items || []).filter((it) => it.status === 'skim');
    check('P4: the local planner uses the page group and marks skim items', g.group === 4 && skimItems.length > 0, `(group ${g.group}, ${skimItems.length} skim items)`);

    check('no console errors or failed requests', problems.length === 0, problems.length ? '\n  ' + [...new Set(problems)].slice(0, 4).join('\n  ') : '');
    page.close();
  } finally {
    runner.kill();
    await new Promise((r) => { chrome.once('exit', r); chrome.kill(); setTimeout(r, 4000); });
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
  console.log(failed ? `\n${failed} check(s) FAILED` : '\nall P4 checks passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
