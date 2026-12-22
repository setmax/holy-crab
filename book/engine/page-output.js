#!/usr/bin/env node
// One place that writes the page files for a checked chapter (P0):
//   dist/data/chNN.data.js      window.DATA = {...}; with schema 1 (no page code inside)
//   <chapter dir>/<page>.html   the thin shell from page/shell.html (title + css link + two script tags)
//   dist/engine.js              live-judge.js + page/engine.js (one shared browser engine)
//   dist/engine.css             a copy of page/engine.css
// The engine and the data are served by the runner under /learn-assets/, not copied into the shell.
// No npm packages, no model. Used by chapter-build.js and by the ch10/ch12/ch21 builds.
const fs = require('fs');
const path = require('path');
const { assignSlots } = require('./progress-keys');

const BOOK = path.join(__dirname, '..');
const PAGE = path.join(BOOK, 'page');
const DIST = path.join(BOOK, 'dist');
const ASSET_BASE = process.env.ASSET_BASE || '/learn-assets/'; // one build constant; the public build can change it
const SCHEMA = 1;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonEsc = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const chapterNN = (n) => String(n).padStart(2, '0');

// The browser engine = the shared live-step checks + the page engine. Both are plain scripts (no modules, no defer).
function engineJs() {
  const backend = process.env.BOOK_BACKEND === 'public' ? 'public' : 'local';
  const rules = fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8');
  const client = fs.readFileSync(path.join(PAGE, 'bb-client.js'), 'utf8');
  const judge = fs.readFileSync(path.join(__dirname, 'live-judge.js'), 'utf8');
  const engine = fs.readFileSync(path.join(PAGE, 'engine.js'), 'utf8');
  return 'window.BB_BACKEND = ' + JSON.stringify(backend) + ';\n' + rules + '\n' + client + '\n' + judge + '\n// ---- page engine ----\n' + engine;
}
const engineCss = () => fs.readFileSync(path.join(PAGE, 'engine.css'), 'utf8');

function copyEngine() {
  fs.mkdirSync(DIST, { recursive: true });
  fs.writeFileSync(path.join(DIST, 'engine.js'), engineJs());
  fs.writeFileSync(path.join(DIST, 'engine.css'), engineCss());
  // P5d: the same OFL faces next to the engine, so the book is self-contained (public /learn-assets/fonts, local runner).
  const fonts = path.join(PAGE, 'fonts');
  if (fs.existsSync(fonts)) fs.cpSync(fonts, path.join(DIST, 'fonts'), { recursive: true });
}

function dataFile(DATA) {
  return 'window.DATA = ' + jsonEsc(Object.assign({ schema: SCHEMA }, DATA)) + ';\n';
}

// P5d: the chapter hero. The title is data; one word (the last) is the serif italic accent. No book name or subject
// is written here: the number, title and part count all come from the chapter data.
function heroHtml(DATA, cfg) {
  const title = String((DATA && DATA.title) || cfg.title || 'Chapter ' + cfg.chapter).trim();
  const words = title.split(/\s+/).filter(Boolean);
  const last = words.pop() || title;
  const head = words.length ? esc(words.join(' ')) + ' ' : '';
  const n = DATA && Array.isArray(DATA.parts) ? DATA.parts.length : 0;
  const nn = String(cfg.chapter).padStart(2, '0');
  return '<section class="lesson-hero" aria-labelledby="lesson-title">'
    + '<div class="hero-art" aria-hidden="true"><span class="hero-num">' + nn + '</span><span class="hero-note">chapter</span></div>'
    + '<div class="hero-copy"><p class="hero-kicker">Chapter ' + nn + '</p>'
    + '<p class="hero-title" id="lesson-title">' + head + '<em>' + esc(last) + '</em></p>'
    + '<p class="hero-sub">' + (n ? n + ' parts · read in order, or open any part.' : 'A hands-on project, step by step.') + '</p></div></section>';
}

