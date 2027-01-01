// Learning-playground runner (the API behind the chapter lesson pages). ESM, node built-ins only. Part of the book; it knows no host app.
// A host calls `handleLearn(req, res, ctx)`: returns true when it answered the request. ctx (all set by the host):
//   DATA_DIR, TOPIC_ROOTS   folder with the learner's notes; TOPIC_ROOTS = the folders (inside DATA_DIR) that hold topics
//   PORT, todayStr()        port the host listens on (Origin check); today as YYYY-MM-DD
//   STATE_DIR               optional: where learn-dev.json and learn-planner.json live (default: ./state next to this file)
//   DOMAINS                 optional: { folder: label } of domains driven by a host `00 Roadmap.md` (wins over chapters.json)
//   CHAPTERS_FILE           optional: path of the chapter list (default ../chapters.json)
//   UPDATE_CHECK            optional: true = the pages may ask GitHub once a day if a new version is out (serve.js sets it)
//   hooks.checkpoint(e)     optional: called after a progress checkpoint is saved (a host can log it elsewhere)
//   (model access is not a host job any more: keys and models are set in the book's Settings page, see ai.js)
// runner/serve.js runs this alone, with no host app.
//   GET  /learn/<topic path>.html          serve a lesson page (only .html inside a TOPIC_ROOT)
//   GET  /api/learn/state?topic=Rust/X     -> {notes:{key:{text,gotcha}}, done:{key:true}}
//   POST /api/learn/note                   write / replace / remove one note (and its Gotchas copy)
//   POST /api/learn/image                  {topic, data: base64} -> {name}; saved to <topic>/attachments/, link it as ![[name]] in a note
//   GET  /api/learn/image?topic=&name=     the saved image (for the preview in the page)
//   POST /api/learn/progress               checkpoint -> Playground Progress.md (+ the host's checkpoint hook, if any)
//   POST /api/learn/review                 spaced-review schedule of one lesson part (1/3/7/14/30 days) -> Playground Review.md
//   GET  /api/learn/planner/state          E4: today's mode + plan list (item states done / open / locked)
//   POST /api/learn/planner/mode           {mode:"free"|"planner"} -> sets today's mode
//   POST /api/learn/planner/plan           {minutes} -> builds (or rebuilds) today's list
//   POST /api/learn/planner/item           {id, action:"done"|"defer"} -> updates today's list
//   POST /api/learn/planner/continue       clears today's cycle (finished items do not come back) and returns the empty state
//   POST /api/learn/planner/run            one completed/abandoned item run -> one line in "Playground Study Log.jsonl"
//   POST /api/learn/run                    compile + run / test Rust code (sandboxed, no network); mode "test" = rustc --test, mode "doctest" = the code is a library (crate name `lesson`) and rustdoc --test runs the /// examples
//   GET  /api/learn/agents                 which AI agents can grade answers right now (local, gemini, openrouter, claude)
//   POST /api/learn/grade                  send one short answer to the chosen agent; returns verdict + correction + analysis
//   POST /api/learn/explain                "Why was I wrong?": the student's own idea -> {good, mistake, explanation, rule, tip};
//                                          mode "format": the student's own gotcha text -> {text} as Markdown bullets (layout only)
//   GET  /learn/settings, /learn/dev.js    settings page (Developer mode, theme) and the shared script that adds the feedback boxes
//   GET  /dashboard, /practice, /leaderboard, /profile, /donate, /planner  app pages (the sidebar is built by app.js)
//   GET  /api/learn/profile               {name, joined}; name comes from BOOK_USER_NAME (default "Learner")
//   GET  /learn/app.css, /learn/app.js     shared app-shell styles and sidebar/theme script
//   GET/POST /api/learn/dev                {devMode, feedback:{key:{text,at}}}; POST {devMode} or {key,text} (empty text removes). File: state/learn-dev.json, NOT the notes folder
//   GET  /learn                            the Learn dashboard (learn-home.html)
//   GET  /api/learn/practice               the wrong answers (Gotchas) of every chapter: {chapters:[{lesson, topic, gotchas:[{key, section, part, context, question, picked}]}]}
//   GET  /api/learn/stats                  numbers for Today and the Stats page: effort (minutes, streak), reviews (ladder, pass rate), progress (parts, pace), open Gotchas, first try vs now
//   GET/POST /api/learn/version            the version of the book and the "new version" check (version.js); POST {enabled}, {hide: "1.2.3"} or {check: true}
//   GET  /api/learn/overview               domains -> sections -> chapters with status, progress and lesson link (from ../chapters.json, or a host roadmap: see ctx.DOMAINS)
// `topic` is a folder relative to a topic root, e.g. "Rust/Traits & Generics" (must hold `In my words.md`).
// Every written entry carries `<!-- pg:<key> -->`, so saving again replaces it and never duplicates.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as AI from "./ai.js";
import * as BACKUP from "./backup.js";
import { versionStatus, versionAction } from "./version.js";
import { capSeconds, groupMedianSeconds, suggestedMinutes, ALLOW_DEFER, REVIEW_MINUTES, COLD_DUE_CAP, coldSeedLimit, coldReviewMinutes } from "./planner-time.js";

const RULES = createRequire(import.meta.url)("../engine/rules.js");
const VAULT = createRequire(import.meta.url)("../engine/vault-format.js");

const KEY_RE = /^[A-Za-z0-9._-]{1,64}$/;
const SECTION_RE = /^\d{1,2}\.\d{1,2}$/;
const MAX_BODY = 200000;
const MAX_IMG = 8 * 1024 * 1024; // one note image; the upload body is base64, so about a third bigger
const ATTACH = "attachments";
const IMG_NAME_RE = /^img-[0-9a-f]{12}\.(png|jpg|gif|webp)$/;
const IMG_TYPE = { png: "image/png", jpg: "image/jpeg", gif: "image/gif", webp: "image/webp" };
const MAX_OUT = 20000;
const WIN = process.platform === "win32";
const EXE = WIN ? ".exe" : "";
// rustc: $RUSTC, else rustup's folder (~/.cargo/bin), else whatever "rustc" the PATH finds (macOS, Linux and Windows).
const RUSTC = process.env.RUSTC || (fs.existsSync(path.join(os.homedir(), ".cargo", "bin", "rustc" + EXE)) ? path.join(os.homedir(), ".cargo", "bin", "rustc" + EXE) : "rustc");
const RUSTC_DIR = path.isAbsolute(RUSTC) ? path.dirname(RUSTC) : "";
const toolEnv = (extra) => ({ ...process.env, ...(RUSTC_DIR ? { PATH: `${RUSTC_DIR}${path.delimiter}${process.env.PATH || ""}` } : {}), ...extra });
function haveRustc() {
  try { execFileSync(RUSTC, ["--version"], { stdio: "ignore", timeout: 8000 }); return true; } catch { return false; }
}
const NO_RUSTC = "rustc was not found. Install Rust from https://rustup.rs and restart the book.";
const SANDBOX = '(version 1)(allow default)(deny network*)(deny file-write* (require-not (subpath "%s")))';
// macOS: the learner's program runs in sandbox-exec (no network, writes only in its own folder). Linux and Windows have no
// such tool here: the program runs as the learner's own user, in its own temp folder, with a 10 s limit. Run only code you trust.
function sandboxed(dir, exe, args) {
  return process.platform === "darwin" ? ["sandbox-exec", ["-p", SANDBOX.replace("%s", dir), exe, ...args]] : [exe, args];
}
const tmpEnv = (dir) => ({ TMPDIR: dir, TEMP: dir, TMP: dir });
const MOY = VAULT.FILES.words;
const GOTCHAS = VAULT.FILES.gotchas;
const STUCK = VAULT.FILES.stuck;
const HOME = path.join(path.dirname(fileURLToPath(import.meta.url)), "learn-home.html");
// Dashboard domains come from the book (`chapters.json`) and, optionally, from the host (ctx.DOMAINS = { folder: label }, each with a `00 Roadmap.md`).
const PROGRESS = VAULT.FILES.progress;
const REVIEW = VAULT.FILES.review;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// E4 planner: today's mode + list is a cache in STATE_DIR (learn-planner.json); a run is one JSON line in the notes
// folder root (Playground Study Log.jsonl, private: add it to the vault .gitignore; never rewrite old lines).
const PLANNER = "learn-planner.json";
const REVIEW_EVENTS = "review-events.jsonl";
const STUDY_LOG = VAULT.FILES.studyLog;
const STAGE_NAME = VAULT.STAGE_NAME;
const PLAN_DAYS = 30;          // keep the last 30 daily plans
const PLAN_MIN = 5;            // edge case: less than 5 or not a number -> 5
const PLAN_MAX = 480;          // more than 480 -> 480
const RUN_KINDS = ["part", "review", "exam", "project"];
const RUN_ID_RE = /^[A-Za-z0-9._:-]{1,80}$/; // stable content id: ch4:p1

function send(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}
function fail(status, message) {
  return Object.assign(new Error(message), { status });
}
function clean(s, max = 200) {
  return String(s == null ? "" : s).replace(/[\r\n]+/g, " ").replace(/<!--|-->/g, "").trim().slice(0, max);
}
function esc(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function readJson(req, max = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let body = "";
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > max) { reject(fail(413, "too big")); req.destroy(); return; }
      body += c;
    });
    req.on("end", () => {
      try { resolve(JSON.parse(body || "{}")); } catch { reject(fail(400, "bad json")); }
    });
    req.on("error", () => reject(fail(400, "bad request")));
  });
}
// Same guard as ../serve.py: loopback Host, same-origin Origin, JSON body.
function postAllowed(req, port) {
  const hosts = [`127.0.0.1:${port}`, `localhost:${port}`];
  const origins = hosts.map((h) => `http://${h}`);
  return hosts.includes(req.headers.host || "") &&
    origins.includes(req.headers.origin || "") &&
    String(req.headers["content-type"] || "").includes("application/json");
}

