// Chapter 14 (More about Cargo), easy chapter: 4 parts. Plan: the chapter plan (private). Contract: ../plans/chapter-template.md.
const r = String.raw;
const FENCE = '`'.repeat(3); // a code fence cannot be typed inside r`...`: write @@@ and let fx() swap it
const fx = (s) => s.split('@@@').join(FENCE);

module.exports = [
  {
    id: 'p1', brown: '14.1', title: 'Dev and release: two ways to build the same program',
    focus: 'cargo build and cargo run use the dev profile: quick to build, slow to run, and a number that goes past its type stops the program. cargo build --release uses the release profile: slow to build, fast to run, and the number wraps around. The setting opt-level in Cargo.toml says how hard the compiler tries.',
    hook: {
      id: 'h1', expect: { panic: 'attempt to add with overflow' },
      code: r`fn add_one(x: u8) -> u8 {
    x + 1
}

fn main() {
    println!("{}", add_one(255));
}
`,
      ask: 'A u8 holds 0 to 255, and this program adds one to 255. You know this from chapter 3. What happens when it runs? Now guess: would it behave the same if you asked cargo for a build that is made to run fast?',
    },
    worked: [
      { id: 'w1', expect: { panic: 'attempt to add with overflow' },
        code: r`fn add_one(x: u8) -> u8 {
    x + 1
}

fn main() {
    println!("{}", add_one(255));
}
`,
        read: [
          'This is the build you get from `cargo build` or `cargo run`. It is called the dev profile. The compiler works quickly, the program runs slowly, and it [[checks every addition]]: 255 plus 1 stops the program with a panic.',
          'A profile is a set of build settings with a name. You do not have to write anything: cargo has a dev profile and a release profile ready.',
          'The panic is a help while you write code: you find the bug at once, not three days later.',
        ],
        words: [['profile', 'A named set of build settings. Cargo has two ready-made ones: dev (for `cargo build` and `cargo run`) and release (for `cargo build --release`).']] },
      { id: 'w2', expect: { stdout: '0\n' }, flags: ['-O'],
        code: r`fn add_one(x: u8) -> u8 {
    x + 1
}

fn main() {
    println!("{}", add_one(255));
}
`,
        read: [
          'Same code, built with `cargo build --release`. This is the release profile: the compiler works longer, the program runs faster, and it no longer checks every addition.',
          'So 255 plus 1 does not stop the program: the number wraps around to 0 and the program prints it. That is a [[wrong answer with no warning]].',
          'The setting behind the speed is `opt-level`, a number from 0 to 3. In `Cargo.toml` it sits under `[profile.dev]` and `[profile.release]`. The dev default is 0 (build fast), the release default is 3 (run fast). The wrap has its own switch, `overflow-checks`: on in dev, off in release. `opt-level` only sets speed.',
        ],
        words: [['overflow-checks', 'A switch in the profile. When it is on, a number that goes past its type stops the program. When it is off, the number wraps around.'], ['opt-level', 'A number from 0 to 3 under `[profile.dev]` or `[profile.release]` in `Cargo.toml`. A higher number makes the compiler work longer so the program runs faster.']] },
    ],
    predict: [
      { id: 'q1', expect: { panic: 'attempt to add with overflow' },
        code: r`fn add_ten(x: u8) -> u8 {
    x + 10
}

fn main() {
    println!("{}", add_ten(250));
}
`,
        ask: 'You start this program with `cargo run`, the dev profile. What happens?',
        options: ['The program stops with a panic about overflow', 'It prints 4', 'It prints 260', 'It does not compile'], answer: 0,
        say: '250 plus 10 is 260, which does not fit in a `u8`. The dev profile checks the addition, so the program panics. The wrapped answer 4 would only appear in a release build.',
        twin: {
          id: 'q1t', expect: { stdout: '144\n' }, flags: ['-O'],
          code: r`fn double(x: u8) -> u8 {
    x * 2
}

fn main() {
    println!("{}", double(200));
}
`,
          ask: 'You start this program with `cargo run --release`. What does it print?',
          options: ['144', '400', 'The program stops with a panic', '200'], answer: 0,
          say: '200 times 2 is 400. A `u8` holds 256 different values, so 400 wraps around to 400 minus 256, which is 144. The release profile does not stop the program, so it prints the wrong number.' } },
      { id: 'q2', expect: { stdout: '500500\n' },
        code: r`fn main() {
    let mut total: u64 = 0;

    for n in 1..=1000 {
        total += n;
    }

    println!("{}", total);
}
`,
        ask: '`Cargo.toml` has `opt-level = 0` for dev and `opt-level = 3` for release. This program is built both ways. What changes?',
        options: [
          'The release build takes longer to compile and the program runs faster; the answer is the same',
          'The release build prints a different number',
          'The release build skips the loop',
          'Nothing: opt-level is only a label',
        ], answer: 0,
        say: '`opt-level` is about how hard the compiler tries to make the program fast. A higher number costs build time and buys run speed. The result of a correct program [[stays the same]]. (The wrap in the last card is not from `opt-level`: it comes from the separate `overflow-checks` switch.)',
        twin: {
          id: 'q2t', expect: { stdout: '15\n' },
          code: r`fn main() {
    let numbers = [1, 2, 3, 4, 5];
    let mut total = 0;

    for n in numbers {
        total += n;
    }

    println!("{}", total);
}
`,
          ask: 'You change this code every few minutes and run it each time. Which profile do you build with?',
          options: [
            'dev: it builds fast, and it stops the program on a number that does not fit',
            'release: the program runs faster, so you wait less',
            'release: it checks more than dev does',
            'Either one: the two profiles differ only in name',
          ], answer: 0,
          say: 'While you write code, the build time is what you feel, and the overflow check is a help. Use `--release` when you want to measure speed or give the program to someone.' } },
    ],
    rules: [
      '`cargo build` and `cargo run` use the dev profile: quick to build, slow to run, [[overflow stops the program]].',
      '`cargo build --release` uses the release profile: slow to build, fast to run, [[overflow wraps around without a warning]].',
      '`opt-level` (0 to 3) under `[profile.dev]` or `[profile.release]` in `Cargo.toml` sets how hard the compiler tries. It sets speed only.',
      '`overflow-checks` is a separate switch: on in dev (overflow stops the program), off in release (overflow wraps).',
      'Pick a type big enough for your numbers. Do not count on the wrap.',
    ],
    codes: [],
    bug: {
      id: 'b1', title: 'The sales that do not fit', expect: { panic: 'attempt to add with overflow' },
      brief: 'The program should add up two days of sales, 200 and 100, but it stops while it runs. Read the message first, then pick the fix.',
      code: r`fn total_sales(a: u8, b: u8) -> u8 {
    a + b
}

fn main() {
    println!("{}", total_sales(200, 100));
}
`,
      options: [
        { label: 'Change only the return type to `u16`', patch: [['b: u8) -> u8', 'b: u8) -> u16']], expect: 'E0308',
          why: 'The sum of two `u8` is still a `u8`, so it does not fit a `u16` result. The compiler refuses: the types differ.' },
        { label: 'Call it with smaller numbers: `total_sales(200, 50)`', patch: [['total_sales(200, 100)', 'total_sales(200, 50)']], expect: { stdout: '250\n' },
          why: 'It runs, but only because the input changed. The real sales were 200 and 100, and the same panic waits for the next big day.' },
        { label: 'Return `u16` and write the sum as `(a + b) as u16`', patch: [['b: u8) -> u8', 'b: u8) -> u16'], ['    a + b\n', '    (a + b) as u16\n']], expect: { panic: 'attempt to add with overflow' },
          why: 'The addition inside the brackets is still done on two `u8` values, so it still overflows. The cast comes too late.' },
        { label: 'Make both inputs and the result `u16`', patch: [['a: u8, b: u8) -> u8', 'a: u16, b: u16) -> u16']], expect: { stdout: '300\n' }, correct: true,
          why: 'A `u16` holds up to 65535, so 300 fits. The sum is now added as `u16`, so nothing overflows in dev or in release.' },
      ],
    },
    sum: {
      ask: 'In your own words: what are the dev and release profiles, what does opt-level do, and what happens to a number that goes past its type in each one?',
      ref: 'cargo build and cargo run use the dev profile: it builds fast and runs slow, and a number that goes past its type stops the program with a panic. cargo build --release uses the release profile: it builds slowly and runs fast, and the number wraps around with no warning. The opt-level setting, 0 to 3, under [profile.dev] or [profile.release] in Cargo.toml says how hard the compiler tries to make the program fast. So [[pick a type that fits your numbers]] instead of counting on either behaviour.',
      points: ['dev = fast build, slow run, overflow panics; release = slow build, fast run, overflow wraps', 'opt-level 0 to 3 in Cargo.toml sets how hard the compiler optimizes', 'use a big enough type; never rely on the wrap'],
    },
  },
  {
    id: 'p2', brown: '14.2', title: 'Doc comments: documentation that is also a test',
    focus: 'A comment that starts with three slashes describes the item right below it and is written in Markdown. A comment that starts with //! describes the item around it. A Rust code block in a doc comment, usually under an # Examples heading, is run by cargo test, so a wrong example is a failing test. cargo doc builds the HTML pages.',
    hook: {
      id: 'h1', expect: { stdout: '6\n' },
      code: r`// adds one to the number
fn add_one(x: i32) -> i32 {
    x + 1
}

fn main() {
    println!("{}", add_one(5));
}
`,
      ask: 'Someone uses your library and wants to see how to call add_one, with a small example, without opening your source. Does a plain // comment like this one reach them? Where could that text live so that it is shown to them, and could the example be checked by the computer?',
    },
    worked: [
      { id: 'w1', doctest: true, expect: { test: { summary: '1 passed' } },
        code: fx(r`/// Adds one to the number given.
///
/// # Examples
///
/// @@@
/// let answer = lesson::add_one(5);
///
/// assert_eq!(6, answer);
/// @@@
pub fn add_one(x: i32) -> i32 {
    x + 1
}
`),
        read: [
          'Three slashes make a doc comment. It describes the item below it, here `add_one`. The text is Markdown: `# Examples` is a heading, and the fenced block is code.',
          '`cargo test` finds each code block and runs it as its own small test. The test output says `1 passed`: the example really works. In the example you name the crate; here the crate is called `lesson`.',
          'If the function changes and the example becomes wrong, `cargo test` fails. A wrong example fails the test, so it [[cannot drift away from the code]] unnoticed.',
        ],
        words: [
          ['doc comment', 'A comment that starts with `///` (or `//!`). `cargo doc` turns it into HTML pages, and `cargo test` runs the code blocks inside it.'],
          ['doc test', 'A code block in a doc comment. `cargo test` compiles and runs each block as a test of its own.'],
        ] },
      { id: 'w2', doctest: true, expect: { test: { summary: '1 passed' } },
        code: fx(r`//! # Lesson
//!
//! A tiny library for small sums.

/// Adds two to the number given.
///
/// # Examples
///
/// @@@
/// assert_eq!(7, lesson::add_two(5));
/// @@@
pub fn add_two(x: i32) -> i32 {
    x + 2
}
`),
        read: [
          'Two slashes and an exclamation mark, `//!`, describe the item that contains the comment. At the top of `src/lib.rs` that item is the whole crate, so this is the front page of the documentation.',
          '`///` goes [[before the item]] it describes, `//!` goes [[inside the item]] it describes. Only the one code block counts as a test here, so the result is `1 passed`.',
          '`cargo doc --open` builds the HTML pages from these comments into `target/doc` and opens them. Other usual headings: `# Panics` (when the function stops the program) and `# Errors` (when it gives back an `Err`).',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', doctest: true, expect: { test: { summary: '0 passed' } },
        code: r`//! A tiny helper for small sums.

pub fn add_one(x: i32) -> i32 {
    x + 1
}
`,
        ask: 'Which item does the first line, `//! A tiny helper for small sums.`, describe?',
        options: ['The crate that contains the comment', 'The function add_one below it', 'The next doc comment in the file', 'Nothing: it is an ordinary comment'], answer: 0,
        say: '`//!` describes [[the item it sits inside]]. At the top of `lib.rs` that is the whole crate. A `///` comment would describe the function right below it.',
        twin: {
          id: 'q1t', doctest: true, expect: { test: { summary: '0 passed' } },
          code: r`/// Doubles the number.
pub fn double(x: i32) -> i32 {
    x * 2
}
`,
          ask: 'Which item does the line `/// Doubles the number.` describe?',
          options: ['The function double right below it', 'The whole crate', 'The next doc comment in the file', 'Nothing: it is an ordinary comment'], answer: 0,
          say: '`///` describes the item that comes right after it, here `double`. To describe the whole crate you would write `//!` inside it.' } },
      { id: 'q2', doctest: true, expect: { test: { summary: '1 failed' } },
        code: fx(r`/// Adds one to the number given.
///
/// # Examples
///
/// @@@
/// assert_eq!(7, lesson::add_one(5));
/// @@@
pub fn add_one(x: i32) -> i32 {
    x + 1
}
`),
        ask: 'The example in the comment says the answer is 7. What does `cargo test` say about this crate?',
        options: ['It fails: the example ran, and 7 is wrong', 'It passes: comments are never run', 'It does not compile', 'It passes, with a warning about the comment'], answer: 0,
        say: '`cargo test` runs the code block in the doc comment. `add_one(5)` is 6, so `assert_eq!(7, ...)` fails and so does the test.',
        twin: {
          id: 'q2t', doctest: true, expect: { test: { summary: '2 passed' } },
          code: fx(r`/// Doubles the number.
///
/// # Examples
///
/// @@@
/// assert_eq!(4, lesson::double(2));
/// @@@
///
/// It also works for zero:
///
/// @@@
/// assert_eq!(0, lesson::double(0));
/// @@@
pub fn double(x: i32) -> i32 {
    x * 2
}
`),
          ask: 'The comment has two code blocks, and each one is right. How many doc tests does `cargo test` report as passed?',
          options: ['2', '1', '0', 'It depends on how many asserts there are'], answer: 0,
          say: 'Each code block is a test of its own, so two blocks mean two tests. The number of asserts inside a block does not matter.' } },
    ],
    rules: [
      '`///` describes [[the item right below it]], written in Markdown. `//!` describes the item around it, such as the whole crate.',
      'A Rust code block in a doc comment is a test, under any heading: `cargo test` runs it, and [[a wrong example fails]].',
      'In an example, name the crate: `my_crate::add_one(5)`. Each block is a separate small program, and only library crates have doc tests.',
      '`cargo doc --open` builds HTML pages from the doc comments into `target/doc`.',
      'Usual headings: `# Examples`, `# Panics` (it can stop the program), `# Errors` (it can give `Err`).',
    ],
    codes: [],
    bug: {
      id: 'b1', title: 'The example that is wrong', doctest: true, expect: { test: { summary: '1 failed' } },
      brief: 'The function must give twice its number, so double(5) is 10. But `cargo test` fails. Read the test output first, then pick the fix.',
      code: fx(r`/// Doubles the number.
///
/// # Examples
///
/// @@@
/// assert_eq!(8, lesson::double(5));
/// @@@
pub fn double(x: i32) -> i32 {
    x * 2
}
`),
      options: [
        { label: 'Change the function to `x + 3`', patch: [['    x * 2\n', '    x + 3\n']], expect: { test: { summary: '1 passed' } },
          why: 'The test turns green because 5 plus 3 is 8, but now the function no longer doubles: double(5) must be 10. The function was right and the example was wrong.' },
        { label: 'Write the call as `double(5)`', patch: [['lesson::double(5)', 'double(5)']], expect: { test: { summary: '1 failed' } },
          why: 'A doc example is a separate small program, so it must name the crate. Without `lesson::` the name is not found.' },
        { label: 'Change the example to `assert_eq!(10, lesson::double(5))`', patch: [['assert_eq!(8,', 'assert_eq!(10,']], expect: { test: { summary: '1 passed' } }, correct: true,
          why: '5 doubled is 10. The example was wrong, so the example is what you fix. The test passes and the documentation tells the truth.' },
        { label: 'Turn the example lines into plain `//` comments', patch: [[fx('/// @@@\n/// assert_eq!(8, lesson::double(5));\n/// @@@\n'), fx('// @@@\n// assert_eq!(8, lesson::double(5));\n// @@@\n')]], expect: { test: { summary: '0 passed' } },
          why: 'Nothing fails because nothing runs any more: the example is gone from the documentation too. Hiding a wrong example does not fix it.' },
      ],
    },
    sum: {
      ask: 'In your own words: what is the difference between ///, //! and an ordinary //, and why is a code block under # Examples more than a picture of the code?',
      ref: 'A doc comment with /// describes the item right below it and is written in Markdown; //! describes the item around it, for example the whole crate at the top of lib.rs; an ordinary // is only a note for the reader of the source. A Rust code block in a doc comment is a test, under # Examples or any other heading: cargo test compiles and runs it, so a wrong example fails and cannot drift away from the code unnoticed. cargo doc builds the HTML pages from these comments.',
      points: ['/// = item below, //! = item around, // = plain note', 'a code block under # Examples is run by cargo test as a test', 'a wrong example fails, so docs stay true; cargo doc builds the pages'],
    },
  },
  {
    id: 'p3', brown: '14.2', title: 'A tidy public path with pub use, and what publishing needs',
    focus: 'Users of a library should not need to know its inner folders. pub use puts a name at a shorter public path and leaves the item where it is. To publish a crate, Cargo.toml needs a unique name, a version, a description and a license. A published version is permanent: you can only yank it, which hides it from new projects.',
    hook: {
      id: 'h1', expect: { stdout: 'red\n' },
      code: r`mod art {
    pub mod kinds {
        pub enum PrimaryColor {
            Red,
            Yellow,
            Blue,
        }
    }

    pub mod utils {
        use super::kinds::PrimaryColor;

        pub fn name(c: PrimaryColor) -> &'static str {
            match c {
                PrimaryColor::Red => "red",
                PrimaryColor::Yellow => "yellow",
                PrimaryColor::Blue => "blue",
            }
        }
    }
}

use art::kinds::PrimaryColor;
use art::utils::name;

fn main() {
    println!("{}", name(PrimaryColor::Red));
}
`,
      ask: 'The library art keeps its items in two inner modules, kinds and utils. The program at the bottom is a user of art. What must the user know and type just to get PrimaryColor and name? Would you like that as a user? What could the author of art add so that art::PrimaryColor and art::name work?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'red blue\n' },
        code: r`mod art {
    pub use self::kinds::PrimaryColor;
    pub use self::utils::name;

    pub mod kinds {
        pub enum PrimaryColor {
            Red,
            Yellow,
            Blue,
        }
    }

    pub mod utils {
        use super::kinds::PrimaryColor;

        pub fn name(c: PrimaryColor) -> &'static str {
            match c {
                PrimaryColor::Red => "red",
                PrimaryColor::Yellow => "yellow",
                PrimaryColor::Blue => "blue",
            }
        }
    }
}

use art::name;
use art::PrimaryColor;

fn main() {
    println!("{} {}", name(PrimaryColor::Red), art::utils::name(art::kinds::PrimaryColor::Blue));
}
`,
        read: [
          'The two `pub use` lines at the top of `art` re-export: they put `PrimaryColor` and `name` at the short path `art::PrimaryColor` and `art::name`. The `use` lines in `main` are now short.',
          'The items did not move. The long path `art::utils::name(art::kinds::PrimaryColor::Blue)` still works, and the program prints both answers: `red blue`. A `pub use` adds [[a second way in]].',
          'In the generated documentation (`cargo doc`) the page for `art` then lists the re-exported names, so a user finds them at once. Choose the public paths for the people who use the crate, not for the way you sorted the files.',
        ],
        words: [['re-export', 'A `pub use` line: it makes a name available at a new public path. The item itself stays where it was written.']] },
      { id: 'w2', text: true,
        code: `[package]
name = "art_colors"
version = "0.1.0"
edition = "2021"
description = "Mix primary colors into secondary ones."
license = "MIT OR Apache-2.0"
`,
        read: [
          'This is the top of a `Cargo.toml` for a crate you want to publish. On crates.io the `name` must be one nobody has taken yet, and `cargo publish` also needs a `description` and a `license`.',
          'You make an account on crates.io, give cargo your token once with `cargo login`, and then `cargo publish` uploads this version. A published version is permanent: [[it can never be overwritten]], so a bad one is replaced by a new version.',
          'To change the code you raise `version` and publish again. If a version is bad, `cargo yank` stops new projects from picking it, while projects that already use it keep working.',
        ],
        words: [['crates.io', 'The public website where Rust crates are shared. Anyone can publish a crate there and anyone can use it.'], ['dependency', 'A crate that your crate uses. You list it under `[dependencies]` in `Cargo.toml`, and cargo fetches it for you.'], ['yank', 'To mark a published version as one nobody should start using. It is hidden from new projects. It is not deleted.']] },
    ],
    predict: [
      { id: 'q1', expect: 'E0432',
        code: r`mod art {
    pub mod kinds {
        pub enum PrimaryColor {
            Red,
            Yellow,
            Blue,
        }
    }
}

use art::PrimaryColor;

fn main() {
    let _c = PrimaryColor::Red;
    println!("red");
}
`,
        ask: 'Does this program compile?',
        options: ['No: there is no PrimaryColor directly in art', 'Yes, it prints red', 'Yes, but it warns that kinds is unused', 'No: an enum cannot be put in a module'], answer: 0,
        say: '`PrimaryColor` lives in `art::kinds`. Nothing puts the name directly in `art`, so the import fails with E0432. A `pub use` inside `art` would fix it.',
        twin: {
          id: 'q1t', expect: { stdout: 'orange\n' },
          code: r`mod art {
    pub use self::kinds::SecondaryColor;

    pub mod kinds {
        pub enum SecondaryColor {
            Orange,
            Green,
        }
    }
}

use art::SecondaryColor;

fn main() {
    match SecondaryColor::Orange {
        SecondaryColor::Orange => println!("orange"),
        SecondaryColor::Green => println!("green"),
    }
}
`,
          ask: 'Does this program compile, and what does it print?',
          options: ['It compiles and prints orange', 'It does not compile: SecondaryColor is not in art', 'It compiles and prints green', 'It does not compile: a pub use cannot name a module inside the same module'], answer: 0,
          say: 'The `pub use self::kinds::SecondaryColor;` line puts the name directly in `art`, so `use art::SecondaryColor;` works.' } },
      { id: 'q2', expect: { stdout: 'ok\n' },
        code: r`mod art {
    pub use self::kinds::PrimaryColor;

    pub mod kinds {
        pub enum PrimaryColor {
            Red,
            Blue,
        }
    }
}

fn main() {
    let _a = art::PrimaryColor::Red;
    let _b = art::kinds::PrimaryColor::Blue;
    println!("ok");
}
`,
        ask: 'After the `pub use` line, what happens to the long path `art::kinds::PrimaryColor`?',
        options: ['It still works: pub use adds a second path and does not move the item', 'It stops working: the item moved to art', 'It works only inside art', 'It still works, but the compiler warns about the duplicate'], answer: 0,
        say: 'A re-export adds [[a second public path]] to the same item. The item stays in `kinds`, and both `art::PrimaryColor` and `art::kinds::PrimaryColor` name it.',
        twin: {
          id: 'q2t', expect: { stdout: 'ok\n' },
          code: r`mod shapes {
    pub use self::flat::Square;

    pub mod flat {
        pub struct Square {
            pub side: u32,
        }
    }
}

fn main() {
    let a = shapes::Square { side: 2 };
    let b = shapes::flat::Square { side: 3 };
    println!("{}", if a.side < b.side { "ok" } else { "no" });
}
`,
          ask: 'The program builds a Square through both paths. Why does it compile?',
          options: ['Both paths name the same struct: pub use added a path and moved nothing', 'The compiler made two different Square types', 'shapes::Square replaced shapes::flat::Square', 'flat is not private, so no re-export was needed'], answer: 0,
          say: 'The re-export is another name for the same item, so `a` and `b` are the same kind of `Square`. They can even be compared field by field.' } },
    ],
    rules: [
      '`pub use path::Name;` re-exports: [[the name gets a new public path]], the item stays where it is.',
      'Design the public paths for the people who use the crate, not for the way the files are sorted.',
      'To publish: a unique `name`, a `version`, a `description` and a `license` in `Cargo.toml`, then `cargo publish`.',
      'A published version [[is permanent]]. `cargo yank` stops new projects from picking that version; nothing is deleted.',
      '`E0432` = an import names something that is not there. `E0603` = the name is there but private.',
    ],
    codes: [],
    bug: {
      id: 'b1', title: 'The short path that is not there', expect: 'E0432',
      brief: 'You write the library art, and every user should be able to write `use art::PrimaryColor;` without knowing about kinds. Today that line gives an error. Read it first, then pick the change that reaches this goal.',
      code: r`mod art {
    pub mod kinds {
        pub enum PrimaryColor {
            Red,
            Blue,
        }
    }
}

use art::PrimaryColor;

fn main() {
    let _c = PrimaryColor::Red;
    println!("red");
}
`,
      options: [
        { label: 'In `main` write `use art::kinds::PrimaryColor;`', patch: [['use art::PrimaryColor;', 'use art::kinds::PrimaryColor;']], expect: { stdout: 'red\n' },
          why: 'The program runs, but you fixed the user, not the library. Every other user still has to know about `kinds`.' },
        { label: 'In `art` write `use self::kinds::PrimaryColor;`', patch: [['mod art {\n', 'mod art {\n    use self::kinds::PrimaryColor;\n']], expect: 'E0603',
          why: 'A plain `use` is private to `art`. The name is there inside the module, but outside code may not use it: E0603.' },
        { label: 'In `art` write `pub use self::kinds::PrimaryColor;`', patch: [['mod art {\n', 'mod art {\n    pub use self::kinds::PrimaryColor;\n']], expect: { stdout: 'red\n' }, correct: true,
          why: 'The `pub use` puts `PrimaryColor` directly in `art` for everybody, and the enum stays in `kinds`. The short import now works.' },
        { label: 'Change `pub mod kinds` to `mod kinds`', patch: [['    pub mod kinds {', '    mod kinds {']], expect: 'E0432',
          why: 'Making `kinds` private does not put the name in `art`. The short path is still missing, and the long path is gone too.' },
      ],
    },
    sum: {
      ask: 'In your own words: what does pub use do and why would the author of a library use it? What does a crate need to be published, and what does it mean that a published version is permanent?',
      ref: 'pub use re-exports a name: it makes the item available at a new, shorter public path while the item stays where it was written, so users do not need to know the inner modules, and the documentation front page lists the short names. To publish, Cargo.toml needs a unique name, a version, a description and a license, then cargo publish uploads the version. A published version is permanent: it cannot be changed or deleted. To fix things you publish a new version, and cargo yank only hides a bad version from new projects.',
      points: ['pub use adds a shorter public path; the item does not move', 'publish needs a unique name, version, description and license', 'a published version is permanent; yank stops new projects from picking it, and nothing is deleted'],
    },
  },
  {
    id: 'p4', brown: '14.3', title: 'Workspaces: several packages, one project',
    focus: 'A workspace holds several packages that are built together. They share one Cargo.lock and one target folder at the top, and one package names another by its path. A package is a library or a program; the other package can only use what the library makes pub. cargo install puts a program into your cargo bin folder, and a program called cargo-something runs as cargo something.',
    hook: {
      id: 'h1', expect: { stdout: '6 6\n' },
      code: r`mod calc_a {
    pub fn add_one(x: i32) -> i32 {
        x + 1
    }
}

mod calc_b {
    pub fn add_one(x: i32) -> i32 {
        x + 1
    }
}

fn main() {
    println!("{} {}", calc_a::add_one(5), calc_b::add_one(5));
}
`,
      ask: 'Imagine calc_a and calc_b are two packages of one big project, and both need add_one, so each one has its own copy. Today the copies are the same. What goes wrong the day you fix a bug in only one copy? How could the two packages share a single add_one?',
    },
    worked: [
      { id: 'w1', lib: r`pub fn add_one(x: i32) -> i32 {
    x + 1
}
`, libName: 'add_one', libFile: 'add_one/src/lib.rs', codeFile: 'adder/src/main.rs', expect: { stdout: '10 plus one is 11\n' },
        code: r`fn main() {
    let num = 10;
    println!("{} plus one is {}", num, add_one::add_one(num));
}
`,
        read: [
          'Two packages: `add_one` is a library, `adder` is a program that uses it. The program calls `add_one::add_one`, and the library function is `pub` so the other package may use it.',
          'Each package has its own folder with its own `src` and `Cargo.toml`. The two files above are shown one after the other; the output is the real result of building them together.',
          'Now there is one `add_one` for everybody. [[Fix it once and both users get the fix.]]',
        ],
        words: [['workspace', 'A set of packages that are built together. They live in one folder, share one `Cargo.lock` and one `target` folder, and are listed under `[workspace]` in the top `Cargo.toml`.']] },
      { id: 'w2', text: true,
        code: `# Cargo.toml at the top of the folder
[workspace]
resolver = "2"
members = ["adder", "add_one"]

# adder/Cargo.toml (the part about add_one)
[dependencies]
add_one = { path = "../add_one" }
`,
        read: [
          'The top `Cargo.toml` has no `[package]`. It only has `[workspace]`, a `resolver` line (a setting for how cargo picks versions: write it as shown) and a `members` list: the folders of the packages. `cargo build` at the top builds all of them into one `target` folder, with one `Cargo.lock`.',
          'A package that uses another one of the workspace says so under `[dependencies]` with a `path`. Without that line, [[the other package is not found]].',
          '`cargo run -p adder` runs one package by name. `cargo test` at the top runs the tests of every package.',
        ],
        words: [] },
      { id: 'w3', text: true,
        code: `$ cargo install ripgrep
$ ls ~/.cargo/bin
cargo  cargo-fmt  rg  rustc  rustup ...

$ cargo fmt          # runs the program cargo-fmt
`,
        read: [
          '`cargo install` downloads a crate that has a program in it, builds it and puts the program in `~/.cargo/bin`. Only crates with a program (a binary target) can be installed; a pure library cannot.',
          '`ripgrep` installs the program `rg`. It is a bigger cousin of the minigrep you wrote in chapter 12.',
          'If a program in your path is called `cargo-something`, you can run it as `cargo something`. That is how people extend cargo with their own commands.',
        ],
        words: [['binary target', 'The part of a package that builds into a program you can run, written in `src/main.rs`. A package can also have a library target.']] },
    ],
    predict: [
      { id: 'q1', expect: 'E0432',
        code: r`use add_one::add_one;

fn main() {
    println!("{}", add_one(5));
}
`,
        ask: 'This is the whole `main.rs` of the package adder. Its `Cargo.toml` does not list add_one under `[dependencies]`. Does it compile?',
        options: ['No: the package add_one is not found', 'Yes, it prints 6', 'Yes, but it warns about an unused crate', 'No: add_one has no function with that name'], answer: 0,
        say: 'Cargo only passes a package to the compiler when it is [[listed as a dependency]]. Without the line, `add_one` is an unknown name and the import fails with E0432.',
        twin: {
          id: 'q1t', expect: { stdout: '14\n' },
          lib: r`pub fn double(x: i32) -> i32 {
    x * 2
}
`, libName: 'doubler', libFile: 'doubler/src/lib.rs', codeFile: 'app/src/main.rs',
          code: r`fn main() {
    println!("{}", doubler::double(7));
}
`,
          ask: 'The package app lists doubler under `[dependencies]` with its path. What does the program print?',
          options: ['14', '7', 'Nothing: it does not compile', '49'], answer: 0,
          say: 'With the dependency line, cargo builds `doubler` first and hands it to `app`. `double(7)` is 14.' } },
      { id: 'q2', expect: { stdout: '10 plus one is 11\n' },
        lib: r`pub fn add_one(x: i32) -> i32 {
    x + 1
}
`, libName: 'add_one', libFile: 'add_one/src/lib.rs', codeFile: 'adder/src/main.rs',
        code: r`fn main() {
    let num = 10;
    println!("{} plus one is {}", num, add_one::add_one(num));
}
`,
        ask: 'The two packages add_one and adder are in one workspace. What do they share?',
        options: ['One Cargo.lock and one target folder, at the top', 'Nothing: each package keeps its own lock file and target folder', 'One Cargo.toml for both packages', 'Only the folder names in the members list'], answer: 0,
        say: 'A workspace builds all its packages together: one `Cargo.lock` at the top records the exact versions for the whole workspace, and one `target` folder holds the results. Each package still has its own `Cargo.toml`.',
        twin: {
          id: 'q2t', expect: { stdout: '5 plus ten is 15\n' },
          lib: r`pub fn add_ten(x: i32) -> i32 {
    x + 10
}
`, libName: 'add_ten', libFile: 'add_ten/src/lib.rs', codeFile: 'tens/src/main.rs',
          code: r`fn main() {
    let num = 5;
    println!("{} plus ten is {}", num, add_ten::add_ten(num));
}
`,
          ask: 'Both packages need the same outside crate, with the same version asked for, and each one lists it in its own `Cargo.toml`. How many copies of that crate does the single `Cargo.lock` record?',
          options: ['One: both packages share it', 'Two: one for each package', 'None: workspaces cannot use outside crates', 'One for every target folder'], answer: 0,
          say: 'The one `Cargo.lock` at the top records exact versions for the whole workspace. When two packages ask for versions that fit together, they share one copy, so they cannot drift apart. Each package must still list the crate in its own `Cargo.toml`.' } },
    ],
    rules: [
      'A workspace: a top `Cargo.toml` with `[workspace]` and `members`; the packages share one `Cargo.lock` and one `target` folder.',
      'A package uses another one with `name = { path = "../name" }` under `[dependencies]`. No line, [[no crate]].',
      '[[The other package can only use]] what the library marks `pub`.',
      '`cargo install name` builds a program crate and puts it in `~/.cargo/bin`. A program called `cargo-xyz` runs as `cargo xyz`.',
    ],
    codes: [
      '`E0603` = the name exists, but it is private. Here a library function without `pub`.',
      '`E0423` = a name is used as a function, but it is something else. Here the crate name, because the private function was not brought in.',
    ],
    bug: {
      id: 'b1', title: 'The library function nobody may use', expect: 'E0603',
      brief: 'The package adder calls the library add_one, but the compiler stops it. Read the error first, then pick the fix.',
      lib: r`fn add_one(x: i32) -> i32 {
    x + 1
}
`, libName: 'add_one', libFile: 'add_one/src/lib.rs', codeFile: 'adder/src/main.rs',
      code: r`use add_one::add_one;

fn main() {
    println!("{}", add_one(5));
}
`,
      options: [
        { label: 'In `adder` write `pub use add_one::add_one;`', patch: [['use add_one::add_one;', 'pub use add_one::add_one;']], expect: 'E0603',
          why: '`pub use` re-exports a name, but it cannot make a private function public. The library still keeps it private.' },
        { label: 'In `adder` write `use add_one::*;`', patch: [['use add_one::add_one;', 'use add_one::*;']], expect: 'E0423',
          why: 'A glob import only brings in what is public. The function is private, so it is not imported, and `add_one` then means the crate itself, which is not a function.' },
        { label: 'In the library write `pub fn add_one`', patch: [], libPatch: [['fn add_one', 'pub fn add_one']], expect: { stdout: '6\n' }, correct: true,
          why: 'The other package may only use what the library marks `pub`. With `pub` in front of the function, the import works.' },
        { label: 'In `adder` call `add_one::add_one(5)` and remove the `use` line', patch: [['use add_one::add_one;\n\n', ''], ['add_one(5)', 'add_one::add_one(5)']], expect: 'E0603',
          why: 'Another path to the same private function does not help: the function is private, wherever you name it from.' },
      ],
    },
    sum: {
      ask: 'In your own words: what is a workspace, what do its packages share, how does one package use another, and what does cargo install do?',
      ref: 'A workspace is a set of packages built together from one top folder whose Cargo.toml has a [workspace] section with a members list. The packages share one Cargo.lock and one target folder, so packages that ask for versions that fit together share one copy of each outside crate. A package uses another one by listing it under [dependencies] with a path, and it can only use what the library marks pub. cargo install builds a crate that has a program in it and puts the program in the cargo bin folder; a program named cargo-xyz can be run as cargo xyz, which is how cargo is extended.',
      points: ['workspace = packages built together, one Cargo.lock and one target', 'use another package with a path dependency; only pub items are visible', 'cargo install puts a program in ~/.cargo/bin; cargo-xyz runs as cargo xyz'],
    },
  },
];
