// Backup and restore of everything the book keeps ON THIS COMPUTER, in one JSON file (Settings page).
// What it holds: per topic folder the progress, review, notes files and note images; the study log; the planner state.
// The page adds the browser's own saved page state (answers, your code) when it downloads the file.
// Never in it: model keys (ai-settings.json). Restore writes only known file names inside valid topic folders.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const FORMAT = "bigbook-backup";
const MAX_FILE = 2 * 1024 * 1024;        // one text file
const MAX_TOTAL = 150 * 1024 * 1024;     // whole backup (images are base64)
export const MAX_RESTORE_BODY = 220 * 1024 * 1024;

const readOr = (f) => { try { return fs.readFileSync(f, "utf8"); } catch { return ""; } };

// h = { VAULT_FILES, resolveTopic(ctx, t), imageExt(buf), IMG_NAME_RE, ATTACH, plannerPath(), reviewEventsPath(), pageStatePath(), fail(status, msg) }
function textNames(h) {
  const f = h.VAULT_FILES;
  return [f.progress, f.review, f.words, f.gotchas, f.stuck];
}
// The page's own saved state (answers, typed code) is copied here by the chapter pages: { "course-ch04-v1": "<json text>" }.
export const PAGE_KEY_RE = /^course-ch\d+-v1$/;
const MAX_PAGE_STATE = 1024 * 1024;
export function readPageState(h) {
  try { const o = JSON.parse(fs.readFileSync(h.pageStatePath(), "utf8")); return o && typeof o === "object" ? o : {}; } catch { return {}; }
}
function writeJsonAtomic(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(obj));
  fs.renameSync(tmp, file);
}
export function savePageState(h, key, state) {
  if (!PAGE_KEY_RE.test(String(key))) throw h.fail(400, "bad key");
  const text = JSON.stringify(state);
  if (typeof text !== "string" || !state || typeof state !== "object" || text.length > MAX_PAGE_STATE) throw h.fail(400, "bad page state");
  const all = readPageState(h);
  if (all[key] === text) return { ok: true, changed: false };
  all[key] = text;
  writeJsonAtomic(h.pageStatePath(), all);
  return { ok: true, changed: true };
}

export function listTopics(ctx, h) {
  const out = [];
  for (const root of ctx.TOPIC_ROOTS) {
    let domains = [];
    try { domains = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory()); } catch { continue; }
    for (const d of domains) {
      let topics = [];
      try { topics = fs.readdirSync(path.join(root, d.name), { withFileTypes: true }).filter((e) => e.isDirectory()); } catch { continue; }
      for (const t of topics) {
        if (fs.existsSync(path.join(root, d.name, t.name, h.VAULT_FILES.words))) out.push(`${d.name}/${t.name}`);
      }
    }
  }
  return out;
}

export function buildBackup(ctx, h) {
  const files = [], images = [];
  let total = 0;
  for (const topic of listTopics(ctx, h)) {
    const { dir } = h.resolveTopic(ctx, topic);
    for (const name of textNames(h)) {
      const text = readOr(path.join(dir, name));
      if (!text) continue;
      total += text.length;
      files.push({ topic, name, text });
    }
    let imgs = [];
    try { imgs = fs.readdirSync(path.join(dir, h.ATTACH)).filter((n) => h.IMG_NAME_RE.test(n)); } catch { /* no images */ }
    for (const name of imgs) {
      const buf = fs.readFileSync(path.join(dir, h.ATTACH, name));
      total += Math.ceil(buf.length * 1.34);
      if (total > MAX_TOTAL) throw h.fail(413, "the backup would be bigger than 150 MB (note images)");
      images.push({ topic, name, b64: buf.toString("base64") });
    }
  }
  return {
    format: FORMAT, version: 1, createdAt: new Date().toISOString(),
    files, images,
    studyLog: readOr(path.join(ctx.DATA_DIR, h.VAULT_FILES.studyLog)),
    state: { planner: readOr(h.plannerPath()), reviewEvents: readOr(h.reviewEventsPath()) },
    browser: readPageState(h),
  };
}

// A file with no saved entries (empty, or only the header the book writes on a fresh folder) counts as "not there yet".
const hasEntries = (t) => /<!--\s*(pg|rv):/.test(t);

function union(oldText, newText) {
  const seen = new Set(oldText.split("\n").filter(Boolean));
  const add = newText.split("\n").filter((l) => l && !seen.has(l));
  return add.length ? (oldText && !oldText.endsWith("\n") ? oldText + "\n" : oldText) + add.join("\n") + "\n" : oldText;
}

