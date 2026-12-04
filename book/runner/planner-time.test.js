#!/usr/bin/env node
// Plain-Node unit tests for planner-time.js (E4 acceptance test 10). No npm, no browser, no files written.
//   node book/runner/planner-time.test.js
import {
  capSeconds, trimmedMedian, groupMedianSeconds, formulaMinutes, baseMinutes, personalFactor,
  suggestedMinutes, roundMinutes, MAX_RUN_SECONDS,
} from "./planner-time.js";

let failed = 0;
const eq = (name, got, want) => {
  const ok = Object.is(got, want) || (Number.isFinite(got) && Number.isFinite(want) && Math.abs(got - want) < 1e-9);
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` (got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`}`);
  if (!ok) failed++;
};
// 1. formula only when there are no runs
eq("review Day 1 = 4 min", formulaMinutes({ kind: "review", stage: 0 }), 4);
eq("review Day 7 = 15 min", formulaMinutes({ kind: "review", stage: 2 }), 15);
eq("part = 6 + 2*card, at least 15", formulaMinutes({ kind: "part", cards: 0 }), 15);
eq("part with 10 cards = 26 min", formulaMinutes({ kind: "part", cards: 10 }), 26);
eq("part never above 45 min", formulaMinutes({ kind: "part", cards: 40 }), 45);
eq("half-finished part scales by the share left", formulaMinutes({ kind: "part", cards: 10, share: 0.5 }), 13);
eq("exam = 45 min", formulaMinutes({ kind: "exam" }), 45);
eq("project = 60 min", formulaMinutes({ kind: "project" }), 60);
eq("no runs uses the formula", suggestedMinutes({ kind: "review", stage: 2 }), 15);
eq("no runs uses the formula for a part", suggestedMinutes({ kind: "part", cards: 10 }), 25);

// 2. blend at n = 10 is half (600 s = 10 min; formula 4 min -> 7 min)
eq("blend weight is 1/2 at n=10", baseMinutes({ kind: "review", stage: 0 }, Array(10).fill(600)), 7);

// 3. drop the fastest and slowest 10% when n >= 10
eq("n=10 drops one run on each side", trimmedMedian([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), 5.5);
eq("n=20 drops two runs on each side", trimmedMedian(Array.from({ length: 20 }, (_, i) => i + 1)), 10.5);
eq("n=9 drops nothing", trimmedMedian([1, 2, 3, 4, 5, 6, 7, 8, 9]), 5);
eq("group median uses seconds", groupMedianSeconds([60, 120, 180]), 120);

// 4. personal factor is kept between 0.6 and 1.8
const five = (seconds) => Array.from({ length: 5 }, () => ({ activeSeconds: seconds }));
eq("factor bottom limit", personalFactor(five(100), () => 600), 0.6);
eq("factor top limit", personalFactor(five(3000), () => 600), 1.8);
eq("factor inside the limits", personalFactor(five(420), () => 600), 0.7);

// 5. fewer than 5 own runs gives factor 1
eq("4 own runs -> factor 1", personalFactor(five(100).slice(0, 4), () => 600), 1);
eq("fewer than 5 usable runs -> factor 1", personalFactor(five(100), () => 0), 1);

// 6. one run is capped at 90 minutes
eq("cap 2 hours to 90 minutes", capSeconds(2 * 60 * 60), MAX_RUN_SECONDS);
eq("group median caps a 2-hour run", groupMedianSeconds([2 * 60 * 60]), MAX_RUN_SECONDS);

// 7. display rounding (section 4)
eq("under 10 rounds to 1 minute", roundMinutes(6.6), 7);
eq("exactly 10 rounds to 10", roundMinutes(10), 10);
eq("12 rounds to 10", roundMinutes(12), 10);
eq("13 rounds to 15", roundMinutes(13), 15);

// 8. suggested time uses the personal factor (5 runs at half the group speed -> base 10 * 0.6 = 6)
eq("personal factor slows the plan down", suggestedMinutes({ kind: "review", stage: 0 }, {
  groupSeconds: Array(10).fill(600),
  ownRuns: five(300),
  groupSecondsFor: () => 600,
}), 4); // base 7 min * factor 0.6 = 4.2 -> 4

console.log(failed ? `\n${failed} check(s) FAILED` : "\nall planner-time checks passed");
process.exit(failed ? 1 : 0);
