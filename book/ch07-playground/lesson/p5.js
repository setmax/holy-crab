// p5 (7.4: pub use, nested and glob use, std). Re-export gives a shorter public path. E0603 when the old long path is used.
const r = String.raw;
module.exports = {
  id: 'p5', brown: '7.4', title: 'Shorter paths: re-export, nested and glob use',
  focus: 'Callers should not need to know how your modules are arranged inside. A [[re-export]] gives an item a short public path in the module that holds it. The code does not move.',
  hook: {
    id: 'h1', expect: { stdout: '20\n' },
    code: r`mod shop {
    pub mod inner {
        pub fn price() -> u32 {
            20
        }
    }
}

fn main() {
    println!("{}", shop::inner::price());
}
`,
    ask: 'To reach `price`, `main` must write the whole path `shop::inner::price()`. Can the outside see a shorter path to the same function?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '20\n' },
      code: r`mod shop {
    mod inner {
        pub fn price() -> u32 {
            20
        }
    }

    pub use self::inner::price;
}

fn main() {
    println!("{}", shop::price());
}
`,
      read: [
        '`pub use self::inner::price;` is a [[re-export]]. It gives `price` a short public path in `shop`, so `main` can call `shop::price()`. The function is still in `inner`.',
        '`inner` has no `pub`, so code outside `shop` cannot name it. The re-export still works, because `inner` is visible inside `shop`. Two more forms of `use` are in the next card: a [[nested path]] `use a::{b, c};` and a [[glob]] `use a::*;`.',
        'Callers see only the short path. If you move `price` to another module later, you change one `pub use` line, and `main` does not change.',
      ],
      words: [
        ['re-export', 'A `pub use` line that gives an item a new public path in the module that holds it. The item itself does not move.'],
        ['nested path', 'A `use` with braces, like `use a::{b, c};`, that brings several names from one path in one line.'],
        ['glob', 'A `*` in a `use` line, like `use a::*;`, that brings in every `pub` item of `a` at once.'],
      ] },
    { id: 'w2', text: true,
      code: r`use std::cmp::{max, min};   // nested path: two names from one path
use std::fmt;               // std is the standard library that comes with Rust
use shop::*;                // glob: every pub item of shop, by its short name
`,
      read: [
        '`use std::cmp::{max, min};` brings `max` and `min` into this file in one line. It does the same as two lines, `use std::cmp::max;` and `use std::cmp::min;`.',
        '`std` is the standard library. Every Rust program can use it, so `use std::fmt;` works with nothing else to set up. Keep `std` lines short and plain.',
        '`use shop::*;` is a glob. It is quick to write, but the file does not list which names came in. Name the items you use when you can.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '20\n' },
      code: r`mod shop {
    mod inner {
        pub fn price() -> u32 {
            20
        }
    }

    pub use self::inner::price as cost;
}

fn main() {
    println!("{}", shop::cost());
}
`,
      ask: 'This is the worked example with one change: the re-export now uses `as cost`, and `main` calls `shop::cost()`. What does it print?',
      options: ['It does not compile: `cost` is not a function', 'It does not compile: `price` is still needed as the name', 'It prints nothing, because `as` only renames the code', 'It prints 20'], answer: 3,
      say: '`as cost` gives the re-export a new name, and `shop::cost()` reaches the same function. The name `price` is no longer in `shop`, and the function still returns 20.',
      twin: {
        id: 'q1t', expect: { stdout: '3\n5\n' },
        code: r`mod bank {
    mod ledger {
        pub fn fee() -> u32 {
            3
        }

        pub fn tax() -> u32 {
            2
        }
    }

    pub use self::ledger::fee;
    pub use self::ledger::tax;
}

fn main() {
    println!("{}", bank::fee());
    println!("{}", bank::tax() + bank::fee());
}
`,
        ask: 'Different program, same rule. `main` calls two re-exported functions. What does it print?',
        options: ['3, then 5', '3, then 2', '3, then 3', 'It does not compile: `ledger` is private, so `bank` cannot reach `fee`'], answer: 0,
        say: '`fee` is 3. `tax` is 2, and `tax() + fee()` is 2 + 3 = 5. Both re-exports are public, so the calls compile even though `ledger` has no `pub`.' } },
    { id: 'q2', text: true,
      code: r`mod shop {
    mod inner {
        pub fn price() -> u32 {
            20
        }
    }

    pub use self::inner::price;
}
`,
      ask: 'Which call from `main` compiles with this `shop`?',
      options: ['`shop::inner::price()`', '`shop::price()`', '`self::price()`', '`inner::price()`'], answer: 1,
      say: '`inner` is private to `shop`, so `main` cannot go through it. The re-export gives `price` a path in `shop`, so `shop::price()` works. `self::price()` looks in the root, and the root has no `price`.' },
  ],
  rules: [
    '`pub use path::name;` gives `name` a short public path. The code does not move.',
    '`use a::{b, c};` brings several names from one path in one line.',
    '`use a::*;` brings every `pub` item of `a`. Use it sparingly.',
    '`use std::name;` brings a module of the standard library into the file.',
    '`E0603` = a module or item on the path is private, so the caller may not use it.',
  ],
  codes: [
    '`E0603` = a module or item on the path is private, so the caller may not use it. A `pub use` gives the caller a path that is open.',
  ],
  bug: {
    id: 'b1', title: 'The old long path through a private module', expect: 'E0603',
    brief: 'The program should print 20. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`mod shop {
    mod inner {
        pub fn price() -> u32 {
            20
        }
    }

    pub use self::inner::price;
}

fn main() {
    println!("{}", shop::inner::price());
}
`,
    options: [
      { label: 'Write `crate::shop::inner::price()`', patch: [['shop::inner::price()', 'crate::shop::inner::price()']],
        why: 'A `crate::` start only changes where the path begins. `inner` is still private inside `shop`, so `main` still may not reach it.' },
      { label: 'Add `use shop::inner::price;` above `fn main`', patch: [['fn main() {', 'use shop::inner::price;\n\nfn main() {']],
        why: 'A `use` line follows the same rule. `inner` is still private, so the new short name is blocked too.' },
      { label: 'Write `shop::price()` through the re-export', patch: [['shop::inner::price()', 'shop::price()']], expect: { stdout: '20\n' }, correct: true,
        why: 'The `pub use` already gave `price` a short path in `shop`. Call [[shop::price()]] and the private `inner` is never named.' },
      { label: 'Write `shop.inner.price()` with dots', patch: [['shop::inner::price()', 'shop.inner.price()']],
        why: 'Modules are joined with `::`. Dots are for values and methods, so this is not a path.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does `pub use` do, and what does a caller gain from it?',
    ref: '`pub use path::name;` gives an item a short public path in the module that holds the re-export. The item does not move. A caller uses the short path, so it does not need to know the inside of the module tree. The long path still needs every module on it to be visible.',
    points: ['pub use gives a short public path', 'the code does not move', 'the long path still needs every module on it to be visible'],
  },
};
