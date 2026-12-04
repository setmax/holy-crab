// Chapter 12 project: "minigrep", 12 steps IN THE PAGE (one file that grows, real run on this Mac) + 1 final step in the terminal (a real crate).
// Rewritten 2026-11-17 (Fable's CryptoZombies-style plan), rewritten again the same day after the owner's feedback: say what the app is for,
// a small teaching moment (command + real output) before each NEW thing, tasks as questions, 12 smaller steps. Teaching cards: live-cards.js. Older versions: parked/project-6-steps.js (6 test boxes),
// parked/project-4-crate-checkpoints.js (4 terminal checkpoints). Plan: the chapter plan (private).
//
// kind 'live': the learner edits main.rs in the page and presses Run. The page sends the code to /api/learn/run with `files` + `runs`.
//   live/stepN.rs = the reference code that ends step N (build.js runs it and proves it passes; the code of step N-1 must FAIL this step).
//   files:  extra files next to main.rs (name -> path inside live/)
//   runs:   [{ args, env, test, expect }]  test:true = run the test binary (rustc --test)
//   expect: { stdout:[has], notStdout:[hasnt], stdoutMatch:[regex], stdoutEmpty, stderr:[has], notStderr:[hasnt], code }
//   source: [{ has, min }]  text the learner's code must contain (min times, default 1) - for refactors that change no output
//   job:    which of the six jobs of the app this step is about (shown above the goal)
//   tools:  [[name, text]] std functions the step needs, shown as a box (no drill)
//   append: code the page adds after the learner's code before every run (a hidden check test)
// kind 'crate': the learner does it in a terminal (see build.js buildCrate).
const C = require('./live-cards.js');

const poem = { 'poem.txt': 'poem.txt' };
const POEM_NOTE = 'The file `poem.txt` is already next to your program here. It holds a short poem: 8 lines, and the word `frog` is in one of them.';
const HIDDEN_CI = '\n#[cfg(test)]\nmod check {\n    use super::*;\n\n    #[test]\n    fn page_check() {\n        let found = search_case_insensitive("rUsT", "Rust:\\nsafe\\nTrust me.");\n        assert_eq!(vec!["Rust:", "Trust me."], found);\n    }\n}\n';
const N = 13;
const J = ['read the word and the file name you type', 'read the file', 'print only the lines that have the word', 'say clearly when you forgot an input or the file is missing', 'ignore upper or lower case when you ask it to', 'print error messages apart from the results'];
const job = (n) => `Job ${n} of 6: ${J[n - 1]}.`;

