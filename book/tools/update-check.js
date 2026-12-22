#!/usr/bin/env node
// The update command, tested for real on throwaway copies of the book: node book/tools/update-check.js
// A small local server plays GitHub (version file, archive, git), so no internet is used and nothing of yours is touched.
// Checks: a ZIP folder and a git clone move to a new version; notes, backups and state are byte for byte the same; the backup restores;
// an exercise added in front does not take a tick; interrupted, failed, damaged and offline updates leave the old version;
// edited files stop a git update; undo goes back; the version check asks for one public file and nothing else, and can be turned off.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
const S = require('./catalog-schema');
const { dataFile } = require('../engine/page-output');
const { assignSlots } = require('../engine/progress-keys');

const ROOT = path.join(__dirname, '..', '..');
if (!fs.existsSync(path.join(ROOT, 'start.js'))) { console.log('skipped: no start.js next to book/ (this test runs in the public copy)'); process.exit(0); }
// the source repo does not track dist/, so an archive made from it is not a whole book
if (spawnSync('git', ['-C', ROOT, 'check-ignore', '-q', 'book/dist/engine.js']).status === 0) { console.log('skipped: dist/ is ignored by git here (source copy); run this in the public copy'); process.exit(0); }
if (spawnSync('git', ['--version']).status !== 0) { console.log('skipped: git was not found'); process.exit(0); }
const PORT = 3091, WEB = 3092, OFF = 3089;
const TOPIC = 'Rust/Ownership & Borrowing', NEW = '1000.1.0';
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${!ok && extra ? ' ' + extra : ''}`); if (!ok) failed++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'update-check-')));
const NOT_BOOK = /(^|[\\/])\.DS_Store$|^(\.git|\.bigbook-public|my-notes|my-backups|book[\\/]\.cache|book[\\/]runner[\\/]state|book[\\/]engine[\\/]trpl-lite[\\/]target[^\\/]*)$/;
const copyBook = (to) => { fs.cpSync(ROOT, to, { recursive: true, filter: (f) => !NOT_BOOK.test(path.relative(ROOT, f)) }); return to; };
function tree(dir, skip = () => false) {
  const out = {};
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name), r = path.relative(dir, f); if (skip(r)) continue; if (e.isDirectory()) walk(f); else out[r.split(path.sep).join('/')] = sha(fs.readFileSync(f)); } })(dir);
  return out;
}
const same = (a, b) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); return [...k].filter((x) => a[x] !== b[x]); };
const bookTree = (d) => tree(d, (r) => NOT_BOOK.test(r));
const git = (dir, ...a) => { const r = spawnSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...a], { encoding: 'utf8' }); if (r.status !== 0) throw new Error(`git ${a[0]}: ${r.stderr}`); return r.stdout.trim(); };

// ---- the pretend GitHub ------------------------------------------------------------------------------------------------
const log = []; let archive = null, versionText = '';
const web = http.createServer((q, r) => {
  log.push({ method: q.method, url: q.url, headers: q.headers });
  if (q.url === '/hc/main/book/version.json') { r.end(versionText); return; }
  if (q.url === '/hc/archive/refs/heads/main.tar.gz') { r.end(archive); return; }
  const f = path.join(tmp, 'remote.git', decodeURIComponent(q.url.split('?')[0]).replace(/^\/hc\.git\//, ''));
  if (/^\/hc\.git\//.test(q.url) && !f.includes('..') && fs.existsSync(f) && fs.statSync(f).isFile()) { r.end(fs.readFileSync(f)); return; }
  r.statusCode = 404; r.end();
});
const ENV = { ...process.env, BOOK_UPDATE_REPO: `http://127.0.0.1:${WEB}/hc`, NO_PROXY: '127.0.0.1', no_proxy: '127.0.0.1' };
for (const k of ['BOOK_NOTES', 'BOOK_BACKUPS', 'BOOK_STATE', 'BOOK_UPDATE_CHECK', 'PORT']) delete ENV[k];
const cmd = (dir, args, env = {}) => new Promise((res) => {
  const p = spawn(process.execPath, [path.join(dir, 'start.js'), ...args], { env: { ...ENV, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('exit', (code) => res({ code, out }));
});
async function open(dir, args = [], env = {}) {
  const p = spawn(process.execPath, [path.join(dir, 'start.js'), '--no-open', '--port', String(PORT), ...args], { env: { ...ENV, BOOK_BACKUP_DELAY_MS: '3600000', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  const B = `http://127.0.0.1:${PORT}`;
  let up = false;
  for (let i = 0; i < 100 && !up; i++) { try { up = (await fetch(B + '/api/learn/overview')).ok; } catch { await sleep(100); } }
  if (!up) { p.kill(); throw new Error('the book did not start: ' + out); }
  return {
    out: () => out, get: async (u) => (await fetch(B + u)).json(),
    post: async (u, b) => (await fetch(B + u, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B }, body: JSON.stringify(b) })).json(),
    close: async () => { p.kill(); for (let i = 0; i < 60; i++) { try { await fetch(B + '/learn'); await sleep(50); } catch { return; } } },
  };
}
const STATE = { picks: { 'p1:q1': 2, 'exam:e1': 1 }, code: { 'p1:ex:0': 'fn mine() {}' }, tries: { 'p1:ex:0': 2 }, done: { 'p1:ex:0': 1, 'p1:hook': 1, 'project:ex:1': 1 }, words: { 'p1:words': 'mine' }, sc: { first: { 'p1:ex:0': 0 }, now: { 'p1:ex:0': 1 } } };
// one of every kind of saved progress, through the runner's own routes
async function study(b) {
  const key = (k, label) => b.post('/api/learn/progress', { topic: TOPIC, key: k, label, checked: true, done: 3, total: 70 });
  await key('p1-hook', 'Part 1 · Guess'); await key('p1-ex-0', 'Part 1 · exercise'); await key('project-ex-1', 'Project · step');
  await b.post('/api/learn/note', { topic: TOPIC, key: 'p1-words', section: '4.1', kind: 'words', text: 'my own words', context: '' });
  await b.post('/api/learn/note', { topic: TOPIC, key: 'g-p1-q1', section: '4.1', kind: 'gotcha', text: 'my gotcha', context: '' });
  await b.post('/api/learn/note', { topic: TOPIC, key: 'p1-stuck', section: '4.1', kind: 'stuck', text: 'stuck here', context: '' });
  await b.post('/api/learn/image', { topic: TOPIC, data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==' });
  await b.post('/api/learn/review', { topic: TOPIC, key: 'p1', label: 'Part 1', stage: 1, due: '2030-01-05', anchor: '2030-01-01', last: '2030-01-02', band: 75, stage_before: 0, right: 2, total: 2, chapter: 'rust:ch4' });
  await b.post('/api/learn/page-state', { key: 'course-ch4-v1', state: STATE });
  await b.post('/api/learn/group', { group: 2 });
  await b.post('/api/learn/planner/plan', { minutes: 45 });
  await b.post('/api/learn/planner/run', { kind: 'part', partId: 'ch4:p1', mode: 'free', startedAt: '2030-01-01T10:00:00Z', endedAt: '2030-01-01T10:20:00Z', activeSeconds: 900, completed: true });
  await b.post('/api/learn/dev', { devMode: true, key: 'ch4/p1', text: 'feedback text' });
  await b.post('/api/learn/ai-settings', { id: 'local', baseUrl: 'http://127.0.0.1:1/v1', model: 'm' });
}
const seen = async (b) => { const s = await b.get('/api/learn/state?topic=' + encodeURIComponent(TOPIC)); const g = await b.get('/api/learn/group'); const st = await b.get('/api/learn/stats'); return JSON.stringify([s.done, s.notes, s.review, g, st.effort, st.firstTry || st.first || null]); };
// what belongs to the reader: the notes without the chapter pages (start.js refreshes those), and the state without what the book itself rewrites
const mine = (notes, state) => ({ ...tree(notes, (r) => /rust_chapter.*\.html$/.test(r)), ...Object.fromEntries(Object.entries(tree(state)).filter(([k]) => !/^(last-run|update-check)\.json$/.test(k)).map(([k, v]) => ['state/' + k, v])) });

(async () => {
  await new Promise((r) => web.listen(WEB, '127.0.0.1', r));
  try {
    // the old version = this copy; the new version = a new exercise in front of part 1, a new file, a file less, another page name
    const old = copyBook(path.join(tmp, 'old')), next = copyBook(path.join(tmp, 'next'));
    fs.writeFileSync(path.join(old, 'book', 'gone-later.txt'), 'x');
    const f4 = path.join(next, 'book', 'dist', 'data', 'ch04.data.js'), D = S.readData(f4), first = D.parts[0].ex[0].name;
    D.parts[0].ex.unshift({ ...D.parts[0].ex[0], name: 'a new exercise in front' });
    fs.writeFileSync(f4, dataFile(assignSlots(D)));
    fs.writeFileSync(path.join(next, 'book', 'new-file.txt'), 'new');
    const v0 = JSON.parse(fs.readFileSync(path.join(old, 'book', 'version.json'), 'utf8'));
    versionText = JSON.stringify({ ...v0, version: NEW, date: '2099-01-01', notes: ['test version'] });
    fs.writeFileSync(path.join(next, 'book', 'version.json'), versionText);
    const repo = path.join(tmp, 'repo');
    fs.cpSync(old, repo, { recursive: true }); git(repo, 'init', '-q', '-b', 'main'); git(repo, 'add', '-A'); git(repo, 'commit', '-q', '-m', 'old');
    const oldCommit = git(repo, 'rev-parse', 'HEAD');
    for (const f of fs.readdirSync(repo)) if (f !== '.git') fs.rmSync(path.join(repo, f), { recursive: true });
    fs.cpSync(next, repo, { recursive: true }); git(repo, 'add', '-A'); git(repo, 'commit', '-q', '-m', 'new');
    archive = spawnSync('git', ['-C', repo, 'archive', '--format=tar.gz', '--prefix=holy-crab-main/', 'main'], { maxBuffer: 1 << 28 }).stdout;
    spawnSync('git', ['clone', '-q', '--bare', repo, path.join(tmp, 'remote.git')]); git(path.join(tmp, 'remote.git'), 'update-server-info');
    const oldTree = bookTree(old), nextTree = bookTree(next);

    // ---- 1. a ZIP folder, notes and backups in folders of the reader's choice (one of them inside the book folder)
    const zip = path.join(tmp, 'zip book'); fs.cpSync(old, zip, { recursive: true });
    const notes = path.join(tmp, 'my own notes'), backups = path.join(zip, 'book', 'reader-backups'), state = path.join(zip, 'book', 'runner', 'state');
    fs.writeFileSync(path.join(zip, 'book', 'readers-own-file.txt'), 'keep me');
    let b = await open(zip, ['--notes', notes, '--backups', backups]);
    await study(b); await b.post('/api/learn/backup-now', {});
    // the version check: one GET of one public file
    let v = await b.get('/api/learn/version'); for (let i = 0; i < 40 && (v.checking || !v.latest); i++) { await sleep(50); v = await b.get('/api/learn/version'); }
    check('the book says that a new version is out', v.version === v0.version && v.newer === true && v.latest.version === NEW && !v.hidden, JSON.stringify(v));
    const asked = log.splice(0);
    check('the check is one plain GET of the public version file', asked.length === 1 && asked[0].method === 'GET' && asked[0].url === '/hc/main/book/version.json', JSON.stringify(asked.map((x) => x.url)));
    check('it sends nothing about the reader or this copy', asked.length === 1 && !/cookie|authorization|referer|origin/i.test(Object.keys(asked[0].headers).join()) && !JSON.stringify(asked[0]).includes(v0.version) && asked[0].headers['user-agent'] === 'holy-crab-book', JSON.stringify(asked[0] && asked[0].headers));
    await b.get('/api/learn/version'); await sleep(100);
    check('it does not ask again the same day', log.splice(0).length === 0);
    v = await b.post('/api/learn/version', { hide: NEW });
    check('"Not now" hides this version', v.newer === true && v.hidden === true);
    v = await b.post('/api/learn/version', { enabled: false }); await b.post('/api/learn/version', { check: true }); await sleep(100);
    check('turned off in Settings: no message and no request, even with "Check now"', v.enabled === false && v.newer === false && log.splice(0).length === 0);
    const before = await seen(b);
    await b.close();
    const own = mine(notes, state), ownBackups = tree(backups);

    // things that go wrong first: every one must leave the old version complete
    const good = archive, zipTree = () => same(bookTree(zip), { ...oldTree, 'book/readers-own-file.txt': sha('keep me'), ...Object.fromEntries(Object.entries(tree(backups)).map(([k, x]) => ['book/reader-backups/' + k, x])) });
    let r = await cmd(zip, ['--update'], { BOOK_UPDATE_REPO: `http://127.0.0.1:${OFF}/hc` });
    check('offline: it says so and changes nothing', r.code === 1 && /Could not reach GitHub/.test(r.out) && !zipTree().length, r.out);
    archive = good.subarray(0, Math.floor(good.length / 2));
    r = await cmd(zip, ['--update']);
    check('a half download: nothing changes', r.code === 1 && /nothing was changed/.test(r.out) && !zipTree().length, r.out + zipTree());
    archive = Buffer.from(good); archive.fill(7, 50000, 50400);
    r = await cmd(zip, ['--update']);
    check('a damaged download: nothing changes', r.code === 1 && /nothing was changed/.test(r.out) && !zipTree().length, r.out);
    archive = good;
    r = await cmd(zip, ['--update'], { BOOK_UPDATE_TEST_FAIL: '3' });
    check('an error while replacing files: the old version is put back at once', r.code === 1 && /put back/.test(r.out) && !zipTree().length, r.out + zipTree());
    r = await cmd(zip, ['--update'], { BOOK_UPDATE_TEST_CRASH: '3' });
    check('(killed half way, the folder is a mix)', r.code !== 0 && zipTree().length > 0);
    b = await open(zip, ['--notes', notes, '--backups', backups]);
    check('killed half way: the next start puts the old version back', /was interrupted/.test(b.out()) && !zipTree().length, b.out() + zipTree());
    check('and the progress is all there', (await seen(b)) === before);
    await b.close();
    check('notes, progress and state are untouched after all of that', !same(own, mine(notes, state)).length, same(own, mine(notes, state)).join());

    // the update itself; the folders come from the last start, no option is repeated
    r = await cmd(zip, ['--update']);
    const got = bookTree(zip);
    const wrong = same(nextTree, got).filter((k) => !/^book\/(reader-backups\/|readers-own-file|gone-later)/.test(k));
    check('a ZIP folder is now the new version, file for file', r.code === 0 && !wrong.length, r.out + wrong);
    check('a file of the reader inside the book folder is still there', got['book/readers-own-file.txt'] === sha('keep me'));
    check('notes, progress and state are byte for byte the same', !same(own, mine(notes, state)).length, same(own, mine(notes, state)).join());
    const nowBackups = tree(backups);
    check('no backup was removed or changed', Object.entries(ownBackups).every(([k, x]) => nowBackups[k] === x));
    const made = Object.keys(nowBackups).filter((k) => /^before-update-/.test(k)).sort().pop();
    const bk = made ? JSON.parse(fs.readFileSync(path.join(backups, made), 'utf8')) : {};
    check('a backup was made first, with the notes, the picture, the planner and the page answers', bk.files && bk.files.length >= 5 && bk.images.length === 1 && !!bk.state.planner && !!bk.state.reviewEvents && bk.browser['course-ch4-v1'] === JSON.stringify(STATE) && /ch4:p1/.test(bk.studyLog));
    b = await open(zip, ['--notes', notes, '--backups', backups]);
    check('the new version opens with the same progress', (await seen(b)) === before && (await b.get('/api/learn/version')).version === NEW);
    const D2 = S.readData(path.join(zip, 'book', 'dist', 'data', 'ch04.data.js')).parts[0].ex;
    check('the exercise added in front has a number of its own, the solved one keeps 0', D2[0].slot === 2 && D2[1].name === first && D2[1].slot === 0);
    await b.close();
    r = await cmd(zip, ['--update']);
    check('updating again: already the newest', r.code === 0 && /already have the newest/.test(r.out), r.out);
    // the backup restores into an empty book of the new version
    b = await open(zip, ['--notes', path.join(tmp, 'empty notes'), '--backups', path.join(tmp, 'b2')], { BOOK_STATE: path.join(tmp, 'state2') });
    const rs = await b.post('/api/learn/restore', { backup: bk, mode: 'missing' });
    check('that backup restores into an empty book', rs.ok === true && rs.pages === 1 && rs.images === 1 && JSON.stringify(JSON.parse(await seen(b)).slice(0, 3)) === JSON.stringify(JSON.parse(before).slice(0, 3)), JSON.stringify(rs));
    await b.close();
    r = await cmd(zip, ['--undo-update']);
    check('undo: the old version is back, file for file', r.code === 0 && !zipTree().length, r.out + zipTree());
    check('and notes, progress and state are still the same', !same(own, mine(notes, state)).length);
    r = await cmd(zip, ['--undo-update']);
    check('a second undo says there is nothing to undo', r.code === 1 && /no update to undo/.test(r.out));

    // ---- 2. a git clone, everything in the default folders
    const clone = path.join(tmp, 'clone');
    spawnSync('git', ['-c', 'core.autocrlf=false', 'clone', '-q', repo, clone]); git(clone, 'reset', '-q', '--hard', oldCommit); git(clone, 'remote', 'set-url', 'origin', `http://127.0.0.1:${WEB}/hc.git`);
    b = await open(clone); await study(b); const gitSeen = await seen(b); await b.close();
    const gNotes = path.join(clone, 'my-notes'), gState = path.join(clone, 'book', 'runner', 'state'), gOwn = mine(gNotes, gState);
    check('using the book changes no file that git follows', git(clone, 'status', '--porcelain') === '', git(clone, 'status', '--porcelain'));
    const page = path.join(clone, 'README.md'), text = fs.readFileSync(page);
    fs.appendFileSync(page, 'my edit\n');
    r = await cmd(clone, ['--update']);
    check('git: an edited file stops the update and is kept', r.code === 1 && /README\.md/.test(r.out) && fs.readFileSync(page, 'utf8').endsWith('my edit\n') && git(clone, 'rev-parse', 'HEAD') === oldCommit, r.out);
    fs.writeFileSync(page, text);
    git(clone, 'commit', '-q', '--allow-empty', '-m', 'own');
    r = await cmd(clone, ['--update']);
    check('git: own commits stop the update', r.code === 1 && /commits of its own/.test(r.out), r.out);
    git(clone, 'reset', '-q', '--hard', oldCommit);
    r = await cmd(clone, ['--update'], { BOOK_UPDATE_REPO: `http://127.0.0.1:${OFF}/hc` });
    check('git: offline changes nothing', r.code === 1 && git(clone, 'rev-parse', 'HEAD') === oldCommit);
    r = await cmd(clone, ['--update']);
    check('git: the clone is on the new version and clean', r.code === 0 && !same(nextTree, bookTree(clone)).length && git(clone, 'status', '--porcelain') === '', r.out);
    check('git: notes, progress and state are byte for byte the same', !same(gOwn, mine(gNotes, gState)).length);
    check('git: a backup was made first', fs.readdirSync(path.join(clone, 'my-backups')).some((f) => /^before-update-/.test(f)));
    b = await open(clone); check('git: the new version opens with the same progress', (await seen(b)) === gitSeen); await b.close();
    r = await cmd(clone, ['--undo-update']);
    check('git: undo goes back', r.code === 0 && git(clone, 'rev-parse', 'HEAD') === oldCommit && !same(oldTree, bookTree(clone)).length, r.out);
    r = await cmd(clone, ['--update']);
    check('git: and it can update again', r.code === 0 && !same(nextTree, bookTree(clone)).length, r.out);
  } catch (e) { check('test run', false, e.stack); }
  finally { web.close(); web.closeAllConnections(); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
  console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
})();
