<p align="center"><img src="assets/holy-crab.png" alt="Holy Crab" width="240"></p>

# Holy Crab: learn Rust by doing

Hi. I'm a programmer, and like you, I'm either learning Rust or already working with it.

In my years with Rust, one pain stayed the same: **learning it from books is hard.** There are excellent paid courses made by
experienced people, and I respect them. But I felt a free, open version was missing, one that gives you more than a plain book can.

The Brown edition of *The Rust Programming Language* is loved by the community for good reason. It added quizzes and varied
examples to make reading active. Holy Crab takes that idea further. It tries to keep you moving in **self-study**, which is the
part most learners struggle with. It runs on your own computer, keeps your own notes, grades your answers on the spot, and lets
you use the AI model of your choice (local or online) for help while you learn.

## Who this is for

- **Programmers new to Rust** who want to learn by doing, not only by reading.
- **People who start Rust books and do not finish them.** The planner is for you: you say how much time you have, and it writes the plan.
- **Experienced Rust developers** who want to fill gaps. Skim what you know and spend your time on what you do not.
- **People who want a free, local and private way to learn.** No account, no cloud, no tracking.
- **Anyone who wants an AI helper while learning**, local (LM Studio, Ollama) or online (with their own key).

## What it does

### Learning flow
Every chapter is split into small parts. A part walks you through: **guess first, read, predict, fix a bug, write code, explain in your own words.**
- Predict questions show the **real compiler output**.
- Code exercises run on **your own `rustc`** and are checked on the spot.
- Every program in the lessons was compiled when the chapter was built (chapter 4 alone has 135 checked programs).
- Exercises have a **Hint**, **Show solution** and **Reset code**, and name the standard-library tools you need for the step.
- Each chapter ends with a small project and a 15-question exam.
- **Your starting level** (Settings): new to programming, a programmer new to Rust, some Rust, or experienced. Parts you already know are skimmed with a quick check instead of being read in full.
- 19 chapters, from the first steps to a web server (chapters 1 to 3 as a quick start, then 4 to 21).

### Self-study support
- **Practice page** (left menu): every wrong answer you gave, grouped by chapter, with the question and your answer. Each row opens the part it came from. Below it, **Where you stand** shows steps done and reviews due per chapter, and **Practise** opens the review cards. A right answer in a review takes the mistake out again.
- **Planner:** tell it how many minutes you have today. It writes a plan for exactly that time, tracks what you really did, and adjusts the next plan.
- **Spaced reviews** at day 1, 3, 7, 14 and 30, so the material sticks.
- **Self-grading:** you see the model answer, then rate yourself in bands (under 25 up to 100). Your rating decides when you see the question again.
- **Free or planned, your choice each day:** open any chapter yourself from **Learn**, or follow the **Today** list one item at a time.
- **Chapter modes:** on the **Learn** page, the **⋯** button on a chapter card sets Auto, Everything, Skim, Reviews only, or Skip for that chapter.
- **Review page** in every chapter: what is due now, what is coming up, and what you have mastered.
- **Progress:** each chapter card on **Learn** shows the steps you have done, and **Today** shows your last 35 days of study and how far you are in the book.
- **Stats page** (left menu, under Practice): a short report that gives you a clearer picture of how you are doing. Use it to improve your performance and to find more energy to keep going on your self-study path. It answers four questions:
  - **Do I show up?** A 35-day study calendar, your minutes for the last 8 weeks, and the days you study best.
  - **Do I remember?** Your review ladder (how many parts wait at day 1, 3, 7, 14 and 30, and how many are mastered) and the share of reviews you pass at each step.
  - **Am I getting there?** A map of the whole book, your pace in parts a week, and a guess of when you finish.
  - **Where do I slip?** Open Gotchas per chapter, and your first try against your latest answer.

  Everything is worked out from your own files on your own computer. Nothing is sent anywhere.
- **Reset progress** per chapter, when you want to start a chapter again.

### Your notes
- **In my words**, **Gotchas** and **Where I got stuck** are saved per chapter as plain Markdown files. Write in any language, including right-to-left ones.
- You can add pictures to your notes.
- The notes folder is just files: open it in any editor, or in any Markdown notes app.

