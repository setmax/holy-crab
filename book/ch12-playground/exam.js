// Chapter 12 exam: 5 questions (cut from 15 on 2026-11-16: ch12 is a recap project). Every program is compiled by build.js.
const r = String.raw;
const ARGS = r`    let args = vec![
        String::from("minigrep"),
        String::from("frog"),
        String::from("poem.txt"),
    ];`;

module.exports = [
  { id: 'e1', expect: { stdout: 'frog\n' },
    ask: 'The person typed `minigrep frog poem.txt`, and the program turned the arguments into this list. What does it print?',
    code: r`fn main() {
${ARGS}
    println!("{}", args[1]);
}
`.replace('${ARGS}', ARGS),
    options: ['minigrep', 'poem.txt', 'frog', 'It does not compile'], answer: 2,
    say: 'Item 0 is [[the program name]], item 1 is the first word the person typed, and item 2 is the second.' },
  { id: 'e2', expect: { stdout: '3\n' },
    ask: 'Same command, `minigrep frog poem.txt`. How many items are in `args`?',
    code: r`fn main() {
${ARGS}
    println!("{}", args.len());
}
`.replace('${ARGS}', ARGS),
    options: ['2', '3', '4', '1'], answer: 1,
    say: 'The program name [[counts as an item]], so two typed words make three items.' },
  { id: 'e3', expect: { panic: 'index out of bounds' },
    ask: 'The person typed only `minigrep frog`. The code reads item 2 with square brackets. What happens?',
    code: r`fn main() {
    let args = vec![String::from("minigrep"), String::from("frog")];
    let file_path = &args[2];
    println!("{}", file_path);
}
`,
    options: ['It prints an empty line', 'It prints the program name', 'The program panics: item 2 does not exist', 'It does not compile'], answer: 2,
    say: 'Square brackets on a `Vec` [[panic]] when the index is past the end. This is why `Config::build` checks `args.len()` first and gives back an `Err`.' },
  { id: 'e4', expect: { stdout: 'problem: not enough arguments\n' },
    ask: '`build` is called with a list that is too short. What does the program print?',
    code: r`fn build(args: &[String]) -> Result<String, &'static str> {
    if args.len() < 3 {
        return Err("not enough arguments");
    }
    Ok(args[1].clone())
}

fn main() {
    let args = vec![String::from("minigrep"), String::from("frog")];
    match build(&args) {
        Ok(query) => println!("query: {}", query),
        Err(message) => println!("problem: {}", message),
    }
}
`,
    options: ['query: frog', 'The program panics', 'problem: not enough arguments', 'Nothing'], answer: 2,
    say: 'Returning an `Err` lets `main` [[choose a friendly message]]. A panic would print a hard crash report with a file and line number.' },
  { id: 'e5', expect: { stdout: 'true\n' },
    ask: 'The file does not exist. What does this print?',
    code: r`use std::fs;

fn main() {
    let result = fs::read_to_string("no-such-file.txt");
    println!("{}", result.is_err());
}
`,
    options: ['false', 'The text of the file', 'It does not compile: `read_to_string` gives a plain `String`', 'true'], answer: 3,
    say: '`read_to_string` returns a `Result`. A [[missing file gives]] `Err`, so `is_err()` is `true`.' },
  { id: 'e6', expect: { stdout: 'failed\n' },
    ask: 'The file is missing. What does the program print?',
    code: r`use std::error::Error;
use std::fs;

fn run() -> Result<(), Box<dyn Error>> {
    let text = fs::read_to_string("no-such-file.txt")?;
    println!("never reached {}", text.len());
    Ok(())
}

fn main() {
    match run() {
        Ok(()) => println!("done"),
        Err(_) => println!("failed"),
    }
}
`,
    options: ['done', 'never reached 0', 'The program panics', 'failed'], answer: 3,
    say: 'The `?` sees the `Err`, leaves `run` [[at once]] and returns that error. The `println!` after it never runs, and `main` prints "failed".' },
  { id: 'e7', expect: 'E0277',
    ask: 'This `run` returns `Result<(), String>`. Will the file compile?',
    code: r`use std::fs;

fn run() -> Result<(), String> {
    let text = fs::read_to_string("poem.txt")?;
    println!("{}", text);
    Ok(())
}

fn main() {
    let _ = run();
}
`,
    options: ['Yes: `?` turns every error into a `String`', 'Yes, but with a warning', 'Yes: a `String` can hold an `io::Error`', 'No: `?` cannot turn the file error into a `String` (E0277)'], answer: 3,
    say: 'The error that `?` meets is an `io::Error`. It is passed on only if the function returns a type that can hold an `io::Error`, such as `Box<dyn Error>`, which [[holds any error]].' },
  { id: 'e8', expect: { stdout: 'ran\n' },
    ask: '`run` works and gives back `Ok(())`. What does the program print?',
    code: r`use std::error::Error;

fn run() -> Result<(), Box<dyn Error>> {
    println!("ran");
    Ok(())
}

fn main() {
    if let Err(e) = run() {
        println!("error: {}", e);
    }
}
`,
    options: ['ran, then error: ...', 'error: ...', 'Nothing', 'ran'], answer: 3,
    say: '`if let Err(e) = ...` runs its block [[only when]] the result is an `Err`. On `Ok` it is skipped.' },
  { id: 'e9', expect: { stdout: 'before\n' },
    ask: 'What does this program print?',
    code: r`use std::process;

fn main() {
    println!("before");
    process::exit(1);
    println!("after");
}
`,
    options: ['before and after', 'after', 'before', 'Nothing'], answer: 2,
    say: '`process::exit` [[stops the program on the spot]]. Lines after it never run, and the exit code 1 tells the shell that something went wrong.' },
  { id: 'e10', test: true, expect: { test: { summary: '1 passed; 0 failed' } },
    ask: 'Why do we move the work out of `main` into a function like `double`?',
    code: r`fn double(x: i32) -> i32 {
    x * 2
}

fn main() {
    println!("{}", double(21));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles() {
        assert_eq!(8, double(4));
    }
}
`,
    options: ['A function is faster than `main`', 'A test can call the function with inputs we choose; it cannot do that with the whole program', 'Rust does not allow tests for `main`', 'It saves memory'], answer: 1,
    say: 'A test calls a function, [[gives it inputs]] and checks the answer. The whole program, with its arguments and files, is hard to test.' },
  { id: 'e11', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['left: ["safe and fast"]'] } },
    ask: 'The test comes first and `search` is only a stub. What does the test report show?',
    code: r`fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    Vec::new()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_one_line() {
        let contents = "Rust\nsafe and fast\nPick three";
        assert_eq!(vec!["safe and fast"], search("fast", contents));
    }
}
`,
    options: ['The test passes', 'The test fails: `left` is empty and `right` has the line', 'The test is ignored', 'The test fails: `left` has the line and `right` is empty'], answer: 3,
    say: 'The stub finds nothing, so `right` is an empty list while `left` holds the line we expect. The test is red, and that [[tells us what to build]].' },
  { id: 'e12', expect: { stdout: '1\n' },
    ask: 'How many lines does `search` find for the query `rust`?',
    code: r`fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    let mut results = Vec::new();
    for line in contents.lines() {
        if line.contains(query) {
            results.push(line);
        }
    }
    results
}

fn main() {
    let contents = "Rust:\nlearn rust today";
    println!("{}", search("rust", contents).len());
}
`,
    options: ['0', '2', 'It does not compile', '1'], answer: 3,
    say: '`contains` is [[case-sensitive]]. "Rust:" has a capital R, so only "learn rust today" matches.' },
  { id: 'e13', expect: 'E0106',
    ask: 'This `search` has no lifetime marks. Will it compile?',
    code: r`fn search(query: &str, contents: &str) -> Vec<&str> {
    Vec::new()
}

fn main() {
    let found = search("a", "abc");
    println!("{}", found.len());
}
`,
    options: ['Yes', 'Yes, with a warning', 'No: `Vec<&str>` is not allowed as a return type', 'No: the compiler cannot tell whether the lines come from `query` or from `contents` (E0106)'], answer: 3,
    say: 'There are two borrowed inputs, so the compiler [[cannot guess]] which one the returned lines point into. `<\'a>` on `contents` and on the result says it.' },
  { id: 'e14', expect: { stdout: 'Rust rust false\n' },
    ask: 'The variable `MINIGREP_EXAM_UNSET` is not set. What does this print?',
    code: r`use std::env;

fn main() {
    let query = "Rust";
    let lower = query.to_lowercase();
    let on = env::var("MINIGREP_EXAM_UNSET").is_ok();
    println!("{} {} {}", query, lower, on);
}
`,
    options: ['rust rust true', 'rust rust false', 'Rust Rust false', 'Rust rust false'], answer: 3,
    say: '`to_lowercase` gives a [[new]] `String` and leaves `query` as it was. An unset variable gives `Err`, so `is_ok()` is `false`.' },
  { id: 'e15', expect: { stdout: 'a\nc\n' },
    ask: 'Someone runs this program with `> out.txt` at the end of the command. What ends up inside `out.txt`?',
    code: r`fn main() {
    println!("a");
    eprintln!("b");
    println!("c");
}
`,
    options: ['a, b and c', 'b only', 'Nothing', 'a and c; b still shows on the screen'], answer: 3,
    say: '`> out.txt` saves [[standard output only]]. `eprintln!` writes to standard error, so "b" is not saved and shows on the screen.' },
].filter((q) => ['e3', 'e7', 'e10', 'e13', 'e15'].includes(q.id));
