# Chapter template: the writer contract

Date: 2026-11-10. Author: Fable 5.1 (clean context). Base: `fable-book-method-review-2026-11-10.md` sections 2, 3, 8. Concept map: `concept-map-all-chapters.json`. Model part today: ch10 p11 (`lesson-m2.js`, `exercises-m2.js`).
Every future chapter follows this page. A writer (Sonnet) drafts, scripts check, a clean Haiku reviews (section 5), the owner reads.

## 1. Card flow per part (20-30 min, one concept per part)

| # | Step | Purpose | Rules | The writer must NOT |
|---|---|---|---|---|
| 1 | **Hook** (1 card) | Make the learner feel the pain the concept removes. | A program from an earlier chapter that is long, repeated, or fails. A guess IS possible from what the learner knows. Ask "what is wrong / what is repeated?". | Open with an error on syntax the learner has never seen (ch10 p7 opened with E0046 on an unseen trait). Use a second warm-up when no guess is possible. |
| 2 | **Worked example** (no question) | Show the new syntax whole, once. | Complete program, real output, then 3 lines "read it this way". Every new word gets one plain line here. Hard chapters: add a trace card (what the stack/heap/permissions look like line by line). | Ask a question. Introduce two ideas. Use jargon that is not in the concept map yet. |
| 3 | **Predict** (2 cards; easy chapters 1) | Retrieval on the new idea. | Each card = the worked example with ONE thing changed. Kinds: will-it-compile (rustc decides), type-the-output (exact text, no AI), MCQ with 4 plausible options. The code shuffles options; the writer still writes 4 real options and sets `answer` to the right one. | Write silly distractors ("where clauses are faster"). Change two things at once. Ask about an idea not yet in the worked example. |
| 4 | **Rules sheet** (<= 5 lines) | The thing to remember. | Each line = one rule in plain words. Add the error-code lines for this part: `E0xxx = <one plain sentence>`. | Add interview text, history, or "later you will see". Exceed 5 lines. |
| 5 | **Fix the bug** (1 card) | Read a compiler error, then act. | Show the rustc error FIRST, then the code. Preferred: the learner edits in the box and rustc checks. Fallback: 4 patches with a `why` each; exactly one `correct`. Only the broken program and the correct patch are compiled (`expect` on the correct patch only); a wrong option is text with a `why` and no error-code claim, because rustc did not check it (owner, 2026-11-12). | Put the right patch first (code shuffles, but write them in a random order anyway). Hide the error below the code. |
| 6 | **Build ladder** (3 exercises) | Write real code with fading help. | Easy = fill one gap. Medium = write the signature or bounds. Hard = write from a spec with tests. Hints are questions only ("what does the body do with the value?"). Solution is shown after 2 failed runs and uses only taught Rust. | Put any piece of the answer in a hint. Use untaught syntax in starter, tests or solution (ch10 p10 medium used a match guard from ch19). |
| 7 | **In your words** (1 card) | Self-explanation. | One question. `ref` + `points` for the grader; pass = the meaning matches, not the exact points. | Ask for a list of terms. Name a model in the prompt. |
| 8 | **Checkpoint + twin review** | Spacing (1/3/7/14/30). | Review shows TWIN cards: same rule, new code and new options. One compiled twin per part, on the first predict card, written now (owner, 2026-11-12; was one per predict card). | Reuse the same card and options for review (recognition is not recall). |

Mini-project (45 min, needs 3+ parts, with tests): one per chapter; one per module only in a grouped chapter (see section 6, "Sections"). Per chapter: one **exam** (15 questions, the old "Go deeper" exam shape).

## 2. Hard vs easy chapters

Labels are in `concept-map-all-chapters.json` -> `chapters[].hard`. Hard: 4, 10, 13, 15, 16, 17, 18, 20. Easy: 1, 2, 3, 5, 6, 7, 8, 9, 11, 12, 14, 19, 21.

| | Hard chapter | Easy chapter |
|---|---|---|
| Parts | one Brown sub-section = one part | merge two Brown sub-sections per part |
| Worked example | always, plus a trace card | skip when the hook already lets the learner guess the syntax |
| Predict | 2 cards | 1 card |
| Bug | 1 | 1 |
| Build ladder | 3 | 2 (easy + hard) |
| Mini-project | 1 per chapter (1 per module in a grouped chapter) | 1 per chapter |
| Project chapters (12, 21) | - | no parts: one guided mini-project in 4-6 steps + exam |

## 3. Hard rules for writers (checkable)

