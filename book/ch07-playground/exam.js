// Chapter 7 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Compiled questions are checked by their expect in build.js;
// `text: true` questions are MCQs with no program (a file or a claim rustc would not check).
const r = String.raw;

module.exports = [
  { id: 'e1', text: true, code: '',
    ask: 'What does a package hold?',
    options: ['One crate only, never more', 'A `Cargo.toml` plus one or more crates', 'Only library crates, never a binary', 'A module tree and nothing else'], answer: 1,
    say: 'A package is what `cargo new` makes: a `Cargo.toml` plus one or more crates. A package can hold one library crate and any number of binary crates.' },
  { id: 'e2', text: true, code: '',
    ask: 'Which sentence about a crate is true?',
    options: ['A crate is a binary or a library', 'A crate is always one folder on disk', 'A crate is one `mod` block inside a file', 'A crate is the `Cargo.toml` file'], answer: 0,
    say: 'A binary crate builds to a program. A library crate builds to code that other crates can use. A crate is a unit the compiler builds, not a folder and not one module.' },
  { id: 'e3', text: true, code: '',
    ask: 'A program lives in `src/main.rs`. Which file is the crate root?',
    options: ['Any file that has a `mod` line', 'Cargo.toml, because it names the package', 'The file with the most functions', 'src/main.rs, where the compiler starts'], answer: 3,
    say: 'The crate root is the file the compiler starts from. For a program it is `src/main.rs`, and every module hangs off it.' },
  { id: 'e4', expect: { stdout: '7\n' },
    code: r`mod shop {
    pub mod till {
        pub fn total() -> u32 {
            7
        }
    }
}

fn main() {
    println!("{}", shop::till::total());
}
`,
    ask: 'What does this program print?',
    options: ['It does not compile: a module cannot hold another module', 'shop::till::total', '7', '0'], answer: 2,
    say: 'A module can hold other modules, so `shop` holds `till`. The full path is `shop::till::total`, and the call prints 7.' },
  { id: 'e5', text: true,
    code: r`crate (main.rs)
├── shop
│   ├── till
│   └── shelf
└── back
`,
    ask: 'In this tree, which pair is right?',
    options: ['`till` is the parent of `shop`', '`shelf` and `till` are siblings', '`back` is a child of `shop`', '`shop` is the parent of `back`'], answer: 1,
    say: 'Both `till` and `shelf` sit under `shop`, so they are siblings. `shop` and `back` both sit under the root, so they are siblings too, not parent and child.' },
  { id: 'e6', expect: 'E0603',
    code: r`mod garden {
    fn plant() {
        println!("plant");
    }
}

fn main() {
    garden::plant();
}
`,
    ask: 'Why does this program not compile?',
    options: ['It does not compile: `garden::plant` needs two arguments', 'It does not compile: `garden` must be declared with `pub fn`', 'It prints plant, because main may call any function in the file', 'It does not compile: `plant` is private to `garden`, so main cannot call it (E0603)'], answer: 3,
    say: 'Items inside a module are private by default. `plant` has no `pub`, so `main`, which sits outside `garden`, cannot call it. The compiler stops with E0603.' },
  { id: 'e7', expect: { stdout: '6\n' },
    code: r`mod outer {
    fn secret() -> u32 {
        5
    }

    pub mod inner {
        pub fn peek() -> u32 {
            super::secret() + 1
        }
    }
}

fn main() {
    println!("{}", outer::inner::peek());
}
`,
    ask: 'What does this program print?',
    options: ['6', 'It does not compile: `inner` cannot see the private `secret`', '5', 'It does not compile: `super` cannot be used in a function'], answer: 0,
    say: 'A child module can see its parent\'s private items, so `super::secret()` works and gives 5, plus 1 is 6. The rule goes the other way too: a parent cannot see a private item of its child.' },
  { id: 'e8', expect: 'E0603',
    code: r`pub mod shelf {
    fn stock() -> u32 {
        12
    }
}

fn main() {
    println!("{}", shelf::stock());
}
`,
    ask: 'Why does this program not compile?',
    options: ['It prints 12, because `pub mod` makes everything inside public', 'It does not compile: `pub` cannot go on a module', '`stock` is still private: `pub` on the module only lets main see `shelf`', 'It does not compile: `shelf` must not be called with a path'], answer: 2,
    say: '`pub` on a module opens the module itself, not the items inside it. `stock` has no `pub`, so the call stops with E0603.' },
  { id: 'e9', expect: { stdout: '10\n' },
    code: r`mod tools {
    pub fn double(n: u32) -> u32 {
        n * 2
    }
}

mod app {
    pub fn total() -> u32 {
        crate::tools::double(4) + super::tools::double(1)
    }
}

fn main() {
    println!("{}", app::total());
}
`,
    ask: 'What does this program print?',
    options: ['9', '10', 'It does not compile: `crate::` cannot be used inside a module', '8'], answer: 1,
    say: '`crate::` starts at the top of the file. `super::` starts one level up, and inside `app` that is the top too. Both reach `double`: 8 plus 2 is 10.' },
  { id: 'e10', expect: 'E0616',
    code: r`mod shop {
    pub struct Cup {
        pub size: u32,
        filled: bool,
    }

    pub fn new_cup() -> Cup {
        Cup { size: 1, filled: false }
    }
}

fn main() {
    let c = shop::new_cup();
    println!("{}", c.filled);
}
`,
    ask: 'Why does this program not compile?',
    options: ['It prints false', '`filled` is private: a `pub` on the struct does not open its fields (E0616)', 'It does not compile: a function cannot return a struct from a module', 'It prints 1, because `size` is the field that main reads'], answer: 1,
    say: '`pub struct` opens the type, not its fields. `size` has its own `pub`, but `filled` does not, so reading `c.filled` stops the build with E0616.' },
  { id: 'e11', text: true, code: '',
    ask: 'A module `paint` holds `pub enum Color { Red, Blue }`. Can `main` write `paint::Color::Red`?',
    options: ['Yes: the variants of a `pub enum` are public with it, and get no `pub` of their own', 'No: every variant needs its own `pub`, or main cannot name it', 'Yes, but only after a `use` line, never by a full path', 'No: a `pub enum` cannot have variants at all'], answer: 0,
    say: 'A `pub enum` makes its variants public too, so `paint::Color::Red` works. The fields of a struct are different: each one needs its own `pub`.' },
  { id: 'e12', expect: 'E0425',
    code: r`mod math {
    pub fn double(n: u32) -> u32 {
        n * 2
    }
}

use math::double;

mod report {
    pub fn show() -> u32 {
        double(4)
    }
}

fn main() {
    println!("{}", report::show());
}
`,
    ask: 'Why does this program not compile?',
    options: ['It prints 8', 'It does not compile: `double` is not in scope inside `report`, because a root `use` does not reach a child module (E0425)', 'It does not compile: a `use` line must come after `fn main`', 'It prints 0, because `report` cannot reach `math`'], answer: 1,
    say: 'A `use` works only in the module where it is written. `report` is a child module, so the root\'s `use math::double;` does not reach it. The compiler stops with E0425. Write `use crate::math::double;` inside `report`, or call `crate::math::double(4)`.' },
  { id: 'e13', text: true, code: '',
    ask: 'Which style is the usual one for `use`?',
    options: ['For every item, `use` the full name, such as `use math::double;`, so calls never show a module', 'Never write `use`; spell out the full path at every call', 'Use `use` only inside `fn main`, because a `use` line must sit in a function', 'For a function, `use` the parent module and call `math::double`; for a struct or an enum, `use` the full name'], answer: 3,
    say: 'For functions, bring in the parent module and call `module::function`: the call shows where the code lives. For structs and enums, a `use` of the full name reads best.' },
  { id: 'e14', expect: 'E0252',
    code: r`mod a {
    pub fn f() -> u32 {
        1
    }
}

mod b {
    pub fn f() -> u32 {
        2
    }
}

use a::f;
use b::f;

fn main() {
    println!("{}", f());
}
`,
    ask: 'Why does this program not compile?',
    options: ['It prints 1', 'It does not compile: `f` is imported twice in one scope (E0252); `as` can give one of them a new name', 'It prints 2, because the last `use` wins', 'It does not compile: a `use` line cannot name a function'], answer: 1,
    say: 'Two `use` lines cannot bring in two names `f` into one scope: the compiler stops with E0252. `use b::f as g;` gives the second one a new name, and the clash is gone.' },
  { id: 'e15', expect: { stdout: '9\n' },
    code: r`mod inner {
    pub fn f() -> u32 {
        9
    }
}

pub use inner::f;

fn main() {
    println!("{}", f());
}
`,
    ask: 'What does this program print?',
    options: ['It does not compile: `pub use` is not allowed at the crate root', 'It does not compile: `f` is private inside `inner`', 'It prints 0, because `pub use` copies the function', '9'], answer: 3,
    say: '`pub use inner::f;` re-exports `f` at the root, so `main` can call it by its short name and it prints 9. The glob `*` is a different tool: it brings in every name at once, as the test box does with `use super::*;`.' },
];
