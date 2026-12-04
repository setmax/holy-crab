// rustc result cache (P1): a cache hit is a result rustc really produced for that exact input, so "every program
// compiled" still holds. Key = sha256(format, rustc version, edition, trpl-lite hash, mode, code, flags, lib, args).
// Stored under book/.cache/rustc/<key>.json (ignored by git). Never caches a `hang` program (its result is a timeout).
// A full cold run (--no-cache or BB_NO_CACHE=1) must pass nightly and before a release.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const FORMAT = 1;
const DIR = path.join(__dirname, '..', '.cache', 'rustc');
let rustcVersionCache = null;
let trplHashCache = null;
let hits = 0;
let misses = 0;

const enabled = () => !process.env.BB_NO_CACHE && !process.argv.includes('--no-cache');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function rustcVersion() {
  if (rustcVersionCache != null) return rustcVersionCache;
  try { rustcVersionCache = execFileSync('rustc', ['--version'], { encoding: 'utf8' }).trim(); } catch { rustcVersionCache = 'unknown'; }
  return rustcVersionCache;
}

// The prebuilt trpl-lite rlib changes rarely; its path, size and mtime are enough to tell when it was rebuilt.
function trplHash() {
  if (trplHashCache != null) return trplHashCache;
  try {
    const flags = require('./trpl').flags();
    const parts = flags.slice();
    for (const f of flags) {
      if (!/\.(rlib|rmeta)$/.test(f)) continue;
      try { const st = fs.statSync(f); parts.push(f + ':' + st.size + ':' + st.mtimeMs); } catch { parts.push(f + ':missing'); }
    }
    trplHashCache = sha(parts.join('\n'));
  } catch { trplHashCache = 'no-trpl'; }
  return trplHashCache;
}

function key(parts) {
  return sha(JSON.stringify({ v: FORMAT, rustc: rustcVersion(), trpl: trplHash(), ...parts }));
}

function get(k) {
  if (!enabled()) return null;
  try {
    const e = JSON.parse(fs.readFileSync(path.join(DIR, k + '.json'), 'utf8'));
    if (!e || e.v !== FORMAT || !e.res) { misses++; return null; }
    hits++;
    return e.res;
  } catch { misses++; return null; }
}

function set(k, res) {
  if (!enabled()) return;
  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(path.join(DIR, k + '.json'), JSON.stringify({ v: FORMAT, res }));
  } catch { /* a cache that cannot write is just slower */ }
}

module.exports = { enabled, key, get, set, rustcVersion, trplHash, hits: () => hits, misses: () => misses, reset: () => { hits = 0; misses = 0; } };
