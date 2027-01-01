// Shared helper: compile cards that use the `trpl` crate with plain rustc (no network, no npm).
//   const trpl = require('../engine/trpl');
//   trpl.ensure();                       // builds engine/trpl-lite once per rustc version (cargo --offline); no-op when built
//   spawnSync('rustc', [...RUSTC_ARGS, ...trpl.flags(), '-o', bin, 'main.rs'])   // for a card with `crate: 'trpl'`
// Edition: put '--edition','2024' in the chapter's RUSTC_ARGS (the book's async listings use 2024); flags() adds no edition.
// trpl-lite = the book's trpl without reqwest/scraper: no trpl::get, no Html. Cards that need them are `unchecked: true`.
// Needs: rustc 1.85+ (edition 2024) and tokio, tokio-stream, futures in ~/.cargo/registry (offline).
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
// The rlib only works with the rustc that built it. So it lives in a folder named after the active rustc
// (target-<commit hash>), and a different rustc (RUSTUP_TOOLCHAIN, a new default) just builds its own copy.
const DIR = path.join(__dirname, 'trpl-lite');
function rustcId() {
  const r = spawnSync('rustc', ['-vV'], { encoding: 'utf8' });
  const m = /commit-hash: (\w+)/.exec(r.stdout || '');
  return (m ? m[1] : 'unknown').slice(0, 10);
}
const TARGET = path.join(DIR, 'target-' + rustcId());
const RLIB = path.join(TARGET, 'debug', 'libtrpl.rlib');
const DEPS = path.join(TARGET, 'debug', 'deps');
function ensure() {
  if (fs.existsSync(RLIB)) return;
  // offline first (the owner's machine has the crates); a fresh machine has none, so try once more with the network
  let r = spawnSync('cargo', ['build', '--offline', '--target-dir', TARGET], { cwd: DIR, encoding: 'utf8' });
  if (r.status !== 0) r = spawnSync('cargo', ['build', '--target-dir', TARGET], { cwd: DIR, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('trpl-lite build failed:\n' + (r.stderr || '').slice(-800));
}
// Every folder rustc must search for trpl's dependencies. Cargo up to 1.99 puts them all in debug/deps;
// Cargo 1.100 puts each one in debug/build/<package>/<hash>/out. Both are listed when they hold a library.
function depDirs(debug) {
  const list = (d) => { try { return fs.readdirSync(d); } catch { return []; } };
  const out = [path.join(debug, 'deps')];
  const build = path.join(debug, 'build');
  for (const pkg of list(build)) for (const hash of list(path.join(build, pkg))) out.push(path.join(build, pkg, hash, 'out'));
  return out.filter((d) => list(d).some((f) => /\.(rlib|rmeta|so|dylib|dll)$/.test(f)));
}
function flags() {
  ensure();
  return ['--extern', `trpl=${RLIB}`, ...depDirs(path.join(TARGET, 'debug')).flatMap((d) => ['-L', `dependency=${d}`])];
}
module.exports = { ensure, flags, depDirs, rustcId, RLIB, DEPS };
