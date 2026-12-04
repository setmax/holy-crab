#!/usr/bin/env node
// Model-help test: Settings page (save + Test) and the real "Why was I wrong?" path in headless Chrome, against a FAKE model server.
//   node tools/ai-check.js [ch04]     (needs Chrome, like ui-check; set CHROME=... on Windows/Linux)
// Starts the runner on a throwaway notes folder + a fake OpenAI-style server. Nothing of yours is touched. Exit 1 if a check fails.
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { spawn } = require('child_process');
const BOOK = path.join(__dirname, '..');
const CHROME = process.env.CHROME || ({ darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' }[process.platform] || 'google-chrome');
const FLAGS = process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox', '--disable-setuid-sandbox'] : [];
const PORT = 3098, FAKE = 3097, DEBUG = 9335;
const SHOTS = process.env.SHOTS || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, step = 200) { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(step); } }
const bad = [];
function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl); let id = 0; const pending = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) bad.push(m.params.response.status + ' ' + m.params.response.url); };
  const open = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    const ex = r.result && r.result.exceptionDetails;
    if (ex) throw new Error('eval: ' + ((ex.exception && ex.exception.description) || ex.text));
    return r.result.result.value;
  };
  return { open, send, evaluate, close: () => ws.close() };
}

(async () => {
  const c = process.argv[2] || 'ch04';
  const n = Number(c.replace(/\D/g, ''));
  const book = JSON.parse(fs.readFileSync(path.join(BOOK, 'chapters.json'), 'utf8'));
  const sec = book.domains[0].sections.find((x) => (x.chapters || []).some((ch) => new RegExp('^Ch ' + n + '\\b').test(ch.title)));
  const topic = sec.chapters.find((ch) => new RegExp('^Ch ' + n + '\\b').test(ch.title)).topics[0];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-check-'));
  const data = path.join(tmp, 'notes');
  const tdir = path.join(data, 'Concepts', 'Rust', topic);
  fs.mkdirSync(tdir, { recursive: true });
  fs.writeFileSync(path.join(tdir, 'In my words.md'), '# test\n');
  const dir = path.join(BOOK, c + '-playground');
  const pageFile = fs.readdirSync(dir).find((f) => /^rust_chapter.*\.html$/.test(f) && f !== 'template.html');
  fs.copyFileSync(path.join(dir, pageFile), path.join(tdir, 'page.html'));

  const seen = [];
  const fake = http.createServer((req, res) => {
    let b = ''; req.on('data', (d) => (b += d)); req.on('end', () => {
      seen.push({ url: req.url, auth: req.headers.authorization || '', body: b });
      res.setHeader('Content-Type', 'application/json');
      if (req.url === '/v1/chat/completions') {
        const long = /Teacher|teacher/.test(b);
        return res.end(JSON.stringify({ choices: [{ message: { content: long ? '{"good":"You tracked the call right.","mistake":"FAKE-MISTAKE the variable is out of scope.","explanation":"FAKE-EXPLAIN each function has its own scope.","rule":"scope","tip":"read the error"}' : 'OK' } }] }));
      }
      res.statusCode = 404; res.end('{}');
    });
  }).listen(FAKE, '127.0.0.1');

  const runner = spawn(process.execPath, [path.join(BOOK, 'runner', 'serve.js')], { env: { ...process.env, BOOK_DATA: data, BOOK_STATE: path.join(tmp, 'state'), PORT: String(PORT), TOPIC_ROOTS: 'Concepts' }, stdio: 'ignore' });
  const chrome = spawn(CHROME, [...FLAGS, '--headless=new', '--disable-gpu', '--no-first-run', '--remote-allow-origins=*', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${path.join(tmp, 'profile')}`, 'about:blank'], { stdio: 'ignore' });
  let failed = 0;
  const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}`); if (!ok) failed++; };
  try {
    const ver = await until(async () => { try { return await (await fetch(`http://127.0.0.1:${DEBUG}/json/version`)).json(); } catch { return null; } }, 15000);
    if (!ver) throw new Error('Chrome did not start (set CHROME=...)');
    const tab = await (await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' })).json();
    const page = cdp(tab.webSocketDebuggerUrl); await page.open;
    await page.send('Runtime.enable'); await page.send('Page.enable'); await page.send('Network.enable');
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 1400, deviceScaleFactor: 1, mobile: false });
    const shot = async (name) => { if (!SHOTS) return; const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64')); };
    const go = async (url, ready) => {
      await page.send('Page.navigate', { url });
      await until(() => page.evaluate(`document.readyState === "complete" && (${ready})`).catch(() => false), 20000);
      await sleep(500);
    };
    const base = `http://127.0.0.1:${PORT}`;

    // 1. a fresh book has no model: the agents list is empty
    check('fresh book: no model is set up', (await (await fetch(`${base}/api/learn/agents`)).json()).agents.length === 0);

    // the local app shell shows its start screen until the learner presses its button; the test sets the same flag
    await go(`${base}/learn`, 'true');
    await page.evaluate(`localStorage.setItem('bb-login', '1')`);

    // 2. Settings page: pick the local provider, point it at the fake server, Save, Test
    await go(`${base}/learn/settings`, `!!document.getElementById('ai-prov') && document.getElementById('ai-prov').options.length > 5`);
    const providers = await page.evaluate(`[...document.getElementById('ai-prov').options].map((o) => o.value).join(',')`);
    check('Settings lists the providers', ['local', 'openai', 'anthropic', 'gemini', 'deepseek', 'grok', 'openrouter', 'opencode-go', 'custom'].every((id) => providers.includes(id)), `(${providers})`);
    await page.evaluate(`(() => { const s = document.getElementById('ai-prov'); s.value = 'custom'; s.dispatchEvent(new Event('change')); document.getElementById('ai-url').value = 'http://127.0.0.1:${FAKE}/v1'; document.getElementById('ai-model').value = 'fake-model'; document.getElementById('ai-key').value = 'sk-test-SECRET1234'; })()`);
    await page.evaluate(`document.getElementById('ai-test').click()`);
    const msg = await until(() => page.evaluate(`(() => { const t = document.getElementById('ai-msg').textContent; return /Ready|did not|\\d{3}/.test(t) ? t : ''; })()`), 8000);
    check('Test says the model answered', /Ready/.test(msg || ''), `(${msg})`);
    await shot('ai-settings');
    check('the fake server got the key as a Bearer header and the model name', seen.some((s) => s.auth === 'Bearer sk-test-SECRET1234' && /fake-model/.test(s.body)));
    const view = await (await fetch(`${base}/api/learn/ai-settings`)).text();
    check('the page API never returns the key', !/SECRET1234/.test(view) && /"keyTail":"1234"/.test(view));
    const file = path.join(tmp, 'state', 'ai-settings.json');
    check('the key is saved only in the state folder, not in the notes', fs.existsSync(file) && !fs.readdirSync(data, { recursive: true }).some((f) => /ai-settings/.test(String(f))));

    // 3. the real path: chapter page, a wrong Predict answer, "Why was I wrong?", write a thought, ask
    await go(`${base}/learn/Concepts/Rust/${encodeURIComponent(topic)}/page.html#part/p1`, `document.querySelectorAll("section.card").length > 0`);
    await page.evaluate(`(() => { const b = [...document.querySelectorAll('.lpmode .lpbtn')].find((x) => x.textContent.trim() === 'Free'); if (b) b.click(); })()`);
    await sleep(500);
    const agentShown = await until(() => page.evaluate(`(() => { const s = document.getElementById('agent'); return s && s.style.display !== 'none' && s.options.length ? s.options[0].textContent : ''; })()`), 6000);
    check('the header model picker shows the saved model', /fake-model/.test(agentShown || ''), `(${agentShown})`);
    const wrong = await page.evaluate(`(() => { const card = [...document.querySelectorAll('section.card')].find((x) => /Your turn/.test(x.textContent) && x.querySelector('button[data-i]')); if (!card) return false; const bs = [...card.querySelectorAll('button[data-i]')]; const q = window.DATA.parts.find((p) => p.id === 'p1').predict[0]; const b = bs.find((x) => +x.dataset.i !== q.answer); b.click(); return true; })()`);
    await sleep(600);
    check('a wrong Predict answer was clicked', wrong === true);
    const opened = await page.evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Why was I wrong?'); if (!b) return false; b.click(); return true; })()`);
    check('"Why was I wrong?" is there after a wrong answer', opened === true);
    await page.evaluate(`(() => { const t = document.querySelector('textarea[aria-label="What you were thinking"]'); t.value = 'I thought b was still alive in f'; t.dispatchEvent(new Event('input', { bubbles: true })); [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Explain my mistake').click(); })()`);
    const got = await until(() => page.evaluate(`document.body.textContent.includes('FAKE-EXPLAIN') ? 'yes' : ''`), 8000);
    check('the explanation from the chosen model is shown', got === 'yes');
    const by = await page.evaluate(`(() => { const m = /Explained by [^\\n]*/.exec(document.body.textContent); return m ? m[0] : ''; })()`);
    check('it says which model explained', /Explained by custom/.test(by), `(${by.slice(0, 60)})`);
    await page.evaluate(`(() => { const e = [...document.querySelectorAll('.verdict')].find((x) => /FAKE-EXPLAIN/.test(x.textContent)); if (e) e.scrollIntoView({ block: 'center' }); })()`);
    await sleep(300);
    await shot('ai-why-wrong');
    check('the page saved to the notes folder without any HTTP error', !bad.some((x) => /api\/learn\//.test(x)), bad.length ? `(${bad.join(' | ')})` : '');
    if (bad.length) console.log('note: HTTP errors seen: ' + bad.slice(0, 5).join(' | '));
    check('the request carried the student text and the code', seen.some((s) => /still alive in f/.test(s.body) && /fn /.test(s.body)));
    await go(`${base}/learn/Concepts/Rust/${encodeURIComponent(topic)}/page.html#part/p1`, `document.querySelectorAll("section.card").length > 0`);
    const kept = await until(() => page.evaluate(`document.body.textContent.includes('FAKE-EXPLAIN') ? 'yes' : ''`), 4000);
    check('after a reload the saved explanation is still there', kept === 'yes');

    // 4. remove the model: the page says so and points to Settings
    await (await fetch(`${base}/api/learn/ai-settings`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base }, body: JSON.stringify({ id: 'custom', remove: true }) })).json();
    check('removing the model empties the list', (await (await fetch(`${base}/api/learn/agents`)).json()).agents.length === 0);
  } catch (e) { check('test run', false, e.message); }
  finally { chrome.kill(); runner.kill(); fake.close(); await sleep(300); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
})();
