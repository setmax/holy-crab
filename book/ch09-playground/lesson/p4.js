// p4 (9.2): the ? operator, and fn main() -> Result<(), E>. E0277 (? where the return type does not fit). Shape of p2.
const r = String.raw;
module.exports = {
  id: 'p4', brown: '9.2', title: 'The ? operator: pass the error up',
  focus: 'A function that can fail can pass the [[Err]] back to its caller. The `?` operator does that in one character, instead of a `match` with a `return`.',
  hook: {
    id: 'h1', expect: { stdout: 'Ok(7)\nErr(ParseIntError { kind: InvalidDigit })\n' },
    code: r`use std::num::ParseIntError;

fn add_strs(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x: Result<i32, ParseIntError> = a.parse();
    let x = match x {
        Ok(n) => n,
        Err(e) => return Err(e),
    };
    let y: Result<i32, ParseIntError> = b.parse();
    let y = match y {
        Ok(n) => n,
        Err(e) => return Err(e),
    };
    Ok(x + y)
}

fn main() {
    println!("{:?}", add_strs("2", "5"));
    println!("{:?}", add_strs("2", "five"));
}
`,
    ask: 'Each number has a `match` that sends an `Err` back with `return`. The two blocks do one job. What would make the two `match` blocks shorter? What does the program print?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'Ok(7)\nErr(ParseIntError { kind: InvalidDigit })\n' },
      code: r`use std::num::ParseIntError;

fn add_strs(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x: i32 = a.parse()?;
    let y: i32 = b.parse()?;
    Ok(x + y)
}

fn main() {
    println!("{:?}", add_strs("2", "5"));
    println!("{:?}", add_strs("2", "five"));
}
`,
      read: [
        'The [[?]] after a `Result` works like this: an `Ok` gives back the value inside, and an `Err` returns from the function at once. The lines after it do not run.',
        'A function that uses `?` must return a `Result` (or an `Option`), because the `Err` goes back to the caller as the return value.',
        '[[main returns Result]]: `fn main() -> Result<(), ParseIntError>` lets `main` use `?` too. If `main` returns an `Err`, Rust writes it to the error output and the program ends with an error.',
      ],
      words: [
        ['?', 'The question mark operator. After a `Result`: on `Ok` it gives back the value inside; on `Err` it returns the error from the function at once.'],
        ['main returns Result', 'The `main` function may return `Result<(), E>`. Then it can use `?`, and an `Err` at the end is shown to the user.'],
      ] },
    { id: 'w2', text: true,
      code: r`add_strs("2", "five")
  a = "2":     a.parse()? gives 2               (Ok, keep going)
  b = "five":  b.parse()? sees an Err           (return it now)
  Ok(x + y)    never runs
  result:      Err(ParseIntError { kind: InvalidDigit })
`,
      read: [
        'Read it as a time line from top to bottom. Each `?` either takes the number out or stops the function.',
        'The second text fails, so the `?` on it sends the `Err` out. The function does not reach `Ok(x + y)`.',
        'The caller gets the same `Err` that `parse` gave. The `?` did not change it.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'Ok(7)\nErr(ParseIntError { kind: Empty })\n' },
      code: r`use std::num::ParseIntError;

fn add_strs(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x: i32 = a.parse()?;
    let y: i32 = b.parse()?;
    Ok(x + y)
}

fn main() {
    println!("{:?}", add_strs("2", "5"));
    println!("{:?}", add_strs("8", ""));
}
`,
      ask: 'This is the worked example with one change: the second call is now `add_strs("8", "")`, with an empty text. What does the program print?',
      options: ['It does not compile: `?` cannot be used in `add_strs`', 'Ok(7), then Ok(8), because an empty text counts as 0', 'Ok(7), then Err(ParseIntError { kind: Empty })', 'Ok(7), then a panic, because the text is empty'], answer: 2,
      say: 'An empty text has no digits, so the kind is `Empty`. `add_strs` returns that `Err` at the `?`, and the program prints it. Nothing panics.',
      twin: {
        id: 'q1t', expect: { stdout: 'Some(42)\nNone\n' },
        code: r`fn double_if_some(a: Option<i32>) -> Option<i32> {
    let n = a?;
    Some(n * 2)
}

fn main() {
    println!("{:?}", double_if_some(Some(21)));
    println!("{:?}", double_if_some(None));
}
`,
        ask: 'Different program, same idea. The `?` is on an `Option` this time. What does the program print?',
        options: ['Some(42), then a panic on `None`', 'It does not compile: `?` only works with a `Result`', 'Some(42), then Some(0)', 'Some(42), then None, because `?` returns `None` at once'], answer: 3,
        say: '`?` works on an `Option` too. On `None` it returns `None` from the function at once, so the `Some(n * 2)` line does not run for it.' } },
    { id: 'q2', text: true,
      code: r`fn check(s: &str) -> i32 {
    let n: i32 = s.parse()?;
    n * 2
}
`,
      ask: 'What is wrong with this function?',
      options: ['Nothing: `?` works in any function', 'The parameter must be a `String`, not a `&str`', 'It must return a `Result` or an `Option`, because `?` sends the error back to the caller', 'The `?` must be replaced with `unwrap()`'], answer: 2,
      say: '`?` sends an `Err` back as the return value. A function that returns `i32` has no place for it, so the return type must be a `Result` (or an `Option`).' },
  ],
  rules: [
    '`expr?` on a `Result`: an `Ok` gives back the value inside; an `Err` returns from the function at once.',
    '`?` works only in a function that returns a `Result` or an `Option`.',
    '`fn main() -> Result<(), ParseIntError>` lets `main` use `?`.',
    '`E0277` = `?` is used where the return type does not fit.',
  ],
  codes: [
    '`E0277` = `?` is used in a function whose return type is not `Result` or `Option`, such as `main` with no return type.',
  ],
  bug: {
    id: 'b1', title: '? used in main with no return type', expect: 'E0277',
    brief: 'The program should print 42. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::num::ParseIntError;

fn main() {
    let n: i32 = "42".parse()?;
    println!("{}", n);
}
`,
    options: [
      { label: 'Change `let n: i32` to `let n: Result<i32, ParseIntError>`', patch: [['let n: i32', 'let n: Result<i32, ParseIntError>']],
        why: 'Now `n` holds a `Result`, but `main` still has no return type that the `?` can pass the error to.' },
      { label: 'Change `fn main()` to `fn main() -> i32`', patch: [['fn main() {', 'fn main() -> i32 {']],
        why: 'An `i32` return type is still not a `Result` or an `Option`, so the `?` still has nowhere to send the error.' },
      { label: 'Change `fn main()` to `fn main() -> Result<(), ParseIntError>` and end with `Ok(())`', patch: [['fn main() {', 'fn main() -> Result<(), ParseIntError> {'], ['    println!("{}", n);\n}', '    println!("{}", n);\n    Ok(())\n}']], expect: { stdout: '42\n' }, correct: true,
        why: 'Give `main` a return type that is a [[Result]], so the `?` can send the error up to `main`.' },
      { label: 'Change `fn main()` to `fn main() -> ()`', patch: [['fn main() {', 'fn main() -> () {']],
        why: '`-> ()` means the same as no return type, so the `?` still has no `Result` to pass the error to.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does `?` do with an `Err`, and what must the function return before you can use it?',
    ref: '`?` gives back the value inside an `Ok`. On an `Err` it returns the error from the function at once. A function can use `?` only if it returns a `Result` or an `Option`. `main` can do the same when it returns `Result<(), ParseIntError>`.',
    points: ['? returns the Err from the function at once', 'the function must return a Result or an Option', 'main can return Result<(), ParseIntError>'],
  },
};
