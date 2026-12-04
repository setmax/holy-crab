// Chapter 9 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Compiled questions are checked by their expect in build.js;
// `text: true` questions are MCQs with no program.
const r = String.raw;

module.exports = [
  { id: 'e1', text: true, code: '',
    ask: 'Which rule is right?',
    options: ['Use Result for a bug, and panic! for bad text from a user', 'Use panic! and Result for every failure, so the program never stops', 'Use panic! for a bug, and Result for a failure that can happen in normal use', 'Use panic! only in main, and never in a function'], answer: 2,
    say: 'A bug is a mistake the programmer must fix, so the program stops with `panic!`. A failure that can happen in normal use, like text that is not a number, is returned as a `Result`.' },
  { id: 'e2', text: true, code: '',
    ask: 'What does unwinding do after a panic?',
    options: ['It walks back up the running functions, cleans up what each one owns, then ends the program', 'It restarts the program from the top of main', 'It runs the next line after the panic, as if nothing happened', 'It turns the panic into an Ok value that the caller can read'], answer: 0,
    say: 'After a panic, Rust walks back up through the calls and frees what each function owns. Then the program ends. No line after the panic runs.' },
  { id: 'e3', text: true, code: '',
    ask: 'What are the two variants of `Result<T, E>`?',
    options: ['`Some` and `None`', '`Ok(value)` and `Err(error)`', '`Yes` and `No`', '`Good` and `Bad`'], answer: 1,
    say: '`Result<T, E>` is an enum with two variants: `Ok(value)` when the work succeeds and `Err(error)` when it fails. `Some` and `None` belong to `Option`.' },
  { id: 'e4', expect: { stdout: 'got 13\n' },
    code: r`use std::num::ParseIntError;

fn main() {
    let r: Result<i32, ParseIntError> = "12".parse();
    match r {
        Ok(n) => println!("got {}", n + 1),
        Err(_) => println!("not a number"),
    }
}
`,
    ask: 'What does this program print?',
    options: ['got 12', 'not a number', 'It does not compile: the Ok arm needs a type', 'got 13'], answer: 3,
    say: 'The text `12` parses to the number 12. The `Ok` arm adds 1 and prints `got 13`. The `Err` arm does not run.' },
  { id: 'e5', expect: { stdout: 'bad digit\n' },
    code: r`use std::num::{IntErrorKind, ParseIntError};

fn main() {
    let r: Result<i32, ParseIntError> = "4x".parse();
    match r {
        Ok(_) => println!("ok"),
        Err(e) => match e.kind() {
            IntErrorKind::Empty => println!("empty"),
            IntErrorKind::InvalidDigit => println!("bad digit"),
            _ => println!("other"),
        },
    }
}
`,
    ask: 'What does this program print?',
    options: ['ok', 'bad digit', 'empty', 'other'], answer: 1,
    say: 'The text `4x` has a wrong character, so the kind is `InvalidDigit`. That arm prints `bad digit`. The `_` arm is for every other kind.' },
  { id: 'e6', expect: { panic: 'need a number' },
    code: r`use std::num::ParseIntError;

fn main() {
    let r: Result<i32, ParseIntError> = "x1".parse();
    let n = r.expect("need a number");
    println!("{}", n);
}
`,
    ask: 'What does this program do?',
    options: ['It prints need a number and the value 0, then exits with status 0', 'It does not compile: expect cannot be used on a Result', 'It panics, the error output shows need a number, and the exit status is 101', 'It prints the Err value and exits with status 0'], answer: 2,
    say: '`expect` on an `Err` panics. The message you give is printed with the error, and the program stops with status 101. The `println!` never runs.' },
  { id: 'e7', text: true, code: '',
    ask: 'What is the risk of writing `unwrap` where a `match` would fit?',
    options: ['The program runs a little slower on each call', 'The compiler stops checking the types of the value', 'The function must then return `Box<dyn Error>`', 'If the value is an `Err`, the program panics and stops'], answer: 3,
    say: 'The shortcut is quick to write, but on an `Err` it panics. A `match` lets the program decide what to do instead.' },
  { id: 'e8', expect: { stdout: 'failed\n' },
    code: r`use std::num::ParseIntError;

fn add_two(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x: i32 = a.parse()?;
    let y: i32 = b.parse()?;
    println!("both read");
    Ok(x + y)
}

fn main() {
    match add_two("4", "x") {
        Ok(n) => println!("sum {}", n),
        Err(_) => println!("failed"),
    }
}
`,
    ask: 'What does this program print?',
    options: ['failed', 'both read, then failed', 'sum 4', 'It does not compile: ? cannot be used twice in one function'], answer: 0,
    say: 'The second `?` gets an `Err` from `"x"` and returns it at once. So `both read` never prints, and `main` prints `failed`.' },
  { id: 'e9', expect: 'E0277',
    code: r`fn main() {
    let n: i32 = "5".parse()?;
    println!("{}", n);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints 5', 'It does not compile (E0308): the types do not match', 'It does not compile (E0277): ? needs a function that returns Result or Option', 'It panics with status 101'], answer: 2,
    say: '`?` returns early, so it needs a function whose return type is `Result` or `Option`. `main` returns nothing, so the compiler stops with E0277.' },
  { id: 'e10', expect: { stdout: '14\n' },
    code: r`use std::num::ParseIntError;

fn main() -> Result<(), ParseIntError> {
    let n: i32 = "7".parse()?;
    println!("{}", n * 2);
    Ok(())
}
`,
    ask: 'What does this program print?',
    options: ['7', '14', 'It does not compile: main cannot return a Result', 'It prints 14 and then panics'], answer: 1,
    say: '`main` may return a `Result`. The `?` passes the parsed 7 through, the program prints 14, and `Ok(())` ends main normally.' },
  { id: 'e11', text: true, code: '',
    ask: 'A function returns `Result<i32, Box<dyn Error>>`. What does `Box<dyn Error>` mean here?',
    options: ['Only `ParseIntError` is allowed as the error', 'A box that holds the Ok number', 'A new error type that you must define yourself', 'Any kind of error, so `?` can pass different error types up'], answer: 3,
    say: 'In this chapter `Box<dyn Error>` means any kind of error. One function can then use `?` on a parse and on a `String` error.' },
  { id: 'e12', text: true, code: '',
    ask: 'Where is `unwrap` fine to use?',
    options: ['In a quick prototype or in test code, where a panic is acceptable', 'In a library that other people call', 'In the main loop of a server that runs all day', 'In any function that reads user input'], answer: 0,
    say: 'In a prototype or a test, a panic only stops your own work. In code that other people run, use `match` or `?` instead.' },
  { id: 'e13', text: true, code: '',
    ask: 'Where should a program check that a value is valid?',
    options: ['At every place the value is used', 'Only when the value is printed', 'Once, in the constructor that makes the value', 'Only in the function that prints the value at the end'], answer: 2,
    say: 'If the constructor checks once, every value that exists is already valid. Checking at each use repeats the work and misses places.' },
  { id: 'e14', text: true, code: '',
    ask: 'A caller passes a value that breaks the rule of the function. The caller is the one who is wrong. By the rule of this course for a bug in the caller, what should the function do?',
    options: ['Return an `Err`, so the caller can decide what to do', 'Panic, because the caller has a bug to fix', 'Return 0 quietly and go on', 'Print a warning and carry on with the value'], answer: 1,
    say: 'A caller bug is a panic. An expected failure, like a bad config value from a file, is a `Result`, because the caller can handle it.' },
  { id: 'e15', expect: 'E0616',
    code: r`mod ticket {
    pub struct Seat {
        number: u32,
    }

    impl Seat {
        pub fn new(number: u32) -> Seat {
            Seat { number }
        }
    }
}

fn main() {
    let s = ticket::Seat::new(4);
    println!("{}", s.number);
}
`,
    ask: 'This program does not compile. Why?',
    options: ['It prints 4, because main may read any field of a struct', 'It does not compile: `Seat` cannot be built outside `ticket`', 'It prints 0, because the field is private and gets its default value', 'It does not compile (E0616): number is private, so main cannot read it'], answer: 3,
    say: 'A field without `pub` is private to its module. Outside the module, a value can only be made through `new`, which checks it, so the field stays valid.' },
];