1. **Taught only.** Every word and every token in a card is allowed by the concept map at this part. `check-taught.js` is the judge; a baseline line is not a fix.
2. **One new idea per step.** If a card needs two new ideas, split the part.
3. **New word = one plain line** the first time it appears, in the worked example, before any question uses it. Jargon in the map (`"jargon": true`) gets that line at its `from` part and nowhere earlier.
4. **Hints are questions.** A hint never contains code, a trait name the learner must find, or a part of the answer.
5. **Four plausible options.** Each MCQ has 4 options a confused learner could pick; the code shuffles, the writer still writes `answer` for the real one. Will-it-compile beats MCQ when rustc can decide.
6. **Solutions and tests use only taught Rust**, including the starter and the test module (the test box itself is exempt: `#[test]`, `assert_eq!`, `#[cfg(test)] mod tests`, `use super::*`).
7. **Every program compiles and runs through `build.js`**: `expect` must match (stdout or error code); starters fail, solutions pass. No program the engine cannot check (needs a crate, network, timing) unless marked `unchecked: true` with the real captured output and date.
8. **Error-code lines.** An error code may be shown only when its concept is taught. Each shown code gets a rules-sheet line `E0xxx = <plain sentence>`.
9. **No interview text inside parts.** Interview angles live in the mock-interview review only.
10. **No model name** in grader prompts or grader code; prompts work for any provider.
11. **Own words.** Do not copy Brown sentences; keep Brown's example names when they help the learner find the source.
12. **Hook before error.** A part never opens with an error on unseen syntax.
13. **A twin exists** for the first predict card before the part is "done" (one per part). Other predict cards need none.
14. **Size budget** (section 6) is a build check, not a wish.
15. **Early use needs a note** (owner, 2026-11-10). A concept may appear before the part that teaches it only with a short note in the same card: what it does, how to use it (1-3 plain lines), and "chapter N covers this fully". No note = the check fails. Used for `.iter()` in a `for`, `Box::new`, ch2 previews, `unwrap_or_else`.

## 4. Chapter plan format (what the planner writes before any drafting)

One file `plans/chNN-plan.md`, under 150 lines. Opus for hard chapters, Sonnet for easy ones. Owner says OK on the outcomes before drafting starts.

```
# chNN <title> — plan        label: hard | easy
Outcomes (5-8, each starts with "Can predict / Can fix / Can write / Can explain")
Needs from earlier chapters: <concept ids from the map>
Parts (table): id | brown section | one concept (map id) | new ids this part teaches | hook idea | predict kinds | bug idea
Exercise ladder per part: easy / medium / hard in one line each (what the learner writes, not how)
Mini-project(s): spec in 5 lines + the parts it uses + the tests it ships with
Exam topics: 15 bullet points
Engine needs: anything build.js cannot check today
Open questions for the owner
```

