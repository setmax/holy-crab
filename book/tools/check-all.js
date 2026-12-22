#!/usr/bin/env node
// One command for the whole book: node tools/check-all.js [options]
//   --fast             skip the chapter builds (syntax, leak scan, runner check only)
//   --no-ui            skip the headless Chrome check
//   --chapters a,b     only these chapters, e.g. ch04,ch08 (default: all chNN-playground folders)
//   --jobs N           chapter builds in parallel (default 2; builds are heavy)
//   --changed          only what changed under book/ (git status): changed chapters; an engine edit runs no rustc;
//                      a concept-map edit runs only the taught check (text only)
//   --no-cache         ignore the rustc result cache (the cold run: nightly and before a release)
// Steps: (1) every .js file parses; (2) each chapter's own build passes AND the fresh data file and shell equal the ones
// in the book (dist/data/chNN.data.js and the chapter page; engine.js/engine.css equal their sources in page/);
// (3) no owner paths, owner-system names or secrets in the book; (4) the runner works alone (tools/runner-check.js) and an update keeps everything (tools/update-check.js);
// (5) the built pages work in headless Chrome (ui-check, p4-check, reading-check); (6) the catalog builds and validates,
// the tags pass for all four groups, the alias gate catches a removed id, and the P4 rules + adapter match their golden
// files (catalog-build.js, check-tags.js, check-markup.js, check-review-context.js, catalog-check.js --self-test, version-check.js --self-test, engine/rules.test.js, engine/bb-client.test.js).
// Exit code 1 if anything fails. Leaves nothing behind.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn, spawnSync } = require('child_process');

const BOOK = path.join(__dirname, '..');
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const JOBS = Math.max(1, +opt('--jobs', 2));
const CHANGED = flag('--changed'), NO_CACHE = flag('--no-cache');
const results = [];
const record = (step, name, ok, detail = '') => {
  results.push({ step, name, ok });
  console.log(`${ok ? 'ok  ' : 'FAIL'} [${step}] ${name}${detail ? '\n       ' + String(detail).trim().split('\n').slice(0, 12).join('\n       ') : ''}`);
};
const SKIP_DIRS = new Set(['rust-book', 'rust-book-site', 'bin', 'node_modules', '.git', '.cache']);
const skipDir = (n) => SKIP_DIRS.has(n) || n === 'target' || n.startsWith('target-');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!skipDir(e.name)) walk(path.join(dir, e.name), out); }
    else if (e.isFile()) out.push(path.join(dir, e.name));
  }
  return out;
}

// ---- 1. syntax ----------------------------------------------------------------------------------------------------
function stepSyntax() {
  const bad = [];
  let n = 0;
  for (const f of walk(BOOK).filter((x) => /\.(js|cjs|mjs)$/.test(x))) {
    n++;
    const r = spawnSync('node', ['--check', f], { encoding: 'utf8' });
    if (r.status !== 0) bad.push(path.relative(BOOK, f) + ': ' + (r.stderr || '').split('\n').find((l) => l.trim()) );
  }
  record(1, `all ${n} .js files parse`, bad.length === 0, bad.join('\n'));
}

