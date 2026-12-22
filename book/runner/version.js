// The version of the book, and the "a new version is out" check (book/plans/versions-and-updates.md).
// The check reads ONE public file from the book's own repo: book/version.json on the main branch, from raw.githubusercontent.com.
//   When: only when a page of the book asks (never by a timer), at most once in 24 hours; after a failed try, once an hour.
//   What it sends: a plain GET. No version, no id, no progress. GitHub sees an IP address, as for any download.
//   Off: Settings > Version and updates, or BOOK_UPDATE_CHECK=off. Offline or blocked: nothing is shown.
// Its answers are kept in <state>/update-check.json. The update itself is tools/update.js; this file never changes the book.
import fs from "node:fs";
import path from "node:path";

export const REPO = "https://github.com/setmax/holy-crab";
export const repoBase = () => (process.env.BOOK_UPDATE_REPO || REPO).replace(/\/+$/, ""); // the env is for tests
const DAY = 24 * 60 * 60 * 1000, HOUR = 60 * 60 * 1000;
const MAX_BYTES = 64 * 1024;
const VERSION_RE = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;

export function compareVersions(a, b) {
  const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
// Only these fields, with these types and sizes, are taken from a version file (it may come from the network).
export function cleanVersion(o) {
  if (!o || typeof o !== "object" || !VERSION_RE.test(String(o.version))) return null;
  return {
    version: String(o.version),
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(o.date)) ? String(o.date) : "",
    node: Number.isInteger(o.node) ? o.node : 22,
    notes: (Array.isArray(o.notes) ? o.notes : []).filter((n) => typeof n === "string" && n.trim()).slice(0, 8).map((n) => n.trim().slice(0, 300)),
  };
}
export function readVersion(bookDir) {
  try { return cleanVersion(JSON.parse(fs.readFileSync(path.join(bookDir, "version.json"), "utf8"))); } catch { return null; }
}
// Reads at most `max` bytes, so a wrong answer cannot fill the memory.
export async function download(url, { timeoutMs = 8000, max = MAX_BYTES } = {}) {
  const r = await fetch(url, { headers: { "User-Agent": "holy-crab-book" }, redirect: "follow", signal: AbortSignal.timeout(timeoutMs) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const chunks = [];
  let size = 0;
  for await (const c of r.body) { size += c.length; if (size > max) throw new Error("the answer is too big"); chunks.push(c); }
  return Buffer.concat(chunks);
}
export async function fetchLatest(opts) {
  const raw = repoBase().replace(/^https:\/\/github\.com\//, "https://raw.githubusercontent.com/"); // where github.com/<repo>/raw/ leads to
  const v = cleanVersion(JSON.parse((await download(`${raw}/main/book/version.json`, opts)).toString("utf8")));
  if (!v) throw new Error("the version file could not be read");
  return v;
}

// ---- the saved check -------------------------------------------------------------------------------------------------
const fileOf = (stateDir) => path.join(stateDir, "update-check.json");
function readCheck(stateDir) {
  try { const o = JSON.parse(fs.readFileSync(fileOf(stateDir), "utf8")); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch { return {}; }
}
function writeCheck(stateDir, change) {
  const next = { ...readCheck(stateDir), ...change };
  fs.mkdirSync(stateDir, { recursive: true });
  const f = fileOf(stateDir), tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next));
  fs.renameSync(tmp, f);
  return next;
}
let running = null;
function check(stateDir) {
  if (!running) {
    const at = new Date().toISOString();
    running = fetchLatest().then(
      (latest) => { writeCheck(stateDir, { tried: at, checked: at, latest, failed: false }); return true; },
      () => { try { writeCheck(stateDir, { tried: at, failed: true }); } catch { /* read-only folder: try again later */ } return false; },
    ).catch(() => false).finally(() => { running = null; });
  }
  return running;
}
// opts = { bookDir, stateDir, allowed } ; allowed = the host turned the check on (serve.js) and BOOK_UPDATE_CHECK is not off
export function versionStatus({ bookDir, stateDir, allowed }) {
  const mine = readVersion(bookDir);
  const s = readCheck(stateDir);
  const on = Boolean(allowed) && s.enabled !== false;
  const ago = (t) => { const d = Date.now() - Date.parse(t || ""); return Number.isFinite(d) && d >= 0 ? d : Infinity; };
  const due = on && mine && ago(s.checked) > DAY && ago(s.tried) > HOUR;
  if (due) check(stateDir); // answers now with what is known; the page asks once more a little later
  const latest = on ? cleanVersion(s.latest) : null;
  const newer = Boolean(mine && latest && compareVersions(latest.version, mine.version) > 0);
  return {
    version: mine ? mine.version : "", date: mine ? mine.date : "",
    allowed: Boolean(allowed), enabled: on, checking: Boolean(running), checked: s.checked || "", failed: s.failed === true,
    latest, newer, hidden: newer && s.hidden === latest.version, changelog: `${REPO}/blob/main/book/CHANGELOG.md`, command: "node start.js --update",
  };
}
export async function versionAction(opts, b) {
  if (typeof b.enabled === "boolean") writeCheck(opts.stateDir, { enabled: b.enabled });
  if (VERSION_RE.test(String(b.hide))) writeCheck(opts.stateDir, { hidden: String(b.hide) });
  if (b.check === true && opts.allowed && readCheck(opts.stateDir).enabled !== false) await check(opts.stateDir);
  return versionStatus(opts);
}
