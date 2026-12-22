// node start.js --update        get the newest version of the book, after a backup
// node start.js --undo-update   go back to the version you had before the last update
// The reasons behind every rule here: book/plans/versions-and-updates.md
//
// What it never touches: your notes folder, your backups folder, book/runner/state (planner, copied answers, model keys),
// .git, and the build caches. It never deletes a file of yours and never throws away an edit.
// Two ways to get the files, chosen by itself:
//   a git clone   git fetch + a fast-forward. It stops, and changes nothing, when book files were edited or you have own commits.
//   a ZIP folder  downloads the archive, unpacks it completely next to the book, keeps a copy of every file it will replace,
//                 writes a journal, then puts the new files in place one by one. When it is interrupted, the next
//                 `node start.js` (or --update) puts the old files back from that copy.
// No npm packages. Works on macOS, Linux and Windows.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const MAX_ARCHIVE = 200 * 1024 * 1024;
const say = (s = '') => console.log(s);
class Stop extends Error {} // a normal stop with a message for the reader; nothing was changed

const exists = (f) => fs.existsSync(f);
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const inside = (root, p) => p === root || p.startsWith(root + path.sep);
function writeAtomic(file, text) { fs.mkdirSync(path.dirname(file), { recursive: true }); const t = `${file}.tmp`; fs.writeFileSync(t, text); fs.renameSync(t, file); }
function copy(from, to) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); }
const stamp = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };

// ---- folders ---------------------------------------------------------------------------------------------------------
const stateDirOf = (root) => (process.env.BOOK_STATE ? path.resolve(process.env.BOOK_STATE) : path.join(root, 'book', 'runner', 'state'));
const workDirOf = (root) => path.join(root, 'book', '.cache', 'update'); // ignored by git, like the rest of .cache
// The folders the book was last started with (start.js writes them), so the reader does not repeat --notes for an update.
function rememberRun(root, run) { try { writeAtomic(path.join(stateDirOf(root), 'last-run.json'), JSON.stringify(run)); } catch { /* only a convenience */ } }
function folders(root, argv) {
  const opt = (n) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : ''; };
  const last = readJson(path.join(stateDirOf(root), 'last-run.json')) || {};
  const backups = opt('--backups') || (process.env.BOOK_BACKUPS !== 'off' && process.env.BOOK_BACKUPS) || (last.backups !== 'off' && last.backups) || path.join(root, 'my-backups');
  return { notes: path.resolve(opt('--notes') || process.env.BOOK_NOTES || last.notes || path.join(root, 'my-notes')), backups: path.resolve(backups), state: stateDirOf(root), last };
}

// ---- one at a time ---------------------------------------------------------------------------------------------------
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
function lockedBy(root) { const pid = Number((readJson(path.join(workDirOf(root), 'lock.json')) || {}).pid); return pid && pid !== process.pid && alive(pid) ? pid : 0; }
function lock(root) {
  const f = path.join(workDirOf(root), 'lock.json');
  if (lockedBy(root)) throw new Stop('Another update of this book is running. Wait for it to finish.');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.rmSync(f, { force: true });
  try { fs.writeFileSync(f, JSON.stringify({ pid: process.pid }), { flag: 'wx' }); } catch { throw new Stop('Another update of this book is running. Wait for it to finish.'); }
  return () => { try { fs.unlinkSync(f); } catch { /* gone */ } };
}

// ---- the backup ------------------------------------------------------------------------------------------------------
async function backup(root, dirs, from, to) {
  if (!exists(dirs.notes)) { say(`No notes folder at ${dirs.notes}, so there is nothing to back up. (Notes in another folder? They are not touched.)`); return ''; }
  const learn = await import(pathToFileURL(path.join(root, 'book', 'runner', 'learn.js')).href);
  const b = learn.fullBackup({ DATA_DIR: dirs.notes, TOPIC_ROOTS: [path.join(dirs.notes, 'Concepts')], STATE_DIR: dirs.state });
  fs.mkdirSync(dirs.backups, { recursive: true });
  const file = path.join(dirs.backups, `before-update-${from}-to-${to}-${stamp()}.json`);
  writeAtomic(file, JSON.stringify(b));
  const back = readJson(file); // read it again: a backup that cannot be read is no backup
  if (!back || back.format !== b.format || back.files.length !== b.files.length || back.images.length !== b.images.length) throw new Error('the backup file could not be read back');
  say(`Backup: ${file}\n  ${b.files.length} note and progress files, ${b.images.length} pictures, saved answers of ${Object.keys(b.browser).length} chapters. Settings > Backup and restore can read it.`);
  return file;
}

