// Run the lesson runner on its own (no host app): node runner/serve.js
//   BOOK_DATA   folder with your notes and the built chapter pages (required)
//   BOOK_STATE  optional: folder for learn-dev.json / learn-planner.json (default book/runner/state)
//   PORT        default 3000; always bound to 127.0.0.1
//   BOOK_BACKUPS folder for the automatic daily backup (default <state>/backups; "off" disables it)
//   BOOK_UPDATE_CHECK "off" = never ask GitHub if a new version is out (also a switch in Settings)
//   TOPIC_ROOTS comma list of folders inside BOOK_DATA that hold topics (default: the folders of BOOK_DATA itself)
// "Why was I wrong?" needs a model: add one on http://127.0.0.1:<PORT>/learn/settings (keys stay in <BOOK_STATE>/ai-settings.json).
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { handleLearn } from "./learn.js";

const DATA_DIR = process.env.BOOK_DATA ? path.resolve(process.env.BOOK_DATA) : "";
if (!DATA_DIR || !fs.existsSync(DATA_DIR)) {
  console.error("Set BOOK_DATA to your notes folder (it must exist), e.g. BOOK_DATA=~/notes/Rust node runner/serve.js");
  process.exit(1);
}
const PORT = Number(process.env.PORT) || 3000;
const TOPIC_ROOTS = (process.env.TOPIC_ROOTS || ".").split(",").map((s) => path.join(DATA_DIR, s.trim())).filter(Boolean);
const todayStr = () => new Date().toLocaleDateString("sv-SE");

const ctx = {
  DATA_DIR, TOPIC_ROOTS, PORT, todayStr,
  STATE_DIR: process.env.BOOK_STATE ? path.resolve(process.env.BOOK_STATE) : undefined,
  // automatic backup: one file a day, newest 14 kept. BOOK_BACKUPS=off turns it off; default is a folder next to the runner state.
  BACKUP_DIR: process.env.BOOK_BACKUPS === "off" ? "" : path.resolve(process.env.BOOK_BACKUPS || path.join(process.env.BOOK_STATE || path.join(path.dirname(fileURLToPath(import.meta.url)), "state"), "backups")),
  UPDATE_CHECK: process.env.BOOK_UPDATE_CHECK !== "off",
  envGet: (k, d) => process.env[k] ?? d,
};

http.createServer((req, res) => {
  if (handleLearn(req, res, ctx)) return;
  if (req.method === "GET" && req.url === "/") { res.writeHead(302, { Location: "/learn" }); res.end(); return; }
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("not found");
}).listen(PORT, "127.0.0.1", () => console.log(`runner on http://127.0.0.1:${PORT}/  (notes: ${DATA_DIR})`));
