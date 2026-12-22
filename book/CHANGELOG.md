# Changelog

What changed in each version of Holy Crab, newest first. How to update: see **Updating** in the README.

The number is `major.minor.patch`. **Patch:** corrections. **Minor:** new lessons, exercises or features. **Major:** you have
to do something yourself, and the entry says what. Your notes and progress carry over in all three.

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