// ---- git -------------------------------------------------------------------------------------------------------------
function git(root, args) {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' } });
  return { ok: !r.error && r.status === 0, missing: !!(r.error && r.error.code === 'ENOENT'), out: (r.stdout || '').trim(), err: (r.stderr || (r.error && r.error.message) || '').trim() };
}
function gitState(root) {
  if (!exists(path.join(root, '.git'))) {
    const top = git(root, ['rev-parse', '--show-toplevel']);
    // the book as a folder inside someone's own repo: replacing files there is that repo's business
    if (top.ok && top.out && git(root, ['ls-files', '--error-unmatch', 'start.js']).ok) throw new Stop(`This copy of the book is part of another git repo (${top.out}). Update it there by hand.`);
    return false;
  }
  if (git(root, ['--version']).missing) throw new Stop('This copy was made with git, but git was not found. Install git, or pull the newest version with the app you cloned it with (for example GitHub Desktop).');
  return true;
}
const normal = (u) => u.trim().toLowerCase().replace(/^git@([^:]+):/, 'https://$1/').replace(/^ssh:\/\/git@/, 'https://').replace(/\.git$/, '').replace(/\/+$/, '');
function gitClean(root) {
  const s = git(root, ['status', '--porcelain', '--untracked-files=no']);
  if (!s.ok) throw new Stop('git could not read this folder:\n' + s.err);
  if (!s.out) return;
  const files = s.out.split('\n');
  throw new Stop(`These files of the book were changed in this folder, so nothing was updated:\n${files.slice(0, 10).map((l) => '  ' + l).join('\n')}${files.length > 10 ? `\n  ... and ${files.length - 10} more` : ''}\n`
    + 'Keep your changes:       git stash      then update, then  git stash pop\nThrow your changes away:  git checkout -- .   then update');
}
function gitFetch(root, repo) {
  const names = git(root, ['remote']).out.split('\n').filter(Boolean);
  const mine = names.find((n) => normal(git(root, ['remote', 'get-url', n]).out) === normal(repo));
  let r = git(root, ['fetch', '--no-tags', mine || `${repo}.git`, 'main']);
  if (!r.ok && mine) r = git(root, ['fetch', '--no-tags', `${repo}.git`, 'main']); // an ssh address without a key: the public address needs none
  if (!r.ok) throw new Stop('Could not download the new version, so nothing was changed. Are you online?\n' + r.err);
  return git(root, ['rev-parse', 'FETCH_HEAD']).out;
}
// An interrupted fast-forward: git itself was killed half way. Say how to repair it; never reset a folder unasked.
function gitInterrupted(root, j) {
  const head = git(root, ['rev-parse', 'HEAD']).out;
  if (head !== j.from || !git(root, ['status', '--porcelain', '--untracked-files=no']).out) { fs.rmSync(path.join(workDirOf(root), 'journal.json'), { force: true }); return ''; }
  return 'The last update was interrupted while git was writing files. Your notes and progress are not affected. To repair the book files, run:\n'
    + `${exists(path.join(root, '.git', 'index.lock')) ? '  delete the file .git/index.lock\n' : ''}  git reset --hard\n  git clean -fd book\nThen update again. (This throws away edits you made to the book's own files.)`;
}
async function updateGit(root, dirs, repo, mine, V) {
  gitClean(root);
  const from = git(root, ['rev-parse', 'HEAD']).out;
  const to = gitFetch(root, repo);
  const next = V.cleanVersion((() => { try { return JSON.parse(git(root, ['show', `${to}:book/version.json`]).out); } catch { return null; } })());
  if (!next) throw new Stop('The downloaded version has no readable version file, so nothing was changed.');
  if (!newer(V, mine, next)) return null;
  if (!git(root, ['merge-base', '--is-ancestor', from, to]).ok) throw new Stop('This copy has commits of its own, so it cannot simply move to the new version. Nothing was changed. Merge or rebase it yourself:\n  git pull');
  await backup(root, dirs, mine.version, next.version);
  const journal = path.join(workDirOf(root), 'journal.json');
  writeAtomic(journal, JSON.stringify({ format: 1, kind: 'git', from, to, fromVersion: mine.version, toVersion: next.version }));
  const m = git(root, ['merge', '--ff-only', to]);
  if (!m.ok) { if (git(root, ['rev-parse', 'HEAD']).out === from && !git(root, ['status', '--porcelain', '--untracked-files=no']).out) fs.rmSync(journal, { force: true }); throw new Stop('git could not move to the new version:\n' + m.err); }
  fs.renameSync(journal, path.join(workDirOf(root), 'last.json'));
  return next;
}

