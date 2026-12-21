// E4 planner time: how long an item probably takes. Pure functions only: no clock, no files, no network, no model.
// The formula table below is the FIRST GUESS (features/E4-planner.md section 6.3). Replace the numbers here, nowhere else.
// A "run" is one real visit to a part or a review: active_seconds = busy seconds (idle and hidden time removed), completed = 1.
// All exported numbers are minutes unless the name says seconds.

// Owner decision (section 2 rule 13): an unfinished project or exam offers "Move to tomorrow" / "Not today" (2026-12-22). One place, easy to remove.
export const ALLOW_DEFER = true;

// The first-guess table (section 6.3 step 1).
export const REVIEW_MINUTES = [4, 7, 15, 7, 10]; // stage 0..4 = Day 1, 3, 7, 14, 30
// Cold review (a chapter on "Reviews only" that the learner never read): bigger reviews, built by pickColdCards in engine/rules.js.
// The numbers below are the typical sums of those cards on real chapters (first guess; the run log should correct them).
// ideas/bigbook/COLD-REVIEW-DESIGN.md sections A, C, D, E.
export const COLD_REVIEW_MINUTES = [17, 10, 20, 20, 22]; // stage 0..4
export const COLD_REVIEW_MINUTES_PRACTICAL = [17, 22, 25, 25, 27]; // a practical chapter adds one medium/hard exercise from Day 3
export const COLD_SEED_MIN_MINUTES = 30; // no new cold review on a day planned under 30 minutes
export const COLD_SEED_MAX = 4; // at most 4 new cold parts a day
export const COLD_SEED_PER_MINUTES = 45; // one new cold part per 45 planned minutes
export const COLD_DUE_CAP = 6; // seed nothing when this many cold reviews are already due
export const EXAM_MINUTES = 45;
export const PROJECT_MINUTES = 60;
export const PART_BASE = 6;
export const PART_PER_CARD = 2;
export const PART_MIN = 15;
export const PART_MAX = 45;

// Rules around real runs (section 6.3 steps 2-3).
export const MAX_RUN_SECONDS = 90 * 60; // one run is capped at 90 minutes
export const GROUP_TRIM_FROM = 10; // drop the fastest and slowest 10% only from n >= 10
export const BLEND_K = 10; // w = n / (n + 10)
export const PERSONAL_MIN_RUNS = 5;
export const PERSONAL_WINDOW = 10;
export const FACTOR_MIN = 0.6;
export const FACTOR_MAX = 1.8;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const finite = (v) => Number.isFinite(Number(v));

// One completed run never counts as more than 90 minutes.
export function capSeconds(value) {
  const n = Number(value);
  if (!finite(n) || n <= 0) return 0;
  return Math.min(Math.round(n), MAX_RUN_SECONDS);
}

export function median(values) {
  const a = values.filter(finite).map(Number).sort((x, y) => x - y);
  if (!a.length) return 0;
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

// Sorted median after dropping the slowest and fastest 10% of the runs (only when n >= 10).
export function trimmedMedian(values) {
  const a = values.filter(finite).map(Number).sort((x, y) => x - y);
  if (!a.length) return 0;
  const drop = a.length >= GROUP_TRIM_FROM ? Math.floor(a.length * 0.1) : 0;
  return median(drop ? a.slice(drop, a.length - drop) : a);
}

// The group time of one item: median of its completed runs, in seconds, each run capped.
export function groupMedianSeconds(runs) {
  return trimmedMedian((Array.isArray(runs) ? runs : []).map(capSeconds));
}

// First guess from the table. `item` = {kind, stage, cards, share}. `share` (0..1) is for a half-finished part.
export function formulaMinutes(item) {
  const it = item || {};
  if (it.kind === "review") {
    const stage = Math.round(Number(it.stage));
    return REVIEW_MINUTES[stage] ?? 0;
  }
  if (it.kind === "part") {
    const cards = Math.max(0, Number(it.cards) || 0);
    const base = clamp(PART_BASE + PART_PER_CARD * cards, PART_MIN, PART_MAX);
    const raw = Number(it.share);
    return base * (finite(raw) && raw >= 0 ? Math.min(1, raw) : 1);
  }
  if (it.kind === "exam") return EXAM_MINUTES;
  if (it.kind === "project") return PROJECT_MINUTES;
  return 0;
}

// How many cold parts may start today (0 = none). Drip, not dump: minutes / 45, between 1 and 4, nothing under 30 minutes.
export function coldSeedLimit(minutes) {
  const m = Number(minutes);
  if (!finite(m) || m < COLD_SEED_MIN_MINUTES) return 0;
  return clamp(Math.floor(m / COLD_SEED_PER_MINUTES), 1, COLD_SEED_MAX);
}

// The planner time of one cold review at `stage` (0..4).
export function coldReviewMinutes(stage, practical = false) {
  const table = practical ? COLD_REVIEW_MINUTES_PRACTICAL : COLD_REVIEW_MINUTES;
  return table[Math.round(Number(stage))] ?? 0;
}

// Formula blended with the group median: base = w * g + (1 - w) * formula, w = n / (n + 10).
// `groupSeconds` = completed runs of THIS item (seconds). No runs -> the formula alone.
export function baseMinutes(item, groupSeconds = []) {
  const formula = formulaMinutes(item);
  const runs = (Array.isArray(groupSeconds) ? groupSeconds : []).map(capSeconds).filter((n) => n > 0);
  if (!runs.length) return formula;
  const g = trimmedMedian(runs) / 60;
  const w = runs.length / (runs.length + BLEND_K);
  return w * g + (1 - w) * formula;
}

// The learner's own speed. `runs` = their completed runs, NEWEST FIRST. Needs at least 5 runs.
// factor = median(active_seconds / group seconds of that item) over the last 10 runs, kept in 0.6 .. 1.8.
export function personalFactor(runs, groupSecondsFor) {
  const list = (Array.isArray(runs) ? runs : []).slice(0, PERSONAL_WINDOW);
  if (list.length < PERSONAL_MIN_RUNS) return 1;
  const ratios = [];
  for (const run of list) {
    const group = groupSecondsFor ? Number(groupSecondsFor(run)) : 0;
    if (!(group > 0)) continue;
    const own = capSeconds(run && run.activeSeconds);
    if (own > 0) ratios.push(own / capSeconds(group));
  }
  if (ratios.length < PERSONAL_MIN_RUNS) return 1;
  return clamp(median(ratios), FACTOR_MIN, FACTOR_MAX);
}

// What the planner shows: base * personal factor, rounded the way section 4 says (1 minute under 10, 5 minutes above).
export function suggestedMinutes(item, opts = {}) {
  const groupSeconds = Array.isArray(opts.groupSeconds) ? opts.groupSeconds : [];
  const base = baseMinutes(item, groupSeconds);
  const factor = opts.groupSecondsFor ? personalFactor(opts.ownRuns || [], opts.groupSecondsFor) : 1;
  return roundMinutes(base * factor);
}

export function roundMinutes(value) {
  const n = Number(value);
  if (!finite(n)) return 1;
  return Math.max(1, n < 10 ? Math.round(n) : Math.round(n / 5) * 5);
}
