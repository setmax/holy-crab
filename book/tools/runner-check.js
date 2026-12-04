#!/usr/bin/env node
// Standalone check of the runner (runner/serve.js) on a THROWAWAY notes folder: node tools/runner-check.js
// Covers: dashboard from chapters.json (no roadmap file), progress summary + complete, notes, gotchas, state, Run,
// path guards, and the E4 planner routes (state, mode, plan, item defer, run log).
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const PORT = 3097, B = `http://127.0.0.1:${PORT}`;
const H = { 'Content-Type': 'application/json', Origin: B };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}`); if (!ok) failed++; };
const post = async (p, body) => (await fetch(B + p, { method: 'POST', headers: H, body: JSON.stringify(body) })).json();
const get = async (p) => (await fetch(B + p)).json();
const today = () => new Date().toLocaleDateString('sv-SE');

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'runner-check-'));
  const state = path.join(tmp, 'state');
  const topic = 'Ownership & Borrowing', dir = path.join(tmp, 'Concepts', 'Rust', topic);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'In my words.md'), '# t\n');
  // a real built page gives the planner its parts (book order and card counts), not a fake one
  const bookPage = path.join(__dirname, '..', 'ch04-playground', 'rust_chapter04_ownership.html');
  fs.copyFileSync(bookPage, path.join(dir, 'rust_chapter04_ownership.html'));
  const proc = spawn('node', [path.join(__dirname, '..', 'runner', 'serve.js')], { env: { ...process.env, BOOK_DATA: tmp, BOOK_STATE: state, PORT: String(PORT), TOPIC_ROOTS: 'Concepts', BOOK_USER_NAME: 'Runner User' }, stdio: 'ignore' });
  try {
    for (let i = 0; i < 30; i++) { try { await fetch(B + '/learn'); break; } catch { await sleep(200); } }
    const item = async () => (await get('/api/learn/overview')).domains[0].sections[0].items.find((x) => /Ch 4\b/.test(x.title));
    let it = await item();
    check('dashboard lists the book chapters without a roadmap file', !!it && it.state === 'ready' && !!it.lesson);
    await post('/api/learn/progress', { topic: 'Rust/' + topic, key: 'p1', label: 'Part 1', done: 3, total: 11, chapter: 4 });
    it = await item();
    check('progress shows on the dashboard (3/11)', it.state === 'progress' && it.progress && it.progress.done === 3 && it.progress.total === 11);
    await post('/api/learn/progress', { topic: 'Rust/' + topic, key: 'p2', label: 'Part 2', done: 11, total: 11, complete: true, chapter: 4 });
    it = await item();
    check('a complete chapter shows as done', it.state === 'done');
    await post('/api/learn/note', { topic: 'Rust/' + topic, section: '1.1', key: 'n1', context: 'c', text: 'my note', gotcha: true });
    const ov0 = await get('/api/learn/overview');
    check('the overview lists the book domains', Array.isArray(ov0.bookIds) && ov0.bookIds.includes('Rust'));
    const st = await get('/api/learn/state?topic=' + encodeURIComponent('Rust/' + topic));
    check('a note is saved and read back, marked as a gotcha', st.notes.n1 && st.notes.n1.text === 'my note' && st.notes.n1.gotcha === true);
    check('checkpoints are read back as done', st.done.p1 === true && st.done.p2 === true);
    await post('/api/learn/note', { topic: 'Rust/' + topic, section: '4.3', key: 'g-p3-q1', context: 'Mistake · Part 3 · Moves', gotcha: true,
      text: '@block\n> [!question] Question\n> What happens to s1?\n\n> [!failure] My answer (me, 2026-12-03)\n> It is still usable\n\n> [!tip] Why it was wrong (Claude)\n> s1 is moved.\n\n> [!example]- Code (click to open)\n> ```rust\n> let s2 = s1;\n> ```' });
    const prac = await get('/api/learn/practice');
    const pg = prac.chapters && prac.chapters.find((c) => c.topic === topic), pq = pg && pg.gotchas.find((g) => g.key === 'g-p3-q1');
    check('Practice lists a wrong answer with its question, your answer and its part', !!pq && pq.question === 'What happens to s1?' && pq.picked === 'It is still usable' && pq.part === 3 && pq.section === '4.3' && /\/learn\//.test(pg.lesson));
    check('Practice shows no code or explanation in the question text', !!pq && !pq.question.includes('s2') && !pq.picked.includes('moved'));
    const run = await post('/api/learn/run', { code: 'fn main(){println!("hi");}' });
    check('Run compiles and runs Rust', run.ok === true && run.stdout === 'hi\n');
    const page = await (await fetch(B + '/learn/Concepts/Rust/' + encodeURIComponent(topic) + '/rust_chapter04_ownership.html')).text();
    check('a lesson page (thin shell) is served', page.includes('/learn-assets/engine.js') && !page.includes('const DATA = '));
    const data = await (await fetch(B + '/learn-assets/data/ch04.data.js')).text();
    check('the chapter data file is served with schema 1', data.startsWith('window.DATA = ') && data.includes('"schema":1'));
    const engine = await fetch(B + '/learn-assets/engine.js');
    check('the shared engine file is served', engine.ok && (await engine.text()).includes('page engine'));
    const loginPage = await (await fetch(B + '/learn')).text();
    check('the /learn page opens straight away (no login)', !loginPage.includes('Owner demo') && loginPage.includes('id="books"'));
    const dash = await (await fetch(B + '/dashboard')).text();
    const bookPage = await (await fetch(B + '/book/Rust')).text();
    const planPage = await (await fetch(B + '/planner')).text();
    const practicePage = await (await fetch(B + '/practice')).text();
    const profilePage = await (await fetch(B + '/profile')).text();
    const leaderPage = await (await fetch(B + '/leaderboard')).text();
    const donatePage = await (await fetch(B + '/donate')).text();
    check('the Learn page and the Today page (/planner goes to it) are served', dash.includes('id="books"') && planPage.includes('id="act-card"') && bookPage.includes('id="books"'));
    check('the Practice page is served', practicePage.includes('Practice that') && practicePage.includes('/api/learn/practice')); check('the Donate page is served with the addresses', donatePage.includes('Support this work') && donatePage.includes('7uviGwmRNQSCWxQokr9co62P8j5Pv5Npixi5fpSAcTpt'));
    check('the profile API uses BOOK_USER_NAME', (await get('/api/learn/profile')).name === 'Runner User');
    check('the app shell css/js are served', (await fetch(B + '/learn/app.css')).status === 200 && (await fetch(B + '/learn/app.js')).status === 200);
    const bad = await fetch(B + '/learn/Concepts/Rust/' + encodeURIComponent(topic) + '/..%2F..%2F..%2Fsecret.html');
    check('path traversal is refused', bad.status === 404);
    const foreign = await fetch(B + '/api/learn/note', { method: 'POST', headers: { ...H, Origin: 'http://evil.example' }, body: '{}' });
    check('a request from another origin is refused', foreign.status === 403);

    // --- E4 planner -------------------------------------------------------------------------------------------------
    let ps = await get('/api/learn/planner/state');
    check('planner starts with no mode and no list', ps.mode === null && Array.isArray(ps.items) && ps.items.length === 0 && ps.minutes > 0);
    ps = await post('/api/learn/planner/mode', { mode: 'planner' });
    check('planner mode is saved', ps.ok === true && ps.mode === 'planner');
    check('a bad planner mode is refused', (await fetch(B + '/api/learn/planner/mode', { method: 'POST', headers: H, body: JSON.stringify({ mode: 'x' }) })).status === 400);
    // one due review (Day 7) so the list starts with it; its part is skipped as a new part
    await post('/api/learn/review', { topic: 'Rust/' + topic, key: 'p1', label: 'Part 1: The stack', stage: 2, due: today(), anchor: today(), last: '' });
    ps = await post('/api/learn/planner/plan', { minutes: 60 });
    check('plan builds a list', Array.isArray(ps.items) && ps.items.length >= 2);
    check('the due review is the first item', ps.items[0] && ps.items[0].kind === 'review' && ps.items[0].url.includes('#review/p1') && ps.items[0].stage === 2);
    check('only the first item is open, the rest are locked', ps.items[0].state === 'open' && ps.items.slice(1).every((x) => x.state === 'locked'));
    check('the plan has a suggested time for every item', ps.items.every((x) => Number.isFinite(x.minutes) && x.minutes >= 1));
    check('a part item links to its part hash', ps.items.some((x) => x.kind === 'part' && x.url.includes('#part/p')));
    check('minutes are kept between 5 and 480', (await post('/api/learn/planner/plan', { minutes: 0 })).minutes === 5 && (await post('/api/learn/planner/plan', { minutes: 999 })).minutes === 480);
    // defer the open item: it leaves the list and the next one opens; the review schedule is not touched
    const before = await get('/api/learn/state?topic=' + encodeURIComponent('Rust/' + topic));
    const openId = ps.items[0].id;
    ps = await post('/api/learn/planner/item', { id: openId, action: 'defer' });
    check('defer removes the open item and opens the next one', ps.items.every((x) => x.id !== openId) && ps.items[0] && ps.items[0].state === 'open' && ps.moved === 1);
    const after = await get('/api/learn/state?topic=' + encodeURIComponent('Rust/' + topic));
    check('defer does not change the review due date', before.review.p1.due === after.review.p1.due);
    ps = await post('/api/learn/planner/continue', {});
    check('Continue clears the cycle (finished items do not come back)', ps.items.length === 0 && ps.moved === 0);
    // a run is one line in the notes folder root; the run cap is 90 minutes
    const logFile = path.join(tmp, 'Playground Study Log.jsonl');
    const okRun = await post('/api/learn/planner/run', { kind: 'review', partId: 'ch4:p1', stage: 2, mode: 'planner', startedAt: new Date(Date.now() - 60000).toISOString(), endedAt: new Date().toISOString(), activeSeconds: 7000, completed: true });
    const lines = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8').trim().split('\n').filter(Boolean) : [];
    const row = lines.length ? JSON.parse(lines[lines.length - 1]) : {};
    check('one run writes one JSON line in the notes root', okRun.ok === true && lines.length === 1);
    check('the run row has the data-model fields', row.user_id === 'u_owner' && row.kind === 'review' && row.part_id === 'ch4:p1' && row.review_stage === 2 && row.mode === 'planner' && row.completed === 1);
    check('a run over 90 minutes is capped', row.active_seconds === 5400);
    check('a bad run is refused', (await fetch(B + '/api/learn/planner/run', { method: 'POST', headers: H, body: JSON.stringify({ kind: 'nope' }) })).status === 400);
    const foreignPlan = await fetch(B + '/api/learn/planner/plan', { method: 'POST', headers: { ...H, Origin: 'http://evil.example' }, body: '{}' });
    check('a planner request from another origin is refused', foreignPlan.status === 403);

    // --- cold review: "Reviews only" on a chapter nobody read (COLD-REVIEW-DESIGN.md) ---------------------------------------
    const modesOf = async () => (await get('/api/learn/planner/settings')).chapters.find((c) => c.chapter_id === 'rust:ch4');
    const reviewState = async () => get('/api/learn/state?topic=' + encodeURIComponent('Rust/' + topic));
    const coldIds = async () => [...(await reviewState()).cold].sort();
    await post('/api/learn/planner/continue', {});
    // no real progress here: remove the part-1 review and checkpoints the planner block above made, so ch4 is "never read"
    fs.rmSync(path.join(dir, 'Playground Review.md'), { force: true });
    for (const f of fs.readdirSync(dir)) if (/progress/i.test(f)) fs.rmSync(path.join(dir, f), { force: true });
    check('before Reviews only there are no cold parts', (await coldIds()).length === 0);
    await post('/api/learn/planner/plan', { minutes: 20 }); // the mode change re-plans with the last minutes: keep that under 30
    let chm = await post('/api/learn/planner/chapter-modes', { modes: { 'rust:ch4': 'reviews_only' } });
    check('Reviews only is saved for the chapter', (await modesOf()).mode === 'reviews_only');
    // a 20 minute day is too small: nothing is seeded
    await post('/api/learn/planner/plan', { minutes: 20 });
    check('a day under 30 minutes seeds no cold review', (await coldIds()).length === 0);
    // 60 minutes -> one new part (drip), a real review row due today at stage 0
    ps = await post('/api/learn/planner/plan', { minutes: 60 });
    let cold = await coldIds(), rs = await reviewState();
    check('a 60 minute day seeds exactly 1 cold part', cold.length === 1, JSON.stringify(cold));
    const c1 = cold[0];
    check('the cold part has a real Day 1 review row due today', rs.review[c1] && rs.review[c1].stage === 0 && rs.review[c1].due === today() && rs.review[c1].last === '');
    const cItem = ps.items.find((x) => x.kind === 'review' && x.partId === c1);
    check('the plan lists it as "Learn by review" with the cold time (17 min, not 4)', !!cItem && /^Learn by review/.test(cItem.label) && cItem.minutes === 17, JSON.stringify(cItem));
    check('Reviews only still adds no new part of this chapter', !ps.items.some((x) => x.kind === 'part' && /ch4/.test(x.id) ) );
    // planning again the same day does not seed more
    await post('/api/learn/planner/plan', { minutes: 60 });
    check('planning again the same day seeds nothing more', (await coldIds()).length === 1);
    // a 480 minute day: the cap is 4 new parts a day in total
    await post('/api/learn/planner/plan', { minutes: 480 });
    check('a 480 minute day is capped at 4 cold parts', (await coldIds()).length === 4, JSON.stringify(await coldIds()));
    await post('/api/learn/planner/plan', { minutes: 480 });
    check('and a second 480 minute plan stays at 4', (await coldIds()).length === 4);
    // a cold row does not count as "this part was read"
    check('with cold rows only, the chapter is not "read"', (await modesOf()).read === false);
    // take one cold review: it stays (last = today), its mistakes do not trip the brake, the event is marked cold
    await post('/api/learn/review', { topic: 'Rust/' + topic, key: c1, label: 'Part', stage: 1, due: '2099-01-01', anchor: today(), last: today(), chain: 'full', chapter: 'rust:ch4', stage_before: 0, right: 1, total: 6 });
    const ev = fs.readFileSync(path.join(state, 'review-events.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    check('a cold review event is marked cold', ev.length === 1 && ev[0].cold === true && ev[0].passed === false, JSON.stringify(ev));
    await post('/api/learn/review', { topic: 'Rust/' + topic, key: c1, label: 'Part', stage: 1, due: '2099-01-01', anchor: today(), last: today(), chain: 'full', band: null, chapter: 'rust:ch4', stage_before: 0, right: 6, total: 6 });
    const ev2 = fs.readFileSync(path.join(state, 'review-events.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).pop();
    check('a review sent with band null is saved with no band (not band 0), and the pass is judged by right/total', ev2.band === null && ev2.passed === true, JSON.stringify(ev2));
    // back to Auto: the 3 untaken cold rows go, the taken one stays; the 3 parts are offered as new parts again
    chm = await post('/api/learn/planner/chapter-modes', { modes: { 'rust:ch4': null } });
    cold = await coldIds(); rs = await reviewState();
    check('back to Auto removes the cold rows nobody took, keeps the taken one', cold.length === 1 && cold[0] === c1 && Object.keys(rs.review).length === 1, JSON.stringify([cold, Object.keys(rs.review)]));
    ps = await post('/api/learn/planner/plan', { minutes: 480 });
    check('the removed cold parts are offered as new parts again', ps.items.filter((x) => x.kind === 'part').length >= 3);
    check('Auto never seeds a cold review', (await coldIds()).length === 1);
    // a late review blocks new cold parts (finish what is late first)
    await post('/api/learn/review', { topic: 'Rust/' + topic, key: 'p6', label: 'Part 6', stage: 1, due: '2000-01-01', anchor: '2000-01-01', last: '2000-01-01', chain: 'full' });
    await post('/api/learn/planner/plan', { minutes: 20 });
    await post('/api/learn/planner/chapter-modes', { modes: { 'rust:ch4': 'reviews_only' } });
    await post('/api/learn/planner/plan', { minutes: 480 });
    check('a late review blocks seeding new cold parts', (await coldIds()).length === 1, JSON.stringify(await coldIds()));
    chm = await post('/api/learn/planner/chapter-modes', { modes: { 'rust:ch4': 'skip' } });
    check('a bad mode name is still refused', (await fetch(B + '/api/learn/planner/chapter-modes', { method: 'POST', headers: H, body: JSON.stringify({ modes: { 'rust:ch4': 'cold' } }) })).status === 400);
    await post('/api/learn/planner/chapter-modes', { modes: { 'rust:ch4': null } });
  } finally {
    proc.kill();
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
