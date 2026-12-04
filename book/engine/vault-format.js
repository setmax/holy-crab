// The vault's file formats in one place (D34, TECH-SPEC 14.1): the entries, progress/review lines, review parser and
// study-log line that the local runner writes today. The runner (`book/runner/learn.js`) and the exporter
// (`server/src/vault-export.js`) both use this module, so the two cannot drift. Plain CommonJS, no packages.
'use strict';
const fs = require('fs');

// File names in a topic folder, and the one at the notes root. Keep these exact: the vault, the importer and the
// exporter all match on them.
const FILES = Object.freeze({
  progress: 'Playground Progress.md',
  review: 'Playground Review.md',
  words: 'In my words.md',
  gotchas: 'Gotchas.md',
  stuck: 'Where I got stuck.md',
  studyLog: 'Playground Study Log.jsonl',
});
const STAGE_NAME = ['Day 1', 'Day 3', 'Day 7', 'Day 14', 'Day 30'];
const STEP_NAME = { hook: 'Guess', worked: 'Read', predict: 'Predict', rules: 'Rules', bug: 'Fix the bug', build: 'Build', words: 'In your words', skim: 'Quick check' };
const MARKER = 'generated_by: bbctl';

function clean(s, max = 200) {
  return String(s == null ? '' : s).replace(/[\r\n]+/g, ' ').replace(/<!--|-->/g, '').trim().slice(0, max);
}
function esc(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function readOr(file, fallback = '') {
  try { return fs.readFileSync(file, 'utf8'); } catch { return fallback; }
}

// --- entries: "- <!-- pg:key --> **context** — text" + 2-space-indented continuation lines ----------
function entryLines(key, context, text) {
  const ctx = clean(context, 120).replace(/\*\*/g, '');
  const body = String(text).replace(/<!--|-->/g, '').replace(/\r/g, '').trim().slice(0, 5000).split('\n');
  if (body.length > 1 && body[0] === '@block') { // a Gotcha: title line, then code + question + pick + answer + why as its own lines
    return [`- <!-- pg:${key} --> ${ctx ? `**${ctx}**` : ''}`, ...body.slice(1).map((l) => `  ${l}`)];
  }
  const first = `- <!-- pg:${key} --> ${ctx ? `**${ctx}** — ` : ''}${body[0]}`;
  return [first, ...body.slice(1).map((l) => `  ${l}`)];
}
function markerIdx(lines, key) {
  const tag = `<!-- pg:${key} -->`;
  return lines.findIndex((l) => l.startsWith('- ') && l.includes(tag));
}
function entryEnd(lines, i) {
  let e = i + 1;
  while (e < lines.length && lines[e].startsWith('  ')) e++;
  return e;
}
function parseEntries(body) {
  const lines = String(body || '').split('\n');
  const out = {};
  for (let i = 0; i < lines.length; i++) {
    // the context may be followed by " — " (normal entry) or nothing (a Gotcha block); both are parsed the same way
    const m = lines[i].match(/^- <!-- pg:([A-Za-z0-9._-]+) --> ?(?:\*\*(.*?)\*\*(?: — )?)?(.*)$/);
    if (!m) continue;
    const rest = lines.slice(i + 1, entryEnd(lines, i)).map((l) => l.slice(2));
    // a block entry (a Gotcha) has no text on its first line, only indented lines; keep that fact so an import can
    // rebuild the "@block" body and a later export writes the same shape.
    out[m[1]] = { context: m[2] || '', text: [m[3], ...rest].join('\n').trim(), block: !m[3] && rest.length > 0 };
  }
  return out;
}
function sectionOfKey(body, key) {
  const lines = String(body || '').split('\n');
  const at = markerIdx(lines, key);
  if (at === -1) return '';
  for (let i = at; i >= 0; i--) { const m = /^##\s+(.+?)\s*$/.exec(lines[i]); if (m) return m[1]; }
  return '';
}
// Pure: remove the entry for `key` (if any), then insert `add` at the end of the `## <section>` block
// (heading created at the end of the file when missing). `add` = null only removes. Returns the new body.
// An entry that is already identical is left exactly where it is, so a second run writes nothing (idempotent).
function applyEntry(body, section, key, add) {
  const lines = String(body == null ? '' : body).split('\n');
  const at = markerIdx(lines, key);
  if (at !== -1) {
    const end = entryEnd(lines, at);
    if (add && lines.slice(at, end).join('\n') === add.join('\n')) return lines.join('\n'); // unchanged
    lines.splice(at, end - at);
  }
  if (add) {
    const head = new RegExp(`^##\\s+${esc(section)}(\\s|$)`);
    let h = lines.findIndex((l) => head.test(l));
    const fresh = h === -1;
    if (fresh) {
      // a new section goes in number order (11.0 before 11.1), not at the end of the file
      const num = (l) => { const m = /^##\s+(\d+)\.(\d+)/.exec(l); return m ? +m[1] * 100 + +m[2] : null; };
      const mine = num(`## ${section}`);
      const later = lines.findIndex((l) => { const n = num(l); return n != null && n > mine; });
      if (later !== -1) {
        lines.splice(later, 0, `## ${section}`, '');
        h = later;
      } else {
        while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
        lines.push('', `## ${section}`, '');
        h = lines.length - 2;
      }
    }
    let end = lines.findIndex((l, i) => i > h && /^##\s/.test(l));
    if (end === -1) end = lines.length;
    // the empty "- [ ]" placeholder line is noise once the section has a real entry
    if (!fresh) for (let i = end - 1; i > h; i--) if (/^- \[ \]\s*$/.test(lines[i])) { lines.splice(i, 1); end--; }
    let ins = end;
    while (ins > h + 1 && lines[ins - 1].trim() === '') ins--;
    if (fresh) ins = h + 2;
    else if (ins === h + 1) lines.splice(ins++, 0, ''); // keep one blank line under the heading
    lines.splice(ins, 0, ...add);
    if (ins === lines.length - add.length) lines.push('');
    else if (lines[ins + add.length]?.startsWith('##')) lines.splice(ins + add.length, 0, '');
  }
  return lines.join('\n');
}
function upsertEntry(file, section, key, add, createWith) {
  let body = readOr(file, null);
  if (body == null) {
    if (!add) return;
    body = createWith;
  }
  const next = applyEntry(body, section, key, add);
  if (next !== body) fs.writeFileSync(file, next);
}

// --- progress and review files (the local runner writes these) --------------------------------------
function progressHeader(topicName) {
  return `# ${topicName} — Playground Progress\n\nWritten by the lesson page. Do not edit by hand.\n\n`;
}
function progressLine(checked, label, key) {
  return `- [${checked ? 'x' : ' '}] ${label} <!-- pg:${key} -->`;
}
function progressSummaryLine(done, total, groups, complete) {
  const g = Array.isArray(groups)
    ? groups.slice(0, 8).map((x) => `${clean(x && x.name, 20)} ${Number(x && x.done) || 0}/${Number(x && x.total) || 0}`).join(' · ')
    : '';
  return `- Playground: ${done}/${total}${g ? ` · ${g}` : ''}${complete === true ? ' ✔' : ''} <!-- pg-progress -->`;
}
function reviewHeader(topicName) {
  return `# ${topicName} — Review schedule\n\nWritten by the lesson page (1 / 3 / 7 / 14 / 30 days). Do not edit by hand.\n\n`;
}
// One line per lesson part: "- Part 7: Title — next: Day 3 review, due 2026-11-04 <!-- rv:p7 stage=1 ... -->".
function reviewLine({ label, key, stage, due, anchor, last, chain, band }) {
  const s = Math.round(Number(stage));
  const where = s >= 5 ? 'mastered' : `next: ${STAGE_NAME[s]} review, due ${due}`;
  const dueField = s >= 5 ? '-' : (due || '-');
  return `- ${label} — ${where} <!-- rv:${key} stage=${s} due=${dueField} anchor=${anchor}${last ? ` last=${last}` : ''}${chain === 'short' ? ' chain=short' : ''}${band != null ? ` band=${Number(band)}` : ''} -->`;
}
function parseReview(body) {
  const out = {};
  for (const l of String(body || '').split('\n')) {
    const m = l.match(/^- (.*?) — .*<!-- rv:([A-Za-z0-9._-]+) stage=(\d) due=(\d{4}-\d{2}-\d{2}|-) anchor=(\d{4}-\d{2}-\d{2})(?: last=(\d{4}-\d{2}-\d{2}))?(?: chain=(\w+))?(?: band=(\d+))? -->\s*$/);
    if (m) out[m[2]] = { label: m[1], stage: +m[3], due: m[4] === '-' ? '' : m[4], anchor: m[5], last: m[6] || '', chain: m[7] || 'full', band: m[8] != null ? +m[8] : null };
  }
  return out;
}
// One JSON object per line. The local runner writes rows without the marker; the exporter adds `_generated_by`.
function studyLogLine(row, { generatedBy } = {}) {
  const out = generatedBy ? { ...row, _generated_by: generatedBy } : row;
  return JSON.stringify(out) + '\n';
}

// --- front matter and the "did bbctl write this file?" check -----------------------------------------
function frontMatter(fields) {
  const lines = Object.entries(fields || {}).filter(([, v]) => v != null).map(([k, v]) => `${k}: ${v}`);
  return `---\n${lines.join('\n')}\n---\n`;
}
function hasMarker(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(String(text || ''));
  return !!m && new RegExp(`^${MARKER}\\s*$`, 'm').test(m[1]);
}

module.exports = {
  FILES, STAGE_NAME, STEP_NAME, MARKER,
  clean, esc, readOr,
  entryLines, markerIdx, entryEnd, parseEntries, sectionOfKey, applyEntry, upsertEntry,
  progressHeader, progressLine, progressSummaryLine, reviewHeader, reviewLine, parseReview, studyLogLine,
  frontMatter, hasMarker,
};