// ---- the archive -----------------------------------------------------------------------------------------------------
// A small tar reader for GitHub's archives: plain files and folders only. Links are left out; a path that leaves the folder is an error.
function* untar(buf) {
  let at = 0, longName = '';
  const text = (o, n) => { const s = buf.subarray(at + o, at + o + n); const z = s.indexOf(0); return s.subarray(0, z === -1 ? n : z).toString('utf8'); };
  for (;;) {
    if (at + 512 > buf.length) throw new Error('the archive ends too early');
    if (buf[at] === 0) return; // the empty block at the end
    let sum = 0;
    for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : buf[at + i];
    if (parseInt(text(148, 8).trim(), 8) !== sum) throw new Error('the archive is damaged');
    const size = parseInt(text(124, 12).trim() || '0', 8), type = text(156, 1) || '0';
    const prefix = text(257, 6).startsWith('ustar') ? text(345, 155) : '';
    const body = buf.subarray(at + 512, at + 512 + size);
    if (body.length !== size) throw new Error('the archive ends too early');
    const name = longName || (prefix ? prefix + '/' : '') + text(0, 100);
    longName = '';
    at += 512 + Math.ceil(size / 512) * 512;
    if (type === 'x') { const m = /(?:^|\n)\d+ path=([^\n]+)\n/.exec(body.toString('utf8')); if (m) longName = m[1]; }
    else if (type === 'L') longName = body.toString('utf8').replace(/\0.*$/s, '');
    else if (type === '0') yield { name, body };
  }
}
function unpack(buf, dir) {
  const files = [];
  for (const { name, body } of untar(zlib.gunzipSync(buf, { maxOutputLength: MAX_ARCHIVE * 2 }))) {
    const rel = name.split('/').slice(1).join('/'); // the archive has one top folder
    if (!rel) continue;
    if (rel.split('/').some((s) => s === '..' || s === '.' || s === '') || /[\\:\0]/.test(rel)) throw new Error('the archive has a file with a bad path');
    const f = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, body);
    files.push(rel);
  }
  return files;
}

