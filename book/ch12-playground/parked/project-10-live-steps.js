// Chapter 12 project: "minigrep", 10 steps IN THE PAGE (one file that grows, real run on this Mac) + 1 final step in the terminal (a real crate).
// Rewritten 2026-11-17 (Fable's CryptoZombies-style plan). Older versions: parked/project-6-steps.js (6 test boxes),
// parked/project-4-crate-checkpoints.js (4 terminal checkpoints). Plan: the chapter plan (private).
//
// kind 'live': the learner edits main.rs in the page and presses Run. The page sends the code to /api/learn/run with `files` + `runs`.
//   live/stepN.rs = the reference code that ends step N (build.js runs it and proves it passes; the code of step N-1 must FAIL this step).
//   files:  extra files next to main.rs (name -> path inside live/)
//   runs:   [{ args, env, test, expect }]  test:true = run the test binary (rustc --test)
//   expect: { stdout:[has], notStdout:[hasnt], stdoutMatch:[regex], stdoutEmpty, stderr:[has], notStderr:[hasnt], code }
//   source: [{ has, min }]  text the learner's code must contain (min times, default 1) - for refactors that change no output
//   append: code the page adds after the learner's code before every run (a hidden check test)
// kind 'crate': the learner does it in a terminal (see build.js buildCrate).
const C = require('./read-cards.js');

const poem = { 'poem.txt': 'poem.txt' };
const POEM_NOTE = 'The file `poem.txt` is already next to your program here. It holds a short poem: 8 lines, and the word `frog` is in one of them.';
const HIDDEN_CI = '\n#[cfg(test)]\nmod check {\n    use super::*;\n\n    #[test]\n    fn page_check() {\n        let found = search_case_insensitive("rUsT", "Rust:\\nsafe\\nTrust me.");\n        assert_eq!(vec!["Rust:", "Trust me."], found);\n    }\n}\n';