// ---- 2. chapter builds + page freshness ---------------------------------------------------------------------------
const chapters = () => {
  const all = fs.readdirSync(BOOK).filter((d) => /^ch\d\d-playground$/.test(d) && fs.statSync(path.join(BOOK, d)).isDirectory()).sort();
  const only = opt('--chapters', '');
  return only ? all.filter((d) => only.split(',').some((c) => d.startsWith(c))) : all;
};
const pageOf = (dir) => {
  const f = fs.readdirSync(path.join(BOOK, dir)).filter((x) => /^rust_chapter.*\.html$/.test(x) && x !== "template.html").sort();
  return f.length ? path.join(BOOK, dir, f[0]) : null;
};
function runBuild(dir, tmp) {
  return new Promise((resolve) => {
    const script = dir.startsWith('ch10') ? 'build-shared.js' : 'build.js';
    const out = path.join(tmp, dir + '.html');
    const data = path.join(tmp, dir + '.data.js');
    let log = '';
    const p = spawn('node', [script, `--html=${out}`, `--data=${data}`], { cwd: path.join(BOOK, dir), env: { ...process.env, ...(NO_CACHE ? { BB_NO_CACHE: '1' } : {}) } });
    p.stdout.on('data', (d) => { log += d; });
    p.stderr.on('data', (d) => { log += d; });
    p.on('exit', (code) => resolve({ dir, code, log, out, data }));
  });
}
async function stepBuilds(list) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'check-all-'));
  // ch21 starts a real server on port 7878 and waits a fixed second: it runs alone, after the others
  const EXCLUSIVE = ['ch21-playground'];
  const queue = list.filter((d) => !EXCLUSIVE.includes(d));
  const alone = list.filter((d) => EXCLUSIVE.includes(d));
  const done = [];
  const worker = async () => { while (queue.length) { const d = queue.shift(); done.push(await runBuild(d, tmp)); } };
  await Promise.all(Array.from({ length: JOBS }, worker));
  for (const d of alone) done.push(await runBuild(d, tmp));
  done.sort((a, b) => a.dir.localeCompare(b.dir));
  for (const r of done) {
    const okLine = (r.log.split('\n').find((l) => l.startsWith('OK:')) || '').trim();
    record(2, `${r.dir.replace('-playground', '')} build`, r.code === 0, r.code === 0 ? okLine : r.log.split('\n').slice(-14).join('\n'));
    if (r.code !== 0) continue;
    const page = pageOf(r.dir);
    if (!fs.existsSync(r.out) || !page) { console.log(`     skip  ${r.dir}: no page to compare`); continue; }
    // build noise, never an error: random temp folder in a rustc message (ch11 page), order of "test ... ok" lines, program count of a cold rustc cache (ch11, ch12, ch14)
    const bare = (b) => b.toString('utf8').replace(/"(out|err|stdout|stderr)":"(?:[^"\\]|\\.)*"/g, '"$1":""')
      .replace(/\/ch\d\d-\w{6}\/p-\w{6}\//g, '/chNN/p/')
      .replace(/"programs":\d+/, '"programs":0')
      .replace(/(?:^test .+ \.\.\. \w+\n)+/gm, (m) => m.split('\n').sort().join('\n'));
    const compare = (label, freshFile, oldFile, rebuild) => {
      if (!fs.existsSync(freshFile) || !oldFile) { record(2, `${r.dir.replace('-playground', '')} ${label}`, false, `no file to compare (run: ${rebuild})`); return; }
      const fresh = fs.readFileSync(freshFile), old = fs.readFileSync(oldFile);
      let same = fresh.equals(old), note = '';
      if (!same) {
        if (bare(fresh) === bare(old)) { same = true; note = '(only build noise differs: test order, temp folder name or program count)'; }
      }
      record(2, `${r.dir.replace('-playground', '')} ${label}`, same, same ? note : `the file differs from a fresh build: ${path.relative(BOOK, oldFile)} (rebuild with: ${rebuild})`);
    };
    compare('shell is up to date', r.out, page, 'node build.js --html');
    const distData = path.join(BOOK, 'dist', 'data', `ch${r.dir.slice(2, 4)}.data.js`);
    compare('data is up to date', r.data, fs.existsSync(distData) ? distData : null, 'node build.js --html');
  }
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

function stepEngine() {
  const po = require(path.join(BOOK, 'engine', 'page-output.js'));
  for (const [name, want] of [['engine.js', po.engineJs()], ['engine.css', po.engineCss()]]) {
    const file = path.join(BOOK, 'dist', name);
    let have = null;
    try { have = fs.readFileSync(file, 'utf8'); } catch { have = null; }
    record(2, `dist/${name} is up to date`, have === want, have === want ? '' : have === null ? 'missing: run any chapter build or node build.js --shell-only' : 'dist/' + name + ' differs from its source (run node build.js --shell-only)');
  }
}

