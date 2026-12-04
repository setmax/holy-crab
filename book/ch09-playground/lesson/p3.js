// p3 (9.2): unwrap and expect. A shortcut that panics on Err. Shape of p2.
const r = String.raw;
module.exports = {
  id: 'p3', brown: '9.2', title: 'unwrap and expect: a shortcut that may panic',
  focus: 'A [[Result]] can be opened with `match`, or with a shortcut. `unwrap` gives back the value of an `Ok`, and it [[panics]] on an `Err`.',
  hook: {
    id: 'h1', expect: { panic: 'called `Result::unwrap()` on an `Err` value' },
    code: r`use std::num::ParseIntError;

fn main() {
    let first: Result<i32, ParseIntError> = "8".parse();
    println!("{}", first.unwrap());
    let second: Result<i32, ParseIntError> = "x".parse();
    println!("{}", second.unwrap());
}
`,
    ask: 'The line `first.unwrap()` takes the number out of an `Ok`. The line `second.unwrap()` gets an `Err`. Does it give back a number, or does the program stop?',
  },
  worked: [
    { id: 'w1', expect: { panic: 'the age must be a number: ParseIntError { kind: InvalidDigit }' },
      code: r`use std::num::ParseIntError;

fn main() {
    let good: Result<i32, ParseIntError> = "5".parse();
    println!("{}", good.unwrap());
    let bad: Result<i32, ParseIntError> = "five".parse();
    println!("{}", bad.expect("the age must be a number"));
    println!("done");
}
`,
      read: [
        '[[unwrap]] gives back the value of an `Ok`. On an `Err` it panics, and the message is the text that Rust writes itself.',
        '[[expect]] does the same, but the panic message starts with the text you put in the brackets. It is the same stop with a label.',
        'Both are shortcuts for a `match` that panics in the `Err` arm. Neither one handles the error, so the program still stops.',
      ],
      words: [
        ['unwrap', 'A method on a `Result` or an `Option`. It gives back the value inside, or panics if there is no value.'],
        ['expect', 'The same as `unwrap`, but you give the panic message yourself: `expect("text")`.'],
      ] },
    { id: 'w2', text: true,
      code: r`main() reads "five" with parse -> Err(ParseIntError)
  bad.expect("the age must be a number")
  error output:  the age must be a number: ParseIntError { kind: InvalidDigit }
  exit status:   101       the line println!("done") never runs
`,
      read: [
        'Read it as a time line from top to bottom. The `parse` gives an `Err`, and `expect` turns it into a panic.',
        'The message is your text, then a colon, then the error. It goes to the error output, and the exit status is 101.',
        'The line after the panic never runs. The shortcut did not handle the error; it stopped the program.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { panic: 'called `Result::unwrap()` on an `Err` value: ParseIntError { kind: InvalidDigit }' },
      code: r`use std::num::ParseIntError;

fn main() {
    let good: Result<i32, ParseIntError> = "5".parse();
    println!("{}", good.unwrap());
    let bad: Result<i32, ParseIntError> = "five".parse();
    println!("{}", bad.unwrap());
    println!("done");
}
`,
      ask: 'This is the worked example with one change: `bad.expect("the age must be a number")` is now `bad.unwrap()`. What does the error output say, and what is the exit status?',
      options: ['It does not compile: `unwrap` cannot be used on a `Result`', 'The error output is empty, and the exit status is 0', 'The error output says "called `Result::unwrap()` on an `Err` value", and the exit status is 101', 'The error output says "the age must be a number", and the exit status is 101'], answer: 2,
      say: '`unwrap` has no text of its own, so Rust writes its own message. Only `expect` adds your text. Both stop the program with status 101.',
      twin: {
        id: 'q1t', expect: { stdout: '10\nend\n' },
        code: r`fn main() {
    let a: Option<i32> = Some(7);
    let b: Option<i32> = Some(3);
    println!("{}", a.unwrap() + b.unwrap());
    println!("end");
}
`,
        ask: 'Different program, same idea. Both values are `Some`, so `unwrap` takes each value out. What does the program print?',
        options: ['It prints `10` and then `end`', 'It panics at once, because `unwrap` always panics', 'It does not compile: `unwrap` needs a `Result`', 'It prints `7`, then panics on `b`'], answer: 0,
        say: 'On a `Some` the value is taken out and nothing panics. `a` is 7 and `b` is 3, so the sum is 10. Then `end` prints.' } },
    { id: 'q2', text: true,
      code: r`let n: i32 = "7x".parse().expect("bad number");
`,
      ask: 'The text is `7x`, not a number. What does this line do?',
      options: ['`n` becomes 0, and the program goes on', 'It asks the user for another number', 'It prints an `Err` and goes on, because `expect` never stops the program', 'It panics, and the error output starts with "bad number"'], answer: 3,
      say: '`expect` panics on an `Err`, and the message starts with your text. The line never gives `n` a value, because the program stops first.' },
  ],
  rules: [
    '`unwrap()` gives back the value of an `Ok` or a `Some`, and panics on an `Err` or a `None`.',
    '`expect("text")` does the same, and its panic message starts with your text.',
    'Both stop the program. They do not handle the error: they are a shortcut for a `match` that panics.',
    'Use `match` when the program must handle a bad value. `unwrap` and `expect` are for quick tests and examples.',
  ],
  codes: [],
  bug: {
    id: 'b1', title: 'A run-time panic from unwrap on Err',
    expect: { panic: 'called `Result::unwrap()` on an `Err` value' },
    brief: 'The program should print 12 for "12", and 0 for "none". It builds, but it panics when it runs. Read the message first, then pick the fix.',
    code: r`use std::num::ParseIntError;

fn read_count(text: &str) -> i32 {
    let result: Result<i32, ParseIntError> = text.parse();
    result.unwrap()
}

fn main() {
    println!("{}", read_count("12"));
    println!("{}", read_count("none"));
}
`,
    options: [
      { label: 'Change `result.unwrap()` to `result.expect("bad count")`', patch: [['    result.unwrap()', '    result.expect("bad count")']],
        why: 'The message changes, but `expect` still panics on this `Err`. The program still stops.' },
      { label: 'Change `read_count("none")` in `main` to `read_count("0")`', patch: [['read_count("none")', 'read_count("0")']],
        why: 'This changes the input in `main`, not the function: any other text that is not a number still panics.' },
      { label: 'Change `result.unwrap()` to `result.unwrap() + 0`', patch: [['    result.unwrap()', '    result.unwrap() + 0']],
        why: 'Adding zero does not change the panic: the `unwrap` runs first, and it still stops on the `Err`.' },
      { label: 'Change `result.unwrap()` to a `match` that gives 0 for `Err`', patch: [['    result.unwrap()', '    match result {\n        Ok(n) => n,\n        Err(_) => 0,\n    }']], expect: { stdout: '12\n0\n' }, correct: true,
        why: 'A [[match]] handles the `Err` arm, so the function gives 0 and the program never panics.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does `unwrap` do on an `Err`, what does `expect` add, and what is a safer way to handle a bad number from the user?',
    ref: '`unwrap` gives back the value of an `Ok` and panics on an `Err`. `expect("text")` does the same and puts your text in the panic message. For a bad number from the user, use `match`, handle the `Err` with a default or a message, and the program does not stop.',
    points: ['unwrap gives back the value of an Ok and panics on an Err', 'expect adds your own text to the panic message', 'match handles the Err, so the program does not stop'],
  },
};