module.exports = {
  title: 'minigrep',
  intro: 'In this chapter you write `minigrep`, a small program you run in a terminal. You type `minigrep frog poem.txt` and it prints every line of `poem.txt` that has the word `frog`. By the end it does six jobs:\n1. read the word and the file name you type\n2. read the file\n3. print only the lines that have the word\n4. say clearly when you forgot an input or the file is missing\n5. ignore upper or lower case when you ask it to\n6. print error messages apart from the results\n\nAbout the command lines you will see: `minigrep frog poem.txt` means "run your finished program with the two inputs `frog` and `poem.txt`". In your own terminal you would write `cargo run -- frog poem.txt`: cargo builds the program and runs it, and `--` means "what comes next goes to my program". In this page there is no terminal, so the page builds your code and runs it with those inputs, and `$ minigrep ...` is only the label of that run.\n\nEach step does one job, or a small piece of one. When a step needs something you have not seen yet, a short demo comes first: a command, its real output, and what it means. Then you write the code in the editor and press **Run**: the page compiles your program on this Mac, runs it, and checks what it printed. The next step opens when this one passes, and it starts from your own code. The last step is in your terminal: you turn the finished file into a real crate for chapter 13.',
  steps: [
    {
      kind: 'live', name: 'args', title: 'Read the two inputs', worked: [C.r1], job: job(1),
      goal: `Step 1 of ${N}. Our program will be started like this: \`minigrep frog poem.txt\`. The demo showed that your program receives a list of words, and that item 1 and item 2 are the two you typed. Your first piece: take [[the word and the file name]] out of that list and print them as two lines: \`Searching for frog\` and \`In file poem.txt\` (with the real values). Do not touch the file yet. ${POEM_NOTE}`,
      hint: 'Which items of the list are the word and the file name? What did the demo show about item 0? Which `use` line brings `env` in?',
      starter: 'fn main() {\n    \n}\n', files: poem,
      runs: [{ args: ['frog', 'poem.txt'], expect: { stdout: ['Searching for frog', 'In file poem.txt'], code: 0 } }],
      after: 'Your program can see what you typed. Next it reads the file.',
    },
    {
      kind: 'live', name: 'read_file', title: 'Read the file', worked: [C.r3], job: job(2),
      goal: `Step 2 of ${N}. Now the file. After the two lines, [[read the whole file]] and print its text: first a line \`With text:\`, then the text of \`poem.txt\`.`,
      hint: 'Which function from the demo gives back all the text of a file? What does it return, and what does `expect` do with that? Do you need another `use` line?',
      files: poem,
      runs: [{ args: ['frog', 'poem.txt'], expect: { stdout: ['Searching for frog', 'With text:', 'How public, like a frog', 'To an admiring bog!'], code: 0 } }],
      after: 'Now it reads a real file. The poem is the test data for the rest of the project.',
    },
    {
      kind: 'live', name: 'config_struct', title: 'Keep the inputs together',
      goal: `Step 3 of ${N}. Look at \`main\`: it holds the word, the file name, and the reading. A real program keeps its settings in one place. These two inputs are your program\'s [[config]]. Think: what could hold two pieces of text that belong together? Make that type, name it \`Config\`, and fill it from the list in \`main\`. Then use it where you print and where you read the file. A good field name for the word is \`query\`, and \`file_path\` for the file. The program must print exactly what it printed before.`,
      hint: 'Your two inputs belong together. Could one struct with two fields hold them? What type should each field be if the struct owns its text? The list only lends you its words: how do you get your own copy of a `String`?',
      files: poem, source: [{ has: 'struct Config' }],
      runs: [{ args: ['frog', 'poem.txt'], expect: { stdout: ['Searching for frog', 'In file poem.txt', 'With text:', 'How public, like a frog'], code: 0 } }],
      after: 'Same output, better shape: the settings live in one value.',
    },
    {
      kind: 'live', name: 'config_build', title: 'A function that builds the Config',
      goal: `Step 4 of ${N}. Where should the code that fills a \`Config\` live: in \`main\`, or next to the type? Move it into a function that belongs to \`Config\`, call it \`build\`. It takes the list of arguments and gives back a \`Config\`. \`main\` only calls it. Same output as before.`,
      hint: 'Which block gives a type its own functions? What does `build` take: the list of arguments, lent to it (a slice of `String`s)? What does it give back?',
      files: poem, source: [{ has: 'impl Config' }, { has: 'fn build' }, { has: 'Config::build' }],
      runs: [{ args: ['frog', 'poem.txt'], expect: { stdout: ['Searching for frog', 'In file poem.txt', 'With text:', 'How public, like a frog'], code: 0 } }],
      after: 'Same output again. `main` got smaller, and the next step can make `build` say no.',
    },
    {
      kind: 'live', name: 'build_result', title: 'build can say no', worked: [C.r4a], job: job(4),
      goal: `Step 5 of ${N}. What if the person types only one word, or nothing? Today the program crashes. A good tool says what is wrong and stops. So \`build\` must be able to say no. Which return type lets a function say either "here is a Config" or "here is why not"? When the list has fewer than 3 items (the program name plus two inputs), \`build\` says no with the message \`not enough arguments\`. In \`main\`, when it says no, print \`Problem parsing arguments: \` and the message, then leave with exit code 1 (the demo showed how).`,
      hint: 'What should happen if the user types only one input? Should `build` be able to say no, and which return type lets it? How does `main` tell the "yes" case from the "no" case: what do you use to look at both?',
      files: poem,
      runs: [
        { args: ['frog', 'poem.txt'], expect: { stdout: ['Searching for frog', 'With text:'], code: 0 } },
        { args: [], expect: { stdout: ['Problem parsing arguments: not enough arguments'], code: 1 } },
      ],
      after: 'No crash any more: a wrong call gives a message and exit code 1. The page showed you that code. A program that worked ends with 0.',
    },
    {
      kind: 'live', name: 'run_result', title: 'run, and the question mark', worked: [C.r4b], job: job(4),
      goal: `Step 6 of ${N}. The other way to fail: the file is missing. Reading a file can fail, and that is normal, not a bug. Put everything the program does after building the config into its own function, \`run\`, which takes the \`Config\`. Reading the file inside \`run\` must not crash when it fails: it should pass the error up to \`main\`. Use \`Result<(), Box<dyn Error>>\` as the return type (the demo explains it). In \`main\`, when \`run\` reports an error, print \`Application error: \` and the error, then leave with exit code 1. (The two \`Searching for ...\` lines can stay in \`main\`.)`,
      hint: 'What does `run` give back when all went well, and what when it did not? What does `?` do when the file is missing? Which `if let` shape runs only for the error case?',
      files: poem,
      runs: [
        { args: ['frog', 'poem.txt'], expect: { stdout: ['With text:', 'How public, like a frog'], code: 0 } },
        { args: ['frog', 'nofile.txt'], expect: { stdout: ['Application error: No such file or directory (os error 2)'], code: 1 } },
      ],
      after: 'A missing file now gives a message and exit code 1 instead of a crash. `main` is small: it builds, runs, and reports.',
    },
    {
      kind: 'live', name: 'search_red', title: 'A test that fails first', job: job(3),
      goal: `Step 7 of ${N}. Now the main job: find the lines that have the word. We go test first. Start with a function \`search\`. It takes the word and the text (both \`&str\`) and gives back the matching lines, as a \`Vec<&str>\`. For now it is a stub that finds nothing. Then write your own test in a \`mod tests\`. The word is \`duct\`. The text is three lines: \`Rust:\`, \`safe, fast, productive.\`, \`Pick three.\`. The answer must be the middle line. Press Run: the test must FAIL (\`0 passed; 1 failed\`). A red result is the goal of this step.`,
      hint: 'The compiler may ask for a lifetime on the returned lines. Which input do the returned lines come from, the word or the text? What goes in front of `mod tests`, and in front of the test function? Which macro compares what you expect with what `search` gave?',
      files: poem, source: [{ has: '#[test]' }, { has: 'fn search' }],
      runs: [{ test: true, expect: { stdoutMatch: [' 0 passed; [1-9]\\d* failed'], stdout: ['productive'], code: 101 } }],
      after: 'Red is good here. The report shows `left` (what you expect) and `right` (what `search` gave). Next you make it green.',
    },
    {
      kind: 'live', name: 'search_green', title: 'Make the test pass', job: job(3),
      goal: `Step 8 of ${N}. Make the test go green: write the real body of \`search\`. Go through the text line by line and keep the lines that contain the word. Change nothing else yet.`,
      hint: 'What do you create before the loop to collect the matching lines? Which method gives you the lines of a `&str`? Which method asks whether a line has the word in it?',
      files: poem,
      runs: [{ test: true, expect: { stdoutMatch: ['[1-9]\\d* passed; 0 failed'], code: 0 } }],
      after: 'Green. `search` works on text in memory. The program does not use it yet.',
    },
    {
      kind: 'live', name: 'search_print', title: 'Print only the matching lines', job: job(3),
      goal: `Step 9 of ${N}. Use it. Change \`run\` so it prints each line that \`search\` finds, one per line, and nothing else. Remove the \`With text:\` print and the two \`Searching for ...\` lines.`,
      hint: 'What does `search` need as input, and does `run` already have both? What do you loop over to print the result, one line each?',
      files: poem,
      runs: [
        { test: true, expect: { stdoutMatch: ['[1-9]\\d* passed; 0 failed'], code: 0 } },
        { args: ['frog', 'poem.txt'], expect: { stdout: ['How public, like a frog'], notStdout: ['With text', 'Searching for', 'nobody'], code: 0 } },
        { args: ['somebody', 'poem.txt'], expect: { stdout: ['How dreary to be somebody!'], notStdout: ['frog'], code: 0 } },
      ],
      after: 'Your program does its main job: `minigrep frog poem.txt` finds the one line with `frog`. Try the word `to` in your head: it finds lines with a small `to` and misses `To tell ...`. It is [[case-sensitive]]. The next two steps fix that.',
    },
    {
      kind: 'live', name: 'case_insensitive', title: 'A search that ignores case', job: job(5),
      goal: `Step 10 of ${N}. Sometimes \`rUsT\` should find \`Rust:\` and \`Trust me.\`. Write a second function, \`search_case_insensitive\`, with the same inputs and the same kind of result as \`search\`, but it does not care about case. The lines in the result must be the ORIGINAL lines. Add a second test of your own for it: the word \`rUsT\` must find \`Rust:\` and \`Trust me.\`. Keep your first test. The page also adds one small test of its own, named \`check::page_check\`.`,
      hint: 'Why is it best to lowercase the word once, before the loop? Which line goes into the results, the lowercase copy or the original? What does `contains` need when the word is now a `String`?',
      tools: [['str::to_lowercase', 'gives a NEW `String` with small letters; the old text stays as it was. `"rUsT".to_lowercase()` is `"rust"`.']],
      files: poem, append: HIDDEN_CI, source: [{ has: 'fn search_case_insensitive' }, { has: '#[test]', min: 2 }],
      runs: [{ test: true, expect: { stdout: ['page_check ... ok', ' 0 failed'], code: 0 } }],
      after: 'Two searches now, and both have tests. Nothing uses the new one yet: the next step lets the person choose it.',
    },
    {
      kind: 'live', name: 'ignore_case_env', title: 'Let the person choose', worked: [C.r7e], job: job(5),
      goal: `Step 11 of ${N}. Who chooses the case-insensitive search? The person, with an environment variable (the demo showed one). Add a third setting to your config: a yes/no value. \`build\` sets it to yes when the variable \`IGNORE_CASE\` is set. \`run\` picks the search from it. The page runs your program twice: without the variable, and with \`IGNORE_CASE=1\`.`,
      hint: 'Which method turned `env::var` into a plain true or false in the demo? Which type fits a yes/no setting in the config? In `run`, what chooses one of two searches?',
      files: poem,
      runs: [
        { args: ['to', 'poem.txt'], expect: { stdout: ['Are you nobody, too?', 'How dreary to be somebody!'], notStdout: ['To tell your name'], code: 0 } },
        { args: ['to', 'poem.txt'], env: { IGNORE_CASE: '1' }, expect: { stdout: ['To tell your name the livelong day', 'To an admiring bog!'], code: 0 } },
        { test: true, expect: { stdoutMatch: ['[1-9]\\d* passed; 0 failed'], code: 0 } },
      ],
      after: 'Same word, two answers: the environment variable is a setting that lives outside the program. Your tests still pass.',
    },
    {
      kind: 'live', name: 'stderr', title: 'Errors go to standard error', worked: [C.r8], job: job(6),
      goal: `Step 12 of ${N}. Right now the two error messages are printed with \`println!\`, so they mix with the results. A person who saves the results in a file would find error text inside it. Print both messages to the other place instead. The page runs two wrong calls and looks at stdout and stderr separately.`,
      hint: 'Which two lines print an error message? Which macro writes to standard error? After the change, which box should stay empty?',
      files: poem,
      runs: [
        { args: [], expect: { stdoutEmpty: true, stderr: ['Problem parsing arguments: not enough arguments'], code: 1 } },
        { args: ['to', 'nofile.txt'], expect: { stdoutEmpty: true, stderr: ['Application error: No such file or directory (os error 2)'], code: 1 } },
      ],
      after: 'Look at the two boxes of the last run: stdout is empty, stderr has the message. A person who saves the results with `>` gets a clean file and still sees the error on the screen. All six jobs work. One step is left: make it a real crate.',
    },
    {
      kind: 'crate',
      name: 'real_crate',
      title: 'Make it a real crate (in your terminal)',
      worked: [require('./read-cards.js').r4],
      inputs: [{ dir: 'step4', path: 'poem.txt', note: 'Make this file next to `Cargo.toml`.' }],
      goal: `Step 13 of ${N}, in your terminal. Run \`cargo new minigrep\` and \`cd minigrep\`. Make \`poem.txt\` (below) next to \`Cargo.toml\`. Cut your page file in two. \`src/lib.rs\` gets \`Config\`, \`run\`, \`search\`, \`search_case_insensitive\` and the tests, all marked \`pub\` where \`main\` needs them. \`src/main.rs\` keeps only \`main\`, and starts with \`use minigrep::Config;\` (the library is named after the package) and calls \`minigrep::run\`. Then run the commands below and compare. Keep this crate: chapter 13 rewrites \`search\` with iterators, and it starts from your minigrep.`,
      hint: 'Which items does `main.rs` use from the library? Which of them need `pub`: the struct, its fields, `build`, `run`? Does `main.rs` still need `use std::fs;`? Which tests stay in `lib.rs`?',
      cmds: [
        { dir: 'step4', cmd: 'cargo test', contains: ['2 passed; 0 failed'] },
        { dir: 'step4', cmd: 'cargo run -- to poem.txt', contains: ['Are you nobody, too?', 'How dreary to be somebody!'] },
        { dir: 'step4', cmd: 'IGNORE_CASE=1 cargo run -- to poem.txt', contains: ['To tell your name the livelong day', 'To an admiring bog!'] },
        { dir: 'step4', cmd: 'cargo run -- to poem.txt > output.txt; cat output.txt', contains: ['Are you nobody, too?'] },
        { dir: 'step4', cmd: 'cargo run -- to nofile.txt > output.txt; echo "--- output.txt holds:"; cat output.txt', contains: ['Application error', '--- output.txt holds:'] },
      ],
      after: 'Read the last two commands again. The results go to the file. The error does not: it shows on the screen, because `eprintln!` writes to [[standard error]], and `>` only catches standard output. `cargo test` runs the tests of the library. Your minigrep is done.',
      files: [{ dir: 'step4', path: 'src/lib.rs' }, { dir: 'step4', path: 'src/main.rs' }],
    },
  ],
};