// Backup / restore (Settings page): see backup.js. The browser's own page state is added and restored by the Settings page.
function backupHelpers(ctx) {
  return {
    VAULT_FILES: VAULT.FILES, resolveTopic, imageExt, IMG_NAME_RE, ATTACH, fail,
    plannerPath, reviewEventsPath: () => path.join(path.dirname(plannerPath()), REVIEW_EVENTS),
    pageStatePath: () => path.join(stateDir(ctx), "page-state.json"),
  };
}
// The whole backup as an object, for the update command (tools/update.js): the book itself does not have to run.
export function fullBackup(ctx) {
  if (ctx.STATE_DIR) PLANNER_FILE = path.join(ctx.STATE_DIR, PLANNER);
  return BACKUP.buildBackup(ctx, backupHelpers(ctx));
}
function loopbackHost(req, port) {
  return [`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host || "");
}

// Automatic backup (only when the host sets ctx.BACKUP_DIR, as start.js / serve.js do): a file per day, the newest 14 kept.
// Plain timers inside the runner, so it works the same on macOS, Linux and Windows and needs no scheduler of the OS.
let AUTO_STARTED = false;
function startAutoBackup(ctx) {
  if (AUTO_STARTED || !ctx.BACKUP_DIR) return;
  AUTO_STARTED = true;
  const run = () => {
    try { BACKUP.writeAutoBackup(ctx, backupHelpers(ctx), ctx.BACKUP_DIR, ctx.todayStr()); } catch (e) { console.error("automatic backup failed:", e.message); }
  };
  setTimeout(run, Number(process.env.BOOK_BACKUP_DELAY_MS) || 20 * 1000).unref(); // soon after the book starts (the env is for tests)
  setInterval(run, 60 * 60 * 1000).unref();     // then every hour; it writes at most one file per day
}

// --- topic + file helpers ----------------------------------------------------------------------
function inside(root, p) {
  return p === root || p.startsWith(root + path.sep);
}
function resolveTopic(ctx, topic) {
  const t = String(topic || "");
  if (!t || t.includes("\0") || t.includes("\\")) throw fail(400, "bad topic");
  for (const root of ctx.TOPIC_ROOTS) {
    const dir = path.resolve(root, t);
    if (!inside(root, dir) || dir === root) continue;
    let real;
    try { real = fs.realpathSync(dir); } catch { continue; }
    if (!inside(fs.realpathSync(root), real)) continue;
    if (!fs.existsSync(path.join(real, MOY))) continue;
    return { dir: real, root, domainDir: path.join(root, t.split("/")[0]) };
  }
  throw fail(400, "unknown topic");
}
function readOr(file, fallback = "") {
  try { return fs.readFileSync(file, "utf8"); } catch { return fallback; }
}

// --- routes ------------------------------------------------------------------------------------
function getState(ctx, url) {
  const { dir } = resolveTopic(ctx, url.searchParams.get("topic"));
  const mine = VAULT.parseEntries(readOr(path.join(dir, MOY)));
  const gotchas = VAULT.parseEntries(readOr(path.join(dir, GOTCHAS)));
  const stuck = VAULT.parseEntries(readOr(path.join(dir, STUCK)));
  const notes = {};
  for (const [k, v] of Object.entries(mine)) notes[k] = { text: v.text, gotcha: false, kind: "words" };
  for (const [k, v] of Object.entries(gotchas)) notes[k] = { text: v.text, gotcha: true, kind: "gotcha" };
  for (const [k, v] of Object.entries(stuck)) notes[k] = { text: v.text, gotcha: false, kind: "stuck" };
  const done = {};
  for (const l of readOr(path.join(dir, PROGRESS)).split("\n")) {
    const m = l.match(/^- \[x\] .*<!-- pg:([A-Za-z0-9._-]+) -->\s*$/);
    if (m) done[m[1]] = true;
  }
  // `cold` = parts whose reviews were made by "Reviews only" without reading (COLD-REVIEW-DESIGN.md); the page asks them bigger.
  const cold = Object.keys(coldMap(readPlan())[String(url.searchParams.get("topic") || "")] || {});
  return { notes, done, review: VAULT.parseReview(readOr(path.join(dir, REVIEW))), cold };
}
function postNote(ctx, b) {
  const { dir } = resolveTopic(ctx, b.topic);
  const key = String(b.key || "");
  const section = String(b.section || "");
  if (!KEY_RE.test(key)) throw fail(400, "bad key");
  if (!SECTION_RE.test(section)) throw fail(400, "bad section");
  const kind = b.kind === "gotcha" || b.gotcha === true ? "gotcha" : b.kind === "stuck" ? "stuck" : "words";
  const text = String(b.text == null ? "" : b.text).trim();
  const add = text ? VAULT.entryLines(key, b.context, text) : null;
  // One key lives in one file: In my words.md, Gotchas.md or Where I got stuck.md. The other two copies are removed.
  VAULT.upsertEntry(path.join(dir, MOY), section, key, kind === "words" ? add : null, "");
  VAULT.upsertEntry(path.join(dir, GOTCHAS), section, key, kind === "gotcha" ? add : null, "# Gotchas\n");
  VAULT.upsertEntry(path.join(dir, STUCK), section, key, kind === "stuck" ? add : null, "# Where I got stuck\n");
  return { ok: true, saved: Boolean(add), gotcha: kind === "gotcha", kind };
}
// --- note images: saved next to the notes (<topic>/attachments/img-<hash>.<ext>), linked as ![[img-<hash>.<ext>]] ---
// The type comes from the file's first bytes, never from the name the browser sends.
function imageExt(buf) {
  if (buf.length < 12) return "";
  if (buf[0] === 0x89 && buf.toString("latin1", 1, 4) === "PNG") return "png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.toString("latin1", 0, 4) === "GIF8") return "gif";
  if (buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") return "webp";
  return "";
}
function postImage(ctx, b) {
  const { dir } = resolveTopic(ctx, b.topic);
  const raw = String(b.data || "").replace(/^data:image\/[a-z+.-]+;base64,/i, "");
  if (!raw || !/^[A-Za-z0-9+/=\s]+$/.test(raw)) throw fail(400, "bad image");
  const buf = Buffer.from(raw, "base64");
  if (buf.length > MAX_IMG) throw fail(413, "image too big (max 8 MB)");
  const ext = imageExt(buf);
  if (!ext) throw fail(400, "only png, jpg, gif or webp");
  const name = `img-${crypto.createHash("sha256").update(buf).digest("hex").slice(0, 12)}.${ext}`;
  const folder = path.join(dir, ATTACH);
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, name);
  if (!fs.existsSync(file)) fs.writeFileSync(file, buf);
  return { ok: true, name, size: buf.length };
}
function serveImage(ctx, res, url) {
  try {
    const { dir } = resolveTopic(ctx, url.searchParams.get("topic"));
    const name = String(url.searchParams.get("name") || "");
    if (!IMG_NAME_RE.test(name)) throw fail(400, "bad name");
    const data = fs.readFileSync(path.join(dir, ATTACH, name));
    res.writeHead(200, { "Content-Type": IMG_TYPE[name.split(".")[1]], "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" });
    res.end(data);
  } catch (e) {
    send(res, e.status || 404, { error: e.status ? e.message : "not found" });
  }
}
function num(v) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 && n < 100000 ? n : 0;
}
function postProgress(ctx, b) {
  const { dir, domainDir } = resolveTopic(ctx, b.topic);
  const key = String(b.key || "");
  if (!KEY_RE.test(key)) throw fail(400, "bad key");
  const label = clean(b.label) || key;
  const checked = b.checked !== false;
  const done = num(b.done);
  const total = num(b.total);
  const topicName = path.basename(dir);

  // (a) durable store: one line per checkpoint
  const line = VAULT.progressLine(checked, label, key);
  const pfile = path.join(dir, PROGRESS);
  let pbody = readOr(pfile, VAULT.progressHeader(topicName));
  const pl = pbody.split("\n");
  const at = pl.findIndex((l) => l.includes(`<!-- pg:${key} -->`));
  if (at !== -1) pl[at] = line;
  else {
    while (pl.length && pl[pl.length - 1].trim() === "") pl.pop();
    if (!pl.some((l) => l.includes("<!-- pg:"))) pl.push("");
    pl.push(line, "");
  }
  // the runner's own chapter summary: the dashboard reads it, so a standalone book needs no roadmap file
  if (total > 0) {
    const sum = VAULT.progressSummaryLine(done, total, b.groups, b.complete === true);
    const si = pl.findIndex((l) => l.includes("<!-- pg-progress -->"));
    if (si !== -1) pl[si] = sum;
    else {
      const wi = pl.findIndex((l) => l.startsWith("Written by the lesson page"));
      pl.splice(wi !== -1 ? wi + 2 : 0, 0, sum, "");
    }
  }
  fs.writeFileSync(pfile, pl.join("\n"));

  // (b) optional host hook: a host app (a notes app, a dashboard) can log the checkpoint elsewhere
  // (a daily log, a roadmap). The runner itself only writes the progress file above.
  if (typeof ctx.hooks?.checkpoint === "function") {
    ctx.hooks.checkpoint({ b, key, label, checked, done, total, topicName, domainDir });
  }
  return { ok: true };
}

// One review row in the topic's review file (new row, or the same key replaced).
function writeReviewRow(dir, row) {
  const line = VAULT.reviewLine(row);
  const file = path.join(dir, REVIEW);
  const lines = readOr(file, VAULT.reviewHeader(path.basename(dir))).split("\n");
  const at = lines.findIndex((l) => l.includes(`<!-- rv:${row.key} `));
  if (at !== -1) lines[at] = line;
  else {
    while (lines.length && lines[lines.length - 1].trim() === "") lines.pop();
    lines.push(line, "");
  }
  fs.writeFileSync(file, lines.join("\n"));
}
function removeReviewRow(dir, key) {
  const file = path.join(dir, REVIEW);
  const lines = readOr(file, "").split("\n");
  const keep = lines.filter((l) => !l.includes(`<!-- rv:${key} `));
  if (keep.length !== lines.length) fs.writeFileSync(file, keep.join("\n"));
}

function postReview(ctx, b) {
  const { dir } = resolveTopic(ctx, b.topic);
  const key = String(b.key || "");
  if (!KEY_RE.test(key)) throw fail(400, "bad key");
  const stage = Math.round(Number(b.stage));
  if (!(stage >= 0 && stage <= 5)) throw fail(400, "bad stage");
  const due = b.due ? String(b.due) : "";
  const anchor = String(b.anchor || "");
  if ((stage < 5 && !DATE_RE.test(due)) || (due && !DATE_RE.test(due)) || !DATE_RE.test(anchor)) throw fail(400, "bad date");
  const label = clean(b.label, 120).replace(/—/g, "-") || key;
  const last = DATE_RE.test(String(b.last || "")) ? String(b.last) : "";
  const chain = b.chain === "short" ? "short" : "full";
  const band = b.band != null && b.band !== "" && RULES.BANDS.includes(Number(b.band)) ? Number(b.band) : null; // null must stay null: Number(null) is 0, a real band
  writeReviewRow(dir, { label, key, stage, due, anchor, last, chain, band });
  // D27 brake history: one line per review taken (never per scheduled row). Temp state only; the DB replaces it at M3.
  if (b.stage_before != null && Number.isFinite(Number(b.stage_before))) {
    const passed = band != null ? band >= 50 : (Number(b.right) === Number(b.total) && Number(b.total) > 0);
    const ev = { day: ctx.todayStr(), chapter: String(b.chapter || ""), part: key, stage: Number(b.stage_before), passed: !!passed, band };
    if ((coldMap(readPlan())[String(b.topic || "")] || {})[key]) ev.cold = true; // a cold review (never read) must not trip the brake
    try {
      const f = path.join(path.dirname(plannerPath()), REVIEW_EVENTS);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.appendFileSync(f, JSON.stringify(ev) + "\n");
    } catch { /* the schedule is saved; the brake history is only tuning data */ }
  }
  return { ok: true };
}

function sh(cmd, args, opts) {
  return new Promise((resolve) => {
    const child = execFile(cmd, args, { ...opts, maxBuffer: 1 << 20, killSignal: "SIGKILL", encoding: "utf8" }, (err, stdout, stderr) => {
      resolve({ err, stdout: stdout || "", stderr: stderr || "" });
    });
    // Close stdin at once: a program that reads standard input gets end-of-file instead of waiting for the 10 s timeout.
    child.stdin.on("error", () => {});
    child.stdin.end();
  });
}
// Live steps (ch12 minigrep in the page): `files` = extra files next to main.rs (poem.txt), `runs` = up to 5 runs of the learner's program,
// each { args, env, test }. Compile once per kind (normal / --test), run each, return the real stdout, stderr and exit code of every run.
// The page judges the result. Only IGNORE_CASE may be set from outside; PATH, TMPDIR, HOME, DYLD_* can never be.
const RUN_ENV_ALLOW = ["IGNORE_CASE"];
async function runRustRuns(b, code) {
  const files = b.files && typeof b.files === "object" && !Array.isArray(b.files) ? Object.entries(b.files) : [];
  if (files.length > 4) throw fail(400, "too many files");
  for (const [n, c] of files) if (!/^[\w.-]{1,40}$/.test(n) || /^main(\.rs)?$/.test(n) || n.startsWith(".") || typeof c !== "string" || c.length > 20000) throw fail(400, "bad file");
  const runs = Array.isArray(b.runs) ? b.runs : [];
  if (!runs.length || runs.length > 5) throw fail(400, "bad runs");
  for (const r of runs) {
    const a = r && r.args == null ? [] : r && r.args;
    if (!r || typeof r !== "object" || !Array.isArray(a) || a.length > 6 || a.some((x) => typeof x !== "string" || x.length > 200 || x.includes("\0"))) throw fail(400, "bad run");
    if (r.env != null && (typeof r.env !== "object" || Object.entries(r.env).some(([k, v]) => !RUN_ENV_ALLOW.includes(k) || typeof v !== "string" || v.length > 40))) throw fail(400, "bad env");
  }
  if (!haveRustc()) return { ok: false, stage: "compile", stdout: "", stderr: NO_RUSTC };
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "learn-")));
  const base = toolEnv();
  const cap = (s) => s.split(dir + path.sep).join("").slice(0, MAX_OUT);
  const writeFiles = () => files.forEach(([n, c]) => fs.writeFileSync(path.join(dir, n), c));
  try {
    const src = path.join(dir, "main.rs");
    fs.writeFileSync(src, code);
    const exes = {};
    for (const kind of ["normal", "test"]) {
      if (!runs.some((r) => !!r.test === (kind === "test"))) continue;
      const exe = path.join(dir, (kind === "test" ? "main-test" : "main") + EXE);
      const c = await sh(RUSTC, ["--edition", "2021", ...(kind === "test" ? ["--test"] : []), "-o", exe, src], { cwd: dir, env: base, timeout: 30000 });
      if (c.err) return { ok: false, stage: "compile", stdout: "", stderr: cap(c.err.killed ? "Compile timed out (30 s)." : c.stderr || String(c.err.message)) };
      exes[kind] = exe;
    }
    const out = [];
    for (const r of runs) {
      writeFiles(); // fresh files before every run (a run may change them)
      const env = { ...base, ...tmpEnv(dir) };
      for (const [k, v] of Object.entries(r.env || {})) env[k] = v;
      const args = r.test ? ["--test-threads=1"] : (r.args || []);
      const x = await sh(...sandboxed(dir, exes[r.test ? "test" : "normal"], args), { cwd: dir, env, timeout: 10000 });
      const killed = !!(x.err && x.err.killed);
      out.push({ stdout: cap(x.stdout), stderr: cap(killed ? `${x.stderr}\nRun timed out (10 s).` : x.stderr), code: killed ? null : x.err ? (typeof x.err.code === "number" ? x.err.code : 1) : 0, timedOut: killed });
    }
    return { ok: true, stage: "run", runs: out };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
// Chapter 17 (async): code that uses the `trpl` crate is built with edition 2024 and the offline trpl-lite rlib
// (engine/trpl-lite, built by `node -e "require('./engine/trpl').ensure()"` in the book folder). Any other code: edition 2021, as before.
// The rlib only works with the rustc that built it (engine/trpl.js names its folder after the rustc commit hash).
function rustcId() {
  try {
    const m = /commit-hash: (\w+)/.exec(execFileSync(RUSTC, ["-vV"], { encoding: "utf8", timeout: 5000 }));
    return (m ? m[1] : "unknown").slice(0, 10);
  } catch { return "unknown"; }
}
const TRPL_JS = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "engine", "trpl.js");
const trplDebug = () => path.join(path.dirname(TRPL_JS), "trpl-lite", "target-" + rustcId(), "debug");
const usesTrpl = (code) => /\btrpl::/.test(code);
let trplBuild = null; // one build at a time
// A new reader has no trpl-lite yet: the first Run that needs it builds it. Returns "" or what went wrong.
async function ensureTrpl(code) {
  if (!usesTrpl(code) || fs.existsSync(path.join(trplDebug(), "libtrpl.rlib"))) return "";
  trplBuild = trplBuild || sh(process.execPath, ["-e", "require(process.argv[1]).ensure()", TRPL_JS], { env: toolEnv(), timeout: 600000 }).finally(() => { trplBuild = null; });
  const r = await trplBuild;
  return r.err ? "Could not build the trpl crate used by the async chapter. The first build needs the internet once.\n" + (r.stderr || String(r.err.message)).slice(-1500) : "";
}
function trplArgs(code) {
  const debug = trplDebug(), rlib = path.join(debug, "libtrpl.rlib");
  if (!usesTrpl(code) || !fs.existsSync(rlib)) return ["--edition", "2021"];
  const { depDirs } = createRequire(import.meta.url)(TRPL_JS);
  return ["--edition", "2024", "--extern", `trpl=${rlib}`, ...depDirs(debug).flatMap((d) => ["-L", `dependency=${d}`])];
}
async function runRust(b) {
  const code = String(b.code == null ? "" : b.code);
  if (!code.trim() || code.length > 100000) throw fail(400, "bad code");
  if (b.runs !== undefined) return runRustRuns(b, code);
  const test = b.mode === "test";
  if (!haveRustc()) return { ok: false, stage: "compile", stdout: "", stderr: NO_RUSTC };
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "learn-")));
  const env = toolEnv();
  const cap = (s) => s.split(dir + path.sep).join("").slice(0, MAX_OUT);
  try {
    if (b.mode === "doctest") {
      // Doc tests: the code is a library file; `rustdoc --test` compiles and runs every example in its /// comments.
      const lib = path.join(dir, "lib.rs");
      fs.writeFileSync(lib, code);
      const rd = RUSTC_DIR ? path.join(RUSTC_DIR, "rustdoc" + EXE) : "rustdoc";
      const rlib = path.join(dir, "liblesson.rlib");
      const lc = await sh(RUSTC, ["--edition", "2021", "--crate-type", "lib", "--crate-name", "lesson", "-o", rlib, lib], { cwd: dir, env, timeout: 30000 });
      if (lc.err) return { ok: false, stage: "compile", stdout: "", stderr: cap(lc.err.killed ? "Compile timed out (30 s)." : lc.stderr || String(lc.err.message)) };
      const d = await sh(...sandboxed(dir, rd, ["--test", "--edition", "2021", "--crate-name", "lesson", "--extern", `lesson=${rlib}`, "-L", dir, lib]), { cwd: dir, env: { ...env, ...tmpEnv(dir) }, timeout: 60000 });
      if (d.err && d.err.killed) return { ok: false, stage: "run", stdout: cap(d.stdout), stderr: cap(`${d.stderr}\nDoc tests timed out (60 s).`) };
      return { ok: !d.err, stage: "run", stdout: cap(d.stdout), stderr: cap(d.stderr) };
    }
    const src = path.join(dir, "main.rs");
    const exe = path.join(dir, "main" + EXE);
    fs.writeFileSync(src, code);
    const trplError = await ensureTrpl(code);
    if (trplError) return { ok: false, stage: "compile", stdout: "", stderr: cap(trplError) };
    const c = await sh(RUSTC, [...trplArgs(code), ...(test ? ["--test"] : []), "-o", exe, src], { cwd: dir, env, timeout: 30000 });
    if (c.err) {
      const timedOut = c.err.killed;
      return { ok: false, stage: "compile", stdout: "", stderr: cap(timedOut ? "Compile timed out (30 s)." : c.stderr || String(c.err.message)) };
    }
    // TMPDIR = the sandbox folder, so tests that write a temp file (env::temp_dir) are allowed to.
    const r = await sh(...sandboxed(dir, exe, []), { cwd: dir, env: { ...env, ...tmpEnv(dir) }, timeout: 10000 });
    if (r.err && r.err.killed) return { ok: false, stage: "run", stdout: cap(r.stdout), stderr: cap(`${r.stderr}\nRun timed out (10 s).`) };
    return { ok: !r.err, stage: "run", stdout: cap(r.stdout), stderr: cap(r.stderr) };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// --- Model help ----------------------------------------------------------------------------------
// The page picks a saved provider per request. Providers, keys and model names come from the book's own Settings
// page (ai.js), stored in <STATE_DIR>/ai-settings.json. Plain HTTP, so it works the same on Windows.
function stateDir(ctx) {
  return ctx.STATE_DIR || path.join(HERE, "state");
}
function listAgents(ctx) {
  return AI.listAgents(stateDir(ctx));
}
function agentId(ctx, b) {
  const agent = String(b.agent || "");
  if (!AI.hasAgent(stateDir(ctx), agent)) throw fail(400, "that model is not set up: open Settings and add it");
  return agent;
}
function short(v, max) {
  return String(v == null ? "" : v).replace(/\r/g, "").trim().slice(0, max);
}
function gradePrompt(b) {
  const pts = (Array.isArray(b.points) ? b.points.slice(0, 6) : []).map((p) => `- ${short(p, 200)}`).join("\n");
  const v = b.variant && typeof b.variant === "object" ? b.variant : null;
  return `You are a fair and kind Rust teacher. Grade ONE short answer from a student.
Rules:
- The EXPERT REFERENCE is the truth. Do not add facts that contradict it. If the student says the same thing in other words, accept it.
- Judge the idea, not the English. Ignore spelling and grammar.
- KEY POINTS are a guide, not a checklist. The student does not have to repeat every point.
- If the student shows the core idea in their own words, give verdict "correct" with a score of 85 or more, even when some key points are missing.
- Give "partial" (score 40-84) only when the core idea is missing or wrong. Give "wrong" (score 0-39) only when the answer has nothing relevant or is badly wrong.
- Never lower the score because secondary key points are not mentioned. You may name them in "analysis" as optional extras.
- Simple English. Short sentences. No filler.
Return ONLY one JSON object, no text before or after, in this shape:
{"verdict":"correct"|"partial"|"wrong","score":<0-100>,"correction":"<the right answer in 1-3 sentences, or 'Nothing to fix.'>","analysis":"<2-4 sentences: what the student got right, what is missing or wrong, which key points were covered>","next":"<one short tip or follow-up thought>"}

TASK: ${short(b.title, 120)}
SCENARIO: ${short(b.scenario, 600)}

CODE:
${short(b.code, 6000)}
${v ? `\nWHAT-IF CODE (${short(v.label, 120)}):\n${short(v.code, 4000)}\nREAL RESULT OF THE WHAT-IF CODE (from rustc):\n${short(v.result, 1500)}\n` : ""}
QUESTION: ${short(b.question, 600)}

EXPERT REFERENCE: ${short(b.reference, 2500)}
KEY POINTS:
${pts || "- (none)"}

STUDENT ANSWER:
${short(b.answer, 4000)}`;
}
function parseGrade(text) {
  const t = String(text).replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/```(?:json)?/gi, "");
  const i = t.indexOf("{");
  const j = t.lastIndexOf("}");
  let o = null;
  if (i !== -1 && j > i) {
    try { o = JSON.parse(t.slice(i, j + 1)); } catch { o = null; }
  }
  if (!o || typeof o !== "object") return { verdict: "unknown", score: null, correction: "", analysis: short(t, 1500), next: "" };
  const verdict = ["correct", "partial", "wrong"].includes(String(o.verdict).toLowerCase()) ? String(o.verdict).toLowerCase() : "unknown";
  const score = Number.isFinite(Number(o.score)) ? Math.max(0, Math.min(100, Math.round(Number(o.score)))) : null;
  // Small models mix up the label and the number (e.g. "wrong" with 65): the score decides.
  const byScore = score == null ? verdict : score >= 85 ? "correct" : score >= 40 ? "partial" : "wrong";
  return { verdict: byScore, score, correction: short(o.correction, 1500), analysis: short(o.analysis, 1500), next: short(o.next, 600) };
}
async function gradeAnswer(ctx, b) {
  const agent = agentId(ctx, b);
  if (short(b.answer, 4000).length < 2) throw fail(400, "write an answer first");
  const prompt = gradePrompt(b);
  const model = AI.modelOf(stateDir(ctx), agent);
  const once = () => AI.callProvider(stateDir(ctx), agent, prompt, { maxTokens: 900 });
  // A small model sometimes answers with text instead of the JSON object: ask once more before giving up.
  let r = await once();
  if (!r.ok) throw fail(502, r.error);
  let g = parseGrade(r.content);
  if (g.verdict === "unknown" && g.score == null) {
    const r2 = await once();
    if (r2.ok) {
      const g2 = parseGrade(r2.content);
      if (g2.verdict !== "unknown") { r = r2; g = g2; }
    }
  }
  return { ok: true, agent, model, ...g };
}