// ---- changed: what git says changed under book/, split by kind -----------------------------------------------------
function changedBookPaths() {
  let out, repo;
  try {
    out = spawnSync('git', ['-C', BOOK, 'status', '--porcelain'], { encoding: 'utf8' }).stdout || '';
    repo = spawnSync('git', ['-C', BOOK, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).stdout.trim();
  } catch { return null; }
  if (!repo) return null;
  const paths = [];
  for (const line of out.split('\n')) {
    if (!line.trim()) continue;
    let p = line.slice(3).trim();
    if (p.includes(' -> ')) p = p.split(' -> ').pop();
    p = p.replace(/^"|"$/g, '');
    const abs = path.resolve(repo, p);
    const rel = path.relative(BOOK, abs);
    if (!rel.startsWith('..')) paths.push(rel);
  }
  const chapters = new Set();
  let engineChanged = false, mapChanged = false;
  for (const p of paths) {
    const m = /^ch(\d\d)-playground\//.exec(p);
    if (m) chapters.add('ch' + m[1]);
    else if (/^(engine|page|runner|tools)\//.test(p) || p === 'chapters.json') engineChanged = true;
    else if (/^plans\/concept-map/.test(p)) mapChanged = true;
  }
  return { paths, chapters, engineChanged, mapChanged };
}

// a concept-map edit needs no rustc: run the text-only taught check for every chapter
function stepTaughtOnly() {
  const map = path.join(BOOK, 'plans', 'concept-map-all-chapters.json');
  for (const d of chapters()) {
    const n = Number(d.slice(2, 4));
    const r = spawnSync('node', [path.join(BOOK, 'ch10-playground', 'check-taught.js'), '--map=' + map, '--chapter=' + n, '--dir=' + path.join(BOOK, d)], { encoding: 'utf8' });
    const line = ((r.stdout || '') + (r.stderr || '')).trim().split('\n').pop() || '';
    record(6, `${d.slice(0, 4)} taught check (text only)`, r.status === 0, line);
  }
}

// ---- 3. leak scan -------------------------------------------------------------------------------------------------
const LEAKS = [
  ['owner path', /\/Users\/[A-Za-z0-9._-]+\/|\/home\/[a-z][\w.-]*\/|C:\\Users\\|\/var\/folders\/|\/private\/tmp\//],
  ['secret', /AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,}|xox[bp]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];
const EMAIL = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}/g;
const OK_MAIL = /@(example\.(com|org|net)|mail\.com|email\.com|test\.com|new\.com|localhost)$|@[\w-]+\.rs$/i; // lesson sample data and rustc labels like closure@main.rs
// ---- 6. catalog + tags (P2) -----------------------------------------------------------------------------------------
// Needs every chapter's built data: catalog-build reads dist/data/*.data.js. A fresh checkout has no dist/, so skip with a note.
function stepCatalog() {
  const missing = [];
  for (let n = 3; n <= 21; n++) {
    if (!fs.existsSync(path.join(BOOK, 'dist', 'data', `ch${String(n).padStart(2, '0')}.data.js`))) missing.push(n);
  }
  if (missing.length) { console.log(`skip  [6] catalog check: no built data for ch${missing.join(', ch')} (build the book first)`); return; }
  stepScript(6, 'catalog builds and validates (catalog-build)', 'catalog-build.js');
  stepScript(6, 'tags pass for all four groups (check-tags)', 'check-tags.js');
  stepScript(6, 'no stray markup in lesson text (check-markup)', 'check-markup.js');
  stepScript(6, 'review questions stand alone, no lesson-only names (check-review-context)', 'check-review-context.js');
  stepScript(6, 'alias gate catches a removed id (catalog-check --self-test)', 'catalog-check.js', ['--self-test']);
  stepScript(6, 'saved progress still fits, version and changelog agree (version-check --self-test)', 'version-check.js', ['--self-test']);
  stepScript(6, 'the learning rules match the golden files (rules.test.js)', '../engine/rules.test.js');
  stepScript(6, 'the API adapter maps local and public calls (bb-client.test.js)', '../engine/bb-client.test.js');
  stepScript(6, 'the reading HTML is in every shell (reading-check --static)', 'reading-check.js', ['--static']);
  // the step-count gate compares with the hosted server's code: a copy of the book without server/ has nothing to compare with
  if (fs.existsSync(path.join(BOOK, '..', 'server', 'src'))) stepScript(6, 'Learn, Practice and Tracks show the chapter page step count (steps-gate)', 'steps-gate.js');
  else console.log('skip  [6] steps-gate: no server/ next to the book (public copy)');
}

function stepLeaks() {
  const hits = [];
  let files = 0;
  for (const f of walk(BOOK)) {
    if (f === __filename || !/\.(js|json|md|html|sh|py|rs|toml|yml|yaml|txt)$/.test(f)) continue;
    let s; try { if (fs.statSync(f).size > 4 * 1024 * 1024) continue; s = fs.readFileSync(f, 'utf8'); } catch { continue; }
    files++;
    s = s.split('github.com/setmax/holy-crab').join('github.com/PUBLIC-REPO'); // the project's own public repo address is meant to be there
    for (const [name, rx] of LEAKS) { const m = rx.exec(s); if (m) hits.push(`${name} "${m[0].slice(0, 40)}" in ${path.relative(BOOK, f)}`); }
    for (const m of s.matchAll(EMAIL)) if (!OK_MAIL.test(m[0])) { hits.push(`email "${m[0]}" in ${path.relative(BOOK, f)}`); break; }
  }
  record(3, `no owner paths, owner-system names, secrets or real emails (${files} files scanned)`, hits.length === 0, hits.slice(0, 12).join('\n'));
}

// ---- 4 + 5. the two end-to-end checks -----------------------------------------------------------------------------
function stepScript(step, name, script, extra = []) {
  const r = spawnSync('node', [path.join(__dirname, script), ...extra], { encoding: 'utf8', timeout: 20 * 60 * 1000 });
  const tail = ((r.stdout || '') + (r.stderr || '')).trim().split('\n');
  record(step, name, r.status === 0, r.status === 0 ? tail[tail.length - 1] : tail.filter((l) => /FAIL|Error|error/.test(l)).slice(0, 10).join('\n') || tail.slice(-8).join('\n'));
}
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

(async () => {
  const t0 = Date.now();
  const all = chapters();
  const info = CHANGED ? changedBookPaths() : null;
  if (info) {
    if (!info.paths.length) console.log('changed: nothing under book/');
    else console.log(`changed: ${info.paths.length} path(s), ${info.chapters.size} chapter(s)${info.engineChanged ? ', engine' : ''}${info.mapChanged ? ', concept map' : ''}`);
  }
  const buildList = info ? all.filter((d) => info.chapters.has(d.slice(0, 4))) : all;
  stepSyntax();
  stepEngine();
  if (!flag('--fast') && (!info || buildList.length)) await stepBuilds(buildList);
  else if (info && flag('--fast')) console.log('skip  [2] builds (--fast)');
  else if (info) console.log('skip  [2] builds: no chapter data changed (use without --changed to build all)');
  stepLeaks();
  stepCatalog();
  if (info && info.mapChanged) stepTaughtOnly();
  if (!info || info.engineChanged) stepScript(4, 'the runner works alone (runner-check)', 'runner-check.js');
  if (!info || info.engineChanged) stepScript(4, 'the update keeps progress: git, ZIP, interrupted, offline, undo (update-check)', 'update-check.js');
  if (!info || info.engineChanged) stepScript(4, 'the Stats numbers are right (stats-check)', 'stats-check.js');
  else console.log('skip  [4] runner check: the runner and the engine did not change');
  const uiList = info ? (info.engineChanged ? all : buildList) : all;
  if (flag('--no-ui')) console.log('skip  [5] headless Chrome check (--no-ui)');
  else if (!uiList.length) console.log('skip  [5] headless Chrome check: no chapter page changed');
  else if (!fs.existsSync(CHROME)) console.log('skip  [5] headless Chrome check: Chrome not found (set CHROME=...)');
  else {
    stepScript(5, 'pages work in headless Chrome (ui-check)', 'ui-check.js', uiList.filter((d) => pageOf(d)).map((d) => d.slice(0, 4)));
    stepScript(5, 'P4 user path in headless Chrome (p4-check ch04)', 'p4-check.js', ['ch04']);
    stepScript(5, 'reading version with JavaScript off (reading-check ch04)', 'reading-check.js', ['ch04']);
    // the next five test the hosted stack (they import server/): a copy of the book without server/ skips them
    if (fs.existsSync(path.join(BOOK, '..', 'server', 'src'))) {
      stepScript(5, 'public page end to end (public-check ch04)', 'public-check.js', ['ch04']);
      stepScript(5, 'planner and finish flows (planner-check)', 'planner-check.js', []);
      stepScript(5, 'self-reported chapter start in headless Chrome (self-report-check)', 'self-report-check.js', []);
      stepScript(5, 'public app shell end to end (app-check)', 'app-check.js', []);
      stepScript(5, 'one step number in the app and the chapter page (steps-check)', 'steps-check.js', []);
    } else console.log('skip  [5] hosted-stack checks (public-check, planner-check, self-report-check, app-check, steps-check): no server/ next to the book');
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed in ${Math.round((Date.now() - t0) / 1000)} s${failed.length ? ' — FAILED: ' + failed.map((r) => r.name).join('; ') : ''}`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
