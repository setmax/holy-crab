#!/usr/bin/env node
// Check of GET /api/learn/stats (the numbers on Today and the Stats page) on a THROWAWAY notes folder: node tools/stats-check.js
// First an empty book (every number 0, no crash), then a seeded one (study log, review rows, review events, Gotchas, first-try scores).
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const PORT = 3096, B = `http://127.0.0.1:${PORT}`;
const H = { 'Content-Type': 'application/json', Origin: B };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}`); if (!ok) failed++; };
const post = async (p, body) => (await fetch(B + p, { method: 'POST', headers: H, body: JSON.stringify(body) })).json();
const stats = async () => (await fetch(B + '/api/learn/stats')).json();
const ymd = (d) => d.toLocaleDateString('sv-SE');
const today = new Date();
const ago = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return ymd(d); };
const weekdayOf = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return (d.getDay() + 6) % 7; };

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stats-check-'));
  const state = path.join(tmp, 'state');
  fs.mkdirSync(state, { recursive: true });
  const topic = 'Ownership & Borrowing', dir = path.join(tmp, 'Concepts', 'Rust', topic);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'In my words.md'), '# t\n');
  fs.copyFileSync(path.join(__dirname, '..', 'ch04-playground', 'rust_chapter04_ownership.html'), path.join(dir, 'rust_chapter04_ownership.html'));
  const proc = spawn('node', [path.join(__dirname, '..', 'runner', 'serve.js')], { env: { ...process.env, BOOK_DATA: tmp, BOOK_STATE: state, PORT: String(PORT), TOPIC_ROOTS: 'Concepts' }, stdio: 'ignore' });
  try {
    for (let i = 0; i < 30; i++) { try { await fetch(B + '/learn'); break; } catch { await sleep(200); } }
    // ---- an empty book ----
    let s = await stats();
    check('empty book: the route answers with all the groups', !!(s.effort && s.reviews && s.progress && s.gotchas) && s.hasData === false);
    check('empty book: zeros, no streak, no pass rate, no pace', s.effort.activeDays35 === 0 && s.effort.streak === 0 && s.effort.thisWeek === 0 && s.reviews.pass.rate === null && s.progress.etaWeeks === null && s.accuracy === null && s.gotchas.total === 0);
    check('empty book: 35 day cells and 8 week bars', s.effort.last35.length === 35 && s.effort.weeks.length === 8 && s.effort.weekdayAvg.length === 7);
    check('the chapter shows up in the map with its parts', s.progress.chapters.length === 1 && s.progress.total >= 11 && s.progress.done === 0, JSON.stringify(s.progress.chapters));

    // ---- a seeded book ----
    const offsets = [0, 1, 2, 4, 5, 9, 10, 11, 12, 13, 20]; // streak 3 now, best streak 5, 11 active days; 30 minutes each
    const log = offsets.map((n) => JSON.stringify({ run_id: 'r' + n, user_id: 'u', day: ago(n), kind: 'review', part_id: 'ch4:p1', review_stage: 0, mode: 'planner', started_at: '', ended_at: '', active_seconds: 1800, completed: 1 })).join('\n') + '\n';
    fs.writeFileSync(path.join(tmp, 'Playground Study Log.jsonl'), log);
    const row = (key, stage, anchorAgo, due) => post('/api/learn/review', { topic: 'Rust/' + topic, key, label: 'Part ' + key.slice(1), stage, due, anchor: ago(anchorAgo), last: ago(1), chain: 'full', chapter: 'rust:ch4', stage_before: Math.max(0, stage - 1), right: 3, total: 3 });
    await row('p1', 1, 3, ago(0));        // due today
    await row('p2', 2, 10, ago(2));       // 2 days late
    await row('p3', 0, 20, ago(-5));      // on the ladder, not due
    await row('p4', 5, 40, '');           // mastered, finished 40 days ago (not in the pace)
    for (const k of ['g-p1-q1', 'g-p1-q2', 'g-p2-q1']) await post('/api/learn/note', { topic: 'Rust/' + topic, section: '4.1', key: k, context: 'Mistake · Part 1', text: 'x', gotcha: true });
    // events written directly so the days can be in the past
    const ev = [{ day: ago(2), chapter: 'rust:ch4', part: 'p1', stage: 0, passed: true }, { day: ago(3), chapter: 'rust:ch4', part: 'p2', stage: 0, passed: false }, { day: ago(4), chapter: 'rust:ch4', part: 'p3', stage: 1, passed: true },
      { day: ago(5), chapter: 'rust:ch4', part: 'p1', stage: 0, passed: false, cold: true }, { day: ago(45), chapter: 'rust:ch4', part: 'p1', stage: 0, passed: false }];
    fs.writeFileSync(path.join(state, 'review-events.jsonl'), ev.map((e) => JSON.stringify(e)).join('\n') + '\n');
    fs.writeFileSync(path.join(state, 'page-state.json'), JSON.stringify({ 'course-ch4-v1': JSON.stringify({ sc: { first: { 'p1:bug': 1, 'p1:ex:0': 0, 'p2:bug': 0, 'p2:ex:0': 1 }, now: { 'p1:ex:0': 1 } } }) }));
    s = await stats();
    const e = s.effort, r = s.reviews, p = s.progress;
    check('hasData is true', s.hasData === true);
    check('active days: 11 of the last 35', e.activeDays35 === 11, String(e.activeDays35));
    check('streak is 3 and the best streak is 5', e.streak === 3 && e.bestStreak === 5, `${e.streak}/${e.bestStreak}`);
    const inThisWeek = offsets.filter((n) => n <= weekdayOf(0)).length * 30; // offsets 0..weekday are in this Monday-start week
    check('minutes this week match the log', e.thisWeek === inThisWeek, `${e.thisWeek} vs ${inThisWeek}`);
    check('the 8 weeks add up to the whole log (330 min)', e.weeks.reduce((a, b) => a + b, 0) === 330, JSON.stringify(e.weeks));
    check('cells: today is the last cell with 30 min', e.last35[34] === 30 && e.last35[33] === 30 && e.last35[32] === 30 && e.last35[31] === 0, JSON.stringify(e.last35.slice(-6)));
    check('first weekday of the 35 cells is right', e.firstWeekday === weekdayOf(34));
    check('ladder: 1 on Day 1, 1 on Day 3... (stages 0,1,2) and 1 mastered', r.ladder[0] === 1 && r.ladder[1] === 1 && r.ladder[2] === 1 && r.mastered === 1 && r.onLadder === 3, JSON.stringify(r.ladder));
    check('due today 2, late 1', r.due === 2 && r.late === 1, `${r.due}/${r.late}`);
    check('pass rate: 2 of 3 in the last 30 days (cold and old events left out)', r.pass.n === 3 && r.pass.rate === 67, JSON.stringify(r.pass));
    check('pass rate by review day (all time, no cold): Day 1 is 1 of 3 (33), Day 3 is 1 of 1 (100)', r.byStage[0].rate === 33 && r.byStage[1].rate === 100 && r.byStage[2].rate === null, JSON.stringify(r.byStage.slice(0, 3)));
    check('parts done 4 and the percent follows', p.done === 4 && p.pct === Math.round(100 * 4 / p.total), `${p.done}/${p.total} ${p.pct}%`);
    check('pace: 3 parts in the last 28 days = 0.8 a week, and an ETA', p.pace === 0.8 && p.etaWeeks === Math.ceil((p.total - 4) / 0.75) && p.milestone.pct === 50, JSON.stringify([p.pace, p.etaWeeks, p.milestone]));
    check('open Gotchas: 3, chapter 4 on top', s.gotchas.total === 3 && s.gotchas.byChapter[0].chapter === 4 && s.gotchas.byChapter[0].open === 3, JSON.stringify(s.gotchas));
    check('first try 50, now 75', !!s.accuracy && s.accuracy.n === 4 && s.accuracy.first === 50 && s.accuracy.now === 75, JSON.stringify(s.accuracy));
    // a broken log line must not break the page
    fs.appendFileSync(path.join(tmp, 'Playground Study Log.jsonl'), 'not json\n');
    const again = await stats();
    check('a broken line in the log is skipped', again.effort.activeDays35 === 11);
  } catch (e) { console.log('FAIL (error)', e.stack || e.message); failed++; }
  finally { proc.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(failed ? `${failed} check(s) FAILED` : 'all checks passed');
  process.exit(failed ? 1 : 0);
})();
