// Chapter 12 project: "minigrep" as ONE real crate in the learner's own terminal, 4 checkpoints (Brown 12.1-12.6).
// Rewritten 2026-11-16 after the owner said he had no wish to do the old 6 test-box steps (Fable review: six disconnected functions,
// mostly copying, glue read-only). Old version: parked/project-6-steps.js. Plan: the chapter plan (private) (see the 2026-11-16 note).
// A step is { kind: 'crate', ... }. build.js copies crate/<dir> to a temp folder, runs every `cmds[].cmd` with cargo, checks `contains`,
// and stores the REAL output. `files` are the code shown behind "Show code" (read from crate/<dir>/<path>).
const C = require('./read-cards.js');

module.exports = {
  title: 'minigrep',
  intro: 'You will build a real tiny `grep` in your own terminal: it prints the lines of a file that contain a word. It is [[one program]] that grows in four checkpoints. At each one, write the code in your editor, run the commands, and compare with the output shown here. Stuck? Press Hint, then Show code. Keep your crate when you finish: chapter 13 rewrites `search` with iterators, and it starts from your minigrep.',
  steps: [
    {
      kind: 'crate',
      name: 'args_and_file',
      title: 'Read the arguments and the file',
      worked: [C.r1, C.r3],
      inputs: [{ dir: 'step1', path: 'poem.txt', note: 'Make this file next to `Cargo.toml`.' }],
      goal: 'Checkpoint 1 of 4. In your terminal run `cargo new minigrep` and then `cd minigrep`. Make `poem.txt` (below) next to `Cargo.toml`. Write `src/main.rs`: it takes [[the word to find and the file path]] from the command line, prints both, then prints the text of the file.',
      hint: 'Which item of `args` is the word, and which is the file path? What does `fs::read_to_string` give back, and what does `expect` do with it? Do you need `use` lines at the top?',
      cmds: [
        { dir: 'step1', cmd: 'cargo run -- the poem.txt', contains: ['Searching for the', 'In file poem.txt', 'With text:', 'How public, like a frog'] },
        { dir: 'step1', cmd: 'cargo run', contains: ['index out of bounds'] },
      ],
      after: 'The second run crashes: you gave no arguments, and `args[1]` is not there. A person should get a clear message, not a panic. Checkpoint 2 fixes that.',
      files: [{ dir: 'step1', path: 'src/main.rs' }],
    },
    {
      kind: 'crate',
      name: 'config_and_run',
      title: 'Split it: Config, run, and a clean exit',
      worked: [C.r4],
      goal: 'Checkpoint 2 of 4. Make `main` small. Put the work in a new file `src/lib.rs`: a struct `Config` with `build(args: &[String]) -> Result<Config, &\'static str>` (an error when there are fewer than 3 items), and `run(config: Config) -> Result<(), Box<dyn Error>>`, which reads the file with `?` and prints the text. In `main.rs`, build the config with a `match`, call `run`, and on any error print a message and call `process::exit(1)`. (`main.rs` brings the library in with `use minigrep::Config;`, because the library is named after the package.)',
      hint: 'What must `build` check before it reads `args[1]`? What type goes after `Err` when it is only a short message? In `main`, which two things can go wrong, and what does each branch print? Which `pub` words do `main.rs` need to see?',
      cmds: [
        { dir: 'step2', cmd: 'cargo run -- the poem.txt', contains: ['With text:', 'How public, like a frog'] },
        { dir: 'step2', cmd: 'cargo run', contains: ['Problem parsing arguments: not enough arguments'] },
        { dir: 'step2', cmd: 'cargo run -- the nofile.txt', contains: ['Application error: No such file or directory (os error 2)'] },
        { dir: 'step2', cmd: 'cargo run -- the nofile.txt; echo "exit code: $?"', contains: ['exit code: 1'] },
      ],
      after: 'No panic any more: a bad call gives a message and a non-zero exit code. And `run` now lives in a library, so a test can call it. That is the next checkpoint.',
      files: [{ dir: 'step2', path: 'src/lib.rs' }, { dir: 'step2', path: 'src/main.rs' }],
    },
    {
      kind: 'crate',
      name: 'search_test_first',
      title: 'Search, test first',
      worked: [C.r5],
      goal: 'Checkpoint 3 of 4. Add `search<\'a>(query: &str, contents: &\'a str) -> Vec<&\'a str>` to `src/lib.rs`. [[Test first]]: write the test `one_result` (query `duct`, the lines `Rust:`, `safe, fast, productive.`, `Pick three.`; the answer is the middle line) and a stub `search` that returns `vec![]`. Run `cargo test`: it must FAIL. Then write the real `search` with a `for` loop, `lines()` and `contains()`, and run `cargo test` again. Last, make `run` print every line that `search` finds.',
      hint: 'What does the test report show on the left and on the right? What do you start with in the loop: an empty `Vec`, and what goes into it? Which lifetime does the returned `Vec` need, and why does it not depend on `query`?',
      cmds: [
        { dir: 'step3-red', cmd: 'cargo test', contains: ['0 passed; 1 failed', 'productive'] },
        { dir: 'step3', cmd: 'cargo test', contains: ['1 passed; 0 failed'] },
        { dir: 'step3', cmd: 'cargo run -- frog poem.txt', contains: ['How public, like a frog'], notContains: ['With text'] },
        { dir: 'step3', cmd: 'cargo run -- somebody poem.txt', contains: ['How dreary to be somebody!'] },
      ],
      after: 'It works: `minigrep frog poem.txt` finds the one line with `frog`. Try your own word on `poem.txt`. A search for `To` finds two lines, a search for `to` finds a different set: it is [[case-sensitive]]. Checkpoint 4 adds a switch for that.',
      files: [{ dir: 'step3-red', path: 'src/lib.rs', note: 'First stage: the stub and the test (the test fails).' }, { dir: 'step3', path: 'src/lib.rs', note: 'Final stage: the real `search`, and `run` prints the lines.' }],
    },
    {
      kind: 'crate',
      name: 'ignore_case_and_stderr',
      title: 'Ignore case, and errors to standard error',
      worked: [C.r7, C.r8],
      goal: 'Checkpoint 4 of 4. (1) Add `search_case_insensitive` (lowercase both the query and each line, but push the original line) with a test: query `rUsT` must find `Rust:` and `Trust me.`. (2) Add `ignore_case: bool` to `Config`. `build` sets it from `env::var("IGNORE_CASE").is_ok()`. `run` picks the right search. (3) In `main.rs` print the two error messages with `eprintln!` instead of `println!`.',
      hint: 'Why must `query` be lowercased once, before the loop? Which line goes into `results`: the lowercase copy or the original? Which `Result` method turns `env::var` into a plain true or false? Which two `println!` calls in `main.rs` change?',
      cmds: [
        { dir: 'step4', cmd: 'cargo test', contains: ['2 passed; 0 failed'] },
        { dir: 'step4', cmd: 'cargo run -- to poem.txt', contains: ['Are you nobody, too?', 'How dreary to be somebody!'] },
        { dir: 'step4', cmd: 'IGNORE_CASE=1 cargo run -- to poem.txt', contains: ['To tell your name the livelong day', 'To an admiring bog!'] },
        { dir: 'step4', cmd: 'cargo run -- to poem.txt > output.txt; cat output.txt', contains: ['Are you nobody, too?'] },
        { dir: 'step4', cmd: 'cargo run -- to nofile.txt > output.txt; echo "--- output.txt holds:"; cat output.txt', contains: ['Application error', '--- output.txt holds:'] },
      ],
      after: 'Read the last two commands again. The results go to the file. The error does not: it shows on the screen, because `eprintln!` writes to [[standard error]], and `>` only catches standard output. Your minigrep is done. Keep the crate for chapter 13.',
      files: [{ dir: 'step4', path: 'src/lib.rs' }, { dir: 'step4', path: 'src/main.rs' }],
    },
  ],
};
