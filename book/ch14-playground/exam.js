// Chapter 14 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Code questions are compiled by build.js;
// `text: true` questions show a file or a command (Cargo.toml, terminal) and are not compiled.
const r = String.raw;
const FENCE = '`'.repeat(3);
const fx = (s) => s.split('@@@').join(FENCE);

module.exports = [
  { id: 'e1', flags: ['-O'], expect: { stdout: '0\n' },
    ask: 'This program is built with `cargo build --release` and then run. What does it print?',
    code: r`fn next_day(d: u8) -> u8 {
    d + 1
}

fn main() {
    println!("{}", next_day(255));
}
`,
    options: ['256', '0', 'The program stops with a panic', '255'], answer: 1,
    say: 'A `u8` ends at 255. The release profile does not check the addition, so the number [[wraps around to 0]]. The dev profile would have stopped the program.' },
  { id: 'e2', text: true,
    ask: 'What does the `opt-level` setting say?',
    code: `[profile.release]
opt-level = 3
`,
    options: ['How many warnings the compiler shows', 'How many files cargo builds at once', 'The version of the crate', 'How hard the compiler tries to make the program fast (0 to 3)'], answer: 3,
    say: '`opt-level` goes from 0 (build fast, run slow) to 3 (build slow, run fast). It [[trades build time for run speed]]. It does not decide whether an overflow stops the program: that is the `overflow-checks` switch.' },
  { id: 'e3', text: true,
    ask: 'You run `cargo run`. Which `opt-level` applies?',
    code: `[profile.dev]
opt-level = 0

[profile.release]
opt-level = 3
`,
    options: ['3, from [profile.release]', 'Both, one after the other', '0, from [profile.dev]', 'Neither: opt-level only applies to libraries'], answer: 2,
    say: '`cargo build` and `cargo run` use the dev profile. `cargo build --release` uses the release profile. Each reads its own section.' },
  { id: 'e4', text: true,
    ask: 'In which folder does cargo put the program after this command?',
    code: `$ cargo build --release
`,
    options: ['target/debug', 'src/bin', 'target/release', 'release'], answer: 2,
    say: 'The dev build goes to `target/debug` and the release build goes to `target/release`.' },
  { id: 'e5', doctest: true, expect: { test: { summary: '0 passed' } },
    ask: 'Which item does the comment describe?',
    code: r`/// Gives back three times the number.
pub fn triple(x: i32) -> i32 {
    x * 3
}

pub fn quad(x: i32) -> i32 {
    x * 4
}
`,
    options: ['The function triple right below it', 'The function quad', 'The whole crate', 'Nothing: it is an ordinary comment'], answer: 0,
    say: '`///` describes the item right after it. The whole crate would be described by `//!` inside the crate.' },
  { id: 'e6', doctest: true, expect: { test: { summary: '0 passed' } },
    ask: 'Which lines describe the crate itself, not one item in it?',
    code: r`//! # Tools
//!
//! Small helpers for numbers.

/// Gives back the number plus one.
pub fn inc(x: i32) -> i32 {
    // a plain note for the reader of the source
    x + 1
}
`,
    options: ['The `///` line of inc', 'The `//` note inside inc', 'The `//!` lines at the top', 'None: the front page is written in a separate file'], answer: 2,
    say: '`//!` describes the item that contains it, here the whole crate. The `///` line describes `inc`, and the plain `//` note is only for people who read the source.' },
  { id: 'e7', doctest: true, expect: { test: { summary: '1 failed' } },
    ask: 'What does `cargo test` report for this crate?',
    code: fx(r`/// Says if the number is even.
///
/// # Examples
///
/// @@@
/// assert!(lesson::is_even(3));
/// @@@
pub fn is_even(n: i32) -> bool {
    n % 2 == 0
}
`),
    options: ['The doc test passes, because comments are not run', 'The crate does not compile', 'The doc test passes with a warning', 'The doc test fails: the example ran and its assert is false'], answer: 3,
    say: 'The code block under `# Examples` is run as a test. 3 is not even, so `assert!` fails and the test fails. The function is right; [[the example is wrong]].' },
  { id: 'e8', text: true,
    ask: 'Where does `cargo doc` write the HTML pages?',
    code: `$ cargo doc --open
 Documenting art_colors v0.1.0
`,
    options: ['target/doc', 'docs/', 'src/doc', 'The folder named in Cargo.toml'], answer: 0,
    say: '`cargo doc` builds the pages from your doc comments into `target/doc`, and `--open` opens them in the browser.' },
  { id: 'e9', expect: { stdout: 'circle\n' },
    ask: 'Does this program compile, and what does it print?',
    code: r`mod geo {
    pub use self::shapes::Circle;

    pub mod shapes {
        pub struct Circle {
            pub radius: u32,
        }
    }
}

use geo::Circle;

fn main() {
    let c = Circle { radius: 2 };
    println!("{}", if c.radius > 0 { "circle" } else { "none" });
}
`,
    options: ['It does not compile: Circle is in geo::shapes', 'It compiles and prints none', 'It compiles and prints circle', 'It does not compile: a pub use needs a function'], answer: 2,
    say: 'The `pub use` puts `Circle` directly in `geo`, so `use geo::Circle;` works. The radius is 2, so the program prints circle.' },
  { id: 'e10', expect: { stdout: 'both\n' },
    ask: 'After the `pub use` line, can the long path `geo::shapes::Circle` still be used?',
    code: r`mod geo {
    pub use self::shapes::Circle;

    pub mod shapes {
        pub struct Circle {
            pub radius: u32,
        }
    }
}

fn main() {
    let _a = geo::Circle { radius: 1 };
    let _b = geo::shapes::Circle { radius: 2 };
    println!("both");
}
`,
    options: ['No: the item moved to geo', 'Yes: the pub use only adds a second path', 'Only inside geo', 'Yes, but only with a warning'], answer: 1,
    say: 'A re-export does not move anything. The struct is still in `shapes`, and now it also has the path `geo::Circle`.' },
  { id: 'e11', text: true,
    ask: 'You run `cargo publish` with only this `[package]` section. What does crates.io still need?',
    code: `[package]
name = "art_colors"
version = "0.1.0"
edition = "2021"
`,
    options: ['A description and a license', 'A [workspace] section', 'A src/main.rs file', 'Nothing: it publishes as it is'], answer: 0,
    say: 'Besides a unique `name` and a `version`, `cargo publish` needs a `description` and a `license` (or a license file).' },
  { id: 'e12', text: true,
    ask: 'What does yanking version 1.0.1 do?',
    code: `$ cargo yank --vers 1.0.1
`,
    options: ['It deletes the version from crates.io', 'It rolls the crate back to 1.0.0 for everybody', 'It stops new projects from using it; projects that already use it keep working', 'It makes the version private to you'], answer: 2,
    say: 'A published version is permanent. Yanking stops new projects from picking that version. [[Nothing is deleted]], so nobody who already depends on it breaks.' },
  { id: 'e13', text: true,
    ask: 'Which file at the top of this folder records the exact version of every outside crate, for all the packages together?',
    code: `# Cargo.toml at the top of the folder
[workspace]
resolver = "2"
members = ["adder", "add_one"]
`,
    options: ['Cargo.lock', 'adder/Cargo.toml', 'target/release', 'The top Cargo.toml'], answer: 0,
    say: 'A workspace has one `Cargo.lock` at the top (and one `target` folder). That is how [[all the packages use the same version]] of each outside crate.' },
  { id: 'e14', expect: 'E0432',
    ask: 'The package app uses the package shapes, but this error appears. Which change in the `Cargo.toml` of app fixes it?',
    code: r`use shapes::area;

fn main() {
    println!("{}", area(3, 4));
}
`,
    options: ['Add `members = ["shapes"]` to app', 'Put the folder shapes inside the src folder of app', 'Write `use shapes;` again in main.rs', 'Add `shapes = { path = "../shapes" }` under `[dependencies]`'], answer: 3,
    say: '[[A package only sees another one]] when its `[dependencies]` names it, here with a path. `members` belongs in the top `Cargo.toml` of the workspace, and a second `use` line cannot find a crate cargo never passed in.' },
  { id: 'e15', text: true,
    ask: 'The program cargo-fmt is in `~/.cargo/bin`. How do you run it as a cargo command?',
    code: `$ cargo install ripgrep
$ ls ~/.cargo/bin
cargo  cargo-fmt  rg  rustc  rustup
`,
    options: ['cargo run fmt', 'cargo install fmt', 'cargo-fmt only works inside a workspace', 'cargo fmt'], answer: 3,
    say: '`cargo install` puts programs in `~/.cargo/bin`. A program named `cargo-something` there runs as `cargo something`, which is how cargo is extended.' },
];
