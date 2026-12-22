# Content fixes

What was corrected in the lesson text after the chapters were written, and what is still open. Newest first.

## 2026-12-22: errors found in the whole-book review

Based on commit c0ec2fd. No card, exercise or question id changed, and no answer index changed.

| Chapter | Fixed |
|---|---|
| 3 | p6: a `loop` can also end by a panic or by leaving the function |
| 4 | p6 to p11: a borrowed value has no O permission (`&` leaves R only, `&mut` leaves nothing). Names without `mut` never have W. In p6 question q3 the right option is still the first one, but its text changed. p3: safe Rust stops undefined behavior |
| 6 | p4: a catch-all that is not last is only a warning; `cmp` borrows both values |
| 7 | exam e12 and p4 q1t: the path must start at `crate::` or `super::` |
| 8 | p3 hard: the model solution lost the first comma when the first word was empty |
| 9 | p1: `as` changes a number that does not fit |
| 11 | p4 b4: the wording fits old and new rustc (E0539). p7: "skipped" now says `--skip` |
| 12 | step 5: the demo uses `exit(3)` |
| 13 | p4: `mut f` is needed even for one call; how often `sort_by_key` calls the closure; which closure fits which trait. p10 is section 13.4 |
| 14 | p2: every Rust code block in a doc comment is tested. p1 hard: the model solution adds up in `u64` |
| 15 | p4 w4: fields drop first to last, the opposite of variables. p10 w3: the parent link points up |
| 16, 17, 18 | "the last row" is now "the `fixed` row". 17 p4: the real error of the first wrong option. 18 p1: no NaN for an empty list |
| 19 | p4 hard: the hint asked about an order that does not matter |
| 20 | p3 w4: a whole program, compiled by the build. All five powers are named. `unsafe extern "C"` |
| 21 | an empty connection, or a browser that has gone, no longer ends a worker thread. Card t5 passes `&mut stream` |

Checked with rustc 1.89 (the version of the catalog) and 1.97.

## Still open

- Chapter 10: parts p1 to p16 have no hook and no worked example (13 of 18 parts).
- Exams: many questions repeat a lesson card with other names, and none asks for code.
- Easy exercises: most answers are one line.
- No chapter page teaches a custom error type (`impl From`, `map_err`).
- Chapter 21: a connection that stays open and sends nothing still keeps a worker busy (a read timeout would fix it).