// ---- the ZIP folder: replace files, with a way back ------------------------------------------------------------------
const at = (dir, rel) => path.join(dir, ...rel.split('/'));
// Paths an update may never write, move or remove.
function guard(root, dirs) {
  const base = real(root);
  // a notes folder that HOLDS the book (--notes .) is fine: the notes in it are not files of the book
  const own = [dirs.notes, dirs.backups, dirs.state, path.join(root, 'my-notes'), path.join(root, 'my-backups')].map(real).filter((d) => !inside(d, path.join(base, 'book')));
  const fixed = /^(\.git|my-notes|my-backups|book\/\.cache|book\/runner\/state|book\/engine\/trpl-lite\/target[^/]*)(\/|$)/;
  return (rel) => fixed.test(rel) || own.some((d) => inside(d, at(base, rel)));
}
// Puts the files of a journal back. Safe to run again after an interruption: a copy that is gone was already restored.
// The files that were there are kept in <dir>/undone, so an edit made after the update is not lost.
function putBack(root, j) {
  const dir = path.join(workDirOf(root), j.dir), old = path.join(dir, 'old'), undone = path.join(dir, 'undone');
  for (const rel of [...j.replaced, ...j.removed]) {
    if (!exists(at(old, rel))) continue;
    if (exists(at(root, rel))) copy(at(root, rel), at(undone, rel));
    fs.mkdirSync(path.dirname(at(root, rel)), { recursive: true });
    fs.renameSync(at(old, rel), at(root, rel));
  }
  for (const rel of j.added) {
    if (!exists(at(root, rel))) continue;
    copy(at(root, rel), at(undone, rel));
    fs.unlinkSync(at(root, rel));
  }
  const list = path.join(workDirOf(root), 'installed.json');
  if (j.prevInstalled) writeAtomic(list, JSON.stringify(j.prevInstalled)); else fs.rmSync(list, { force: true });
}
async function updateZip(root, dirs, repo, mine, V, latest) {
  const work = workDirOf(root), id = `${mine.version}-to-${latest.version}-${stamp()}`, dir = path.join(work, id), fresh = path.join(dir, 'new');
  say('Downloading the new version...');
  let files, next;
  try {
    const buf = await V.download(`${repo}/archive/refs/heads/main.tar.gz`, { timeoutMs: 5 * 60 * 1000, max: MAX_ARCHIVE });
    fs.mkdirSync(fresh, { recursive: true });
    files = unpack(buf, fresh);
    next = V.readVersion(path.join(fresh, 'book'));
    const pages = fs.readdirSync(path.join(fresh, 'book', 'dist', 'data')).filter((f) => /^ch\d\d\.data\.js$/.test(f)).length;
    if (!next || !exists(path.join(fresh, 'start.js')) || !exists(path.join(fresh, 'book', 'runner', 'serve.js')) || !pages) throw new Error('the download is not a complete copy of the book');
  } catch (e) {
    fs.rmSync(dir, { recursive: true, force: true }); // only our own half download
    throw new Stop(`Could not get the new version (${e.message}), so nothing was changed. Try again later.`);
  }
  if (!newer(V, mine, next)) { fs.rmSync(dir, { recursive: true, force: true }); return null; }

  const mayNot = guard(root, dirs);
  const prevInstalled = readJson(path.join(work, 'installed.json'));
  const list = files.filter((rel) => !mayNot(rel));
  const replaced = [], added = [];
  for (const rel of list) {
    if (!exists(at(root, rel))) added.push(rel);
    else if (sha(at(root, rel)) !== sha(at(fresh, rel))) replaced.push(rel);
  }
  // A file the new version no longer has is taken away only when we know it was the book's own: it is in the list the last
  // update wrote, or it is an old chapter page (start.js would pick the wrong page). Any other file stays where it is.
  const now = new Set(files);
  const known = new Set(prevInstalled && Array.isArray(prevInstalled.files) ? prevInstalled.files : []);
  for (const d of fs.readdirSync(path.join(root, 'book')).filter((n) => /^ch\d\d-playground$/.test(n))) {
    for (const f of fs.readdirSync(path.join(root, 'book', d))) if (/^rust_chapter.*\.html$/.test(f) && files.some((r) => r.startsWith(`book/${d}/rust_chapter`))) known.add(`book/${d}/${f}`);
  }
  const removed = [...known].filter((rel) => typeof rel === 'string' && !now.has(rel) && !/(^|\/)\.\.(\/|$)|\\/.test(rel) && !mayNot(rel) && exists(at(root, rel)));

  await backup(root, dirs, mine.version, next.version);
  for (const rel of [...replaced, ...removed]) copy(at(root, rel), at(path.join(dir, 'old'), rel)); // every old file is safe before the first change
  const journal = path.join(work, 'journal.json');
  const j = { format: 1, kind: 'zip', dir: id, fromVersion: mine.version, toVersion: next.version, replaced, added, removed, prevInstalled };
  writeAtomic(journal, JSON.stringify(j));
  try {
    let n = 0;
    for (const rel of [...added, ...replaced]) {
      fs.mkdirSync(path.dirname(at(root, rel)), { recursive: true });
      fs.renameSync(at(fresh, rel), at(root, rel)); // one step: the file is the old one or the new one, never half of it
      if (Number(process.env.BOOK_UPDATE_TEST_CRASH) === ++n) process.kill(process.pid, 'SIGKILL'); // tests only
      if (Number(process.env.BOOK_UPDATE_TEST_FAIL) === n) throw new Error('test failure');
    }
    for (const rel of removed) fs.unlinkSync(at(root, rel));
  } catch (e) {
    putBack(root, j);
    fs.rmSync(journal, { force: true });
    throw new Stop(`Something went wrong while replacing files (${e.message}). The old version was put back.`);
  }
  writeAtomic(path.join(work, 'installed.json'), JSON.stringify({ version: next.version, files }));
  fs.renameSync(journal, path.join(work, 'last.json'));
  fs.rmSync(fresh, { recursive: true, force: true });
  if (replaced.length) say(`${replaced.length} files replaced, ${added.length} added, ${removed.length} taken out. If you had edited a file of the book, your version is in\n  ${path.join(dir, 'old')}`);
  return next;
}