// --- "Why was I wrong?": the student writes what they thought, the agent corrects that idea -----------
// Stateless on purpose (every `claude -p` call is a new session): the page sends the code, the choice, the
// real rustc output and ALL earlier rounds (what the student wrote and what the teacher answered) each time,
// so a follow-up works with any agent, also a different one from the first round.
function explainPrompt(b) {
  const rounds = (Array.isArray(b.history) ? b.history.slice(-6) : []);
  const hist = rounds.map((h, i) => `ROUND ${i + 1}\nStudent wrote: ${short(h.ask, 1200)}\nTeacher answered: ${short(h.reply, 1800)}`).join("\n\n");
  const shape = rounds.length
    ? `{"explanation":"<a direct answer to the student's new question, 3-8 short sentences; add a tiny code example if it helps>","rule":"<short name of the rule or term, or ''>","tip":"<one sentence, or ''>"}`
    : `{"good":"<what was right in the student's thinking, 1-2 sentences, or ''>","mistake":"<the exact wrong step, 1-3 sentences>","explanation":"<the right explanation, 2-5 short sentences>","rule":"<short name of the rule or term to look up>","tip":"<one sentence: how to spot this next time>"}`;
  return `You are a kind, careful Rust teacher. A student answered a question wrongly and wrote what they were thinking. Work from THEIR words: say what is right in their idea, point at the exact step that is wrong, then give the right explanation.
Rules:
- The REAL COMPILER RESULT and the LESSON NOTE are the truth. Never contradict them.
- The student may write in any language. Understand it, but ALWAYS answer in simple English, with short sentences and no filler. Name the exact Rust rule or term (for example "lifetime elision, rule 2").
- Lifetime elision rules, if they matter: (1) each reference parameter gets its own lifetime; (2) if there is exactly one input lifetime, it is given to all output references; (3) if there is &self or &mut self, its lifetime is given to all output references. Do not number them any other way.
- When lifetimes are the topic, show the signature with the lifetimes written out.
- If EARLIER ROUNDS exist, the student's new text is a follow-up: answer exactly that, using the earlier rounds as context. Do not repeat them.
- Think briefly. Your whole answer must be short and must end with the closing brace.
Return ONLY one JSON object, no text before or after, in this shape:
${shape}

CODE:
${short(b.code, 5000)}

QUESTION: ${short(b.question, 600)}
STUDENT CHOSE: ${short(b.chosen, 400)}
RIGHT ANSWER: ${short(b.right, 400)}
REAL COMPILER RESULT (from rustc):
${short(b.output, 1800)}
LESSON NOTE: ${short(b.note, 800)}
${hist ? `\nEARLIER ROUNDS:\n${hist}\n` : ""}
${hist ? "STUDENT'S NEW QUESTION" : "WHAT THE STUDENT WAS THINKING"}:
${short(b.text, 2000)}`;
}
// null = the answer is unusable (cut off in the middle of the JSON, or only the model's own notes): never show that.
function parseExplain(text) {
  const t = String(text).replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/```(?:json)?/gi, "");
  const i = t.indexOf("{");
  const j = t.lastIndexOf("}");
  if (i !== -1 && j > i) {
    try {
      const o = JSON.parse(t.slice(i, j + 1));
      if (o && typeof o === "object" && (short(o.explanation, 10) || short(o.mistake, 10))) {
        return { good: short(o.good, 600), mistake: short(o.mistake, 800), explanation: short(o.explanation, 1800), rule: short(o.rule, 120), tip: short(o.tip, 400) };
      }
    } catch { /* fall through */ }
    return null;
  }
  const plain = short(t, 1800);
  return i === -1 && plain.length >= 40 ? { good: "", mistake: "", explanation: plain, rule: "", tip: "" } : null;
}
// Ask the chosen agent, parse with `parse` (null = unusable), ask once more when the answer is cut off or broken.
async function askJson(ctx, agent, prompt, parse) {
  const model = AI.modelOf(stateDir(ctx), agent);
  // Thinking models (Gemini) spend part of the token budget on their own reasoning: give plenty.
  const once = () => AI.callProvider(stateDir(ctx), agent, prompt, { maxTokens: 4000 });
  for (let n = 0; n < 2; n++) {
    const r = await once();
    if (!r.ok) throw fail(502, r.error);
    const g = parse(r.content);
    if (g) return { ok: true, agent, model, ...g };
  }
  throw fail(502, "the answer came back cut off or broken twice. Try again, or pick another agent in the header");
}
async function explainMistake(ctx, b) {
  const agent = agentId(ctx, b);
  if (b.mode === "format") return gotchaFormat(ctx, agent, b);
  if (short(b.text, 2000).length < 2) throw fail(400, "write what you thought first");
  return askJson(ctx, agent, explainPrompt(b), parseExplain);
}

// "Save" in the Gotcha box: the student writes the note (in any language); the agent only fixes the layout so it
// sits well in a Markdown notes app (bullets, code in backticks). Meaning and language stay the student's.
function formatPrompt(b) {
  return `You format a short study note for a Markdown notes app. The student wrote the note themselves, in any language.
Rules:
- Do NOT change the meaning. Do NOT add facts, do NOT remove facts, do NOT translate: keep the student's own words and language (the note stays in the language it was written in). You may fix obvious typos, spacing and punctuation.
- Output a Markdown bullet list: one idea per bullet, each line started with "- ". A sub-point starts with two spaces and "- ". At most 8 bullets. One short sentence is fine as one bullet.
- Put Rust code, types, keywords and function names in backticks, for example \`&[T]\`. A full signature or code line gets its own bullet in backticks. Use **bold** for 1-3 key terms at most. No headings, no tables, no code fences, no blank lines.
Return ONLY one JSON object, no text before or after, in this shape:
{"text":"<the bullet list, lines joined with \\n>"}

CONTEXT (only to know which words are code; do not copy it into the note):
${short(b.code, 2500)}

THE STUDENT'S NOTE:
${short(b.text, 3000)}`;
}
// Whatever the agent returns, every line becomes a "- " bullet (indent 0 or 2), no fences, no blank lines.
function cleanBullets(text) {
  const out = [];
  for (const raw of String(text).replace(/\r/g, "").split("\n")) {
    if (/^\s*```/.test(raw) || !raw.trim()) continue;
    const m = raw.match(/^(\s*)(?:[-*•]\s+)?(.*)$/);
    const body = m[2].trim();
    if (!body) continue;
    out.push(`${m[1].length >= 2 ? "  " : ""}- ${body}`);
  }
  return out.slice(0, 12).join("\n").slice(0, 2500);
}
function parseFormat(text) {
  const t = String(text).replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/```(?:json)?/gi, "");
  const i = t.indexOf("{");
  const j = t.lastIndexOf("}");
  if (i === -1 || j <= i) return null;
  try {
    const o = JSON.parse(t.slice(i, j + 1));
    const clean = o && typeof o.text === "string" ? cleanBullets(o.text) : "";
    return clean ? { text: clean } : null;
  } catch { return null; }
}
async function gotchaFormat(ctx, agent, b) {
  if (short(b.text, 3000).length < 2) throw fail(400, "write the gotcha first");
  return askJson(ctx, agent, formatPrompt(b), parseFormat);
}

// --- dashboard: parse each domain's 00 Roadmap.md ------------------------------------------------
// Sections are `##` headings; chapters are `- [ ]` lines. A chapter with a lesson page in a linked topic
// folder gets a link; `  - Playground: n/N · M1 a/b` (written by /api/learn/progress) gives its progress.
function lessonFile(ctx, domainDir, names) {
  for (const name of names) {
    const dir = path.join(domainDir, name);
    let files;
    try { files = fs.readdirSync(dir).filter((f) => f.endsWith(".html") && f !== "template.html").sort(); } catch { continue; }
    if (files.length) {
      const file = path.join(dir, files[0]);
      const rel = path.relative(ctx.DATA_DIR, file).split(path.sep).map(encodeURIComponent).join("/");
      return { topic: name, url: `/learn/${rel}`, dir, file };
    }
  }
  return null;
}
function lessonFor(ctx, domainDir, names) {
  const found = lessonFile(ctx, domainDir, names);
  return found && { topic: found.topic, url: found.url };
}
function itemTitle(text) {
  let t = text.split(" → ")[0];
  t = t.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a).replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  return t.replace(/<!--.*?-->/g, "").trim();
}
function parseRoadmap(ctx, root, name, body, label) {
  const domainDir = path.join(root, name);
  const lines = body.split("\n");
  const sections = [];
  let sec = null;
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^##\s+(.+?)\s*$/);
    if (h) { sec = { title: h[1].replace(/\s*\(.*\)\s*$/, "").replace(/\s*—\s*/, ": "), items: [] }; sections.push(sec); continue; }
    const m = lines[i].match(/^- \[([ xX])\] (.*)$/);
    if (!m || !sec) continue;
    const links = [...m[2].matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)].map((x) => x[1]);
    const lesson = lessonFor(ctx, domainDir, links);
    const pm = (lines[i + 1] || "").match(/^\s+- Playground: (\d+)\/(\d+)(?: · (.*?))? <!-- pg-progress -->/);
    const checked = m[1] !== " ";
    const prog = pm ? { done: +pm[1], total: +pm[2], groups: pm[3] || "" } : null;
    const state = checked ? "done" : prog && prog.done > 0 ? "progress" : lesson ? "ready" : "todo";
    const frac = checked ? 1 : prog && prog.total ? prog.done / prog.total : 0;
    sec.items.push({ title: itemTitle(m[2]), state, frac, progress: prog, lesson: lesson && lesson.url });
  }
  return summarize(name, label, sections);
}
function summarize(id, label, sections) {
  const shown = sections.filter((s) => s.items.length);
  const all = shown.flatMap((s) => s.items);
  for (const s of shown) {
    s.done = s.items.filter((x) => x.state === "done").length;
    s.pct = Math.round((100 * s.items.reduce((a, x) => a + x.frac, 0)) / s.items.length);
  }
  return {
    id, label, sections: shown, total: all.length,
    done: all.filter((x) => x.state === "done").length,
    lessons: all.filter((x) => x.lesson).length,
    pct: all.length ? Math.round((100 * all.reduce((a, x) => a + x.frac, 0)) / all.length) : 0,
  };
}
// The book's own chapter list: chapters.json = { domains: [{ id, label, sections: [{ title, chapters: [{ title, topics: [folder, ...] }] }] }] }.
// Progress comes from the "- Playground: n/N" line the runner keeps in each topic's Playground Progress.md.
function loadBookDomains(ctx) {
  try { return JSON.parse(fs.readFileSync(ctx.CHAPTERS_FILE || path.join(HERE, "..", "chapters.json"), "utf8")).domains || []; } catch { return []; }
}
function progressSummary(dir) {
  const m = readOr(path.join(dir, PROGRESS)).match(/^- Playground: (\d+)\/(\d+)(?: · (.*?))?( ✔)? <!-- pg-progress -->/m);
  return m ? { done: +m[1], total: +m[2], groups: m[3] || "", complete: !!m[4] } : null;
}
function bookDomain(ctx, dom) {
  const root = ctx.TOPIC_ROOTS.find((r) => fs.existsSync(path.join(r, dom.id))) || ctx.TOPIC_ROOTS[0];
  const domainDir = path.join(root, dom.id);
  const sections = (dom.sections || []).map((sec) => ({
    title: sec.title,
    items: (sec.chapters || []).map((ch) => {
      const lesson = lessonFor(ctx, domainDir, ch.topics || []);
      const prog = lesson ? progressSummary(path.join(domainDir, lesson.topic)) : null;
      const complete = !!(prog && prog.complete);
      const state = complete ? "done" : prog && prog.done > 0 ? "progress" : lesson ? "ready" : "todo";
      const frac = complete ? 1 : prog && prog.total ? prog.done / prog.total : 0;
      return { title: ch.title, state, frac, progress: prog && { done: prog.done, total: prog.total, groups: prog.groups }, lesson: lesson && lesson.url };
    }),
  }));
  return summarize(dom.id, dom.label || dom.id, sections);
}
// --- shared sources: the dashboard (overview) and the planner read the same domains, reviews and progress -------
function domainInfo(ctx) {
  // a host roadmap (ctx.DOMAINS, one `00 Roadmap.md` per domain) wins; otherwise the book's own chapter list is used
  const hostDomains = ctx.DOMAINS || {};
  const book = loadBookDomains(ctx);
  const labels = { ...Object.fromEntries(book.map((d) => [d.id, d.label || d.id])), ...hostDomains };
  const order = [...Object.keys(hostDomains), ...book.map((d) => d.id).filter((id) => !(id in hostDomains))];
  return { hostDomains, book, labels, order };
}
function buildDomains(ctx, info) {
  const domains = [];
  for (const name of info.order) {
    let made = null;
    for (const root of ctx.TOPIC_ROOTS) {
      const body = readOr(path.join(root, name, "00 Roadmap.md"), null);
      if (body != null) { made = parseRoadmap(ctx, root, name, body, info.labels[name]); break; }
    }
    if (!made) { const bd = info.book.find((d) => d.id === name); if (bd) made = bookDomain(ctx, bd); }
    if (made) domains.push(made);
  }
  return domains;
}
function scanTopics(ctx, info) {
  const out = [];
  for (const name of info.order) {
    for (const root of ctx.TOPIC_ROOTS) {
      const domainDir = path.join(root, name);
      let kids;
      try { kids = fs.readdirSync(domainDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { continue; }
      for (const k of kids) {
        const dir = path.join(domainDir, k);
        out.push({ domain: name, domainLabel: info.labels[name], topic: k, dir, lesson: lessonFile(ctx, domainDir, [k]), review: VAULT.parseReview(readOr(path.join(dir, REVIEW))) });
      }
    }
  }
  return out;
}
function collectLearning(ctx) {
  const info = domainInfo(ctx);
  const domains = buildDomains(ctx, info);
  const topics = scanTopics(ctx, info);
  const today = ctx.todayStr();
  const reviewDue = [], reviewDone = [];
  for (const t of topics) {
    for (const [key, r] of Object.entries(t.review)) {
      const url = t.lesson ? `${t.lesson.url}#review/${key}` : "";
      if (r.due && r.due <= today) reviewDue.push({ part: shownLabel(t, key, r.label), step: STAGE_NAME[r.stage] || "", stage: r.stage, due: r.due, late: Math.round((Date.parse(today) - Date.parse(r.due)) / 864e5), domain: t.domainLabel, domainId: t.domain, topic: t.topic, url, key });
      else if (r.last === today) reviewDone.push({ part: shownLabel(t, key, r.label), domain: t.domainLabel, domainId: t.domain, topic: t.topic, url, key });
    }
  }
  reviewDue.sort((a, b) => a.due.localeCompare(b.due) || a.key.localeCompare(b.key, undefined, { numeric: true }));
  const items = domains.flatMap((d) => d.sections.flatMap((s) => s.items.map((it) => ({ ...it, domain: d.label }))));
  const next = items.find((x) => x.state === "progress" && x.lesson) || items.find((x) => x.state === "ready" && x.lesson) || null;
  return { domains, reviewDue, reviewDone, resume: next && { title: next.title, domain: next.domain, url: next.lesson, state: next.state }, topics, info, today };
}
// --- Practice: the wrong answers (Gotchas) of every chapter, for the Practice page. A Gotcha is a block of 3 callouts: Question / My answer / Why it was wrong.
function gotchaParts(text) {
  const out = { question: "", picked: "" };
  let cur = null, fence = false;
  for (const raw of String(text || "").split("\n")) {
    const line = raw.replace(/^>\s?/, "");
    const m = /^\[!(question|failure|tip)\]/.exec(line);
    if (m) { cur = m[1] === "question" ? "question" : m[1] === "failure" ? "picked" : null; fence = false; continue; }
    if (!cur) continue;
    if (/^```/.test(line)) { fence = !fence; continue; }
    if (fence || !line.trim()) continue;
    out[cur] += (out[cur] ? " " : "") + line.trim();
  }
  const cut = (s) => (s.length > 260 ? s.slice(0, 257) + "..." : s);
  return { question: cut(out.question), picked: cut(out.picked) };
}
function getPractice(ctx) {
  const chapters = [];
  for (const t of scanTopics(ctx, domainInfo(ctx))) {
    if (!t.lesson) continue;
    const body = readOr(path.join(t.dir, GOTCHAS));
    const entries = VAULT.parseEntries(body);
    const gotchas = Object.entries(entries).map(([key, v]) => {
      const part = /Part\s+(\d+)/.exec(v.context || "");
      const pid = (/^g-(p\d+)-/.exec(key) || [])[1] || null;
      return { key, section: VAULT.sectionOfKey(body, key), pid, part: part ? Number(part[1]) : null, context: shownLabel(t, pid, String(v.context || "").replace(/^Mistake\s*·\s*/, "")), ...gotchaParts(v.text) };
    });
    if (gotchas.length) chapters.push({ lesson: t.lesson.url, topic: t.topic, gotchas });
  }
  return { chapters };
}
function getOverview(ctx) {
  const o = collectLearning(ctx);
  return { domains: o.domains, reviewDue: o.reviewDue, reviewDone: o.reviewDone, resume: o.resume, bookIds: o.info.book.map((d) => d.id) };
}

// --- planner sources (E4): every chapter has dist/data/chNN.data.js (`window.DATA = {...}`); read its parts without a browser ----
const PAGE_CACHE = new Map();
function jsonObjectAt(text, start) {
  let depth = 0, str = false, esc = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (str) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') str = false;
      continue;
    }
    if (c === '"') { str = true; continue; }
    if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return text.slice(start, i + 1);
  }
  return "";
}
function dataPathFor(file) {
  let html = "";
  try { html = fs.readFileSync(file, "utf8"); } catch { return null; }
  let nn = null;
  let m = /\/data\/(ch\d\d)\.data\.js/.exec(html); // the shell names its data file
  if (m) nn = m[1];
  else { m = /ch(\d\d)/.exec(path.basename(file)); if (m) nn = "ch" + m[1]; }
  if (!nn) return null;
  return path.join(HERE, "..", "dist", "data", `${nn}.data.js`);
}
function pageData(file) {
  const dataFile = dataPathFor(file);
  if (!dataFile) return null;
  let st;
  try { st = fs.statSync(dataFile); } catch { return null; }
  const key = st.mtimeMs + ":" + st.size;
  const hit = PAGE_CACHE.get(dataFile);
  if (hit && hit.key === key) return hit.data;
  let data = null;
  try {
    const src = fs.readFileSync(dataFile, "utf8");
    const at = src.indexOf("window.DATA = ");
    if (at !== -1) {
      const start = src.indexOf("{", at);
      const json = start === -1 ? "" : jsonObjectAt(src, start);
      if (json) data = JSON.parse(json);
    }
  } catch { data = null; }
  PAGE_CACHE.set(dataFile, { key, data });
  return data;
}
function progressDone(dir) {
  const done = new Set();
  for (const l of readOr(path.join(dir, PROGRESS)).split("\n")) {
    const m = l.match(/^- \[x\] .*<!-- pg:([A-Za-z0-9._-]+) -->\s*$/);
    if (m) done.add(m[1]);
  }
  return done;
}
// The steps the page marks for a part (page/engine.js stepsOf), used to know when a part is finished.
function partSteps(p) {
  return ["hook", ...(p.worked && p.worked.length ? ["worked"] : []), "predict", "rules", ...(p.bug ? ["bug"] : []), ...(p.ex && p.ex.length ? ["build"] : []), "words"]
    .map((s) => `${p.id}-${s}`);
}
// Cards in a part for the suggested time (section 6.3): hook + worked + predict + bug + exercises + words.
function partCards(p) {
  return (p.hook ? 1 : 0) + (Array.isArray(p.worked) ? p.worked.length : 0) + (Array.isArray(p.predict) ? p.predict.length : 0)
    + (p.bug ? 1 : 0) + (Array.isArray(p.ex) ? p.ex.length : 0) + 1;
}
function partStatus(ch, p) {
  const keys = partSteps(p);
  const done = keys.filter((k) => ch.doneKeys.has(k)).length;
  return { done, total: keys.length, complete: keys.length === 0 || done === keys.length };
}
// Chapters in book order (chapters.json), each with its built page data, progress and review schedule.
function plannerCatalog(ctx) {
  const learned = collectLearning(ctx);
  const byTopic = new Map(learned.topics.map((t) => [`${t.domain}/${t.topic}`, t]));
  const chapters = [];
  for (const dom of loadBookDomains(ctx)) {
    for (const sec of dom.sections || []) {
      for (const ch of sec.chapters || []) {
        for (const topicName of ch.topics || []) {
          const t = byTopic.get(`${dom.id}/${topicName}`);
          if (!t || !t.lesson) continue;
          const data = pageData(t.lesson.file);
          if (!data || !Array.isArray(data.parts)) continue;
          chapters.push({ domain: dom.id, domainLabel: dom.label || dom.id, section: sec.title, title: ch.title, topic: t.topic, dir: t.dir, url: t.lesson.url, file: t.lesson.file, data, review: t.review, doneKeys: progressDone(t.dir), chapterLabel: `Ch${data.roadmapChapter || data.chapter || "?"}` });
        }
      }
    }
  }
  return { learned, chapters };
}

// --- planner file (STATE_DIR/learn-planner.json): last minutes + one small object per day, kept for 30 days --------
let PLANNER_FILE = null;
function plannerPath() {
  return PLANNER_FILE || path.join(HERE, "state", PLANNER);
}
function readPlan() {
  let raw;
  try { raw = JSON.parse(readOr(plannerPath(), "")); } catch { raw = null; }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) raw = {};
  if (!raw.days || typeof raw.days !== "object" || Array.isArray(raw.days)) raw.days = {};
  if (!Number.isFinite(Number(raw.lastMinutes))) raw.lastMinutes = 60;
  return raw;
}
function writePlan(data) {
  const days = Object.keys(data.days).sort();
  while (days.length > PLAN_DAYS) delete data.days[days.shift()];
  fs.mkdirSync(path.dirname(plannerPath()), { recursive: true });
  const tmp = plannerPath() + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 1));
  fs.renameSync(tmp, plannerPath());
}
function chapterModes() {
  const d = readPlan();
  return d.modes && typeof d.modes === "object" && !Array.isArray(d.modes) ? d.modes : {};
}
function chapterKeyOf(ch) { return "rust:ch" + ch.data.chapter; }
function readChapterDeps() {
  try { return JSON.parse(readOr(path.join(HERE, "..", "dist", "chapter-deps.json"), "")); } catch { return {}; }
}
function autoStatusesOf(ch) {
  const group = getGroup();
  return RULES.buildPlan((ch.data.parts || []).map((p) => ({ id: p.id, role: (catalogRoles()[ch.data.chapter] || {})[p.id]?.role || "core", kind: "part" })), group);
}
// Cold reviews (Reviews only, never read): the plan keeps a flag per part in learn-planner.json (data.cold["Domain/Topic"][partId] = day).
// A review row with that flag does NOT mean the part was read; a part that is read later is no longer cold.
function coldMap(data) { const c = data && data.cold; return c && typeof c === "object" && !Array.isArray(c) ? c : {}; }
function topicKeyOf(ch) { return ch.domain + "/" + ch.topic; }
function isColdPart(ch, p, cold) {
  const m = (cold || coldMap(readPlan()))[topicKeyOf(ch)];
  return !!(m && m[p.id]) && !partStatus(ch, p).complete;
}
// A hands-on chapter (structs, errors, closures...) gets one more medium/hard exercise in its cold reviews. cfg.practical in the chapter build,
// else the exercise levels decide: on average at least 1.5 medium or hard exercises per part.
function chapterIsPractical(ch) {
  if (typeof ch.data.practical === "boolean") return ch.data.practical;
  const parts = (ch.data.parts || []).filter((p) => Array.isArray(p.ex));
  if (!parts.length) return false;
  const hard = parts.reduce((n, p) => n + p.ex.filter((x) => x.level === "medium" || x.level === "hard").length, 0);
  return hard / parts.length >= 1.5;
}
function chapterIsRead(ch, cold) {
  const statuses = autoStatusesOf(ch);
  const shown = (ch.data.parts || []).filter((p) => ["include", "skim", "extra"].includes(statuses[p.id] || "include"));
  if (!shown.length) return false;
  cold = cold || coldMap(readPlan());
  if (!shown.every((p) => (ch.review[p.id] !== undefined && !isColdPart(ch, p, cold)) || partStatus(ch, p).complete)) return false;
  if (ch.data.exam && !ch.doneKeys.has("exam")) return false;
  if (ch.data.project && !ch.doneKeys.has("project")) return false;
  return true;
}
function chapterHasSkimCheck(ch) {
  const roles = catalogRoles()[ch.data.chapter] || {};
  return Object.values(roles).some((p) => p.skim_check);
}
function chapterHasReviewCards(ch) {
  return (ch.data.parts || []).some((p) => (Array.isArray(p.predict) && p.predict.length) || p.bug);
}
function autoEverything(ch) {
  const statuses = autoStatusesOf(ch);
  return (ch.data.parts || []).every((p) => (statuses[p.id] || "include") === "include");
}
function plannerSettings(ctx) {
  const { chapters } = plannerCatalog(ctx);
  const modes = chapterModes(), deps = readChapterDeps(), coldAll = coldMap(readPlan());
  return { modes: ["auto", "everything", "skim", "reviews_only", "skip"], chapters: chapters.map((ch) => {
    const statuses = autoStatusesOf(ch), counts = { include: 0, skim: 0, skip: 0, extra: 0 };
    for (const p of ch.data.parts || []) { const s = statuses[p.id] || "include"; counts[s] = (counts[s] || 0) + 1; }
    const auto = counts.skim ? "Auto: your starting level skims " + counts.skim + " part" + (counts.skim === 1 ? "" : "s") + " here"
      : counts.skip ? "Auto: " + counts.skip + " part" + (counts.skip === 1 ? "" : "s") + " hidden for your level"
        : counts.extra ? "Auto: " + counts.extra + " extra part" + (counts.extra === 1 ? "" : "s") + " here" : "Auto: everything here";
    const key = "ch" + ch.data.chapter;
    const dep = (deps[key] || []).find((d) => ["skim", "skip"].includes(modes["rust:" + d] || "auto"));
    const read = chapterIsRead(ch, coldAll), disabled = {};
    if (!read) {
      if (autoEverything(ch)) disabled.everything = "Everything is off: Auto already shows every part for your starting level.";
      if (!chapterHasSkimCheck(ch)) disabled.skim = "Skim is off: this chapter has no skim check.";
    }
    if (!chapterHasReviewCards(ch)) disabled.reviews_only = "Reviews only is off: this chapter has no review cards.";
    return { chapter_id: chapterKeyOf(ch), number: ch.data.chapter, title: /^Ch\s*\d/i.test(ch.title) ? ch.title : `Ch ${ch.data.chapter} ${ch.title}`, mode: modes[chapterKeyOf(ch)] || "auto",
      read, disabled, auto_summary: auto, dependency_warning: dep ? "Ch " + ch.data.chapter + " uses ideas from ch " + String(dep).slice(2) : null };
  }) };
}
function postChapterModes(ctx, b) {
  const map = b.modes;
  if (!map || typeof map !== "object" || Array.isArray(map)) throw fail(400, "modes must be an object");
  const { chapters } = plannerCatalog(ctx);
  const byId = new Map(chapters.map((ch) => [chapterKeyOf(ch), ch]));
  const entries = Object.entries(map);
  for (const [cid, mode] of entries) {
    if (!byId.has(cid)) throw fail(400, "unknown chapter: " + cid);
    if (mode != null && !["everything", "skim", "reviews_only", "skip"].includes(mode)) throw fail(400, "bad mode");
    const ch = byId.get(cid);
    if ((mode === "everything" || mode === "skim") && chapterIsRead(ch)) throw fail(400, "this chapter is read: use auto, reviews_only or skip");
    if (mode === "skim" && !chapterHasSkimCheck(ch)) throw fail(400, "this chapter has no skim check");
    if (mode === "reviews_only" && !chapterHasReviewCards(ch)) throw fail(400, "this chapter has no review cards");
    if (mode === "everything" && autoEverything(ch)) throw fail(400, "Auto already shows every part for your starting level");
  }
  const data = readPlan();
  // Leaving "Reviews only": cold rows nobody took are removed (the parts are offered as new parts again). Taken rows stay.
  for (const [cid, mode] of entries) {
    if (mode === "reviews_only") continue;
    const ch = byId.get(cid), tk = topicKeyOf(ch), cm = coldMap(data)[tk];
    if (!cm) continue;
    for (const pid of Object.keys(cm)) {
      const r = ch.review[pid], p = (ch.data.parts || []).find((x) => x.id === pid);
      if (r && r.last === "" && p && !partStatus(ch, p).complete) { removeReviewRow(ch.dir, pid); delete cm[pid]; }
      else if (!r) delete cm[pid];
    }
    if (!Object.keys(cm).length) delete data.cold[tk];
  }
  data.modes = data.modes && typeof data.modes === "object" ? data.modes : {};
  for (const [cid, mode] of entries) { if (mode == null) delete data.modes[cid]; else data.modes[cid] = mode; }
  writePlan(data);
  const plan = postPlannerPlan(ctx, { minutes: plannerStateObject(ctx, data, ctx.todayStr()).minutes });
  return { settings: plannerSettings(ctx), plan };
}

function todayPlan(data, today) {
  let day = data.days[today];
  if (!day || typeof day !== "object" || Array.isArray(day)) day = data.days[today] = {};
  return day;
}
function clampPlanMinutes(v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return PLAN_MIN;
  return Math.min(PLAN_MAX, Math.max(PLAN_MIN, n));
}
function itemTopic(it) {
  return typeof it.topic === "string" ? it.topic : "";
}
// "Not today" on an exam: how many days the learner has moved this exam item to tomorrow (the planner's own Move-to-tomorrow list, kept per day).
const EXAM_SNOOZE_FIRST = 3;
function examSnoozes(data, id) {
  return Object.values((data && data.days) || {}).filter((d) => d && Array.isArray(d.deferred) && d.deferred.includes(id)).length;
}
function publicItem(it, state, data) {
  return { ...(it.kind === "exam" && data ? { snoozed: examSnoozes(data, it.id) } : {}), id: it.id, kind: it.kind, partId: it.partId, stage: it.stage == null ? null : Number(it.stage), label: it.label, chapter: it.chapter, url: it.url, minutes: it.minutes, status: it.status || null, state };
}
function itemDone(it, chapters, today) {
  if (it.done === true) return true;
  const ch = chapters.get(itemTopic(it));
  if (!ch) return false;
  if (it.kind === "review") {
    const r = ch.review[it.partId];
    return !!(r && r.last === today);
  }
  if (it.kind === "part") {
    const p = (ch.data.parts || []).find((x) => x.id === it.partId);
    return !!p && ((ch.review[p.id] !== undefined && !isColdPart(ch, p)) || partStatus(ch, p).complete);
  }
  if (it.kind === "project") return ch.doneKeys.has("project");
  // exam: any finished first try ticks it (75% is only a label)
  if (it.kind === "exam") return ch.doneKeys.has("exam");
  return false;
}
function plannerStateObject(ctx, data, today) {
  const day = data.days[today] && typeof data.days[today] === "object" ? data.days[today] : null;
  const minutes = day && Number.isFinite(Number(day.minutes)) ? Number(day.minutes) : Number(data.lastMinutes) || 60;
  const moved = day && Array.isArray(day.deferred) ? day.deferred.length : 0;
  const raw = day && Array.isArray(day.items) ? day.items : [];
  let items = [];
  if (raw.length) {
    const { chapters } = plannerCatalog(ctx);
    const map = new Map(chapters.map((c) => [`${c.domain}/${c.topic}`, c]));
    items = raw.map((it) => publicItem(it, itemDone(it, map, today) ? "done" : "locked", data));
    const first = items.findIndex((it) => it.state !== "done");
    if (first !== -1) items[first].state = "open";
  }
  // shown on Today only while weak reviews make the new-lesson share smaller
  const s = day && day.stats;
  const reduced = s && s.brake && s.N > 0 && s.pass_rate != null ? { passRate: s.pass_rate, percent: s.share, newMin: s.N, reviewMin: s.R } : null;
  return { day: today, mode: day && (day.mode === "free" || day.mode === "planner") ? day.mode : null, minutes, items, moved, allowDefer: ALLOW_DEFER, reduced };
}

// --- planner time from the study log (section 6.3): completed runs only, capped at 90 minutes --------------------
function studyLogPath(ctx) {
  return path.join(ctx.DATA_DIR, STUDY_LOG);
}
function readStudyLog(ctx) {
  const out = [];
  for (const line of readOr(studyLogPath(ctx)).split("\n")) {
    if (!line.trim()) continue;
    try { const r = JSON.parse(line); if (r && typeof r === "object") out.push(r); } catch { /* skip a broken line */ }
  }
  return out;
}
const runKey = (kind, partId, stage) => `${kind}|${partId}|${kind === "review" ? stage : ""}`;
function completedRunList(runs) {
  return runs.filter((r) => Number(r.completed) === 1 && capSeconds(r.active_seconds) > 0);
}
function runGroups(runs) {
  const map = new Map();
  for (const r of completedRunList(runs)) {
    const k = runKey(r.kind, r.part_id, r.review_stage);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(capSeconds(r.active_seconds));
  }
  return map;
}
function ownRunList(runs) {
  return completedRunList(runs)
    .slice()
    .sort((a, b) => String(b.ended_at || "").localeCompare(String(a.ended_at || "")))
    .slice(0, 10);
}
function candidateMinutes(cand, groups, own) {
  const groupSeconds = groups.get(runKey(cand.kind, cand.logPartId, cand.stage)) || [];
  return suggestedMinutes(
    { kind: cand.kind, stage: cand.stage, cards: cand.cards, share: cand.share },
    { groupSeconds, ownRuns: own, groupSecondsFor: (r) => groupMedianSeconds(groups.get(runKey(r.kind, r.part_id, r.review_stage)) || []) },
  );
}
// --- P4: the local start group and the chapter catalog roles (plan statuses, skim checks) ---
let CATALOG_ROLES = null;
function catalogRoles() {
  if (CATALOG_ROLES) return CATALOG_ROLES;
  const out = {};
  try {
    const cat = JSON.parse(readOr(path.join(HERE, "..", "dist", "catalog.json"), ""));
    for (const ch of cat.chapters || []) {
      const parts = {};
      for (const p of ch.parts || []) parts[String(p.id).split(":").pop()] = { role: p.role, kind: p.kind, skim_check: p.skim_check ? String(p.skim_check).split(":").pop() : null };
      out[Number(ch.number)] = parts;
    }
  } catch { /* no catalog: every part is include */ }
  CATALOG_ROLES = out;
  return out;
}
function getGroup() { const g = Number(readPlan().group); return RULES.GROUPS.includes(g) ? g : 1; }
function postGroup(ctx, b) {
  const g = Number(b.group);
  if (!RULES.GROUPS.includes(g)) throw fail(400, "bad group");
  const d = readPlan(); d.group = g; writePlan(d);
  return { group: g };
}
function readReviewEvents() {
  const out = [];
  for (const line of readOr(path.join(path.dirname(plannerPath()), REVIEW_EVENTS)).split("\n")) {
    if (!line.trim()) continue;
    try { const e = JSON.parse(line); if (e && e.day) out.push({ day: e.day, passed: !!e.passed, chapter: e.chapter || "", cold: !!e.cold, stage: Number.isFinite(Number(e.stage)) && e.stage !== null ? Number(e.stage) : null }); } catch { /* skip a broken line */ }
  }
  return out;
}
// the number the chapter page shows for a part (ids start at p0 in some chapters)
function partNum(p) { return p.no != null ? p.no : p.id.slice(1); }
// a saved row may still carry the number an older version showed: take it from the chapter again
function shownLabel(t, key, label) {
  const p = t.lesson && ((pageData(t.lesson.file) || {}).parts || []).find((x) => x.id === key);
  return p && p.no != null ? String(label).replace(/^Part \d+/, "Part " + p.no) : label;
}
function planCandidates(chapters, today) {
  const roles = catalogRoles(), group = getGroup();
  const reviews = [];
  const modes = chapterModes(), coldAll = coldMap(readPlan());
  for (const ch of chapters) {
    if (modes[chapterKeyOf(ch)] === "skip") continue; // D35: skip leaves the due pile
    for (const [key, r] of Object.entries(ch.review)) {
      if (!r.due || r.due > today) continue; // due today or late only
      const stage = Number(r.stage);
      if (!(stage >= 0 && stage <= 4)) continue;
      const p = (ch.data.parts || []).find((x) => x.id === key);
      if (!p) continue;
      const cold = isColdPart(ch, p, coldAll);
      reviews.push({
        id: `review|${ch.domain}/${ch.topic}|${key}|${stage}`, kind: "review", partId: key, stage, topic: `${ch.domain}/${ch.topic}`,
        logPartId: `ch${ch.data.chapter}:${key}`, chapter: ch.chapterLabel, label: `${cold ? "Learn by review" : "Review"} · ${ch.chapterLabel} Part ${partNum(p)} · ${STAGE_NAME[stage]}`, url: `${ch.url}#review/${key}`, due: r.due, status: "include",
        ...(cold ? { cold: true, practical: chapterIsPractical(ch) } : {}),
      });
    }
  }
  const newItems = [];
  for (const ch of chapters) {
    const chRoles = roles[Number(ch.data.chapter)] || {};
    const parts = ch.data.parts || [];
    const mode = modes[chapterKeyOf(ch)] || "auto";
    if (mode === "skip" || mode === "reviews_only") continue; // D35: no new parts, exam or project here
    const statuses = RULES.buildPlan(parts.map((p) => ({ id: p.id, role: (chRoles[p.id] || {}).role || "core", kind: "part" })), group);
    for (const p of parts) {
      const st = partStatus(ch, p);
      if (st.complete || (ch.review[p.id] && !isColdPart(ch, p, coldAll))) continue; // a scheduled review means the part was finished (a cold row does not)
      let status = statuses[p.id] || "include";
      if (mode === "everything") status = "include";
      else if (mode === "skim") status = p.skim_check ? "skim" : "include";
      if (status === "skip") continue; // hidden for this learner's level; it can still be opened from the page
      const share = st.total ? (st.total - st.done) / st.total : 1;
      newItems.push({
        id: `part|${ch.domain}/${ch.topic}|${p.id}`, kind: "part", partId: p.id, stage: null, topic: `${ch.domain}/${ch.topic}`,
        logPartId: `ch${ch.data.chapter}:${p.id}`, chapter: ch.chapterLabel, label: `Part ${partNum(p)} · ${ch.chapterLabel} · ${clean(p.title, 80)}`, url: `${ch.url}#part/${p.id}`,
        cards: partCards(p), share, status,
      });
    }
    if (ch.data.project && !ch.doneKeys.has("project")) {
      newItems.push({ id: `project|${ch.domain}/${ch.topic}`, kind: "project", partId: "project", stage: null, topic: `${ch.domain}/${ch.topic}`, chapter: ch.chapterLabel, label: `Project · ${ch.chapterLabel} · ${clean(ch.data.project.title, 60)}`, url: `${ch.url}#project`, minutes: 60, status: "include" });
    }
    if (ch.data.exam && !ch.doneKeys.has("exam")) {
      newItems.push({ id: `exam|${ch.domain}/${ch.topic}`, kind: "exam", partId: "exam", stage: null, topic: `${ch.domain}/${ch.topic}`, chapter: ch.chapterLabel, label: `Exam · ${ch.chapterLabel}`, url: `${ch.url}#exam`, minutes: 45, status: "include" });
    }
  }
  return { reviews, newItems };
}
function candidateMinutesOf(c, groups, own) {
  if (c.kind === "exam") return 45;
  if (c.kind === "project") return 60;
  if (c.kind === "review") return c.cold ? coldReviewMinutes(c.stage, c.practical) || 15 : REVIEW_MINUTES[c.stage] || 15;
  return candidateMinutes(c, groups, own);
}
function planItem(cand, groups, own) {
  return {
    id: cand.id, kind: cand.kind, partId: cand.partId, stage: cand.stage, topic: cand.topic, chapter: cand.chapter,
    label: cand.label, url: cand.url, minutes: cand.minutes != null ? cand.minutes : candidateMinutesOf(cand, groups, own),
    ...(cand.status && cand.status !== "include" ? { status: cand.status } : {}),
  };
}