### AI help (optional)
- The **"Why was I wrong?"** button explains your mistake, starting from what you were thinking. It appears on wrong Predict and Fix-the-bug answers.
- Providers: a local model (LM Studio, Ollama), ChatGPT, Claude, Gemini, DeepSeek, Grok, OpenRouter, OpenCode Go, or any OpenAI-compatible URL.
- Add your key in **Settings**. It stays on your computer and is never in your notes or backups. Without a key the button is hidden and the book works fully.

### Feedback from inside the book
- Turn on **Feedback boxes** in Settings. Every lesson section then has a **Feedback** button.
- Write what is wrong or unclear and press **Send as GitHub issue**: GitHub opens with the chapter, the section and your text filled in. Nothing is sent before you submit it yourself.

### Your data
- Everything runs on your computer. No account.
- **Automatic backup** every day (the newest 14 are kept) in `my-backups/`.
- **Settings > Backup and restore** makes a backup file and restores it on a new computer, including your answers and typed code.

- **New versions:** the book tells you when one is out, and one command updates it and keeps your progress. See [Updating](#updating).
  For this, while you use it, the book asks GitHub once a day for one small public file with the newest version number. It sends nothing
  about you, your copy or your progress. GitHub sees your IP address, as when you open any web page. You can turn it off in **Settings**.

### Interface
- **Works on a phone.** Every chapter page and app page is laid out for small screens (the parts list opens as a drawer). An automated test opens all of them at phone size (390 px wide) and fails if a page scrolls sideways: `node book/tools/mobile-check.js`.
- Dark and light themes.

## Quick start

You need **Node 22 or newer** (https://nodejs.org) and **Rust** (https://rustup.rs). There is no `npm install` and no Docker.

```
node start.js
```

It creates `my-notes/` (your notes and progress), copies the chapter pages in, starts the book on http://127.0.0.1:3000/
and opens your browser. Options: `--notes <folder>`, `--port 3000`, `--backups <folder>`, `--no-open`, `--update`, `--undo-update`.
To move to a new computer: run `node start.js` there, open **Settings**, and choose your backup file.

### Updating

The book shows a message when a new version is out, and **Settings > Version and updates** lists what is new. To update, stop the book
(Ctrl+C), then run this in its folder and start the book again:

```
node start.js --update
```

It works for a git clone and for a downloaded ZIP. It makes a backup first, and it never touches your notes, progress, backups or
settings. If you started the book with `--notes` or `--backups`, it remembers those folders.

- **Go back to the version before:** `node start.js --undo-update`. Your progress stays there too.
- **You are offline, or the download fails:** nothing changes.
- **It was interrupted:** in a ZIP folder, the next `node start.js` puts the old version back. In a git clone, it tells you what to run.
- **You edited files of the book:** in a git clone the update stops and lists them. In a ZIP folder your edited files are replaced,
  and it prints where it kept them.
- **Turn the message off:** in **Settings**, or start the book with `BOOK_UPDATE_CHECK=off`.

All changes are in [`book/CHANGELOG.md`](book/CHANGELOG.md).

**From a copy without a version number** (downloaded before 1.0.0), once:
- **git clone:** `git pull` in the same folder. Your progress stays.
- **ZIP:** in the old copy, open **Settings** and press **Download backup**. Unpack the new ZIP in a new folder, run `node start.js`
  there, open **Settings**, choose that file and press **Add what is missing**. Keep the old folder until you have looked around.
  A model key for the AI help is not in a backup: enter it again.

### How to use the book
1. Open **Settings** and pick **Your starting level** (new to programming, a programmer new to Rust, some Rust, or experienced).
   The book uses it to decide what to show you: parts you probably know are skimmed with a quick check, the rest you read in full.
   It changes your list on **Today** and what is skimmed when you open a chapter. It never changes the chapters themselves.
2. Open **Today**, say how many minutes you have, and follow the list one item at a time. Or open **Learn** and pick any chapter yourself.
3. To change one chapter, use the **⋯** button in the top-right corner of its card in **Learn**:
   - **Auto** follows your starting level.
   - **Everything** shows every part, even the ones Auto would skim.
   - **Skim** keeps only the quick check and its short chain.
   - **Reviews only** gives no new parts, only the reviews that come due. For a chapter you have not read, it turns its parts into bigger first reviews that teach the part: a short look, then about 6 questions (Day 1), and later days start with your own mistakes.
   - **Skip** leaves the chapter out of your list. Your progress is kept.

   A mode you set on a chapter beats your level. A choice that is greyed out tells you why. For example, **Everything** is off when Auto already shows
   every part, and **Skim** is off when the chapter has no quick check. The last line of the menu says what **Auto** does in that chapter,
   for example "Auto: your starting level skims 2 parts here" or "Auto: everything here".

## Known limits

Please report anything else you find in an issue.

- **Windows and Linux are not tested yet.** The author works on macOS. Reports from other systems are very welcome.
- **Run buttons:** on macOS your program runs in a sandbox (no network, writes only in its own temp folder). On Windows and Linux it runs as your own user with a 10 second limit, so run only code you trust.
- **Chapter 17 (async)** needs a one-time build of a small `trpl` library with `cargo`, and it needs the network once. If that fails, only those steps fail.
- **AI help** only appears on Predict and Fix-the-bug questions for now. Local models can take up to a minute to answer.
- **Backups** are files on your own disk. Copy the `my-backups/` folder to another disk or a cloud folder if you want it safe from a broken disk.

## What is next

The book is meant to continue **after Rust**. The next track will be **Solana development in Rust**, added step by step.
This is where I need the most help and company.

## Feedback

Criticism and ideas are very welcome. Please open an issue for **anything**: an unclear or wrong explanation, a bug, a missing topic,
the planner, the AI help, the design, or an idea for a new track.

**From inside the book:** open **Settings**, turn on **Feedback boxes**, and a **Feedback** button appears under every section of every lesson.
Write what is wrong or unclear and press **Send as GitHub issue**. GitHub opens in a new tab with the chapter, the section and your text
already filled in; press **Submit new issue** there (a free GitHub account is needed). The box then clears. Nothing is sent anywhere
before you submit it yourself.

## Support this work

1. **Star the repo** if it helped you. It helps other learners find it.
2. Share it with someone who is learning Rust, and open issues or send fixes.
3. Donations help me keep building and finish the next tracks:

| Network | Address |
|---|---|
| Solana (SOL) | `7uviGwmRNQSCWxQokr9co62P8j5Pv5Npixi5fpSAcTpt` |
| Ethereum (ETH) | `0x649c5290c3ab07d197d2b4ADEE08e3d644fE0488` |
| BNB Smart Chain (BNB) | `0x649c5290c3ab07d197d2b4ADEE08e3d644fE0488` |
| Base | `0x649c5290c3ab07d197d2b4ADEE08e3d644fE0488` |

Nothing in the book is locked behind a donation. Always check an address twice before you send.

## For contributors: checks

```
node book/tools/check-all.js --fast --no-ui     # 10 seconds: parsing, builds match, no owner paths or secrets, rules, runner
node book/tools/version-check.js                # saved progress still fits, version and changelog agree
node book/tools/update-check.js                 # the update command, on throwaway copies (needs git)
node book/tools/check-all.js --fast             # also opens the pages in headless Chrome
node book/tools/ai-check.js ch04                # Settings and the "Why was I wrong?" path (fake model server)
node book/tools/backup-check.js ch04            # backup and restore
node book/tools/mobile-check.js                 # every page at phone size
node book/tools/feedback-check.js ch04           # the Feedback boxes and the GitHub issue address
node book/tools/group-check.js                   # the starting-level picker
```

Chrome is needed for the page checks (set `CHROME=/path` if it is not in the usual place).

How versions, updates and saved progress work, and how to release a version: `book/plans/versions-and-updates.md`.

## Credits and license

The lessons follow the structure of the Brown edition of the Rust book, by the Rust project and Brown University's
cognitive-engineering-lab (MIT or Apache-2.0).

Holy Crab is dual-licensed under **MIT** or **Apache-2.0**, at your option: see `LICENSE-MIT` and `LICENSE-APACHE`.
Third-party credits, the fonts' license and the trademark note are in `NOTICE.md`.
