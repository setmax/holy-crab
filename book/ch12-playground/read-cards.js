// Read cards for the ch12 project (compiled by build.js). Taken from the old 6-step project (parked/project-6-steps.js).
module.exports = {
  "r1": {
    "id": "r1",
    "expect": {
      "stdout": "the program got 1 item(s)\n"
    },
    "code": "use std::env;\n\nfn main() {\n    let args: Vec<String> = env::args().collect();\n    println!(\"the program got {} item(s)\", args.len());\n}\n",
    "read": [
      "`env::args()` hands out every word of the command line, starting with the program name. `.collect()` puts them in a `Vec<String>`. {{early:iterator}}",
      "We typed nothing after the program name, and the count is still 1. Item 0 is [[the program name]].",
      "So with `minigrep frog poem.txt` the list is: item 0 = the program, item 1 = `frog`, item 2 = `poem.txt`."
    ],
    "words": [
      [
        "env::args",
        "every word of the command line, one `String` each, [[starting with the program name]]"
      ],
      [
        "collect",
        "gather items into a `Vec`; the type on the left says which kind of collection"
      ]
    ]
  },
  "r3": {
    "id": "r3",
    "expect": {
      "stdout": "error kind: NotFound\n"
    },
    "code": "use std::fs;\n\nfn main() {\n    let result = fs::read_to_string(\"no-such-file.txt\");\n    match result {\n        Ok(text) => println!(\"read {} bytes\", text.len()),\n        Err(e) => println!(\"error kind: {:?}\", e.kind()),\n    }\n}\n",
    "read": [
      "`fs::read_to_string` opens a file and gives back all of its text. It returns a `Result`, because [[the file may not be there]].",
      "Here the file does not exist, so we get the `Err` branch. The error knows [[why it failed]]: `NotFound`.",
      "A function that only passes this `Result` on does not need a `match`."
    ],
    "words": [
      [
        "fs",
        "the standard library module for files"
      ],
      [
        "kind",
        "a short label for why an input or output step failed, like `NotFound`"
      ]
    ]
  },
  "r4": {
    "id": "r4",
    "libName": "minigrep",
    "codeFile": "src/main.rs",
    "expect": {
      "stdout": "Application error: No such file or directory (os error 2)\n"
    },
    "lib": "use std::error::Error;\nuse std::fs;\n\npub struct Config {\n    pub query: String,\n    pub file_path: String,\n}\n\npub fn run(config: Config) -> Result<(), Box<dyn Error>> {\n    let contents = fs::read_to_string(config.file_path)?;\n    println!(\"{} bytes, looking for {}\", contents.len(), config.query);\n    Ok(())\n}\n",
    "code": "use std::process;\n\nuse minigrep::Config;\n\nfn main() {\n    let config = Config {\n        query: String::from(\"frog\"),\n        file_path: String::from(\"missing-poem.txt\"),\n    };\n\n    if let Err(e) = minigrep::run(config) {\n        println!(\"Application error: {}\", e);\n        process::exit(1);\n    }\n}\n",
    "read": [
      "The real work moved into a function, `run`, in `src/lib.rs`. `main` only builds the setting, calls `run`, and deals with the error. Code in a library [[can be tested]]; code inside `main` is hard to test.",
      "`Box<dyn Error>` means \"[[any kind of error]]\". That is why `?` can pass a file error out of `run` even though `run` is not about files.",
      "`if let Err(e) = ...` runs only when `run` failed. Then `main` prints a message and leaves with `process::exit(1)`: a [[non-zero code]] tells the shell something went wrong."
    ],
    "words": [
      [
        "Box<dyn Error>",
        "a box that can hold any error value"
      ],
      [
        "process::exit",
        "stops the program at once with the exit code you give; [[0 means fine]], anything else means a problem"
      ]
    ]
  },
  "r5": {
    "id": "r5",
    "test": true,
    "expect": {
      "test": {
        "summary": "0 passed; 1 failed",
        "contains": [
          "productive"
        ]
      }
    },
    "code": "fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {\n    Vec::new()\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn one_result() {\n        let query = \"duct\";\n        let contents = \"\\\nRust:\nsafe, fast, productive.\nPick three.\";\n        assert_eq!(vec![\"safe, fast, productive.\"], search(query, contents));\n    }\n}\n",
    "read": [
      "[[Write the test first]]. `search` is only a stub that finds nothing, so the test fails. A failing test [[shows what is missing]].",
      "The report shows `left` (what we expect) and `right` (what `search` gave). The line with \"duct\" in it is missing on the right.",
      "`<'a>` says: the lines you get back are slices of `contents`, so they [[live as long as]] `contents`. They do not come from `query`."
    ],
    "words": [
      [
        "stub",
        "a function with a body that does nothing useful yet, so a test can fail on purpose"
      ]
    ]
  },
  "r7": {
    "id": "r7",
    "expect": {
      "stdout": "rUsT -> rust\nignore case switch is on: false\n"
    },
    "code": "use std::env;\n\nfn main() {\n    let query = \"rUsT\";\n    let lower = query.to_lowercase();\n    println!(\"{} -> {}\", query, lower);\n\n    let ignore_case = env::var(\"MINIGREP_DEMO_IGNORE_CASE\").is_ok();\n    println!(\"ignore case switch is on: {}\", ignore_case);\n}\n",
    "read": [
      "`to_lowercase` does not change the text in place. It gives back [[a new]] `String` with small letters. To compare without case, [[lowercase both sides]].",
      "An environment variable is a setting that lives outside the program, in the shell. `env::var(\"NAME\")` gives `Ok(value)` if it is set and `Err` if it is not.",
      "`.is_ok()` turns that into a plain `true` or `false`. The variable is not set here, so it is `false`."
    ],
    "words": [
      [
        "environment variable",
        "a named setting kept by the shell and handed to every program it starts"
      ],
      [
        "is_ok",
        "true when a `Result` is `Ok`"
      ]
    ]
  },
  "r8": {
    "id": "r8",
    "expect": {
      "stdout": "this goes to standard output\n"
    },
    "code": "fn main() {\n    println!(\"this goes to standard output\");\n    eprintln!(\"this goes to standard error\");\n}\n",
    "read": [
      "A program can write to two places. `println!` writes to [[standard output]]. `eprintln!` writes to [[standard error]]. In a terminal both show up on the screen.",
      "The page shows only standard output above, because the error line went the other way.",
      "The difference matters when a person saves the output: `minigrep frog poem.txt > output.txt` puts the results in the file, and the error messages [[still show on the screen]]."
    ],
    "words": [
      [
        "standard error",
        "the second place a program can write to, meant for error messages"
      ],
      [
        "eprintln!",
        "like `println!`, but writes to standard error"
      ]
    ]
  },
  // r4b: the single-file version of r4, used by the in-page steps (r4 itself is about the lib.rs split, kept for the terminal step).
  "r4b": {
    "id": "r4b",
    "expect": { "stdout": "Application error: No such file or directory (os error 2)\n" },
    "code": "use std::error::Error;\nuse std::fs;\nuse std::process;\n\nfn run(path: &str) -> Result<(), Box<dyn Error>> {\n    let text = fs::read_to_string(path)?;\n    println!(\"read {} bytes\", text.len());\n    Ok(())\n}\n\nfn main() {\n    if let Err(e) = run(\"missing-poem.txt\") {\n        println!(\"Application error: {e}\");\n        process::exit(1);\n    }\n}\n",
    "read": [
      "`run` holds the real work. It gives back `Result<(), Box<dyn Error>>`: `Ok(())` when all went well. `Box<dyn Error>` means \"[[any kind of error]]\", so `?` can pass a file error out of `run` even though `run` is not about files.",
      "`?` after `read_to_string` means: on `Err`, [[return that error from `run` right now]]. On `Ok`, take the text out and go on.",
      "`if let Err(e) = ...` runs only when `run` failed. Then `main` prints a message and leaves with `process::exit(1)`: a [[non-zero code]] tells the shell something went wrong."
    ],
    "words": [
      ["Box<dyn Error>", "a box that can hold any error value"],
      ["process::exit", "stops the program at once with the exit code you give; [[0 means fine]], anything else means a problem"]
    ]
  }
};