// --- planner routes: state, mode, plan, item, run ----------------------------------------------------------------
// --- Stats (Today + Stats page): numbers about the learner, worked out from files the book already keeps ----------------------
// Study log (minutes), review rows (ladder, parts done), review events (pass rate), Gotchas.md (open mistakes), page-state.json (first try vs now).
const dayAdd = (d, n) => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const weekdayOf = (d) => (new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7; // 0 = Monday
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
function statsAccuracy(ctx) {
  let all = {};
  try { all = JSON.parse(readOr(path.join(stateDir(ctx), "page-state.json"), "{}")) || {}; } catch { all = {}; }
  let n = 0, first = 0, now = 0;
  for (const [key, text] of Object.entries(all)) {
    if (!/^course-ch\d+-v1$/.test(key)) continue;
    let st; try { st = JSON.parse(text); } catch { continue; }
    const sc = st && st.sc;
    if (!sc || !sc.first || typeof sc.first !== "object") continue;
    for (const [k, f] of Object.entries(sc.first)) {
      if (f !== 0 && f !== 1) continue;
      const nv = sc.now && (sc.now[k] === 0 || sc.now[k] === 1) ? sc.now[k] : f;
      n++; first += f; now += nv;
    }
  }
  return n >= 3 ? { n, first: Math.round(100 * first / n), now: Math.round(100 * now / n) } : null;
}
function getStats(ctx) {
  const today = ctx.todayStr();
  const { chapters } = plannerCatalog(ctx);
  const cold = coldMap(readPlan());
  // effort: minutes per day from the study log (the item timer of the planner)
  const mins = {};
  for (const r of readStudyLog(ctx)) { if (r.day && Number(r.active_seconds) > 0) mins[r.day] = (mins[r.day] || 0) + Number(r.active_seconds) / 60; }
  const minOf = (d) => Math.round(mins[d] || 0);
  const last35 = []; for (let i = 34; i >= 0; i--) last35.push(minOf(dayAdd(today, -i)));
  const active = new Set(Object.keys(mins).filter((d) => minOf(d) > 0));
  let streak = 0; for (let d = active.has(today) ? today : dayAdd(today, -1); active.has(d); d = dayAdd(d, -1)) streak++;
  let best = 0, run = 0, prev = "";
  for (const d of [...active].sort()) { run = prev && dayAdd(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  const thisWs = dayAdd(today, -weekdayOf(today)), weeks = [];
  for (let k = 7; k >= 0; k--) { let sum = 0; for (let i = 0; i < 7; i++) sum += minOf(dayAdd(thisWs, -7 * k + i)); weeks.push(sum); }
  const wd = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 56; i++) { const d = dayAdd(today, -i); wd[weekdayOf(d)] += minOf(d); }
  const weekdayAvg = wd.map((m) => Math.round(m / 8)), topDay = Math.max(...weekdayAvg);
  // reviews: the ladder (parts per review day), what is due, mastered
  const ladder = [0, 0, 0, 0, 0]; let mastered = 0, due = 0, late = 0;
  for (const ch of chapters) for (const r of Object.values(ch.review || {})) {
    if (!r.due || Number(r.stage) >= 5) { mastered++; continue; }
    ladder[Math.max(0, Math.min(4, Number(r.stage) || 0))]++;
    if (r.due <= today) due++;
    if (r.due < today) late++;
  }
  // pass rate from the review events (a cold review is a lesson, not a test, so it is left out)
  const events = readReviewEvents().filter((e) => !e.cold);
  const rate = (list) => (list.length ? Math.round(100 * list.filter((e) => e.passed).length / list.length) : null);
  const cur = events.filter((e) => e.day > dayAdd(today, -30) && e.day <= today), before = events.filter((e) => e.day <= dayAdd(today, -30) && e.day > dayAdd(today, -60));
  const byStage = [0, 1, 2, 3, 4].map((st) => { const l = events.filter((e) => e.stage === st); return { n: l.length, rate: rate(l) }; });
  const pass = { n: cur.length, rate: rate(cur), change: cur.length >= 3 && before.length >= 3 ? rate(cur) - rate(before) : null };
  // progress: parts finished (a real review row that is not a cold one, or every step ticked), per chapter
  let total = 0, done = 0, current = null; const chs = [], anchors = [];
  for (const ch of chapters) {
    const parts = ch.data.parts || [];
    let d = 0;
    for (const p of parts) {
      const row = ch.review[p.id], isDone = (row !== undefined && !isColdPart(ch, p, cold)) || partStatus(ch, p).complete;
      if (isDone) { d++; if (row && !isColdPart(ch, p, cold) && row.anchor) anchors.push(row.anchor); }
    }
    total += parts.length; done += d;
    const frac = parts.length ? d / parts.length : (ch.doneKeys.has("project") ? 1 : 0);
    chs.push({ n: Number(ch.data.chapter) || 0, label: ch.chapterLabel, topic: ch.topic, done: d, total: parts.length, frac: Math.round(frac * 100) / 100 });
    if (frac > 0 && frac < 1) current = Number(ch.data.chapter) || current; // the last chapter that is started and not finished
  }
  const pace = anchors.filter((a) => a > dayAdd(today, -28) && a <= today).length / 4; // parts a week over the last 4 weeks
  const pct = total ? Math.round(100 * done / total) : 0;
  const nextPct = Math.min(100, (Math.floor(pct / 25) + 1) * 25), need = Math.max(1, Math.ceil(total * nextPct / 100) - done);
  // open mistakes (Gotchas) by chapter
  const byChapter = [];
  for (const ch of chapters) {
    const n = Object.keys(VAULT.parseEntries(readOr(path.join(ch.dir, GOTCHAS)))).length;
    if (n) byChapter.push({ chapter: Number(ch.data.chapter) || 0, label: ch.chapterLabel, open: n });
  }
  byChapter.sort((a, b) => b.open - a.open || a.chapter - b.chapter);
  const acc = statsAccuracy(ctx);
  return {
    today, hasData: active.size > 0 || done > 0 || events.length > 0,
    effort: { last35, firstWeekday: weekdayOf(dayAdd(today, -34)), activeDays35: last35.filter((m) => m > 0).length, streak, bestStreak: best, weeks, thisWeek: weeks[7], lastWeek: weeks[6], weekdayAvg, bestWeekday: topDay > 0 ? WEEKDAYS[weekdayAvg.indexOf(topDay)] : null, bestWeekdayMinutes: topDay },
    reviews: { ladder, mastered, onLadder: ladder.reduce((a, b) => a + b, 0), due, late, pass, byStage },
    progress: { total, done, pct, chapters: chs, current, pace: Math.round(pace * 10) / 10, doneThisWeek: anchors.filter((a) => a >= thisWs && a <= today).length,
      etaWeeks: pace > 0 && total > done ? Math.ceil((total - done) / pace) : null, milestone: { pct: nextPct, parts: need, weeks: pace > 0 ? Math.ceil(need / pace) : null } },
    gotchas: { total: byChapter.reduce((a, b) => a + b.open, 0), byChapter: byChapter.slice(0, 5) },
    accuracy: acc,
  };
}
function getProfile(ctx) {
  const raw = ctx.envGet ? ctx.envGet("BOOK_USER_NAME", "Learner") : (process.env.BOOK_USER_NAME || "Learner");
  const name = clean(raw, 40) || "Learner";
  return { name, joined: "January 2026" };
}
function getPlannerState(ctx) {
  return plannerStateObject(ctx, readPlan(), ctx.todayStr());
}
function postPlannerMode(ctx, b) {
  const mode = String(b.mode || "");
  if (mode !== "free" && mode !== "planner") throw fail(400, "bad mode");
  const data = readPlan();
  todayPlan(data, ctx.todayStr()).mode = mode;
  writePlan(data);
  return { ok: true, mode };
}
// Cold reviews: a chapter on "Reviews only" whose parts nobody read gets real Day-1 review rows, a few a day (drip, not dump).
// COLD-REVIEW-DESIGN.md A and E. Returns how many rows it wrote. `data` is the plan object; the caller saves it later (it is also saved here
// before the rows are written, so a crash leaves a flag without a row, which is harmless, never a row without a flag).
function seedColdReviews(data, chapters, today, minutes) {
  const limit = coldSeedLimit(minutes);
  if (!limit) return 0;
  const modes = data.modes && typeof data.modes === "object" && !Array.isArray(data.modes) ? data.modes : {};
  const only = chapters.filter((ch) => modes[chapterKeyOf(ch)] === "reviews_only");
  if (!only.length) return 0;
  if (!data.cold || typeof data.cold !== "object" || Array.isArray(data.cold)) data.cold = {};
  let late = false, dueCold = 0, seededToday = 0;
  for (const ch of chapters) {
    const cm = data.cold[topicKeyOf(ch)] || {};
    for (const v of Object.values(cm)) if (v === today) seededToday++;
    if (modes[chapterKeyOf(ch)] === "skip") continue;
    for (const [key, r] of Object.entries(ch.review)) {
      if (r.due && r.due < today) late = true;
      if (r.due && r.due <= today && cm[key]) dueCold++;
    }
  }
  if (late || dueCold >= COLD_DUE_CAP) return 0; // finish what is late or due first
  const room = limit - seededToday;
  if (room <= 0) return 0;
  const seeds = [];
  for (const ch of only) {
    const statuses = autoStatusesOf(ch);
    for (const p of ch.data.parts || []) {
      if (seeds.length >= room) break;
      if (!((Array.isArray(p.predict) && p.predict.length) || p.bug)) continue; // nothing to ask
      if (ch.review[p.id] !== undefined || partStatus(ch, p).complete) continue;
      if ((statuses[p.id] || "include") === "skip") continue; // hidden for this learner's level
      seeds.push({ ch, p });
    }
  }
  if (!seeds.length) return 0;
  for (const { ch, p } of seeds) {
    const tk = topicKeyOf(ch);
    if (!data.cold[tk]) data.cold[tk] = {};
    data.cold[tk][p.id] = today;
  }
  writePlan(data);
  for (const { ch, p } of seeds) writeReviewRow(ch.dir, { label: `Part ${partNum(p)}: ${clean(p.title, 80)}`, key: p.id, stage: 0, due: today, anchor: today, last: "", chain: "full", band: null });
  return seeds.length;
}

function postPlannerPlan(ctx, b) {
  const today = ctx.todayStr();
  const minutes = clampPlanMinutes(b.minutes);
  const data = readPlan();
  const day = todayPlan(data, today);
  let { chapters } = plannerCatalog(ctx);
  if (seedColdReviews(data, chapters, today, minutes)) chapters = plannerCatalog(ctx).chapters; // the new rows are read back from the notes
  const map = new Map(chapters.map((c) => [c.domain + "/" + c.topic, c]));
  const runsRaw = readStudyLog(ctx);
  const groups = runGroups(runsRaw);
  const own = ownRunList(runsRaw);
  const runs = runsRaw.map((r) => ({ day: r.day, kind: r.kind, completed: Number(r.completed) === 1 }));
  const skipped = new Set(Object.entries(chapterModes()).filter(([, m]) => m === "skip").map(([k]) => k));
  const events = readReviewEvents().filter((e) => !e.cold && (!e.chapter || !skipped.has(e.chapter)));
  const deferred = new Set(Array.isArray(day.deferred) ? day.deferred : []);
  // done items stay in the list for the record; they do not use up the minutes: the rest is built by the D27 policy for the full chosen minutes (owner, 2026-12-12)
  const doneItems = (Array.isArray(day.items) ? day.items : []).filter((it) => itemDone(it, map, today));
  const kept = new Set(doneItems.map((it) => it.id));
  const { reviews, newItems } = planCandidates(chapters, today);
  for (const c of [...reviews, ...newItems]) c.minutes = c.status === "skim" ? Math.min(10, candidateMinutesOf(c, groups, own)) : candidateMinutesOf(c, groups, own);
  // a postponed project or exam takes no minutes today; a postponed project also holds its chapter's exam
  const open = newItems.filter((c) => !deferred.has(c.id) && !(c.kind === "exam" && deferred.has(`project|${c.topic}`)));
  const list = RULES.plannerList({ minutes, reviews, newItems: open, runs, events, today });
  const byId = new Map([...reviews, ...newItems].map((c) => [c.id, c]));
  const fresh = list.items.map((it) => byId.get(it.id)).filter(Boolean).filter((c) => !deferred.has(c.id) && !kept.has(c.id)).map((c) => planItem(c, groups, own));
  // an exam moved to tomorrow 3 times comes first (it never counts as done without a try)
  for (const c of newItems.filter((x) => x.kind === "exam" && !deferred.has(x.id) && !kept.has(x.id) && examSnoozes(data, x.id) >= EXAM_SNOOZE_FIRST)) {
    const at = fresh.findIndex((x) => x.id === c.id);
    fresh.unshift(at === -1 ? planItem(c, groups, own) : fresh.splice(at, 1)[0]);
  }
  const statusCount = {};
  for (const c of newItems) statusCount[c.status || "include"] = (statusCount[c.status || "include"] || 0) + 1;
  day.items = [...doneItems, ...fresh];
  day.minutes = minutes;
  day.stats = { ...list.stats, group: getGroup(), status_counts: statusCount };
  if (!Array.isArray(day.deferred)) day.deferred = [];
  data.lastMinutes = minutes;
  writePlan(data);
  return plannerStateObject(ctx, data, today);
}
function postPlannerContinue(ctx) {
  const today = ctx.todayStr();
  const data = readPlan();
  const day = todayPlan(data, today);
  day.items = [];
  day.deferred = [];
  writePlan(data);
  return plannerStateObject(ctx, data, today);
}
function postPlannerItem(ctx, b) {
  const today = ctx.todayStr();
  const data = readPlan();
  const day = data.days[today];
  if (!day || !Array.isArray(day.items)) throw fail(400, "no plan");
  const id = String(b.id || "");
  const action = String(b.action || "");
  const at = day.items.findIndex((it) => it.id === id);
  if (at === -1) throw fail(400, "unknown item");
  if (action === "done") day.items[at].done = true;
  else if (action === "defer") {
    // only a project or an exam can wait; reviews and lesson parts are done in order (owner, 2026-12-22)
    const { kind, topic } = day.items[at];
    if (kind !== "project" && kind !== "exam") throw fail(400, "only a project or an exam can be moved");
    day.items.splice(at, 1);
    if (kind === "project") day.items = day.items.filter((it) => !(it.kind === "exam" && it.topic === topic && !it.done));
    if (!Array.isArray(day.deferred)) day.deferred = [];
    if (!day.deferred.includes(id)) day.deferred.push(id);
  } else throw fail(400, "bad action");
  writePlan(data);
  return plannerStateObject(ctx, data, today);
}
function postPlannerRun(ctx, b) {
  const kind = String(b.kind || "");
  if (!RUN_KINDS.includes(kind)) throw fail(400, "bad kind");
  const partId = String(b.partId || "");
  if (!RUN_ID_RE.test(partId)) throw fail(400, "bad partId");
  const stage = kind === "review" ? Math.round(Number(b.stage)) : null;
  if (kind === "review" && !(stage >= 0 && stage <= 4)) throw fail(400, "bad stage");
  const mode = String(b.mode || "");
  if (mode !== "free" && mode !== "planner") throw fail(400, "bad mode");
  const startedAt = String(b.startedAt || "");
  const endedAt = String(b.endedAt || "");
  if (!startedAt || !endedAt || startedAt.length > 40 || endedAt.length > 40 || !Number.isFinite(Date.parse(startedAt)) || !Number.isFinite(Date.parse(endedAt))) throw fail(400, "bad times");
  const row = {
    run_id: crypto.randomUUID(), user_id: "u_owner", day: ctx.todayStr(), kind, part_id: partId,
    review_stage: stage, mode, started_at: startedAt, ended_at: endedAt,
    active_seconds: capSeconds(b.activeSeconds), completed: b.completed === true || b.completed === 1 ? 1 : 0,
    ...(b.planStatus === "retake" ? { plan_status: "retake" } : {}),
  };
  fs.mkdirSync(ctx.DATA_DIR, { recursive: true });
  fs.appendFileSync(studyLogPath(ctx), VAULT.studyLogLine(row));
  return { ok: true };
}
const ASSET_TYPE = { ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8" };
function serveAsset(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname.slice("/learn-assets/".length)); } catch { rel = ""; }
  if (!rel || rel.includes("\0") || rel.split("/").includes("..")) return send(res, 404, { error: "not found" });
  const assetDir = path.join(HERE, "..", "dist");
  const file = path.resolve(assetDir, rel);
  let real;
  try { real = fs.realpathSync(file); } catch { return send(res, 404, { error: "not found" }); }
  let rootReal;
  try { rootReal = fs.realpathSync(assetDir); } catch { return send(res, 404, { error: "not found" }); }
  if (!inside(rootReal, real)) return send(res, 404, { error: "not found" });
  let st;
  try { st = fs.statSync(real); } catch { return send(res, 404, { error: "not found" }); }
  if (!st.isFile()) return send(res, 404, { error: "not found" });
  const etag = '"' + st.size.toString(16) + "-" + Math.floor(st.mtimeMs).toString(16) + '"';
  const inm = req.headers["if-none-match"];
  if (inm && String(inm).split(/\s*,\s*/).includes(etag)) { res.writeHead(304, { ETag: etag, "Cache-Control": "no-cache" }); res.end(); return; }
  res.writeHead(200, { "Content-Type": ASSET_TYPE[path.extname(real)] || "application/octet-stream", "Cache-Control": "no-cache", ETag: etag, "X-Content-Type-Options": "nosniff" });
  fs.createReadStream(real).pipe(res);
}
function serveHome(res) {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(readOr(HOME, "<p>learn-home.html is missing</p>"));
}

function serveLesson(ctx, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname.slice("/learn/".length)); } catch { rel = ""; }
  if (!rel || rel.includes("\0") || rel.split("/").includes("..") || !rel.endsWith(".html")) return send(res, 404, { error: "not found" });
  const file = path.resolve(ctx.DATA_DIR, rel);
  let real;
  try { real = fs.realpathSync(file); } catch { return send(res, 404, { error: "not found" }); }
  const ok = ctx.TOPIC_ROOTS.some((root) => {
    try { return inside(fs.realpathSync(root), real); } catch { return false; }
  });
  if (!ok) return send(res, 404, { error: "not found" });
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  // one small "back to all lessons" link on every lesson page (all chapter templates, one place)
  const BACK = ""; // the top bar and the rail already lead back
  const html = fs.readFileSync(real, "utf8");
  const ICON = '<link rel="icon" type="image/png" href="/learn/crab-32.png"><link rel="apple-touch-icon" href="/learn/crab-180.png">';
  const page = html.includes("</head>") && !/rel=["']icon["']/.test(html) ? html.replace("</head>", () => ICON + "</head>") : html;
  res.end(page.includes("</body>") ? page.replace(/<\/body>(?![\s\S]*<\/body>)/, () => BACK + "</body>") : page + BACK);
}

