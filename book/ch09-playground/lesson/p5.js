// p5 (9.2): Box<dyn Error>. One return type for two kinds of error; ? converts each one. E0277 (a ? cannot convert the error).
const r = String.raw;
module.exports = {
  id: 'p5', brown: '9.2', title: 'Box<dyn Error>: one return type for two kinds of error',
  focus: 'A function can fail in more than one way: the text is not a number, or the number is not allowed. Its return type must hold both. A fixed phrase does that: [[Box<dyn Error>]].',
  hook: {
    id: 'h1', expect: { stdout: 'Ok(42)\nErr(ParseIntError { kind: InvalidDigit })\n' },
    code: r`use std::num::ParseIntError;

fn double(s: &str) -> Result<i32, ParseIntError> {
    let n: i32 = s.parse()?;
    Ok(n * 2)
}

fn main() {
    println!("{:?}", double("21"));
    println!("{:?}", double("x"));
}
`,
    ask: 'This function can fail in one way only: the text is not a number. Now suppose it must also refuse a negative result, with a plain text message. What single return type could hold both kinds of failure?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'sum: 5\nerror: invalid digit found in string\nerror: negative number\n' },
      code: r`use std::error::Error;

fn check_positive(n: i32) -> Result<i32, String> {
    if n < 0 {
        return Err(String::from("negative number"));
    }
    Ok(n)
}

fn add_positive(a: &str, b: &str) -> Result<i32, Box<dyn Error>> {
    let x: i32 = a.parse()?;
    let y: i32 = b.parse()?;
    let total = check_positive(x + y)?;
    Ok(total)
}

fn main() {
    match add_positive("2", "3") {
        Ok(n) => println!("sum: {}", n),
        Err(e) => println!("error: {}", e),
    }
    match add_positive("x", "3") {
        Ok(n) => println!("sum: {}", n),
        Err(e) => println!("error: {}", e),
    }
    match add_positive("-4", "1") {
        Ok(n) => println!("sum: {}", n),
        Err(e) => println!("error: {}", e),
    }
}
`,
      read: [
        'The return type `Result<i32, [[Box<dyn Error>]]>` can hold any kind of error. The parse gives a `ParseIntError`, and `check_positive` gives a `String`. Both fit in the same return type.',
        'Each `?` hands its error back early, so the rest of `add_positive` does not run. Rust changes the error into the box on the way out, and you do not write that change.',
        'In `main`, `match` opens the result. `{}` prints the message of either kind of error the same way.',
      ],
      words: [
        ['Box<dyn Error>', 'A fixed phrase for a return type that holds any kind of error. Use it with `use std::error::Error;`.'],
      ] },
    { id: 'w2', text: true,
      code: r`add_positive("2", "3")     parse 2 ok, parse 3 ok, check 5 ok        -> sum: 5
add_positive("x", "3")     parse "x" fails: ParseIntError            -> error: invalid digit found in string
add_positive("-4", "1")    parse -4 ok, parse 1 ok, check -3 fails:  -> error: negative number
                           a String error
`,
      read: [
        'Read it as three runs of the same function. Each line lists the steps in order and stops at the first `?` that gives an error.',
        'The second run fails on the first parse, so the other steps never run. The error that comes back is a `ParseIntError`.',
        'The third run fails in `check_positive`, with a `String`. Both errors come back through the same `Box<dyn Error>` type.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'sum: 5\nerror: invalid digit found in string\nerror: invalid digit found in string\n' },
      code: r`use std::error::Error;

fn check_positive(n: i32) -> Result<i32, String> {
    if n < 0 {
        return Err(String::from("negative number"));
    }
    Ok(n)
}

fn add_positive(a: &str, b: &str) -> Result<i32, Box<dyn Error>> {
    let x: i32 = a.parse()?;
    let y: i32 = b.parse()?;
    let total = check_positive(x + y)?;
    Ok(total)
}

fn main() {
    match add_positive("2", "3") {
        Ok(n) => println!("sum: {}", n),
        Err(e) => println!("error: {}", e),
    }
    match add_positive("x", "3") {
        Ok(n) => println!("sum: {}", n),
        Err(e) => println!("error: {}", e),
    }
    match add_positive("-4", "x") {
        Ok(n) => println!("sum: {}", n),
        Err(e) => println!("error: {}", e),
    }
}
`,
      ask: 'This is the worked example with one change: the third call is now `add_positive("-4", "x")`. What does the third line print?',
      options: ['error: negative number, because the check runs first', 'error: invalid digit found in string, because `b` is parsed before the check runs', 'It does not compile: a String error cannot go into a Box<dyn Error>', 'It panics on the parse of "-4"'], answer: 1,
      say: 'The two parses come first. "x" fails on the second parse, so the function returns at once. The check on the sum never runs, and the message is the parse error.',
      twin: {
        id: 'q1t', expect: { stdout: 'n is 12\n' },
        code: r`use std::error::Error;

fn main() -> Result<(), Box<dyn Error>> {
    let n: i32 = "12".parse()?;
    println!("n is {}", n);
    let m: i32 = "1x".parse()?;
    println!("m is {}", m);
    Ok(())
}
`,
        ask: 'Different program, same idea. `main` itself returns `Result<(), Box<dyn Error>>`, so it can use `?`. What does the program print to the normal output, and does the second `println!` run?',
        options: ['n is 12, then m is 12 too, and the exit status is 0', 'n is 12, then it stops: the error goes to the error output and the exit status is 1', 'It does not compile: main cannot use `?`', 'It prints nothing, because the error is found before the first line'], answer: 1,
        say: 'The first parse works and prints `n is 12`. The second parse fails, so `?` returns the error from `main`. The second `println!` does not run. Rust prints the error to the error output and ends with status 1.' } },
    { id: 'q2', text: true,
      code: r`// a parse can fail with a ParseIntError, and a check can fail with a String
// one function must return an error of either kind
`,
      ask: 'Which return type lets the same function use `?` on both errors?',
      options: ['Result<i32, ParseIntError>', 'Result<i32, Box<dyn Error>>', 'Result<i32, String>', 'Option<i32>'], answer: 1,
      say: 'A return type with one named error type fits only one kind. `Box<dyn Error>` is the fixed phrase for any kind of error, so both `?` lines convert into it.' },
  ],
  rules: [
    '`Box<dyn Error>` is a fixed phrase: a return type that holds any kind of error.',
    'Write `use std::error::Error;` before you use the name `Error`.',
    'Each `?` gives its error back early, and the error goes into the box.',
    'In `fn main() -> Result<(), Box<dyn Error>>`, `main` can use `?` as well.',
  ],
  codes: [
    '`E0277` = a `?` gives back an error that the return type cannot hold.',
  ],
  bug: {
    id: 'b1', title: 'A second kind of error in a fixed return type', expect: 'E0277',
    brief: 'The program should print `sum: 5`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::num::ParseIntError;

fn check_positive(n: i32) -> Result<i32, String> {
    if n < 0 {
        return Err(String::from("negative number"));
    }
    Ok(n)
}

fn add_positive(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x: i32 = a.parse()?;
    let y: i32 = b.parse()?;
    let total = check_positive(x + y)?;
    Ok(total)
}

fn main() {
    match add_positive("2", "3") {
        Ok(n) => println!("sum: {}", n),
        Err(e) => println!("error: {}", e),
    }
}
`,
    options: [
      { label: 'Change `Result<i32, ParseIntError>` to `Result<i32, String>`', patch: [['Result<i32, ParseIntError>', 'Result<i32, String>']],
        why: 'The two parse lines still give back a `ParseIntError`, and a `String` cannot take that error.' },
      { label: 'Change `let total = check_positive(x + y)?;` to `let total = check_positive(x + y);`', patch: [['    let total = check_positive(x + y)?;', '    let total = check_positive(x + y);']],
        why: '`total` is now a `Result`, not a number, so `Ok(total)` does not match the return type.' },
      { label: 'Change the return type to `Result<i32, Box<dyn Error>>` and the `use` line to `use std::error::Error;`', patch: [['use std::num::ParseIntError;', 'use std::error::Error;'], ['Result<i32, ParseIntError>', 'Result<i32, Box<dyn Error>>']], expect: { stdout: 'sum: 5\n' }, correct: true,
        why: 'A `Box<dyn Error>` return type holds [[any kind of error]], so each `?` can hand its error back, whatever kind it is.' },
      { label: 'Add `use std::error::Error;` and keep everything else', patch: [['use std::num::ParseIntError;', 'use std::num::ParseIntError;\nuse std::error::Error;']],
        why: 'A `use` line only brings a name into scope. The return type still names `ParseIntError`, so the `?` on `check_positive` has no way to fit.' },
    ],
  },
  sum: {
    ask: 'In your own words: why can one `Box<dyn Error>` return type serve two kinds of error, and what does `?` do with each one?',
    ref: '`Box<dyn Error>` is a fixed phrase for any kind of error, so one return type can hold a `ParseIntError` and a `String`. Each `?` gives its error back early, and the error is put into the box. A return type with one named error type, such as `ParseIntError`, cannot hold the other kind, and the compiler stops the build with E0277.',
    points: ['Box<dyn Error> holds any kind of error, so one return type fits both', '? gives its error back early, and the error goes into the box', 'a return type with one named error type fails with E0277'],
  },
};
