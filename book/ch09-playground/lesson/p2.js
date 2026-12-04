// p2 (9.2): Result, Ok and Err, match on both, match on the kind of a ParseIntError. E0308 (arms differ).
const r = String.raw;
module.exports = {
  id: 'p2', brown: '9.2', title: 'Result: a value, or the reason it failed',
  focus: 'Some failures are expected: a user types text that is not a number. For those the program does not panic. It gets a [[Result]] and decides what to do.',
  hook: {
    id: 'h1', expect: { stdout: 'Ok(42)\nErr(ParseIntError { kind: InvalidDigit })\n' },
    code: r`use std::num::ParseIntError;

fn main() {
    let good: Result<i32, ParseIntError> = "42".parse();
    let bad: Result<i32, ParseIntError> = "4x2".parse();
    println!("{:?}", good);
    println!("{:?}", bad);
}
`,
    ask: 'The method `parse` turns text into a number. Here one text is a number and one is not. What do you think each line prints? Does the second line crash the program?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'ok\nempty\nbad digit\nother\n' },
      code: r`use std::num::{IntErrorKind, ParseIntError};

fn describe(s: &str) -> &str {
    let result: Result<i32, ParseIntError> = s.parse();
    match result {
        Ok(_) => "ok",
        Err(e) => match e.kind() {
            IntErrorKind::Empty => "empty",
            IntErrorKind::InvalidDigit => "bad digit",
            _ => "other",
        },
    }
}

fn main() {
    println!("{}", describe("42"));
    println!("{}", describe(""));
    println!("{}", describe("4x"));
    println!("{}", describe("99999999999"));
}
`,
      read: [
        '`parse` gives back a [[Result]]. It is an enum with two variants: `Ok(value)` when it worked and `Err(error)` when it did not. You open it with `match`, like the enums of ch6.',
        'In the `Err` arm, `e` is a `ParseIntError`. Its method `e.kind()` says why the text failed: `IntErrorKind::Empty` for no text, `InvalidDigit` for a wrong character. The `_` arm catches every other reason.',
        'Nothing crashes. Every outcome has an arm, so the program decides what to do. That is the way to treat a failure that can happen in normal use.',
      ],
      words: [
        ['Result', 'An enum with two variants: `Ok(value)` for success and `Err(error)` for failure. A function that can fail returns one.'],
      ] },
    { id: 'w2', text: true,
      code: r`describe("42")           parse -> Ok(42)                    -> "ok"
describe("")             parse -> Err, kind Empty           -> "empty"
describe("4x")           parse -> Err, kind InvalidDigit    -> "bad digit"
describe("99999999999")  parse -> Err, kind PosOverflow     -> "other"   (the _ arm)
`,
      read: [
        'Read it as four runs of the same function. Each line shows what `parse` gives back and which arm of the `match` takes it.',
        'The last text is all digits, but it is too big for an `i32`. That is a different reason, so it falls into the `_` arm.',
        'Panic is for a bug: something that should never happen. `Result` is for a failure that can happen in normal use, like text that is not a number.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'ok\nempty\nbad digit\nother\n' },
      code: r`use std::num::{IntErrorKind, ParseIntError};

fn describe(s: &str) -> &str {
    let result: Result<i32, ParseIntError> = s.parse();
    match result {
        Ok(_) => "ok",
        Err(e) => match e.kind() {
            IntErrorKind::Empty => "empty",
            IntErrorKind::InvalidDigit => "bad digit",
            _ => "other",
        },
    }
}

fn main() {
    println!("{}", describe("42"));
    println!("{}", describe(""));
    println!("{}", describe(" 7"));
    println!("{}", describe("99999999999"));
}
`,
      ask: 'This is the worked example with one change: the third text is now `" 7"`, a space and then a seven. What does the program print?',
      options: ['ok, empty, ok, other, because the space is ignored', 'ok, empty, bad digit, other', 'ok, empty, empty, other, because a space counts as no text', 'It panics on the third call'], answer: 1,
      say: '`parse` does not skip spaces. The space is not a digit, so the kind is `InvalidDigit` and the arm prints `bad digit`. Nothing panics: the `Err` is handled by the `match`.',
      twin: {
        id: 'q1t', expect: { stdout: '42\n-1\n-10\n' },
        code: r`use std::num::ParseIntError;

fn double(s: &str) -> i32 {
    let result: Result<i32, ParseIntError> = s.parse();
    match result {
        Ok(n) => n * 2,
        Err(_) => -1,
    }
}

fn main() {
    println!("{}", double("21"));
    println!("{}", double("abc"));
    println!("{}", double("-5"));
}
`,
        ask: 'Different program, same idea. Follow each call. What does it print?',
        options: ['42, -1 and 10', '42, -1 and -10', '42, then a panic on `abc`', '21, -1 and -5'], answer: 1,
        say: '"21" parses, so the `Ok` arm gives 42. "abc" fails, so the `Err` arm gives -1. "-5" is a valid number, so it is doubled to -10.' } },
    { id: 'q2', text: true,
      code: r`// the user types abc, but a number was asked for
let result: Result<i32, ParseIntError> = text.parse();
`,
      ask: 'A program asks the user for a number, and the user types `abc`. Which way fits best?',
      options: ['Panic: the program is broken, so it should stop', 'Give back an `Err`, so the code that called can decide what to do', 'Quietly use 0, and say nothing', 'Stop the compiler, because the text is wrong'], answer: 1,
      say: 'Bad user text is an expected failure, not a bug in the program. A `Result` lets the caller decide: ask again, use a default, or report it.' },
  ],
  rules: [
    '`parse` gives back a `Result`: `Ok(value)` or `Err(error)`.',
    'Open a `Result` with `match`. Every arm must give the same type.',
    '`e.kind()` on a `ParseIntError` says why: `IntErrorKind::Empty`, `InvalidDigit`, and `_` for the rest.',
    'Panic for a bug. Use `Result` for a failure that can happen in normal use.',
    '`E0308` = two arms of a `match` give different types.',
  ],
  codes: [
    '`E0308` = the arms of a `match` give different types, or a value has a different type than expected.',
  ],
  bug: {
    id: 'b1', title: 'Match arms of different types', expect: 'E0308',
    brief: 'The program should print 12. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::num::ParseIntError;

fn main() {
    let text = "12";
    let result: Result<i32, ParseIntError> = text.parse();
    let n = match result {
        Ok(n) => n,
        Err(_) => "bad",
    };
    println!("{}", n);
}
`,
    options: [
      { label: 'Change `Err(_)` to `Err(e)`', patch: [['Err(_) => "bad"', 'Err(e) => "bad"']],
        why: 'The name in the pattern does not change what the arm gives back. The arm still gives a text where the other gives a number.' },
      { label: 'Change `Result<i32, ParseIntError>` to `Result<f64, ParseIntError>`', patch: [['Result<i32, ParseIntError>', 'Result<f64, ParseIntError>']],
        why: 'The number type changes, but the `Err` arm still gives a text. A `match` needs one type from all its arms.' },
      { label: 'Change `"bad"` to `0`', patch: [['Err(_) => "bad"', 'Err(_) => 0']], expect: { stdout: '12\n' }, correct: true,
        why: 'All arms of one `match` must give the [[same type]]. The `Ok` arm gives an `i32`, so the `Err` arm gives a number too.' },
      { label: 'Remove the `Err` arm', patch: [['        Err(_) => "bad",\n', '']],
        why: 'A `match` must cover every variant of the `Result`. Without the `Err` arm, a failed parse has no arm to go to.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does `parse` give back, and why is a `Result` better than a panic for text typed by a user?',
    ref: '`parse` gives back a `Result`: `Ok` with the number, or `Err` with the reason it failed. Bad user text can happen in normal use, so the program should not stop. With a `Result` it matches on both arms and decides what to do, such as a default or an error message.',
    points: ['parse gives back a Result (Ok or Err)', 'match handles both arms, and they give the same type', 'bad user text is an expected failure, so the program decides instead of panicking'],
  },
};
