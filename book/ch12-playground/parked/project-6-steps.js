// Chapter 12 project: "minigrep", 6 steps (Brown 12.1-12.6). Plan: the chapter plan (private).
// Each step: `worked` read cards (compiled, real output) + one exercise with shipped tests (starter FAILS, solution PASSES).
// Everything the learner writes is a plain function a test can call: a test box cannot see arguments, stdin or the exit code.
const r = String.raw;

module.exports = {
  title: 'minigrep',
  intro: 'You will build a tiny `grep`: it finds the lines of a text that contain a word. Six small steps, [[one idea each]]. Every step has a short read card first, then one function to write. The tests are already there: [[make them pass]]. Do the steps in order.',
  steps: [
    {
      name: 'build_config',
      want: '3 passed',
      worked: [
        {
          id: 'r1', expect: { stdout: 'the program got 1 item(s)\n' },
          code: r`use std::env;

fn main() {
    let args: Vec<String> = env::args().collect();
    println!("the program got {} item(s)", args.len());
}
`,
          read: [
            '`env::args()` hands out every word of the command line, starting with the program name. `.collect()` puts them in a `Vec<String>`. {{early:iterator}}',
            'We typed nothing after the program name, and the count is still 1. Item 0 is [[the program name]].',
            'So with `minigrep frog poem.txt` the list is: item 0 = the program, item 1 = `frog`, item 2 = `poem.txt`.',
          ],
          words: [['env::args', 'every word of the command line, one `String` each, [[starting with the program name]]'], ['collect', 'gather items into a `Vec`; the type on the left says which kind of collection']],
        },
        {
          id: 'r2', expect: { stdout: 'read 0 bytes\n' },
          code: r`use std::io;

fn main() {
    let mut line = String::new();
    let bytes = io::stdin().read_line(&mut line).expect("could not read");
    println!("read {} bytes", bytes);
}
`,
          read: [
            'This is the other way to get input: the person types a line while the program runs. `read_line` puts the typed text at the end of `line`.',
            'It gives back how many bytes it read. Nobody typed anything here, so it is 0.',
            'minigrep does not use this. It takes everything from [[the words after the program name]].',
          ],
          words: [['stdin', 'what the person types into the program while it runs'], ['read_line', 'waits for one typed line and adds it to a `String`']],
        },
      ],
      goal: '{{early:iterator}} Step 1 of 6. minigrep is run like `minigrep frog poem.txt`: the word to find, then the file. Write `Config::build`. It takes `&[String]` and gives back `Result<Config, &\'static str>`: a `Config` with `query` (item 1) and `file_path` (item 2). If there are fewer than 3 items (the program name counts), it gives back `Err("not enough arguments")` and [[does not panic]]. Make the 3 tests pass.',
      hint: 'How many items must the list have for item 2 to exist? What do you give back when it is too short? What does the list still own after you take an item out?',
      starter: r`struct Config {
    query: String,
    file_path: String,
}

impl Config {
    // TODO: write build here
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    // as_slice: a view of the whole Vec as a slice of Strings
    let list = args.as_slice();
    match Config::build(list) {
        Ok(config) => println!("searching for {} in {}", config.query, config.file_path),
        Err(message) => println!("problem: {}", message),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(list: &[&str]) -> Vec<String> {
        let mut all = Vec::new();
        for item in list {
            all.push(item.to_string());
        }
        all
    }

    #[test]
    fn builds_from_two_words() {
        let config = Config::build(&args(&["minigrep", "frog", "poem.txt"])).unwrap();
        assert_eq!("frog", config.query);
        assert_eq!("poem.txt", config.file_path);
    }

    #[test]
    fn too_few_is_an_error() {
        let result = Config::build(&args(&["minigrep", "frog"]));
        assert!(result.is_err());
    }

    #[test]
    fn extra_words_are_ignored() {
        let config = Config::build(&args(&["minigrep", "frog", "poem.txt", "more"])).unwrap();
        assert_eq!("poem.txt", config.file_path);
    }
}
`,
      patch: [['    // TODO: write build here\n', `    fn build(args: &[String]) -> Result<Config, &'static str> {
        if args.len() < 3 {
            return Err("not enough arguments");
        }
        let query = args[1].clone();
        let file_path = args[2].clone();
        Ok(Config { query, file_path })
    }
`]],
    },
    {
      name: 'read_contents',
      want: '2 passed',
      worked: [
        {
          id: 'r3', expect: { stdout: 'error kind: NotFound\n' },
          code: r`use std::fs;

fn main() {
    let result = fs::read_to_string("no-such-file.txt");
    match result {
        Ok(text) => println!("read {} bytes", text.len()),
        Err(e) => println!("error kind: {:?}", e.kind()),
    }
}
`,
          read: [
            '`fs::read_to_string` opens a file and gives back all of its text. It returns a `Result`, because [[the file may not be there]].',
            'Here the file does not exist, so we get the `Err` branch. The error knows [[why it failed]]: `NotFound`.',
            'A function that only passes this `Result` on does not need a `match`.',
          ],
          words: [['fs', 'the standard library module for files'], ['fs::write', 'makes a file with the text you give it (the tests use it to make a small file)'], ['fs::remove_file', 'deletes a file (the tests clean up with it)'], ['env::temp_dir', 'the folder the system keeps for temporary files; `.join(name)` adds a file name to it'], ['to_str', 'turns a path into a `&str` (the tests need it to call your function)'], ['is_err', 'true when a `Result` is `Err`'], ['kind', 'a short label for why an input or output step failed, like `NotFound`']],
        },
      ],
      goal: 'Step 2 of 6. Write `read_contents`. It takes a file path and gives back the whole text of that file, or the error if the file cannot be read. Use `?` and not `match`. The return type is `Result<String, io::Error>`. Make the 2 tests pass.',
      hint: 'What does the call give back when the file is missing? How does the error leave your function early without a `match`? What must you wrap the good value in?',
      starter: r`use std::fs;
use std::io;

// TODO: write read_contents here

fn main() {
    match read_contents("poem.txt") {
        Ok(text) => println!("{}", text),
        Err(e) => println!("problem: {}", e),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;

    #[test]
    fn reads_a_real_file() {
        let path = env::temp_dir().join("minigrep_step2_real.txt");
        fs::write(&path, "safe, fast, productive").unwrap();
        let text = read_contents(path.to_str().unwrap()).unwrap();
        fs::remove_file(&path).unwrap();
        assert_eq!(text, "safe, fast, productive");
    }

    #[test]
    fn missing_file_is_an_error() {
        let result = read_contents("/no/such/minigrep/file.txt");
        assert!(result.is_err());
    }
}
`,
      patch: [['// TODO: write read_contents here\n', `fn read_contents(path: &str) -> Result<String, io::Error> {
    let text = fs::read_to_string(path)?;
    Ok(text)
}
`]],
    },
    {
      name: 'run',
      want: '2 passed',
      worked: [
        {
          id: 'r4', libName: 'minigrep', codeFile: 'src/main.rs',
          expect: { stdout: 'Application error: No such file or directory (os error 2)\n' },
          lib: r`use std::error::Error;
use std::fs;

pub struct Config {
    pub query: String,
    pub file_path: String,
}

pub fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contents = fs::read_to_string(config.file_path)?;
    println!("{} bytes, looking for {}", contents.len(), config.query);
    Ok(())
}
`,
          code: r`use std::process;

use minigrep::Config;

fn main() {
    let config = Config {
        query: String::from("frog"),
        file_path: String::from("missing-poem.txt"),
    };

    if let Err(e) = minigrep::run(config) {
        println!("Application error: {}", e);
        process::exit(1);
    }
}
`,
          read: [
            'The real work moved into a function, `run`, in `src/lib.rs`. `main` only builds the setting, calls `run`, and deals with the error. Code in a library [[can be tested]]; code inside `main` is hard to test.',
            '`Box<dyn Error>` means "[[any kind of error]]". That is why `?` can pass a file error out of `run` even though `run` is not about files.',
            '`if let Err(e) = ...` runs only when `run` failed. Then `main` prints a message and leaves with `process::exit(1)`: a [[non-zero code]] tells the shell something went wrong.',
          ],
          words: [['Box<dyn Error>', 'a box that can hold any error value'], ['process::exit', 'stops the program at once with the exit code you give; [[0 means fine]], anything else means a problem']],
        },
      ],
      goal: 'Step 3 of 6. Write `run`. It takes a `Config`, reads the file named by `config.file_path` with `?`, prints the text, and gives back `Ok(())`. Its return type is `Result<(), Box<dyn Error>>`. The tests call `run` on a real file and on a file that is missing. Make the 2 tests pass.',
      hint: 'What type must the error side of the return be so that a file error fits in? What does the function give back when everything went well and there is nothing to return?',
      starter: r`use std::error::Error;
use std::fs;

struct Config {
    query: String,
    file_path: String,
}

// TODO: write run here

fn main() {
    let config = Config {
        query: String::from("frog"),
        file_path: String::from("poem.txt"),
    };

    if let Err(e) = run(config) {
        println!("Application error: {}", e);
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;

    #[test]
    fn run_reads_a_real_file() {
        let path = env::temp_dir().join("minigrep_step3_real.txt");
        fs::write(&path, "safe, fast, productive").unwrap();
        let config = Config {
            query: String::from("fast"),
            file_path: path.to_str().unwrap().to_string(),
        };
        let result = run(config);
        fs::remove_file(&path).unwrap();
        assert!(result.is_ok());
    }

    #[test]
    fn run_fails_on_a_missing_file() {
        let config = Config {
            query: String::from("fast"),
            file_path: String::from("/no/such/minigrep/file.txt"),
        };
        assert!(run(config).is_err());
    }
}
`,
      patch: [['// TODO: write run here\n', `fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contents = fs::read_to_string(config.file_path)?;
    println!("{}", contents);
    Ok(())
}
`]],
    },
    {
      name: 'search',
      want: '3 passed',
      worked: [
        {
          id: 'r5', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['productive'] } },
          code: r`fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    Vec::new()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_result() {
        let query = "duct";
        let contents = "\
Rust:
safe, fast, productive.
Pick three.";
        assert_eq!(vec!["safe, fast, productive."], search(query, contents));
    }
}
`,
          read: [
            '[[Write the test first]]. `search` is only a stub that finds nothing, so the test fails. A failing test [[shows what is missing]].',
            'The report shows `left` (what we expect) and `right` (what `search` gave). The line with "duct" in it is missing on the right.',
            '`<\'a>` says: the lines you get back are slices of `contents`, so they [[live as long as]] `contents`. They do not come from `query`.',
          ],
          words: [['stub', 'a function with a body that does nothing useful yet, so a test can fail on purpose']],
        },
        {
          id: 'r6', test: true, expect: { test: { summary: '1 passed; 0 failed' } },
          code: r`fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    let mut results = Vec::new();
    for line in contents.lines() {
        if line.contains(query) {
            results.push(line);
        }
    }
    results
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_result() {
        let query = "duct";
        let contents = "\
Rust:
safe, fast, productive.
Pick three.";
        assert_eq!(vec!["safe, fast, productive."], search(query, contents));
    }
}
`,
          read: [
            '`contents.lines()` walks the text one line at a time. `line.contains(query)` is true when the line has the word inside it.',
            'Each matching line goes into `results`. The same test now passes.',
            '`contains` is [[case-sensitive]]: "Duct" would not match "duct".',
          ],
          words: [['lines', 'splits a text into its lines'], ['contains', 'true when a piece of text appears inside another']],
        },
      ],
      goal: 'Step 4 of 6. Write `search`. It gets a `query` and the `contents` of a file, and gives back a `Vec` of the lines that contain the query. Use the read cards. Keep the lifetime `\'a` as shown. Make the 3 tests pass.',
      hint: 'What do you need before the loop to collect the answers? What question do you ask each line? What do you hand back at the end?',
      starter: r`// TODO: write search here

fn main() {
    let contents = "Rust:\nsafe, fast, productive.\nPick three.";
    for line in search("duct", contents) {
        println!("{}", line);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_result() {
        let contents = "Rust:\nsafe, fast, productive.\nPick three.";
        assert_eq!(vec!["safe, fast, productive."], search("duct", contents));
    }

    #[test]
    fn no_result() {
        let contents = "one cat\ntwo cats\nthree dogs";
        let none: Vec<&str> = Vec::new();
        assert_eq!(none, search("bird", contents));
    }

    #[test]
    fn two_results() {
        let contents = "one cat\ntwo cats\nthree dogs";
        assert_eq!(vec!["one cat", "two cats"], search("cat", contents));
    }
}
`,
      patch: [['// TODO: write search here\n', `fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    let mut results = Vec::new();
    for line in contents.lines() {
        if line.contains(query) {
            results.push(line);
        }
    }
    results
}
`]],
    },
    {
      name: 'search_case_insensitive',
      want: '2 passed',
      worked: [
        {
          id: 'r7', expect: { stdout: 'rUsT -> rust\nignore case switch is on: false\n' },
          code: r`use std::env;

fn main() {
    let query = "rUsT";
    let lower = query.to_lowercase();
    println!("{} -> {}", query, lower);

    let ignore_case = env::var("MINIGREP_DEMO_IGNORE_CASE").is_ok();
    println!("ignore case switch is on: {}", ignore_case);
}
`,
          read: [
            '`to_lowercase` does not change the text in place. It gives back [[a new]] `String` with small letters. To compare without case, [[lowercase both sides]].',
            'An environment variable is a setting that lives outside the program, in the shell. `env::var("NAME")` gives `Ok(value)` if it is set and `Err` if it is not.',
            '`.is_ok()` turns that into a plain `true` or `false`. The variable is not set here, so it is `false`.',
          ],
          words: [['environment variable', 'a named setting kept by the shell and handed to every program it starts'], ['is_ok', 'true when a `Result` is `Ok`']],
        },
      ],
      goal: 'Step 5 of 6. `search` is already written and it is case-sensitive. Write `search_case_insensitive` so that it ignores case. Return [[the original lines]]. Make the 2 tests pass.',
      hint: 'What type does `to_lowercase` give back, and what must you hand to `contains` then? Which text do you push: the lowercase copy or the original line?',
      starter: r`use std::env;

fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    let mut results = Vec::new();
    for line in contents.lines() {
        if line.contains(query) {
            results.push(line);
        }
    }
    results
}

// TODO: write search_case_insensitive here

fn main() {
    let contents = "Rust:\nsafe, fast, productive.\nPick three.\nTrust me.";
    let ignore_case = env::var("IGNORE_CASE").is_ok();
    let found = if ignore_case {
        search_case_insensitive("rUsT", contents)
    } else {
        search("rUsT", contents)
    };
    for line in found {
        println!("{}", line);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn case_sensitive() {
        let contents = "Rust:\nsafe, fast, productive.\nPick three.\nDuct tape.";
        assert_eq!(vec!["safe, fast, productive."], search("duct", contents));
    }

    #[test]
    fn case_insensitive() {
        let contents = "Rust:\nsafe, fast, productive.\nPick three.\nTrust me.";
        assert_eq!(vec!["Rust:", "Trust me."], search_case_insensitive("rUsT", contents));
    }
}
`,
      patch: [['// TODO: write search_case_insensitive here\n', `fn search_case_insensitive<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    let query = query.to_lowercase();
    let mut results = Vec::new();
    for line in contents.lines() {
        if line.to_lowercase().contains(&query) {
            results.push(line);
        }
    }
    results
}
`]],
    },
    {
      name: 'report',
      want: '2 passed',
      worked: [
        {
          id: 'r8', expect: { stdout: 'this goes to standard output\n' },
          code: r`fn main() {
    println!("this goes to standard output");
    eprintln!("this goes to standard error");
}
`,
          read: [
            'A program can write to two places. `println!` writes to [[standard output]]. `eprintln!` writes to [[standard error]]. In a terminal both show up on the screen.',
            'The page shows only standard output above, because the error line went the other way.',
            'The difference matters when a person saves the output: `minigrep frog poem.txt > output.txt` puts the results in the file, and the error messages [[still show on the screen]].',
          ],
          words: [['standard error', 'the second place a program can write to, meant for error messages'], ['eprintln!', 'like `println!`, but writes to standard error']],
        },
      ],
      goal: 'Step 6 of 6. Write `report`. It takes the result of `run`. If it is an error, it prints "Application error: ..." with `eprintln!` and [[gives back 1]]. If it is fine, it gives back 0. `main` hands that number to `process::exit`. Make the 2 tests pass.',
      hint: 'Which form of `if` runs only for the error case? What does the function give back when that branch does not run? Where must the message go, so that it does not end up in a saved output file?',
      starter: r`use std::error::Error;

// TODO: write report here

fn run_demo() -> Result<(), Box<dyn Error>> {
    Err("poem.txt is missing".into())
}

fn main() {
    let code = report(run_demo());
    std::process::exit(code);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ok_gives_zero() {
        assert_eq!(0, report(Ok(())));
    }

    #[test]
    fn error_gives_one() {
        assert_eq!(1, report(Err("boom".into())));
    }
}
`,
      patch: [['// TODO: write report here\n', `fn report(result: Result<(), Box<dyn Error>>) -> i32 {
    if let Err(e) = result {
        eprintln!("Application error: {}", e);
        return 1;
    }
    0
}
`]],
    },
  ],
};
