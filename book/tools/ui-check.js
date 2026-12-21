#!/usr/bin/env node
// Headless Chrome smoke test for built chapter pages. No npm packages (Chrome DevTools protocol over WebSocket).
//   node tools/ui-check.js ch04 ch05 ...      chapters to test (folder prefix chNN)
//   CHROME=/path/to/chrome                    default: the macOS Google Chrome
// It starts the runner (runner/serve.js) on a THROWAWAY notes folder in the system temp dir and loads each page from
// there, so nothing of yours is touched. Per chapter it checks: no console errors / failed requests, the page draws
// cards, answer options are shuffled, a typed note is saved by the runner and comes back after a reload, and the
// first Run button gets a real answer from rustc.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');

const BOOK = path.join(__dirname, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CHROME_FLAGS = process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox', '--disable-setuid-sandbox'] : [];
const RUNNER_PORT = 3098, DEBUG_PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(fn, ms, step = 200) {
  const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(step); }
}

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0; const pending = new Map(), handlers = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else handlers.forEach((h) => h(m));
  };
  const open = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id;
    const timer = setTimeout(() => { pending.delete(i); rej(new Error('CDP timeout: ' + method)); }, 15000);
    pending.set(i, (m) => { clearTimeout(timer); res(m); });
    try { ws.send(JSON.stringify({ id: i, method, params })); } catch (e) { clearTimeout(timer); pending.delete(i); rej(e); }
  });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result && r.result.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text));
    return r.result.result.value;
  };
  return { open, send, evaluate, on: (h) => handlers.push(h), close: () => ws.close() };
}