module.exports = {
  title: 'minigrep',
  intro: 'You will build a real tiny `grep`: it prints the lines of a file that contain a word. It is [[one program]] in one file, and it grows over ten short steps. In each step you change the code on the right and press **Run**: the page compiles your program on this Mac and runs it, then checks what it printed. The next step opens when this one passes, and it starts from your own code. Step 11 is in your terminal: you turn the finished file into a real crate. Keep that crate: chapter 13 rewrites `search` with iterators, and it starts from your minigrep.',
  steps: [
    {
      kind: 'live', name: 'args', title: 'Read the two arguments', worked: [C.r1],
      goal: `Step 1 of 11. Your program is started like this: \`minigrep frog poem.txt\`. Take [[the word and the file path]] from the command line and print two lines: \`Searching for frog\` and \`In file poem.txt\` (with the real values). ${POEM_NOTE}`,
      hint: 'Which item of `args` is the word, and which is the file path? Item 0 is the program name. Do you need a `use` line at the top?',
      starter: 'fn main() {\n    \n}\n', files: poem,
      runs: [{ args: ['frog', 'poem.txt'], expect: { stdout: ['Searching for frog', 'In file poem.txt'], code: 0 } }],
      after: 'It works when the two arguments are there. Run it with no arguments in your head: `args[1]` would not exist and the program would crash. Step 4 fixes that.',
    },
    {
      kind: 'live', name: 'read_file', title: 'Read the file', worked: [C.r3],
      goal: 'Step 2 of 11. After the two lines, [[read the whole file]] and print its text: first a line `With text:`, then the text of `poem.txt`.',
      hint: 'Which function gives back all the text of a file? What does it return, and what does `expect` do with that? Do you need another `use` line?',
      files: poem,
      runs: [{ args: ['frog', 'poem.txt'], expect: { stdout: ['Searching for frog', 'With text:', 'How public, like a frog', 'To an admiring bog!'], code: 0 } }],
      after: 'Now it reads a real file. The poem is the test data for the rest of the project.',
    },
    {
      kind: 'live', name: 'config', title: 'Put the settings in a Config',
      goal: 'Step 3 of 11. `main` has too many jobs. Make a struct `Config` with two `String` fields, `query` and `file_path`. Give it a function `Config::build(args: &[String]) -> Config` that fills the fields from `args`. In `main`, call it and use `config.query` and `config.file_path`. The program must print exactly what it printed before.',
      hint: 'A struct can own its text: which type is that for a field? Why does `build` need `.clone()` when it takes the words out of a slice? Where does `impl Config` go?',
      files: poem, source: [{ has: 'struct Config' }, { has: 'fn build' }, { has: 'Config::build' }],
      runs: [{ args: ['frog', 'poem.txt'], expect: { stdout: ['Searching for frog', 'In file poem.txt', 'With text:', 'How public, like a frog'], code: 0 } }],
      after: 'Same output, better shape. The settings now live in one value, and a later step can make `build` say no.',
    },
    {
      kind: 'live', name: 'build_result', title: 'build can say no',
      goal: 'Step 4 of 11. A person who forgets the arguments should get a message, not a crash. Change `build` to return `Result<Config, &\'static str>`: when `args` has fewer than 3 items it returns `Err("not enough arguments")`. In `main`, use a `match`. On `Err(err)` print `Problem parsing arguments: ` and the error, then call `process::exit(1)`.',
      hint: 'What must `build` check before it reads `args[1]`? What goes after `Ok` and after `Err`? In `main`, which two branches does the `match` need, and what does each one give back?',
      files: poem,
      runs: [
        { args: ['frog', 'poem.txt'], expect: { stdout: ['Searching for frog', 'With text:'], code: 0 } },
        { args: [], expect: { stdout: ['Problem parsing arguments: not enough arguments'], code: 1 } },
      ],
      after: 'No crash any more: a bad call gives a message and the exit code 1. The page showed you that code. A program that works prints 0.',
    },
    {
      kind: 'live', name: 'run_result', title: 'run, and the question mark', worked: [C.r4b],
      goal: 'Step 5 of 11. A missing file is also a normal problem, not a bug. Move the file reading into a function `run(config: Config) -> Result<(), Box<dyn Error>>` that reads the file with `?`, prints `With text:` and the text, and returns `Ok(())`. In `main`, call `run`. If it gives back an `Err(e)`, print `Application error: ` and the error, then `process::exit(1)`. (The two lines `Searching for ...` can stay in `main`.)',
      hint: 'What does `?` do when the file is missing? What does `run` give back when all went well? `if let Err(e) = run(config)` runs only for which case?',
      files: poem,
      runs: [
        { args: ['frog', 'poem.txt'], expect: { stdout: ['With text:', 'How public, like a frog'], code: 0 } },
        { args: ['frog', 'nofile.txt'], expect: { stdout: ['Application error: No such file or directory (os error 2)'], code: 1 } },
      ],
      after: 'A missing file now gives a message and exit code 1 instead of a panic. `main` is small: it builds, runs, and reports.',
    },
    {
      kind: 'live', name: 'search_red', title: 'A test that fails first', worked: [C.r5],
      goal: 'Step 6 of 11. Test first. Add `fn search<\'a>(query: &str, contents: &\'a str) -> Vec<&\'a str>` and make it a stub: its body is just `vec![]`. Then write your own test in a `mod tests` with `#[cfg(test)]`. Query `duct`. Text: the three lines `Rust:`, `safe, fast, productive.`, `Pick three.`. The answer must be the middle line. Press Run: the test must FAIL (`0 passed; 1 failed`). That red result is the goal of this step.',
      hint: 'What goes in front of `mod tests`, and what goes in front of the test function? What do you write first inside the test: the text, or the call? Which macro compares what you expect with what `search` gave?',
      files: poem, source: [{ has: '#[test]' }, { has: 'fn search' }],
      runs: [{ test: true, expect: { stdoutMatch: [' 0 passed; [1-9]\\d* failed'], stdout: ['productive'], code: 101 } }],
      after: 'Red is good here. The report shows `left` (what you expect) and `right` (what `search` gave). Next you make it green.',
    },
    {
      kind: 'live', name: 'search_green', title: 'The real search',
      goal: 'Step 7 of 11. Make the test pass: write the real `search`. Start with an empty `Vec`, go through `contents.lines()`, and keep each line that `contains(query)`. Then change `run`: print every line that `search` finds, one per line, and nothing else. Remove the `With text:` print and the two `Searching for ...` lines from the program.',
      hint: 'What do you create before the loop, and what goes into it? Which method gives the lines of a `&str`? Which lifetime does the returned `Vec` need, and why does it not depend on `query`?',
      files: poem,
      runs: [
        { test: true, expect: { stdoutMatch: ['[1-9]\\d* passed; 0 failed'], code: 0 } },
        { args: ['frog', 'poem.txt'], expect: { stdout: ['How public, like a frog'], notStdout: ['With text', 'Searching for', 'nobody'], code: 0 } },
        { args: ['somebody', 'poem.txt'], expect: { stdout: ['How dreary to be somebody!'], notStdout: ['frog'], code: 0 } },
      ],
      after: 'Green, and `minigrep frog poem.txt` finds the one line with `frog`. Try the word `to` in your head: it finds lines with a small `to` and misses `To tell ...`. It is [[case-sensitive]]. The next two steps add a switch for that.',
    },
    {
      kind: 'live', name: 'case_insensitive', title: 'Search without caring about case',
      goal: 'Step 8 of 11. Add `fn search_case_insensitive<\'a>(query: &str, contents: &\'a str) -> Vec<&\'a str>`. It lowercases the query once and each line, but it keeps the ORIGINAL line in the results. Add a second test of your own for it: query `rUsT` must find `Rust:` and `Trust me.`. Keep your first test. The page also adds one small test of its own, named `check::page_check`.',
      hint: 'Why is the query lowercased before the loop? Which line goes into `results`: the lowercase copy or the original? What type does `to_lowercase` give back, and what must you pass to `contains`?',
      files: poem, append: HIDDEN_CI, source: [{ has: 'fn search_case_insensitive' }, { has: '#[test]', min: 2 }],
      runs: [{ test: true, expect: { stdout: ['page_check ... ok', ' 0 failed'], code: 0 } }],
      after: 'Two searches now, and both have tests. Nothing uses the new one yet: the next step lets a person choose it.',
    },
    {
      kind: 'live', name: 'ignore_case_env', title: 'Choose it with an environment variable', worked: [C.r7],
      goal: 'Step 9 of 11. Add `ignore_case: bool` to `Config`. `build` sets it from `env::var("IGNORE_CASE").is_ok()`. `run` uses `search_case_insensitive` when it is true and `search` when it is false. The page runs your program twice: without the variable, and with `IGNORE_CASE=1`.',
      hint: 'Which `Result` method turns `env::var` into a plain true or false? Where in `build` do you read it? In `run`, what kind of expression gives you one list from two possible searches?',
      files: poem,
      runs: [
        { args: ['to', 'poem.txt'], expect: { stdout: ['Are you nobody, too?', 'How dreary to be somebody!'], notStdout: ['To tell your name'], code: 0 } },
        { args: ['to', 'poem.txt'], env: { IGNORE_CASE: '1' }, expect: { stdout: ['To tell your name the livelong day', 'To an admiring bog!'], code: 0 } },
        { test: true, expect: { stdoutMatch: ['[1-9]\\d* passed; 0 failed'], code: 0 } },
      ],
      after: 'Same word, two answers: the environment variable is a setting that lives outside the program. Your tests still pass.',
    },
    {
      kind: 'live', name: 'stderr', title: 'Errors go to standard error', worked: [C.r8],
      goal: 'Step 10 of 11. Right now the two error messages are printed with `println!`, so they mix with the results. Print both of them with `eprintln!` instead. The page runs two bad calls and looks at standard output and standard error separately.',
      hint: 'Which two lines print an error message? What is the one change in each? After the change, what should stay empty on the standard output side?',
      files: poem,
      runs: [
        { args: [], expect: { stdoutEmpty: true, stderr: ['Problem parsing arguments: not enough arguments'], code: 1 } },
        { args: ['to', 'nofile.txt'], expect: { stdoutEmpty: true, stderr: ['Application error: No such file or directory (os error 2)'], code: 1 } },
      ],
      after: 'Look at the two boxes of the last run: stdout is empty, stderr has the message. A person who saves the results with `>` gets a clean file, and still sees the error on the screen. Your whole program works. One step is left: make it a real crate.',
    },
    {
      kind: 'crate',
      name: 'real_crate',
      title: 'Make it a real crate (in your terminal)',
      worked: [C.r4],
      inputs: [{ dir: 'step4', path: 'poem.txt', note: 'Make this file next to `Cargo.toml`.' }],
      goal: 'Step 11 of 11, in your terminal. Run `cargo new minigrep` and `cd minigrep`. Make `poem.txt` (below) next to `Cargo.toml`. Cut your page file in two. `src/lib.rs` gets `Config`, `run`, `search`, `search_case_insensitive` and the tests, all marked `pub` where `main` needs them. `src/main.rs` keeps only `main`, and starts with `use minigrep::Config;` (the library is named after the package) and calls `minigrep::run`. Then run the commands below and compare.',
      hint: 'Which items does `main.rs` use from the library? Which of them need `pub`: the struct, its fields, `build`, `run`? Does `main.rs` still need `use std::fs;`? Which tests stay in `lib.rs`?',
      cmds: [
        { dir: 'step4', cmd: 'cargo test', contains: ['2 passed; 0 failed'] },
        { dir: 'step4', cmd: 'cargo run -- to poem.txt', contains: ['Are you nobody, too?', 'How dreary to be somebody!'] },
        { dir: 'step4', cmd: 'IGNORE_CASE=1 cargo run -- to poem.txt', contains: ['To tell your name the livelong day', 'To an admiring bog!'] },
        { dir: 'step4', cmd: 'cargo run -- to poem.txt > output.txt; cat output.txt', contains: ['Are you nobody, too?'] },
        { dir: 'step4', cmd: 'cargo run -- to nofile.txt > output.txt; echo "--- output.txt holds:"; cat output.txt', contains: ['Application error', '--- output.txt holds:'] },
      ],
      after: 'Read the last two commands again. The results go to the file. The error does not: it shows on the screen, because `eprintln!` writes to [[standard error]], and `>` only catches standard output. `cargo test` runs the tests of the library. Your minigrep is done. Keep the crate for chapter 13.',
      files: [{ dir: 'step4', path: 'src/lib.rs' }, { dir: 'step4', path: 'src/main.rs' }],
    },
  ],
};
