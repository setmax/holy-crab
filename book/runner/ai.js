// Model access for the book ("Why was I wrong?"): one place, set in the book's own Settings page.
// Providers are plain HTTP APIs, so it works the same on Windows, macOS and Linux:
//   - OpenAI-style  POST <base>/chat/completions   (local LM Studio / Ollama, OpenAI, DeepSeek, OpenRouter, Gemini, Grok, OpenCode Go, custom)
//   - Anthropic     POST <base>/messages           (Claude)
// Keys are saved on this computer only, in <STATE_DIR>/ai-settings.json (never in the notes, never in git, never sent to the page).
import fs from "node:fs";
import path from "node:path";

// `model` here is only a hint for the empty field, except where the repo already used a known-good value.
export const PRESETS = [
  { id: "local", label: "Local model (LM Studio / Ollama)", baseUrl: "http://127.0.0.1:1234/v1", model: "", needsKey: false,
    hint: "LM Studio: http://127.0.0.1:1234/v1. Ollama: http://127.0.0.1:11434/v1. Leave the model empty to use the first one the app lists." },
  { id: "openai", label: "ChatGPT (OpenAI)", baseUrl: "https://api.openai.com/v1", model: "", needsKey: true, hint: "Key from platform.openai.com." },
  { id: "anthropic", label: "Claude (Anthropic)", baseUrl: "https://api.anthropic.com/v1", model: "claude-haiku-5-5", needsKey: true, format: "anthropic", hint: "Key from console.anthropic.com." },
  { id: "gemini", label: "Gemini (Google)", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "", needsKey: true, hint: "Key from Google AI Studio." },
  { id: "deepseek", label: "DeepSeek", baseUrl: "https://api.deepseek.com/v1", model: "", needsKey: true, hint: "Key from platform.deepseek.com." },
  { id: "grok", label: "Grok (xAI)", baseUrl: "https://api.x.ai/v1", model: "", needsKey: true, hint: "Key from console.x.ai." },
  { id: "openrouter", label: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "openrouter/auto", needsKey: true, hint: "One key, many models." },
  { id: "opencode-go", label: "OpenCode Go", baseUrl: "https://opencode.ai/zen/go/v1", model: "", needsKey: true, hint: "Key from your OpenCode Go account." },
  { id: "custom", label: "Other (OpenAI-compatible URL)", baseUrl: "", model: "", needsKey: false, hint: "Any server that has /chat/completions. Key is optional." },
];
const PRESET = Object.fromEntries(PRESETS.map((p) => [p.id, p]));
const ID_RE = /^[a-z][a-z0-9-]{0,30}$/;

function fileOf(stateDir) {
  return path.join(stateDir, "ai-settings.json");
}
export function loadSettings(stateDir) {
  try {
    const o = JSON.parse(fs.readFileSync(fileOf(stateDir), "utf8"));
    return o && typeof o === "object" && o.providers && typeof o.providers === "object" ? o : { providers: {} };
  } catch {
    return { providers: {} };
  }
}
function writeSettings(stateDir, s) {
  fs.mkdirSync(stateDir, { recursive: true });
  const f = fileOf(stateDir);
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(s, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, f);
}
const cleanUrl = (u) => String(u || "").trim().replace(/\/+$/, "");
function validUrl(u) {
  try { const x = new URL(u); return x.protocol === "http:" || x.protocol === "https:"; } catch { return false; }
}
// What the page may see: never the key, only whether one is saved and its last 4 characters.
export function publicView(stateDir) {
  const s = loadSettings(stateDir);
  const providers = {};
  for (const [id, p] of Object.entries(s.providers)) {
    providers[id] = { baseUrl: p.baseUrl || "", model: p.model || "", hasKey: Boolean(p.apiKey), keyTail: p.apiKey ? String(p.apiKey).slice(-4) : "" };
  }
  return { presets: PRESETS, providers };
}
// body: { id, baseUrl?, model?, apiKey? (omit = keep, "" = remove the key), remove? }
export function saveProvider(stateDir, body) {
  const id = String(body.id || "");
  if (!ID_RE.test(id) || !PRESET[id]) throw Object.assign(new Error("unknown provider"), { status: 400 });
  const s = loadSettings(stateDir);
  if (body.remove) {
    delete s.providers[id];
    writeSettings(stateDir, s);
    return publicView(stateDir);
  }
  const cur = s.providers[id] || {};
  const baseUrl = cleanUrl(body.baseUrl != null ? body.baseUrl : cur.baseUrl || PRESET[id].baseUrl);
  if (!validUrl(baseUrl)) throw Object.assign(new Error("the URL must start with http:// or https://"), { status: 400 });
  const apiKey = body.apiKey === undefined ? cur.apiKey || "" : String(body.apiKey).trim();
  if (/[\r\n]/.test(apiKey)) throw Object.assign(new Error("the key has a line break in it"), { status: 400 });
  s.providers[id] = { baseUrl, model: String(body.model != null ? body.model : cur.model || "").trim().slice(0, 120), apiKey };
  writeSettings(stateDir, s);
  return publicView(stateDir);
}

