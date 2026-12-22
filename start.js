#!/usr/bin/env node
// One command to run the book on your own computer (macOS, Linux, Windows). No Docker, no npm install.
//   node start.js                 notes + progress go to ./my-notes
//   node start.js --notes <dir>   use another folder      (or BOOK_NOTES=<dir>)
//   node start.js --port 3000     (or PORT=3000)          always bound to 127.0.0.1
//   node start.js --backups <dir>  where the automatic daily backup goes (or BOOK_BACKUPS=<dir>; default ./my-backups; BOOK_BACKUPS=off)
//   node start.js --update        get the newest version (it makes a backup first); --undo-update goes back
// First run: it creates the notes folders and copies the built chapter pages in. Needs Node 22+ and Rust (rustup.rs).
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const ROOT = __dirname;
const BOOK = path.join(ROOT, 'book');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };

if (Number(process.versions.node.split('.')[0]) < 22) {
  console.error(`Node 22 or newer is needed (you have ${process.versions.node}). Get it from https://nodejs.org`);
  process.exit(1);
}
const update = require('./book/tools/update.js');
if (argv.includes('--update') || argv.includes('--undo-update')) {
  update.run(ROOT, argv).then((code) => { process.exitCode = code; });
  return;
}
try {
  const left = update.recover(ROOT); // an update that was interrupted: the old files are put back first
  if (left) console.warn(left);
} catch (e) { console.error(e.message); process.exit(1); }
if (!fs.existsSync(path.join(BOOK, 'dist', 'data'))) {
  console.error('The built chapters are missing (book/dist). Build them first: node book/tools/check-all.js --fast --no-ui');
  console.error('(or use a release that already contains book/dist)');
  process.exit(1);
}
const rustc = spawnSync('rustc', ['--version'], { encoding: 'utf8' });
if (rustc.error || rustc.status !== 0) {
  console.warn('Note: rustc was not found, so the Run buttons will say so. Install Rust from https://rustup.rs and restart.');
}

const NOTES = path.resolve(opt('--notes', process.env.BOOK_NOTES || path.join(ROOT, 'my-notes')));
const PORT = String(opt('--port', process.env.PORT || '3000'));
const BACKUPS = process.env.BOOK_BACKUPS === 'off' ? 'off' : path.resolve(opt('--backups', process.env.BOOK_BACKUPS || path.join(ROOT, 'my-backups')));
fs.mkdirSync(NOTES, { recursive: true });

// A topic folder is valid when it holds "In my words.md": make the folders and stub files once (never overwrite), then copy
// each built chapter page into its topic folder(s) when it changed. Layout: <notes>/Concepts/<domain>/<topic>/<page>.html
const domainList = JSON.parse(fs.readFileSync(path.join(BOOK, 'chapters.json'), 'utf8')).domains || [];
let chapterNo = 3, copied = 0, missingPage = 0;
for (const dom of domainList) for (const sec of dom.sections || []) for (const ch of sec.chapters || []) {
  const pdir = path.join(BOOK, `ch${String(chapterNo++).padStart(2, '0')}-playground`);
  let pageFile = null;
  try { pageFile = fs.readdirSync(pdir).find((f) => /^rust_chapter.*\.html$/.test(f) && f !== 'template.html') || null; } catch { /* no folder */ }
  if (!pageFile) missingPage++;
  for (const topic of (ch.topics || []).slice(0, 1)) { // one folder per chapter: a second topic would list the chapter twice
    const dir = path.join(NOTES, 'Concepts', dom.id, topic);
    fs.mkdirSync(dir, { recursive: true });
    const f = path.join(dir, 'In my words.md');
    if (!fs.existsSync(f)) fs.writeFileSync(f, `---\ntopic: "[[${topic}]]"\n---\n\n# ${topic} — In my words\n\nWrite here, in your own words, right after you read a subsection. Short is fine. Do not copy the book.\n`);
    if (!pageFile) continue;
    const src = fs.readFileSync(path.join(pdir, pageFile)), dst = path.join(dir, pageFile);
    let old = null; try { old = fs.readFileSync(dst); } catch { /* new */ }
    if (!old || !old.equals(src)) { fs.writeFileSync(dst, src); copied++; }
  }
}
if (missingPage) console.warn(`Note: ${missingPage} chapter page(s) are missing from the book folder.`);

const env = {
  ...process.env,
  BOOK_DATA: NOTES,
  TOPIC_ROOTS: 'Concepts', // topics are <notes>/Concepts/<domain>/<topic>; the page names them "<domain>/<topic>"
  PORT,
  BOOK_BACKUPS: BACKUPS,
};
update.rememberRun(ROOT, { notes: NOTES, backups: BACKUPS, port: PORT, pid: process.pid });
const child = spawn(process.execPath, [path.join(BOOK, 'runner', 'serve.js')], { env, stdio: 'inherit' });
child.on('exit', (code) => process.exit(code == null ? 1 : code));
// stopping start.js (Ctrl+C, a closed terminal, a test harness) must stop the server too, or it keeps the port
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { child.kill(); process.exit(0); });
process.on('exit', () => { try { child.kill(); } catch { /* gone */ } });

const url = `http://127.0.0.1:${PORT}/`;
setTimeout(() => {
  console.log(`\nOpen ${url}\nModel help (optional): ${url}learn/settings\nYour notes and progress: ${NOTES}\nAutomatic daily backup: ${BACKUPS === 'off' ? 'off' : BACKUPS}\n`);
  if (!argv.includes('--no-open')) {
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    try { spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch { /* no browser: the URL is printed */ }
  }
}, 800);
