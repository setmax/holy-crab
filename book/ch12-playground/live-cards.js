// Teaching moments (read cards) for the in-page live steps of ch12. Added 2026-11-17 after the owner said the first card was confusing
// (Fable guidance): every demo shows the COMMAND, the real output, and what it means. `demos` = [{ args, env }]: build.js compiles the card
// code, runs it once per demo and keeps the real stdout, stderr and exit code; the page shows `$ [ENV=x ]minigrep args` above each result.
const C = require('./read-cards.js');

module.exports = {
  r1: {
    id: 'r1', title: 'Reading what you type after the program name',
    code: 'use std::env;\n\nfn main() {\n    let args: Vec<String> = env::args().collect();\n    println!("the program got {} item(s)", args.len());\n\n    if args.len() > 1 {\n        println!("item 1 is {}", args[1]);\n    }\n}\n',
    demos: [{ args: [] }, { args: ['frog', 'poem.txt'] }],
    expect: { stdout: 'the program got 1 item(s)\n' },
    read: [
      'When you type `minigrep frog poem.txt` in a terminal, the shell cuts the line at the spaces and hands your program a list of words. `env::args()` gives you that list, and `.collect()` puts it in a `Vec<String>`. {{early:iterator}}',
      'First run: we typed nothing after the program name, and the list still has 1 item. So item 0 is, by convention, [[the program\'s own name]].',
      'Second run: we typed `frog poem.txt`, so the list has 3 items. Item 1 is `frog`, item 2 is `poem.txt`. We count from 0, so `args[1]` is the first word YOU typed.',
    ],
    words: [
      ['env::args', 'every word of the command line, one `String` each, [[starting with the program name]]'],
      ['collect', 'gather items into a `Vec`; the type on the left says which kind of collection'],
    ],
  },
  r3: { ...C.r3, title: 'Reading a file' },
  r4a: {
    id: 'r4a', title: 'Leaving with an exit code',
    code: 'use std::process;\n\nfn main() {\n    println!("before");\n    process::exit(3);\n}\n',
    demos: [{ args: [] }],
    expect: { stdout: 'before\n' },
    read: [
      '`process::exit(3)` stops the program on the spot. Nothing after it runs. The number is the program\'s [[exit code]].',
      'A program that worked ends with code 0. Any other number means "something went wrong". The shell, and other programs, read this number.',
      'The page shows the exit code after every run. In the next step your program leaves with code 1 when it is called the wrong way.',
    ],
    words: [['process::exit', 'stops the program at once with the exit code you give; [[0 means fine]], anything else means a problem']],
  },
  r4b: { ...C.r4b, title: 'Passing an error up to main' },
  r7e: {
    id: 'r7e', title: 'A setting from outside: an environment variable',
    code: 'use std::env;\n\nfn main() {\n    let on = env::var("DEMO_SWITCH").is_ok();\n    println!("the switch is on: {on}");\n}\n',
    demos: [{ args: [] }, { args: [], env: { DEMO_SWITCH: '1' } }],
    expect: { stdout: 'the switch is on: false\n' },
    read: [
      'An environment variable is a setting that lives outside your program, in the shell. You set it in front of the command, like in the second run: `DEMO_SWITCH=1 minigrep`.',
      '`env::var("NAME")` gives `Ok(value)` when the variable is set and `Err` when it is not.',
      '`.is_ok()` turns that into a plain `true` or `false`. First run: not set, `false`. Second run: set, `true`.',
    ],
    words: [
      ['environment variable', 'a named setting kept by the shell and handed to every program it starts'],
      ['is_ok', 'true when a `Result` is `Ok`'],
    ],
  },
  r8: {
    ...C.r8, title: 'Two places to write: stdout and stderr',
    demos: [{ args: [] }],
    read: [
      'A program can write to two places. `println!` writes to [[standard output]] (stdout). `eprintln!` writes to [[standard error]] (stderr). In a terminal both show up on the screen.',
      'Below, the page shows the two places in two boxes. The first message went to stdout, the second to stderr.',
      'The difference matters when a person saves the output: `minigrep frog poem.txt > output.txt` puts the results in the file, and the error messages [[still show on the screen]].',
    ],
  },
};
