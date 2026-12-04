#!/usr/bin/env node
// Backup + restore test: makes progress on runner A, downloads the backup through the real Settings page (headless Chrome),
// restores it into an EMPTY runner B through the real Settings page, and compares both. Also checks the safety rules.
//   node tools/backup-check.js [ch04]     (needs Chrome, like ui-check; set CHROME=... on Windows/Linux)
// Everything runs on throwaway folders and ports. Nothing of yours is touched. Exit 1 if a check fails.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const http = require('http');
const BOOK = path.join(__dirname, '..');
const CHROME = process.env.CHROME || ({ darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' }[process.platform] || 'google-chrome');
const FLAGS = process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox', '--disable-setuid-sandbox'] : [];
const PA = 3094, PB = 3093, DEBUG = 9336;
const SHOTS = process.env.SHOTS || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, step = 200) { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(step); } }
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
  return { open, send, evaluate, close: () => ws.close() };
}
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

(async () => {
  const c = process.argv[2] || 'ch04';
  const n = Number(c.replace(/\D/g, ''));
  const book = JSON.parse(fs.readFileSync(path.join(BOOK, 'chapters.json'), 'utf8'));
  const sec = book.domains[0].sections.find((x) => (x.chapters || []).some((ch) => new RegExp('^Ch ' + n + '\\b').test(ch.title)));
  const topic = sec.chapters.find((ch) => new RegExp('^Ch ' + n + '\\b').test(ch.title)).topics[0];
  const T = 'Rust/' + topic;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'backup-check-'));
  const mk = (name) => { const d = path.join(tmp, name); const t = path.join(d, 'Concepts', 'Rust', topic); fs.mkdirSync(t, { recursive: true }); fs.writeFileSync(path.join(t, 'In my words.md'), `---\ntopic: "[[${topic}]]"\n---\n\n# ${topic} — In my words\n`); return { d, t }; };
  const A = mk('a'), B = mk('b');
  const pageDir = path.join(BOOK, c + '-playground');
  fs.copyFileSync(path.join(pageDir, fs.readdirSync(pageDir).find((f) => /^rust_chapter.*\.html$/.test(f) && f !== 'template.html')), path.join(A.t, 'page.html'));
  const start = (X, port) => spawn(process.execPath, [path.join(BOOK, 'runner', 'serve.js')], { env: { ...process.env, BOOK_DATA: X.d, BOOK_STATE: path.join(X.d, '..', 'state-' + port), BOOK_BACKUPS: path.join(X.d, '..', 'backups-' + port), BOOK_BACKUP_DELAY_MS: '1500', PORT: String(port), TOPIC_ROOTS: 'Concepts' }, stdio: 'ignore' });
  const ra = start(A, PA), rb = start(B, PB);
  const chrome = spawn(CHROME, [...FLAGS, '--headless=new', '--disable-gpu', '--no-first-run', '--remote-allow-origins=*', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${path.join(tmp, 'profile')}`, 'about:blank'], { stdio: 'ignore' });
  let failed = 0;
  const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}`); if (!ok) failed++; };
  const post = async (port, p, body) => { const r = await fetch(`http://127.0.0.1:${port}${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: `http://127.0.0.1:${port}` }, body: JSON.stringify(body) }); return { status: r.status, json: await r.json().catch(() => ({})) }; };
  const read = (X, f) => { try { return fs.readFileSync(path.join(X.t, f), 'utf8'); } catch { return ''; } };
  try {
    await until(async () => { try { return (await fetch(`http://127.0.0.1:${PA}/api/learn/agents`)).ok && (await fetch(`http://127.0.0.1:${PB}/api/learn/agents`)).ok; } catch { return false; } }, 10000);

    // 1. progress on A: a step, a note, a gotcha, a review, a picture, a run
    await post(PA, '/api/learn/progress', { topic: T, key: 'p1-hook', label: 'Part 1 · Guess: backup test', checked: true, done: 1, total: 5 });
    await post(PA, '/api/learn/note', { topic: T, key: 'p1-words', section: '4.1', kind: 'words', text: 'my own words: BACKUP-WORDS-123', context: '' });
    await post(PA, '/api/learn/note', { topic: T, key: 'p1-mis-a1', section: '4.1', kind: 'gotcha', text: 'a gotcha BACKUP-GOTCHA-456', context: '' });
    await post(PA, '/api/learn/review', { topic: T, key: 'rv-p1', label: 'Part 1', stage: 1, due: '2030-01-05', anchor: '2030-01-01', last: '2030-01-02' });
    const img = await post(PA, '/api/learn/image', { topic: T, data: PNG });
    await post(PA, '/api/learn/planner/run', { kind: 'part', partId: 'ch4:p1', mode: 'free', startedAt: '2030-01-01T10:00:00Z', endedAt: '2030-01-01T10:20:00Z' });
    check('progress made on A (step, notes, review, picture)', read(A, 'Playground Progress.md').includes('p1-hook') && read(A, 'In my words.md').includes('BACKUP-WORDS-123') && read(A, 'Gotchas.md').includes('BACKUP-GOTCHA-456') && read(A, 'Playground Review.md').includes('rv-p1') && img.json.ok === true);

    // 2. real Chrome: set the page state on A, open Settings, press Download backup (capture the Blob)
    const ver = await until(async () => { try { return await (await fetch(`http://127.0.0.1:${DEBUG}/json/version`)).json(); } catch { return null; } }, 15000);
    if (!ver) throw new Error('Chrome did not start (set CHROME=...)');
    const tab = await (await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' })).json();
    const page = cdp(tab.webSocketDebuggerUrl); await page.open;
    await page.send('Runtime.enable'); await page.send('Page.enable');
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 1500, deviceScaleFactor: 1, mobile: false });
    const shot = async (name) => { if (!SHOTS) return; const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64')); };
    const go = async (url, ready) => { await page.send('Page.navigate', { url }); await until(() => page.evaluate(`document.readyState === "complete" && (${ready})`).catch(() => false), 20000); await sleep(400); };
    await go(`http://127.0.0.1:${PA}/learn`, 'true');
    const STATE = JSON.stringify({ picks: { 'p1:q1': 2 }, code: { 'p1:ex:0': 'fn main() { /* MY-TYPED-CODE */ }' }, words: { 'p1:words': 'typed in the page' }, done: { 'p1:q1': 1 } });
    await page.evaluate(`localStorage.setItem('bb-login', '1'); localStorage.setItem('course-ch04-v1', ${JSON.stringify(STATE)}); localStorage.setItem('theme-not-a-chapter', 'x')`);
    await go(`http://127.0.0.1:${PA}/learn/settings`, `!!document.getElementById('bk-down')`);
    await page.evaluate(`(() => { window.__cap = null; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { fetch(this.href).then((r) => r.text()).then((t) => { window.__cap = t; }); } else oc.call(this); }; document.getElementById('bk-down').click(); })()`);
    const captured = await until(() => page.evaluate('window.__cap'), 10000);
    check('Download backup produced a file', !!captured);
    const bk = JSON.parse(captured || '{}');
    check('the file has the notes, the picture, the study log and the page state', bk.format === 'bigbook-backup' && bk.files.length >= 4 && bk.images.length === 1 && /ch4:p1/.test(bk.studyLog) && bk.browser && bk.browser['course-ch04-v1'] === STATE);
    check('only chapter page state is taken from the browser (not other keys)', Object.keys(bk.browser).every((k) => /^course-ch\d+-v1$/.test(k)));
    check('no model keys or paths leak into the file', !/ai-settings|apiKey|\/Users\/|AppData/.test(captured));
    await shot('backup-settings-a');

    // 3. restore into the EMPTY runner B through its Settings page
    await go(`http://127.0.0.1:${PB}/learn`, 'true');
    await page.evaluate(`localStorage.setItem('bb-login', '1')`);
    await go(`http://127.0.0.1:${PB}/learn/settings`, `!!document.getElementById('bk-file')`);
    check('B starts empty', !read(B, 'Playground Progress.md') && !read(B, 'Gotchas.md') && !(await page.evaluate(`localStorage.getItem('course-ch04-v1')`)));
    await page.evaluate(`(() => { const t = ${JSON.stringify(captured)}; const f = new File([t], 'bigbook-backup.json', { type: 'application/json' }); const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('bk-file'); i.files = dt.files; i.dispatchEvent(new Event('change')); })()`);
    const sum = await until(() => page.evaluate(`document.getElementById('bk-go').hidden ? '' : document.getElementById('bk-sum').textContent`), 10000);
    check('the page shows what a restore would do before it does anything', /Add what is missing/.test(sum || '') && !read(B, 'Gotchas.md'), `(${(sum || '').slice(0, 90)}...)`);
    await shot('backup-restore-preview');
    await page.evaluate(`document.getElementById('bk-missing').click()`);
    const done = await until(() => page.evaluate(`/^Done/.test(document.getElementById('bk-msg').textContent) ? document.getElementById('bk-msg').textContent : ''`), 10000);
    check('Restore ("add what is missing") finished', !!done, `(${done})`);
    for (const f of ['Playground Progress.md', 'Playground Review.md', 'In my words.md', 'Gotchas.md']) check(`B has the same ${f}`, read(B, f) === read(A, f) && read(B, f).length > 0);
    check('B has the same picture', fs.existsSync(path.join(B.t, 'attachments', img.json.name)) && fs.readFileSync(path.join(B.t, 'attachments', img.json.name)).equals(fs.readFileSync(path.join(A.t, 'attachments', img.json.name))));
    check('B has the same study log', fs.readFileSync(path.join(B.d, 'Playground Study Log.jsonl'), 'utf8') === fs.readFileSync(path.join(A.d, 'Playground Study Log.jsonl'), 'utf8'));
    check('B has the page state (answers and typed code)', (await page.evaluate(`localStorage.getItem('course-ch04-v1')`)) === STATE);
    check('B did not get keys that are not chapter state', (await page.evaluate(`localStorage.getItem('theme-not-a-chapter')`)) === null);
    await shot('backup-restore-done');

    // 4. a second restore changes nothing (idempotent)
    const again = await post(PB, '/api/learn/restore', { backup: { format: bk.format, version: bk.version, files: bk.files, images: bk.images, studyLog: bk.studyLog, state: bk.state }, mode: 'replace' });
    check('restoring twice changes nothing', again.json.write === 0 && again.json.images === 0 && again.json.logLines === 0, `(${JSON.stringify(again.json)})`);

    // 5. safety: "missing" never overwrites; bad paths and names are refused; bad files are refused; cross-origin is refused
    fs.writeFileSync(path.join(B.t, 'In my words.md'), '## 4.1\n- MY NEWER TEXT <!-- pg:p1-words -->\n');
    const keep = await post(PB, '/api/learn/restore', { backup: { format: bk.format, version: bk.version, files: bk.files, images: [], studyLog: '', state: {} }, mode: 'missing' });
    check('"add what is missing" keeps a file you already have', read(B, 'In my words.md').includes('MY NEWER TEXT') && keep.json.kept >= 1);
    const evil = await post(PB, '/api/learn/restore', { backup: { format: 'bigbook-backup', version: 1, files: [
      { topic: '../../../etc', name: 'In my words.md', text: 'x' }, { topic: T, name: '../../evil.md', text: 'x' }, { topic: T, name: 'ai-settings.json', text: 'x' }, { topic: 'Rust/No Such Topic', name: 'Gotchas.md', text: 'x' }], images: [{ topic: T, name: 'img-aaaaaaaaaaaa.png', b64: Buffer.from('not a picture at all').toString('base64') }], studyLog: '', state: {} }, mode: 'replace' });
    check('bad topics, bad names and fake pictures are skipped, nothing is written', evil.json.write === 0 && evil.json.images === 0 && evil.json.skipped.length === 5 && !fs.existsSync(path.join(B.d, '..', 'evil.md')), `(${evil.json.skipped.length} skipped)`);
    const notBk = await post(PB, '/api/learn/restore', { backup: { hello: 'world' }, mode: 'replace' });
    check('a file that is not a backup is refused', notBk.status === 400);
    const cross = await fetch(`http://127.0.0.1:${PB}/api/learn/restore`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://evil.example' }, body: '{}' });
    check('a request from another website is refused', cross.status === 403);
    const crossGet = await new Promise((res) => { const q = http.request({ host: '127.0.0.1', port: PB, path: '/api/learn/backup', headers: { Host: 'evil.example' } }, (r) => { r.resume(); res(r.statusCode); }); q.on('error', () => res(0)); q.end(); });
    check('a download request with a foreign Host header is refused', crossGet === 403);

    // 6. Replace through the page: asks first, downloads a safety copy of what you have, then overwrites
    await go(`http://127.0.0.1:${PB}/learn/settings`, `!!document.getElementById('bk-file')`);
    await page.evaluate(`(() => { window.__cap = null; window.__asked = 0; window.confirm = () => { window.__asked++; return true; }; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { fetch(this.href).then((r) => r.text()).then((t) => { window.__cap = t; window.__name = this.download; }); } else oc.call(this); }; const f = new File([${JSON.stringify(captured)}], 'b.json', { type: 'application/json' }); const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('bk-file'); i.files = dt.files; i.dispatchEvent(new Event('change')); })()`);
    await until(() => page.evaluate(`!document.getElementById('bk-go').hidden`), 10000);
    await page.evaluate(`document.getElementById('bk-replace').click()`);
    const rdone = await until(() => page.evaluate(`/^Done/.test(document.getElementById('bk-msg').textContent) ? 'yes' : ''`), 10000);
    check('Replace asked for confirmation and finished', rdone === 'yes' && (await page.evaluate('window.__asked')) === 1);
    check('a safety backup of the old data was downloaded first', /before-restore/.test(await page.evaluate('window.__name || ""')) && /MY NEWER TEXT/.test((await page.evaluate('window.__cap')) || ''));
    check('Replace put the backup text back', read(B, 'In my words.md') === read(A, 'In my words.md'));

    // 7. automatic backup: the chapter page copies its state to the runner; the runner writes a file by itself, keeps 14
    const BA = path.join(tmp, 'backups-' + PA), SA = path.join(tmp, 'state-' + PA);
    await go(`http://127.0.0.1:${PA}/learn/Concepts/Rust/${encodeURIComponent(topic)}/page.html#part/p1`, `document.querySelectorAll("section.card").length > 0`);
    await page.evaluate(`(() => { const b = [...document.querySelectorAll('.lpmode .lpbtn')].find((x) => x.textContent.trim() === 'Free'); if (b) b.click(); })()`);
    await sleep(500);
    await page.evaluate(`(() => { const card = [...document.querySelectorAll('section.card')].find((x) => /Your turn/.test(x.textContent) && x.querySelector('button[data-i]')); card.querySelector('button[data-i]').click(); })()`);
    const pushed = await until(() => { try { return /course-ch\d+-v1/.test(fs.readFileSync(path.join(SA, 'page-state.json'), 'utf8')); } catch { return false; } }, 9000);
    check('the chapter page copies its saved state to the runner', !!pushed, pushed ? '' : `(requests: ${JSON.stringify(await page.evaluate("performance.getEntriesByType('resource').filter((r) => /page-state/.test(r.name)).map((r) => r.responseStatus)"))}, state dir: ${JSON.stringify(fs.existsSync(SA) ? fs.readdirSync(SA) : 'missing ' + SA)}, isLocal: ${await page.evaluate('window.BB && window.BB.isLocal')}, saved: ${await page.evaluate("!!localStorage.getItem('course-ch04-v1')")})`);
    const auto = await until(() => fs.existsSync(BA) && fs.readdirSync(BA).some((f) => /^bigbook-backup-\d{4}-\d{2}-\d{2}\.json$/.test(f)), 8000);
    check('the runner wrote the first automatic backup by itself', !!auto);
    const first = JSON.parse(fs.readFileSync(path.join(BA, fs.readdirSync(BA).find((f) => /^bigbook-backup-/.test(f))), 'utf8'));
    check('it holds the notes, the picture and the study log', first.files.length >= 4 && first.images.length === 1 && /ch4:p1/.test(first.studyLog));
    const now = await post(PA, '/api/learn/backup-now', {});
    const second = JSON.parse(fs.readFileSync(path.join(BA, now.json.name), 'utf8'));
    check('"Back up now" includes the page state the page copied (answers)', now.status === 200 && Object.keys(second.browser).some((k) => /^course-ch\d+-v1$/.test(k) && /"picks"/.test(second.browser[k])));
    check('no keys or machine paths in the automatic file', !/ai-settings|apiKey|\/Users\/|AppData/.test(JSON.stringify(second)));
    for (let i = 1; i <= 16; i++) fs.writeFileSync(path.join(BA, `bigbook-backup-2020-01-${String(i).padStart(2, '0')}.json`), '{}');
    await post(PA, '/api/learn/backup-now', {});
    const left = fs.readdirSync(BA).filter((f) => /^bigbook-backup-.*\.json$/.test(f)).sort();
    check('only the newest 14 backups are kept (oldest are deleted)', left.length === 14 && left[left.length - 1] === now.json.name && !left.includes('bigbook-backup-2020-01-01.json'), `(${left.length} files)`);
    const st = await (await fetch(`http://127.0.0.1:${PA}/api/learn/backup-status`)).json();
    check('the status shows on, folder and count', st.enabled === true && st.count === 14 && st.dir.endsWith('backups-' + PA), `(${JSON.stringify(st).slice(0, 120)})`);
    await go(`http://127.0.0.1:${PA}/learn/settings`, `!!document.getElementById('bk-auto') && /On:/.test(document.getElementById('bk-auto').textContent)`);
    await shot('backup-auto-status');
    // an automatic file restores like a manual one, including the page state
    const viaAuto = await post(PB, '/api/learn/restore', { backup: second, mode: 'missing' });
    check('an automatic backup restores into an empty book (page state too)', viaAuto.json.pages === 1 && /course-ch\d+-v1/.test(fs.readFileSync(path.join(tmp, 'state-' + PB, 'page-state.json'), 'utf8')));
    const off = await fetch(`http://127.0.0.1:${PB}/api/learn/backup-status`).then((r) => r.json());
    check('a book started with backups on reports it', off.enabled === true);
    const noPush = await post(PA, '/api/learn/page-state', { key: '../../evil', state: {} });
    check('a bad page-state key is refused', noPush.status === 400);
  } catch (e) { check('test run', false, e.message); }
  finally { chrome.kill(); ra.kill(); rb.kill(); await sleep(400); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
})();