// --- developer mode + feedback boxes: <STATE_DIR>/learn-dev.json (never inside the learner's notes) ----------
const HERE = path.dirname(fileURLToPath(import.meta.url));
let DEV_FILE = path.join(HERE, "state", "learn-dev.json"); // handleLearn() moves it to ctx.STATE_DIR when the host sets one
const FB_KEY_RE = /^[\w.:/ -]{1,160}$/;
function readDev() {
  try {
    const d = JSON.parse(fs.readFileSync(DEV_FILE, "utf8"));
    return { devMode: d.devMode === true, feedback: d.feedback && typeof d.feedback === "object" ? d.feedback : {} };
  } catch { return { devMode: false, feedback: {} }; }
}
function postDev(b) {
  const d = readDev();
  if (typeof b.devMode === "boolean") d.devMode = b.devMode;
  if (b.key !== undefined) {
    const key = String(b.key);
    if (!FB_KEY_RE.test(key) || key === "__proto__") throw fail(400, "bad key");
    const text = String(b.text == null ? "" : b.text).replace(/\r/g, "").trim().slice(0, 5000);
    if (text) d.feedback[key] = { text, at: new Date().toISOString() };
    else delete d.feedback[key];
  }
  fs.mkdirSync(path.dirname(DEV_FILE), { recursive: true });
  const tmp = DEV_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(d, null, 1));
  fs.renameSync(tmp, DEV_FILE);
  return d;
}
function serveBinary(res, name, type) {
  let buf; try { buf = fs.readFileSync(path.join(HERE, name)); } catch { return send(res, 404, { error: "not found" }); }
  res.writeHead(200, { "Content-Type": type, "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" });
  res.end(buf);
}
function serveStatic(res, name, type) {
  res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(readOr(path.join(HERE, name), ""));
}