Compare with `ch11-mastery-plan.md`: **keep** its verified-by-hand results (V marks), the "why this chapter is hard" paragraph, the observable outcomes, the misconception column per part, the engine-needs list and the review-notes order. **Drop** from the plan: full card-by-card drafts (that is the writer's job), interview lines per part, 30 drill themes (10 per chapter now), and the 17-part split (easy chapter: 8-10 parts; see open question 11 in the map). A plan describes; it does not draft.

## 5. Review checklist (clean-context Haiku, reads the drafted chapter as a learner)

Answer yes/no with the card id for every "no".
1. Does every part open with a card the learner can guess from earlier chapters only?
2. Does every new word get one plain line before a question uses it?
3. Is there any word or syntax that the concept map does not allow at this part (also inside comments, hints, tests, solutions)?
4. Does any hint contain code, a trait or type name to find, or a piece of the answer?
5. Does every MCQ have 4 options a confused learner could pick?
6. Does every bug card show the compiler error before the code, with a `why` per option?
7. Do the rules sheets stay at 5 lines or fewer, with one plain sentence per shown error code?
8. Is there interview text, a model name, or a "later you will learn" inside a part?
9. Does every part have a twin (the first predict card) with new code and new options?
10. Is the part count, program count and estimated time inside the section-6 budget?

## 6. Size budget

| Per chapter | Hard | Easy | Project chapter |
|---|---|---|---|
| Parts | 8-12 | 5-8 | 0 (one mini-project, 4-6 steps) |
| Minutes per part | 25-30 | 15-20 | - |
| Compiled programs per part | <= 13 (hook 1, worked 1, predict 2, twin 1, bug 2 = broken + correct fix, ladder 3 starters + 3 solutions = 6; with 2 compiled worked cards the same list is 14, see the 2026-11-12 exception below) | <= 8 | - |
| Programs per chapter (hard cap, a build check) | <= 160 | <= 95 | <= 40 |

Exceptions recorded 2026-11-19 (after clean reviews of ch16-ch18; lead's call, owner may overrule):
- An intro part p0 may hold 3 predict cards and no bug card or ladder (ch16, ch17).
- A bug card whose failure shows only at run time (a hang, a deadlock, a wrong result) shows what the learner sees when it runs instead of a rustc error (ch16 p5, ch17 p7).
- ch18 keeps easy + hard exercises only (no medium): its programs are close to the cap.
- The writer's `answer` index is not what the learner sees: the page shuffles every MCQ and bug card with a seeded shuffle, so a review must not flag "answer is always A".

Exception (2026-11-12, after a Fable review): a part with 2 compiled worked cards may hold 14 while the chapter stays <= 150 (ch13 uses it in p1, p2, p5, p6, p9). Gate: `--part-quota 13 --quota-two-worked 14`; parts with 0, 1 or 3 worked cards keep 13.

Exception (owner, 2026-11-10): ch11 (Testing) is an easy chapter but gets **8-10 parts** (the old 17-part plan merges: p3+p4, p9+p10+p11, p15+p16; p17 property tests becomes a bonus track).

Exception (owner + Fable, 2026-11-12): **ch10 (Generics, Traits and Lifetimes)** stays ONE chapter with **18 parts**, a cap of **200 programs** and a quota of **9 per part** (hook 1, worked 1, predict 2, twin 1, bug 2, one exercise = 2 programs). **One project for the chapter** (planned later, about 10 programs), exam 15. Expected total about 187. Why: it is the hardest chapter (three Brown sub-chapters: generics, traits, lifetimes), the owner already passed most of its 21 live parts, and splitting it into three chapters would reset his progress and the review schedule. The 160 cap would force cutting real concepts instead of repeated cards. Three pairs are merged (generic functions into why-generics, enums into structs, borrow checker into dangling references); the merged parts keep both rules sheets. Only the shared build (`ch10-playground/build-shared.js`, `shared/plan.json`) applies this; the gate is `node engine/count-programs.js <dir> --cap 200 --part-quota 9` and the build stops on a non-zero exit. The old `lesson-m*.js` files stay unchanged.
| Twin cards | 1 per part | 1 per part | - |
| Learner time, core path | 4-6 h | 1.5-2.5 h | 2-3 h |
| Build time | hash cache in `build.js`: only changed programs recompile | | |

Brown reading time is 3-4 h for a hard chapter; our target is at most 1.5x that, not 4x.

Owner (2026-11-11): the honest count is ~19 programs per part (hook 1, worked 1, predict 3, twins 3, bug 1+4 patches, ladder 6), so a hard chapter of 10 parts lands near 190. Up to ~160 is fine for a hard chapter; 180-190 is too many. Cut while writing: bug patches 4 → 3, twins as text MCQ where rustc adds nothing.

**Sections (owner, 2026-11-11, after a Fable review).** A chapter is a flat list of parts, each tagged with its Brown section (the page may draw a thin divider when the tag changes). Group parts into sections (modules) only when a chapter has more than 12 parts, or when its topics are unrelated (ch20). A grouped chapter has one mini-project per module, drills per chapter, one exam per chapter. Today: ch10 (23 parts) and ch20. The plan step fixes the part count and the grouping before drafting starts.

**Must ch10 shrink? Yes.** Today: 23 parts, ~400 programs, ~14 h. Budget says 12 parts, 140 programs, 6 h. Cuts in order of value: (1) move `patterns*.js`, `senior.js` and `content.js` (except the exam) out of the chapter into tracks (about 150 programs); (2) drills 30 -> 10; (3) merge parts: p1+p2 (why generics + generic functions), p3+p4 (generic structs + enums), p14+p15 (dangling + borrow checker: both are ch4 review), p17+p18 (annotation syntax + relationships), p21+p22 (methods + 'static) -> 18 parts; (4) one predict card less in the easy parts of M3. That lands near 18 parts / 200 programs / 8 h: still over budget but a ch10 is the hardest chapter and the owner already passed most of it, so do (1) and (2) now, (3) only for parts he has not reached.

## 7. Process: how a writer stays inside the cap (owner, 2026-11-12, after a Fable review)

Why: ch10 (484), ch11 (247), ch13 (219) and ch15 (218) all went over because the card list adds up to about 20 programs per part and nothing stopped the writer; the count was only seen after the build. The writer followed the contract, so the contract changed (section 1 and section 6 above) and the process gets a gate:
1. **Quota in the plan.** The plan gives every part a number: floor((cap - exam 15 - project 10) / parts). That is 13 for 10 parts, 11 for 12 parts, 10 for 13 parts. Drafting cannot start unless the quotas add up to the cap or less. For 12-13 part chapters also drop the medium exercise (ladder 6 -> 4).
2. **Skeleton first.** Before any Rust is written, the writer saves a skeleton for the part (format in the header of `engine/count-programs.js`): card ids, kind, `compiled: yes/no`, one line of idea. `node engine/count-programs.js <chapter-dir> --skeleton s.json` must pass; then the code is filled in. Not "write small, then add more": nothing stops the adding.
3. **Build gate.** `engine/count-programs.js` (no rustc, no model) prints programs per part and per kind and exits non-zero when a part is over quota, when a shape limit is broken (predict compiled <= 2, twin compiled <= 1, bug programs <= 2) or when the chapter is over the cap. It also projects the chapter total after each part: (programs so far / parts done) x planned parts + 25. Warn within 10 of the cap, fail above it. Run it inside `build.js` and after every part.
4. **Text cards are free.** `text: true` cards (trace cards, files, terminals) are not counted. Do not turn a card into text only to dodge the count: a text card must not hold a claim that rustc would have checked.
