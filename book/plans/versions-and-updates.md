# Versions, updates and saved progress

Written 2026-12-22, based on commit d36878d. This file holds the decisions and their reasons, how to release, and what is still open.

## The problem

- Nobody could tell which version they had, or that a newer one existed.
- `git pull` in the same folder kept all progress. A new ZIP in a new folder started empty.
- An exercise was saved under its place in the list (`p1:ex:0`). An exercise added in front of it took over its tick, its typed code and
  its score. Reproduced in a real browser on d36878d.

## Decisions

### 1. The version
- One place: `book/version.json` (version, date, lowest Node version, what is new). `book/CHANGELOG.md` has the full list.
- **Patch** (1.0.1): corrections of text or code. **Minor** (1.1.0): new lessons, exercises or features. **Major** (2.0.0): the reader has
  to do something by hand. Progress must survive all three.
- A push to `main` with a higher number **is** the release: readers are told, and `--update` gives them `main`. A push without a new
  number is allowed (a typo, a file for contributors); nobody is told and `--update` does nothing. Reason: a message for every commit
  would teach people to ignore it.
- 1.0.0 is the first number. Older copies have none.

### 2. The message about a new version
- The runner asks, not the browser: `book/runner/version.js` reads `book/version.json` on `main` from raw.githubusercontent.com.
- Only when a page of the book is opened, at most once in 24 hours, and once an hour after a failed try. No timer.
- It sends a plain GET: no version, no id, nothing about progress. GitHub sees an IP address, as for any download. The README says so,
  because the book promises "no tracking".
- On by default, so that people hear of corrections. Off in Settings, or with `BOOK_UPDATE_CHECK=off`. Then there is no request at all.
- Offline or blocked: no message. Settings alone says that the last try failed.
- The bar is on the app pages, never inside a chapter. "Not now" hides it until the next version.
- A plain file, not the GitHub API: the API has a limit per IP address, and needs releases to be made by hand.
- A host app that embeds `handleLearn` gets no check unless it sets `ctx.UPDATE_CHECK`.

### 3. `node start.js --update`
Never touched: the notes folder, the backups folder, `book/runner/state`, `.git`, the build caches.

1. It makes a backup first (`before-update-<old>-to-<new>-<time>.json`, the format that Settings can restore) and reads it back. If that
   fails, the update stops. These files are not part of the "newest 14" rule, so they are never removed.
2. **git clone:** fetch `main`, then a fast-forward.
3. **ZIP folder:** download the archive, unpack all of it, check that it is a whole book, copy every file that will be replaced, write a
   journal, then swap the files one by one.

| Case | What happens |
|---|---|
| Offline, half or damaged download | It stops before the first change |
| Error or full disk while swapping (ZIP) | The old files are put back at once |
| Killed half way (ZIP) | The journal is still there, so the next `node start.js` puts the old files back |
| Killed half way (git) | It prints the git commands that repair the folder. It does not reset a folder unasked |
| Edited files (git) | It stops and lists them, with `git stash` as the way to keep them |
| Edited files (ZIP) | We cannot tell an edit from an old version, so every replaced file is kept in `book/.cache/update/<...>/old` |
| Own commits (git) | It stops |
| A file the new version no longer has (ZIP) | Taken away only if the last update listed it as the book's own, or if it is an old chapter page. Any other file stays |
| Notes in another folder | `start.js` remembers the folders of the last start (`state/last-run.json`) |
| The new version needs a newer Node | It stops and says so |
| The book is a folder inside another git repo | It stops |

### 4. Going back
`node start.js --undo-update` goes back one update: the kept files for a ZIP folder, `git reset --keep` for a clone. Progress needs no
conversion in either direction, because the saved keys never change their meaning (next section).

### 5. Saved progress
- **Every exercise has a permanent number, its slot.** `book/plans/progress-keys.json` lists the exercise names of each part in slot order.
  That list only grows. The build (`engine/progress-keys.js`) writes `slot` into the chapter data only where it differs from the place in
  the list. The page, the review rules and the catalog use it.
- Version 1.0.0 gave every exercise the slot it already had. So old progress loads as it is, there is no conversion that could fail, and
  going back works. That is why this was chosen over changing the keys to names.
- `tools/version-check.js` (part of `check-all.js`) stops a change that would break saved progress: a renamed or missing exercise, a
  missing part or question, answer options that changed places, another notes folder or page name.
- An exercise that moves to **another part** is a new exercise there. Its tick does not move, but no other exercise gets it.
- Rules for writers: a part keeps its id (`no` changes the number shown, as in chapter 10). A new question gets a new id. Correct an
  option in place; do not reorder options.

## How to release

1. Raise `version` and `date` in `book/version.json`, write 1 to 5 short `notes`, add the entry to `book/CHANGELOG.md`.
2. A new exercise also needs its tier in `book/plans/tags/chNN.json`, under `ex<slot + 1>`.
3. `node book/tools/version-check.js --release` registers new exercises and this content. Commit `progress-keys.json`.
4. `node book/tools/check-all.js`, then `node book/tools/version-check.js --strict` in the public copy.
5. Refresh the public copy, commit, tag `v1.0.1`, push. The tag is only a name to go back to; nothing reads it.

`version-check.js` prints a note when the book changed after its number was registered.

## The public copy

`start.js` and `README.md` are not under `book/`. If they are generated for the public copy, change them where they are generated, or the
next refresh undoes the change. `.gitignore` did not have to change: the update works inside `book/.cache/`, which is ignored already.

`tools/update-check.js` needs `start.js` next to `book/`. Where it is missing, the test skips itself.

## Still open

- Not run on Windows or macOS yet (written for both; tested on Linux with Node 22).
- Behind a company proxy, Node's download may fail where the browser works. The update then says it could not reach GitHub.
- The page keeps its answers per address and port, so another `--port` shows the ticks but not the typed answers.