// ---- the commands ----------------------------------------------------------------------------------------------------
function newer(V, mine, next) {
  const c = V.compareVersions(next.version, mine.version);
  if (c > 0) {
    if (Number(process.versions.node.split('.')[0]) < next.node) throw new Stop(`Holy Crab ${next.version} needs Node ${next.node} or newer (you have ${process.versions.node}). Update Node from https://nodejs.org first. Nothing was changed.`);
    return true;
  }
  say(c === 0 ? `You already have the newest version, ${mine.version}.` : `Your copy (${mine.version}) is newer than the published one (${next.version}).`);
  return false;
}
// Called by start.js before anything else: finish what an interrupted update left behind. Returns a message for the reader, or ''.
function recover(root) {
  const f = path.join(workDirOf(root), 'journal.json');
  if (!exists(f)) return '';
  if (lockedBy(root)) throw new Stop('An update of this book is running. Start the book when it is finished.');
  const j = readJson(f);
  if (j && j.kind === 'zip') { putBack(root, j); fs.rmSync(f, { force: true }); if ((readJson(path.join(workDirOf(root), 'last.json')) || {}).dir === j.dir) fs.rmSync(path.join(workDirOf(root), 'last.json'), { force: true }); return `The last update was interrupted. The old version (${j.fromVersion}) was put back. Your notes and progress are not affected. Run  node start.js --update  to try again.`; }
  if (j && j.kind === 'git') return gitInterrupted(root, j);
  return '';
}
function undo(root) {
  const f = path.join(workDirOf(root), 'last.json'), j = readJson(f);
  if (!j) throw new Stop('There is no update to undo.');
  if (j.kind === 'git') {
    gitClean(root);
    if (git(root, ['rev-parse', 'HEAD']).out !== j.to) throw new Stop('This copy has moved on since that update, so it was left alone.');
    const r = git(root, ['reset', '--keep', j.from]);
    if (!r.ok) throw new Stop('git could not go back:\n' + r.err);
  } else {
    const journal = path.join(workDirOf(root), 'journal.json');
    writeAtomic(journal, JSON.stringify(j)); // an interrupted undo is finished by recover()
    putBack(root, j);
    fs.rmSync(journal, { force: true });
  }
  fs.rmSync(f, { force: true });
  say(`Back to Holy Crab ${j.fromVersion}. Your notes and progress were not touched.`);
}
const restartLine = (dirs) => (dirs.last.pid && alive(dirs.last.pid) ? 'The book is still running with the old version. Stop it (Ctrl+C in its window), then start it again:  node start.js' : 'Start the book:  node start.js') + '   (with the same options as before, if you use any)';

async function run(root, argv) {
  let unlock = () => {};
  try {
    unlock = lock(root);
    const left = recover(root);
    if (left) { say(left); if (exists(path.join(workDirOf(root), 'journal.json'))) return 1; }
    const dirs = folders(root, argv);
    if (argv.includes('--undo-update')) { undo(root); say(restartLine(dirs)); return 0; }

    const V = await import(pathToFileURL(path.join(root, 'book', 'runner', 'version.js')).href);
    const mine = V.readVersion(path.join(root, 'book')), repo = V.repoBase();
    if (!mine) throw new Stop('This copy has no readable book/version.json, so it cannot update itself.');
    const isGit = gitState(root);
    let latest;
    try { latest = await V.fetchLatest(); } catch (e) { throw new Stop(`Could not reach GitHub (${e.message}), so nothing was changed. Are you online?`); }
    if (!newer(V, mine, latest)) return 0;
    say(`Holy Crab ${latest.version} is out. You have ${mine.version}.`);
    const next = isGit ? await updateGit(root, dirs, repo, mine, V) : await updateZip(root, dirs, repo, mine, V, latest);
    if (!next) return 0;
    say(`\nUpdated to Holy Crab ${next.version}.`);
    for (const n of next.notes) say('  - ' + n);
    say(`\n${restartLine(dirs)}\nTo go back:  node start.js --undo-update`);
    return 0;
  } catch (e) {
    if (!(e instanceof Stop)) { console.error('The update stopped: ' + (e && e.message)); console.error('Your notes and progress were not touched.'); return 1; }
    console.error(e.message);
    return 1;
  } finally { unlock(); }
}

module.exports = { run, recover, rememberRun, Stop, untar, unpack };