// mode: "missing" = only write what is not there yet; "replace" = overwrite what differs. dryRun = count, write nothing.
// Study log and review events are always merged line by line (nothing is ever dropped).
export function restoreBackup(ctx, h, b, { mode = "missing", dryRun = false } = {}) {
  if (!b || b.format !== FORMAT || b.version !== 1 || !Array.isArray(b.files) || !Array.isArray(b.images || [])) throw h.fail(400, "this is not a Big Book backup file");
  if (!["missing", "replace"].includes(mode)) throw h.fail(400, "bad mode");
  const names = new Set(textNames(h));
  const r = { write: 0, same: 0, kept: 0, images: 0, skipped: [], logLines: 0 };
  const skip = (what) => { if (r.skipped.length < 12) r.skipped.push(what); };
  const topicDir = new Map();
  const dirOf = (topic) => {
    if (!topicDir.has(topic)) { try { topicDir.set(topic, h.resolveTopic(ctx, topic).dir); } catch { topicDir.set(topic, null); } }
    return topicDir.get(topic);
  };
  for (const f of b.files) {
    if (!f || typeof f.text !== "string" || !names.has(f.name) || f.text.length > MAX_FILE) { skip(`${f && f.topic}/${f && f.name}: not allowed`); continue; }
    const dir = dirOf(String(f.topic || ""));
    if (!dir) { skip(`${f.topic}: no such topic folder here`); continue; }
    const file = path.join(dir, f.name);
    const cur = readOr(file);
    if (cur === f.text) { r.same++; continue; }
    if (hasEntries(cur) && mode === "missing") { r.kept++; continue; }
    r.write++;
    if (!dryRun) fs.writeFileSync(file, f.text);
  }
  for (const im of b.images || []) {
    if (!im || !h.IMG_NAME_RE.test(String(im.name)) || typeof im.b64 !== "string" || !/^[A-Za-z0-9+/=\s]+$/.test(im.b64)) { skip(`image ${im && im.name}: not allowed`); continue; }
    const dir = dirOf(String(im.topic || ""));
    if (!dir) { skip(`${im.topic}: no such topic folder here`); continue; }
    const buf = Buffer.from(im.b64, "base64");
    if (!h.imageExt(buf)) { skip(`image ${im.name}: not a picture`); continue; }
    const file = path.join(dir, h.ATTACH, im.name);
    if (fs.existsSync(file)) { r.same++; continue; }
    r.images++;
    if (!dryRun) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, buf); }
  }
  if (typeof b.studyLog === "string" && b.studyLog.length < MAX_TOTAL) {
    const f = path.join(ctx.DATA_DIR, h.VAULT_FILES.studyLog);
    const cur = readOr(f), merged = union(cur, b.studyLog);
    r.logLines = merged.split("\n").filter(Boolean).length - cur.split("\n").filter(Boolean).length;
    if (!dryRun && merged !== cur) fs.writeFileSync(f, merged);
  }
  const st = b.state && typeof b.state === "object" ? b.state : {};
  if (typeof st.reviewEvents === "string") {
    const f = h.reviewEventsPath(), cur = readOr(f), merged = union(cur, st.reviewEvents);
    if (!dryRun && merged !== cur) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, merged); }
  }
  if (typeof st.planner === "string" && st.planner.trim()) {
    const f = h.plannerPath(), cur = readOr(f);
    if (!cur || mode === "replace") {
      try { JSON.parse(st.planner); } catch { throw h.fail(400, "the planner part of the backup is broken"); }
      if (!dryRun && cur !== st.planner) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, st.planner); }
    }
  }
  // the page state also goes into the runner's copy (the page writes its own localStorage after this call)
  const keys = Object.entries(b.browser && typeof b.browser === "object" ? b.browser : {}).filter(([k, v]) => PAGE_KEY_RE.test(k) && typeof v === "string" && v.length <= MAX_PAGE_STATE);
  r.pages = 0;
  if (keys.length) {
    const all = readPageState(h);
    for (const [k, v] of keys) {
      try { JSON.parse(v); } catch { skip(`${k}: broken`); continue; }
      if (all[k] === v || (all[k] && mode === "missing")) continue;
      all[k] = v; r.pages++;
    }
    if (!dryRun && r.pages) writeJsonAtomic(h.pageStatePath(), all);
  }
  return { ok: true, dryRun, mode, ...r };
}

// ---- automatic backup: one file per day in the backup folder, the newest KEEP are kept ------------------------------
export const KEEP = 14;
const FILE_RE = /^bigbook-backup-(\d{4}-\d{2}-\d{2})\.json$/;
const hashOf = (b) => { const { createdAt, ...rest } = b; void createdAt; return crypto.createHash("sha256").update(JSON.stringify(rest)).digest("hex"); };
function listBackups(dir) {
  try { return fs.readdirSync(dir).filter((n) => FILE_RE.test(n)).sort(); } catch { return []; }
}
export function backupStatus(dir) {
  const list = listBackups(dir);
  let last = "";
  try { last = JSON.parse(fs.readFileSync(path.join(dir, ".last.json"), "utf8")).at || ""; } catch { /* none yet */ }
  return { enabled: Boolean(dir), dir: dir || "", count: list.length, newest: list.length ? list[list.length - 1] : "", last, keep: KEEP };
}
// force = write now even when nothing changed since the last backup
export function writeAutoBackup(ctx, h, dir, today, { force = false } = {}) {
  const b = buildBackup(ctx, h);
  const hash = hashOf(b);
  let prev = {};
  try { prev = JSON.parse(fs.readFileSync(path.join(dir, ".last.json"), "utf8")); } catch { /* first backup */ }
  const name = `bigbook-backup-${today}.json`;
  if (!force && prev.hash === hash && prev.date === today) return { ok: true, skipped: "nothing changed", name };
  if (!force && prev.hash === hash) { // same data on a new day: no new file, just remember that we looked
    fs.writeFileSync(path.join(dir, ".last.json"), JSON.stringify({ ...prev, checked: today }));
    return { ok: true, skipped: "nothing changed", name: listBackups(dir).pop() || "" };
  }
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name), tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(b));
  fs.renameSync(tmp, file);
  fs.writeFileSync(path.join(dir, ".last.json"), JSON.stringify({ hash, date: today, at: b.createdAt }));
  const all = listBackups(dir);
  for (const old of all.slice(0, Math.max(0, all.length - KEEP))) { try { fs.unlinkSync(path.join(dir, old)); } catch { /* leave it */ } }
  return { ok: true, name, bytes: fs.statSync(file).size };
}