// P3: the reading version lives in the shell itself, so a search engine and the first screen see the text without running JS.
// The engine removes #reading on boot and draws the interactive version on top.
const plainText = (s) => String(s == null ? '' : s)
  .replace(/\{\{early:([a-z0-9-]+)\}\}/g, '$1')
  .replace(/\[\[b:([^\]]+)\]\]/g, '$1')
  .replace(/\[\[([^\]]+)\]\]/g, '$1')
  .replace(/\*\*([^*]+)\*\*/g, '$1')
  .replace(/`([^`]+)`/g, '$1');

function readingHtml(DATA) {
  if (!DATA) return '';
  const parts = Array.isArray(DATA.parts) ? DATA.parts : [];
  const out = ['<section id="reading" aria-label="Chapter text (reading version)">'];
  out.push('<p class="muted small">Reading version. The exercises are added on top of this text; with JavaScript off the chapter still reads.</p>');
  parts.forEach((p, i) => {
    if (!p) return;
    const n = p.no != null ? p.no : i + 1;
    const W = Array.isArray(p.worked) ? p.worked.filter(Boolean) : p.worked ? [p.worked] : [];
    out.push('<article class="rpart">');
    out.push('<h2>Part ' + n + ' · ' + esc(plainText(p.title)) + '</h2>');
    if (p.focus) out.push('<p>' + esc(plainText(p.focus)) + '</p>');
    W.forEach((w, k) => {
      out.push('<h3>Read it this way' + (W.length > 1 ? ' (' + (k + 1) + ' of ' + W.length + ')' : '') + '</h3>');
      out.push('<pre><code>' + esc(w.code) + '</code></pre>');
      if (w.out != null && String(w.out).trim()) out.push('<p class="muted small">' + (w.ok ? 'Output' : 'Compiler message') + '</p><pre class="out">' + esc(w.out) + '</pre>');
      if (Array.isArray(w.read) && w.read.length) out.push('<ul class="read">' + w.read.map((r) => '<li>' + esc(plainText(r)) + '</li>').join('') + '</ul>');
    });
    if (Array.isArray(p.rules) && p.rules.length) out.push('<h3>Rules</h3><ul class="rules">' + p.rules.map((r) => '<li>' + esc(plainText(r)) + '</li>').join('') + '</ul>');
    out.push('</article>');
  });
  if (DATA.project) {
    out.push('<article class="rpart"><h2>Project · ' + esc(plainText(DATA.project.title)) + '</h2>');
    if (DATA.project.intro) out.push('<p>' + esc(plainText(DATA.project.intro)) + '</p>');
    out.push('</article>');
  }
  if (DATA.exam) out.push('<article class="rpart"><h2>Chapter exam</h2><p>The exam has ' + DATA.exam.length + ' questions in the interactive version.</p></article>');
  out.push('</section>');
  return out.join('\n');
}

// --shell-only has no DATA in memory: read the built data file next to dist/ (a shell rebuild never runs rustc).
function readDistData(chapter) {
  try {
    const file = path.join(DIST, 'data', `ch${chapterNN(chapter)}.data.js`);
    const s = fs.readFileSync(file, 'utf8');
    const at = s.indexOf('window.DATA = ');
    if (at === -1) return null;
    return JSON.parse(s.slice(at + 'window.DATA = '.length).replace(/;\s*$/, ''));
  } catch { return null; }
}

function shellHtml(cfg, DATA) {
  const data = DATA || readDistData(cfg.chapter);
  return fs.readFileSync(path.join(PAGE, 'shell.html'), 'utf8')
    .replace(/{{HERO}}/g, heroHtml(data, cfg))
    .replace(/{{LESSON_LABEL}}/g, 'Chapter ' + String(cfg.chapter).padStart(2, '0'))
    .replace(/{{READING}}/g, readingHtml(data))
    .replace(/{{TITLE}}/g, esc(cfg.title || ('Chapter ' + cfg.chapter)))
    .replace(/{{CHAPTER}}/g, chapterNN(cfg.chapter))
    .replace(/{{ASSET_BASE}}/g, ASSET_BASE);
}

function writeData(cfg, DATA, file) {
  const f = file || path.join(DIST, 'data', `ch${chapterNN(cfg.chapter)}.data.js`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, dataFile(assignSlots(DATA)));
  return f;
}

function writeShell(cfg, file, DATA) {
  const f = file || path.join(cfg.dir, cfg.page);
  fs.writeFileSync(f, shellHtml(cfg, DATA));
  return f;
}

// copyEngine + writeData + writeShell (out.data / out.shell override the target files, used by check-all)
function writeAll(cfg, DATA, out) {
  const o = out || {};
  copyEngine();
  return { data: writeData(cfg, DATA, o.data), shell: writeShell(cfg, o.shell, DATA) };
}

module.exports = { SCHEMA, ASSET_BASE, chapterNN, dataFile, readingHtml, shellHtml, copyEngine, writeData, writeShell, writeAll, engineJs, engineCss, esc, plainText, readDistData };

// node engine/page-output.js  -> rewrite dist/engine.js + dist/engine.css only (an engine edit; no rustc, no chapter rebuild)
if (require.main === module) {
  copyEngine();
  console.log('engine written: book/dist/engine.js, book/dist/engine.css (no chapter was rebuilt)');
}