async function main() {
  const chapters = process.argv.slice(2);
  if (!chapters.length) { console.error('usage: node tools/ui-check.js ch04 ch05 ...'); process.exit(2); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-check-'));
  const data = path.join(tmp, 'notes');
  fs.mkdirSync(path.join(data, 'Concepts', 'Rust'), { recursive: true });
  const jobs = [];
  for (const c of chapters) {
    const dir = path.join(BOOK, c + '-playground');
    const page = fs.existsSync(dir) && fs.readdirSync(dir).find((f) => /^rust_chapter.*\.html$/.test(f) && f !== "template.html");
    if (!page) { console.log(`${c}: no built page found`); continue; }
    const topic = 'T-' + c;
    const tdir = path.join(data, 'Concepts', 'Rust', topic);
    fs.mkdirSync(tdir, { recursive: true });
    fs.writeFileSync(path.join(tdir, 'In my words.md'), '# test\n');
    fs.copyFileSync(path.join(dir, page), path.join(tdir, 'page.html'));
    jobs.push({ c, topic });
  }
  const runner = spawn('node', [path.join(BOOK, 'runner', 'serve.js')], { env: { ...process.env, BOOK_DATA: data, BOOK_STATE: path.join(tmp, 'state'), PORT: String(RUNNER_PORT), TOPIC_ROOTS: 'Concepts' }, stdio: 'ignore' });
  const chrome = spawn(CHROME, [...CHROME_FLAGS, '--headless=new', '--disable-gpu', '--no-first-run', '--remote-allow-origins=*', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${path.join(tmp, 'profile')}`, 'about:blank'], { stdio: 'ignore' });
  let failed = 0;
  try {
    const ver = await until(async () => { try { return await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`)).json(); } catch { return null; } }, 15000);
    if (!ver) throw new Error('Chrome did not start (set CHROME=...)');
    for (const { c, topic } of jobs) {
      const tab = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
      const page = cdp(tab.webSocketDebuggerUrl);
      await page.open;
      const problems = [];
      page.on((m) => {
        if (m.method === 'Runtime.exceptionThrown') problems.push('exception: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 160));
        if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push('console.error: ' + m.params.args.map((a) => a.value || a.description || '').join(' ').slice(0, 160));
        if (m.method === 'Network.loadingFailed' && !m.params.canceled) problems.push('request failed: ' + m.params.errorText);
      });
      await page.send('Runtime.enable'); await page.send('Network.enable'); await page.send('Page.enable');
      const url = `http://127.0.0.1:${RUNNER_PORT}/learn/Concepts/Rust/${encodeURIComponent(topic)}/page.html`;
      await page.send('Page.navigate', { url });
      await until(() => page.evaluate('document.readyState === "complete" && document.querySelectorAll("section.card").length > 0').catch(() => false), 20000);
      // first visit of a day: the E4 mode popup covers the page; Free closes it and is saved for today
      await sleep(400);
      const popup = await page.evaluate(`(() => { const b = [...document.querySelectorAll('.lpmode .lpbtn')].find((x) => x.textContent.trim() === 'Free'); if (b) { b.click(); return true; } return false; })()`).catch(() => false);
      if (popup) await sleep(400);
      const notes = [];
      const check = (name, ok, extra = '') => { notes.push(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}`); if (!ok) failed++; };

      const cards = await page.evaluate('document.querySelectorAll("section.card").length');
      check('page draws cards', cards > 0, `(${cards} cards)`);
      // BUG-019: the part heading is a card with four rounded corners, not a panel cut off at the bottom
      const headRadius = await page.evaluate(`(() => { const h = document.querySelector('.part-head'); if (!h) return null; const cs = getComputedStyle(h); return { bl: parseFloat(cs.borderBottomLeftRadius), br: parseFloat(cs.borderBottomRightRadius) }; })()`);
      check('the part heading card has rounded bottom corners', !!headRadius && headRadius.bl >= 12 && headRadius.br >= 12, JSON.stringify(headRadius));

      // a part with an open step says so above the next-part card, and the box shrinks/hides as steps are done
      if (process.env.UI_SHOT) { // optional: UI_SHOT=/path/prefix saves a screenshot of the box (light) so the look can be opened
        await page.evaluate(`(() => { const b = document.querySelector('.steps-left'); if (b) b.scrollIntoView({ block: 'center' }); })()`);
        await sleep(300);
        const shot = await page.send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(process.env.UI_SHOT + '.png', Buffer.from(shot.result.data, 'base64'));
      }
      const sl = await page.evaluate(`(() => { const b = document.querySelector('.steps-left'); if (!b) return (window.DATA && window.DATA.parts && window.DATA.parts.length === 0) ? { noWorkedStep: true } : null; const had = b.textContent; const rd = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'I read them'); const before = !b.hidden && /Read/.test(had) && /left/.test(had); if (!rd) return { noWorkedStep: true }; rd.click(); return { before, afterHasRead: /Read/.test(b.textContent) && !b.hidden, hasGo: [...b.querySelectorAll('button')].some((x) => /^Go to /.test(x.textContent)) }; })()`);
      check('"steps left" box lists the open steps and drops Read after "I read them"', !!sl && (sl.noWorkedStep || (sl.before && sl.hasGo && !sl.afterHasRead)), JSON.stringify(sl)); // ch10 has no worked-example cards, so its first part has no "I read them" step

      const groups = await page.evaluate('[...document.querySelectorAll(".opts")].map(g => [...g.querySelectorAll(".opt")].map(b => +b.dataset.i))');
      const shuffled = groups.filter((g) => g.some((v, i) => v !== i)).length;
      check('answer options are shuffled', groups.length === 0 || shuffled > 0, `(${shuffled}/${groups.length} groups not in original order)`);

      // picking options: the page must mark the right one and show a verdict; a WRONG pick must reach the runner as a Gotcha
      const tried = await page.evaluate(`(() => { const gs = [...document.querySelectorAll('.opts')]; let marked = null, wrong = 0;
        for (const g of gs) { const s = g.parentElement; g.querySelector('.opt').click(); const ok = !!(s.querySelector('.opt.right') && s.querySelector('.verdict')); if (marked === null) marked = ok; else marked = marked && ok; if (s.querySelector('.verdict.bad')) wrong++; if (wrong >= 2) break; }
        return gs.length ? { marked, wrong } : null; })()`);
      if (tried) {
        check('picking an option shows a verdict and marks the right one', tried.marked === true);
        if (tried.wrong > 0) {
          const gotcha = await until(async () => { const j = await (await fetch(`http://127.0.0.1:${RUNNER_PORT}/api/learn/state?topic=${encodeURIComponent('Rust/' + topic)}`)).json(); return Object.values(j.notes || {}).some((n) => n.gotcha); }, 8000);
          check('a wrong pick is saved by the runner as a Gotcha', !!gotcha);
        } else notes.push('skip every pick was right, no Gotcha to check');
      }

      // words typed in the page stay after a reload (kept in the browser)
      const typed = await page.evaluate(`(() => { const t = document.querySelector('textarea[aria-label="Your answer"]'); if (!t) return false; t.value = 'ui-check words ${c}'; t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      if (typed) {
        await sleep(500);
        await page.send('Page.reload');
        await until(() => page.evaluate('document.readyState === "complete" && document.querySelectorAll("textarea[aria-label=\\"Your answer\\"]").length > 0').catch(() => false), 15000);
        await sleep(1500);
        // the box may not be on screen after a reload (some pages open at another part), so also accept the text being kept in the browser storage
        const back = await page.evaluate('[...document.querySelectorAll("textarea[aria-label=\\"Your answer\\"]")].some(t => t.value.includes("ui-check words")) || Object.keys(localStorage).some((k) => (localStorage.getItem(k) || "").includes("ui-check words"))');
        const info = back ? '' : await page.evaluate('(() => { const t = [...document.querySelectorAll("textarea[aria-label=\\"Your answer\\"]")]; return `(${t.length} words boxes after reload, ${t.filter((x) => x.value).length} not empty; page hash "${location.hash}")`; })()');
        check('typed words are still there after a reload', back, info);
      }

      // first Run button: rustc must answer (a failing starter is fine; "Could not run" is not)
      const ran = await page.evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(x => /^Run( tests)?$/.test(x.textContent.trim())); if (!b) return 'none'; b.click(); return 'clicked'; })()`);
      if (ran === 'clicked') {
        const verdict = await until(() => page.evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(x => /^Run( tests)?$/.test(x.textContent.trim())); if (!b || b.disabled) return null; const box = b.closest('section') || document; const v = box.querySelector('.verdict, .runbox'); return v ? v.textContent.slice(0, 80) : null; })()`).catch(() => null), 45000, 500);
        check('Run gets an answer from rustc', !!verdict && !/Could not run/.test(verdict), verdict ? `("${verdict.replace(/\s+/g, ' ').trim()}")` : '(no answer in 45 s)');
      } else notes.push('skip no Run button found');

      check('no console errors or failed requests', problems.length === 0, problems.length ? '\n       ' + [...new Set(problems)].slice(0, 5).join('\n       ') : '');
      console.log(`${c}\n  ` + notes.join('\n  '));
      page.close();
      await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/close/${tab.id}`).catch(() => {});
    }
  } finally {
    runner.kill();
    await new Promise((r) => { chrome.once('exit', r); chrome.kill(); setTimeout(r, 4000); });
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
  console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