export function handleLearn(req, res, ctx) {
  startAutoBackup(ctx);
  if (ctx.STATE_DIR) {
    DEV_FILE = path.join(ctx.STATE_DIR, "learn-dev.json");
    PLANNER_FILE = path.join(ctx.STATE_DIR, PLANNER);
  }
  const url = new URL(req.url, "http://localhost");
  const p = url.pathname;
  if (req.method === "GET" && p === "/learn/settings") { serveStatic(res, "learn-settings.html", "text/html; charset=utf-8"); return true; }
  if (req.method === "GET" && p === "/learn/dev.js") { serveStatic(res, "learn-dev.js", "text/javascript; charset=utf-8"); return true; }
  if (req.method === "GET" && p === "/learn/app.css") { serveStatic(res, "app.css", "text/css; charset=utf-8"); return true; }
  if (req.method === "GET" && p === "/learn/app.js") { serveStatic(res, "app.js", "text/javascript; charset=utf-8"); return true; }
  if (req.method === "GET" && p === "/") { serveStatic(res, "today.html", "text/html; charset=utf-8"); return true; }
  if (req.method === "GET" && p === "/donate") { serveStatic(res, "donate.html", "text/html; charset=utf-8"); return true; }
  if (req.method === "GET" && p === "/stats") { serveStatic(res, "stats.html", "text/html; charset=utf-8"); return true; }
  if (req.method === "GET" && p === "/practice") { serveStatic(res, "practice-home.html", "text/html; charset=utf-8"); return true; }
  if (req.method === "GET" && (p === "/dashboard" || p === "/planner" || p.startsWith("/book/"))) { res.writeHead(302, { Location: p === "/planner" ? "/" : "/learn" }); res.end(); return true; }
  if (req.method === "GET" && /^\/learn\/crab-(32|128|180)\.png$/.test(p)) { serveBinary(res, p.slice("/learn/".length), "image/png"); return true; }
  if (req.method === "GET" && /^\/fonts\/[a-z0-9-]+\.woff2$/.test(p)) { serveBinary(res, path.join("..", "page", p.slice(1)), "font/woff2"); return true; }
  if (req.method === "GET" && p === "/api/learn/dev") { send(res, 200, readDev()); return true; }
  if (req.method === "POST" && p === "/api/learn/dev") {
    if (!postAllowed(req, ctx.PORT)) { send(res, 403, { error: "forbidden" }); return true; }
    Promise.resolve().then(async () => postDev(await readJson(req))).then(
      (out) => send(res, 200, out),
      (e) => send(res, e.status || 500, { error: e.status ? e.message : "server error" }),
    );
    return true;
  }
  if (req.method === "GET" && (p === "/learn" || p === "/learn/")) { serveHome(res); return true; }
  if (req.method === "GET" && p.startsWith("/learn-assets/")) { serveAsset(req, res, p); return true; }
  if (req.method === "GET" && p.startsWith("/learn/")) { serveLesson(ctx, res, p); return true; }
  if (!p.startsWith("/api/learn/")) return false;
  const guard = (fn) => {
    Promise.resolve().then(fn).then(
      (out) => send(res, 200, out),
      (e) => send(res, e.status || 500, { error: e.status ? e.message : "server error" }),
    );
    return true;
  };
  if (req.method === "GET" && p === "/api/learn/image") { serveImage(ctx, res, url); return true; }
  if (req.method === "GET" && p === "/api/learn/state") return guard(() => getState(ctx, url));
  if (req.method === "GET" && p === "/api/learn/overview") return guard(() => getOverview(ctx));
  if (req.method === "GET" && p === "/api/learn/practice") return guard(() => getPractice(ctx));
  if (req.method === "GET" && p === "/api/learn/stats") return guard(() => getStats(ctx));
  if (req.method === "GET" && p === "/api/learn/agents") return guard(() => listAgents(ctx));
  if (req.method === "GET" && p === "/api/learn/backup-status") return guard(() => BACKUP.backupStatus(ctx.BACKUP_DIR || ""));
  if (req.method === "POST" && (p === "/api/learn/backup-now" || p === "/api/learn/page-state")) {
    if (!postAllowed(req, ctx.PORT)) { send(res, 403, { error: "forbidden" }); return true; }
    return guard(async () => {
      const b = await readJson(req, 1.2 * 1024 * 1024);
      if (p === "/api/learn/page-state") return BACKUP.savePageState(backupHelpers(ctx), b.key, b.state);
      if (!ctx.BACKUP_DIR) throw fail(400, "automatic backup is not set up for this book");
      return BACKUP.writeAutoBackup(ctx, backupHelpers(ctx), ctx.BACKUP_DIR, ctx.todayStr(), { force: true });
    });
  }
  if (req.method === "GET" && p === "/api/learn/backup") {
    if (!loopbackHost(req, ctx.PORT)) { send(res, 403, { error: "forbidden" }); return true; }
    return guard(() => BACKUP.buildBackup(ctx, backupHelpers(ctx)));
  }
  if (req.method === "POST" && p === "/api/learn/restore") {
    if (!postAllowed(req, ctx.PORT)) { send(res, 403, { error: "forbidden" }); return true; }
    return guard(async () => {
      const b = await readJson(req, BACKUP.MAX_RESTORE_BODY);
      return BACKUP.restoreBackup(ctx, backupHelpers(ctx), b.backup, { mode: b.mode, dryRun: b.dryRun === true });
    });
  }
  if (p === "/api/learn/version" && (req.method === "GET" || req.method === "POST")) {
    const opts = { bookDir: path.join(HERE, ".."), stateDir: stateDir(ctx), allowed: ctx.UPDATE_CHECK === true };
    if (req.method === "GET") return guard(() => versionStatus(opts));
    if (!postAllowed(req, ctx.PORT)) { send(res, 403, { error: "forbidden" }); return true; }
    return guard(async () => versionAction(opts, await readJson(req)));
  }
  if (req.method === "GET" && p === "/api/learn/ai-settings") return guard(() => AI.publicView(stateDir(ctx)));
  if (req.method === "POST" && (p === "/api/learn/ai-settings" || p === "/api/learn/ai-test")) {
    if (!postAllowed(req, ctx.PORT)) { send(res, 403, { error: "forbidden" }); return true; }
    return guard(async () => {
      const b = await readJson(req);
      if (p === "/api/learn/ai-test") {
        if (!AI.hasAgent(stateDir(ctx), String(b.id || ""))) throw fail(400, "save it first");
        return AI.testProvider(stateDir(ctx), String(b.id));
      }
      return AI.saveProvider(stateDir(ctx), b);
    });
  }
  if (req.method === "GET" && p === "/api/learn/profile") return guard(() => getProfile(ctx));
  if (req.method === "GET" && p === "/api/learn/group") return guard(() => ({ group: getGroup() }));
  if (req.method === "POST" && p === "/api/learn/group") {
    if (!postAllowed(req, ctx.PORT)) { send(res, 403, { error: "forbidden" }); return true; }
    return guard(async () => postGroup(ctx, await readJson(req)));
  }
  if (req.method === "GET" && p === "/api/learn/planner/state") return guard(() => getPlannerState(ctx));
  if (req.method === "GET" && p === "/api/learn/planner/settings") return guard(() => plannerSettings(ctx));
  if (req.method === "POST" && p.startsWith("/api/learn/planner/")) {
    if (!postAllowed(req, ctx.PORT)) { send(res, 403, { error: "forbidden" }); return true; }
    return guard(async () => {
      const b = await readJson(req);
      if (p === "/api/learn/planner/mode") return postPlannerMode(ctx, b);
      if (p === "/api/learn/planner/chapter-modes") return postChapterModes(ctx, b);
      if (p === "/api/learn/planner/plan") return postPlannerPlan(ctx, b);
      if (p === "/api/learn/planner/item") return postPlannerItem(ctx, b);
      if (p === "/api/learn/planner/continue") return postPlannerContinue(ctx);
      if (p === "/api/learn/planner/run") return postPlannerRun(ctx, b);
      throw fail(404, "not found");
    });
  }
  if (req.method === "POST" && ["/api/learn/note", "/api/learn/image", "/api/learn/progress", "/api/learn/review", "/api/learn/run", "/api/learn/grade", "/api/learn/explain"].includes(p)) {
    if (!postAllowed(req, ctx.PORT)) { send(res, 403, { error: "forbidden" }); return true; }
    return guard(async () => {
      const b = await readJson(req, p === "/api/learn/image" ? Math.ceil(MAX_IMG * 1.4) : MAX_BODY);
      if (p === "/api/learn/note") return postNote(ctx, b);
      if (p === "/api/learn/image") return postImage(ctx, b);
      if (p === "/api/learn/progress") return postProgress(ctx, b);
      if (p === "/api/learn/review") return postReview(ctx, b);
      if (p === "/api/learn/grade") return gradeAnswer(ctx, b);
      if (p === "/api/learn/explain") return explainMistake(ctx, b);
      return runRust(b);
    });
  }
  send(res, 404, { error: "not found" });
  return true;
}