export function isReady(id, p) {
  const pre = PRESET[id];
  if (!pre || !p || !p.baseUrl) return false;
  if (pre.needsKey && !p.apiKey) return false;
  return id === "local" || id === "custom" ? true : Boolean(p.model);
}
// The agents the page can pick from: every provider that is saved. `ready` = it can be called now.
export function listAgents(stateDir) {
  const s = loadSettings(stateDir);
  const agents = Object.entries(s.providers).filter(([id]) => PRESET[id]).map(([id, p]) => {
    const ready = isReady(id, p);
    const note = ready ? "" : !p.apiKey && PRESET[id].needsKey ? "No key saved." : !p.model ? "No model name saved." : "Not ready.";
    return { id, label: PRESET[id].label, model: p.model || "", ready, note };
  });
  return { agents };
}
export function modelOf(stateDir, id) {
  const p = loadSettings(stateDir).providers[id];
  return p ? p.model || "" : "";
}
export function hasAgent(stateDir, id) {
  return Boolean(PRESET[id] && loadSettings(stateDir).providers[id]);
}

function scrub(text, key) {
  let t = String(text || "").replace(/\s+/g, " ").slice(0, 200);
  if (key) t = t.split(key).join("***");
  return t;
}
async function post(url, headers, body, timeoutMs, key) {
  let r;
  try {
    r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    const timeout = e && (e.name === "TimeoutError" || e.name === "AbortError");
    return { ok: false, error: timeout ? "the model took too long" : `could not reach ${new URL(url).host} (${scrub(e && e.cause && e.cause.code ? e.cause.code : e && e.message, key)})` };
  }
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not json */ }
  if (!r.ok) {
    const msg = json && (json.error && (json.error.message || json.error)) || text;
    const hint = r.status === 401 || r.status === 403 ? " (check the key)" : r.status === 404 ? " (check the URL and the model name)" : r.status === 429 ? " (rate limit or no credit)" : "";
    return { ok: false, status: r.status, error: `${r.status}${hint}: ${scrub(typeof msg === "string" ? msg : JSON.stringify(msg), key)}` };
  }
  return { ok: true, json };
}
async function firstLocalModel(base, headers) {
  try {
    const r = await fetch(`${base}/models`, { headers, signal: AbortSignal.timeout(3000) });
    const j = r.ok ? await r.json() : null;
    return j && Array.isArray(j.data) && j.data[0] ? String(j.data[0].id) : "";
  } catch { return ""; }
}

// One call: returns { ok, content } or { ok:false, error }. Never throws.
export async function callProvider(stateDir, id, prompt, { timeoutMs, maxTokens = 900 } = {}) {
  const p = loadSettings(stateDir).providers[id];
  if (!PRESET[id] || !p) return { ok: false, error: "that model is not set up in Settings" };
  if (!isReady(id, p)) return { ok: false, error: "that model is not ready: open Settings and finish it" };
  const base = cleanUrl(p.baseUrl);
  const local = id === "local" || id === "custom";
  const to = timeoutMs || (local ? 150000 : 90000);
  if (PRESET[id].format === "anthropic") {
    const r = await post(`${base}/messages`, { "x-api-key": p.apiKey, "anthropic-version": "2023-06-01" },
      { model: p.model, max_tokens: maxTokens, messages: [{ role: "user", content: prompt }] }, to, p.apiKey);
    if (!r.ok) return r;
    const text = Array.isArray(r.json && r.json.content) ? r.json.content.filter((c) => c.type === "text").map((c) => c.text).join("") : "";
    return text.trim() ? { ok: true, content: text } : { ok: false, error: "the model returned nothing" };
  }
  const headers = p.apiKey ? { Authorization: `Bearer ${p.apiKey}` } : {};
  const model = p.model || (local ? await firstLocalModel(base, headers) : "");
  if (!model) return { ok: false, error: "no model name: type one in Settings (the local app did not list any)" };
  const send = (tokenField) => post(`${base}/chat/completions`, headers, { model, messages: [{ role: "user", content: prompt }], [tokenField]: maxTokens }, to, p.apiKey);
  let r = await send("max_tokens");
  // newer OpenAI models only accept max_completion_tokens
  if (!r.ok && r.status === 400 && /max_completion_tokens/i.test(r.error)) r = await send("max_completion_tokens");
  if (!r.ok) return r;
  const c = r.json && r.json.choices && r.json.choices[0] && r.json.choices[0].message && r.json.choices[0].message.content;
  const text = Array.isArray(c) ? c.map((x) => x.text || "").join("") : String(c || "");
  return text.trim() ? { ok: true, content: text } : { ok: false, error: "the model returned nothing" };
}

export async function testProvider(stateDir, id) {
  const t0 = Date.now();
  const r = await callProvider(stateDir, id, "Reply with the single word OK.", { timeoutMs: 60000, maxTokens: 200 });
  return r.ok ? { ok: true, reply: String(r.content).trim().slice(0, 80), ms: Date.now() - t0 } : { ok: false, error: r.error };
}
