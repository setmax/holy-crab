# Changelog

What changed in each version of Holy Crab, newest first. How to update: see **Updating** in the README.

The number is `major.minor.patch`. **Patch:** corrections. **Minor:** new lessons, exercises or features. **Major:** you have
to do something yourself, and the entry says what. Your notes and progress carry over in all three.

## 1.0.4 (2027-01-01)

### Fixed
- Chapter 17: the Run buttons work again with Rust 1.100, which keeps a crate's dependencies in new folders.
- The first Run of async code now builds the small `trpl` crate by itself (it needs the internet once). Before, a new
  reader got `E0433`.

## 1.0.3 (2026-12-28)

### Changed
- The planner gives new lessons a fair share of every day of 30 minutes or more: 40% when you passed 80% or more of the last
  7 days' reviews (or took fewer than 10), down to 20% at 50% or less. Before, weak reviews left one new part and empty minutes.
- A review backlog no longer pushes new lessons out. Minutes one side does not use go to the other.
- Today shows one line while the share is smaller, with your pass rate and the split.
- Chapters 16 and 17 number their parts from 1, not 0. The planner, Review and Practice show the same numbers as the
  chapter page (this also fixes chapter 10 in the planner). Your saved progress stays.

### Fixed
- Chapter 16, part 3 has one more rule and error code line: `join` takes `self`, so `handles[0].join()` is `E0507`.
- Chapter 16, part 2: the `move` table no longer says main could end at step 4, which is the `join()` step.

## 1.0.2 (2026-12-27)

### Added
- Chapter 12 starts with a short note on reading a line typed while the program runs (`read_line`), which no chapter showed.
  minigrep does not use it and no exercise or review asks about it.

### Fixed
- Some coloured phrases showed their marks as text, like `[[b:` and `]]`: every phrase that had `code` inside it, and a few
  names inside code. They are now drawn as intended.
- Exam questions, some titles and the quick check showed backticks. Code in them is now drawn as code.
- A name such as `Arc<Mutex<T>>` or `Vec<String>` could be cut short in the top bar of a chapter and in a new Gotchas entry
  or note. Entries saved before this version stay as they are.

## 1.0.1 (2026-12-27)

### Fixed
- A review could ask a question from the chapter exam before you had read the part it is about. Exam questions now join
  the reviews of a chapter only after you have finished all its parts and taken its exam, also the ones already in your
  Gotchas. A mixed review no longer draws from a "Reviews only" part you have not had yet. No progress is lost.

## 1.0.0 (2026-12-22)

The first version with a number. Copies downloaded before it have no number and no update command: the README says how to
bring one up to date.

### Added
- A version number, shown in Settings, and this list.
- A message inside the book when a new version is out. It can be turned off in Settings.
- `node start.js --update` updates the book and makes a backup first. `node start.js --undo-update` goes back.

### Fixed
- An exercise added in front of another one would have taken over its tick and typed code. Every exercise now keeps its own.
- Errors in the lesson text of 17 chapters: see `book/plans/content-fixes.md`.
