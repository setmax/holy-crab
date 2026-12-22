// p4 (7.4, use and as): a use line gives a short name in its own module only. E0425 in a child; E0252 with as.
const r = String.raw;
module.exports = {
  id: 'p4', brown: '7.4', title: 'use: say the long name once',
  focus: 'A long path can be given a short name with `use`. The short name works only in the module where the `use` line is written.',
  hook: {
    id: 'h1', expect: { stdout: '4\n6\n10\n' },
    code: r`mod front {
    pub mod hosting {
        pub fn add(a: u32, b: u32) -> u32 {
            a + b
        }
    }
}

fn main() {
    println!("{}", front::hosting::add(1, 3));
    println!("{}", front::hosting::add(2, 4));
    println!("{}", front::hosting::add(5, 5));
}
`,
    ask: 'The long path `front::hosting::add` is typed three times. Is there one line you could write near the top, so that the short name `add` works in the rest of the file?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '4\n6\n10\n' },
      code: r`mod front {
    pub mod hosting {
        pub fn add(a: u32, b: u32) -> u32 {
            a + b
        }
    }
}

use front::hosting::add;

fn main() {
    println!("{}", add(1, 3));
    println!("{}", add(2, 4));
    println!("{}", add(5, 5));
}
`,
      read: [
        'A [[use]] line says: this short name means that path. `use front::hosting::add;` lets `add` stand for `front::hosting::add` from that line on.',
        'The line sits at the crate root, the same box as `main`, so `main` can use the short name. A `use` line does not move the function: it still lives in `hosting`.',
        'A short name made by `use` is an [[alias]]: a second name for the same item. The item itself does not change.',
      ],
      words: [
        ['use', 'A line that gives a path a short name in the module where it is written. It does not move code and does not open privacy.'],
        ['alias', 'A second name for the same item. The item keeps its first name; the alias only adds another way to reach it.'],
      ] },
    { id: 'w2', text: true,
      code: r`crate root (the box of main)
  use front::hosting::add;     add is a short name here
  fn main                      add(1, 3)  -> works

  mod kitchen                  a child module, its own box
    fn cook                    add(2, 4)  -> not found (E0425)
`,
      read: [
        'Read it as two boxes. The `use` line belongs to the root box, so only the root box gets the short name `add`.',
        'The child `kitchen` has its own box. It does not get the `use` line of its parent, so the bare name `add` is not found there, and the compiler stops with E0425.',
        'To fix it, write a `use` line inside `kitchen` too, or call the function with a path that starts at `crate::`.',
      ] },
    { id: 'w3',
      code: r`mod house {
    pub mod garden {
        pub fn open() {
            println!("garden is open");
        }

        pub struct Seed {
            pub weight: u32,
        }
    }
}

use crate::house::garden;
use crate::house::garden::Seed;

fn main() {
    garden::open();
    let s = Seed { weight: 3 };
    println!("seed weight {}", s.weight);
}
`, expect: { stdout: 'garden is open\nseed weight 3\n' },
      read: [
        'For a function, `use` the parent module: `use crate::house::garden;` lets the call read `garden::open()`. The call still shows which module the function comes from.',
        'For a struct, `use` the full path: `use crate::house::garden::Seed;` brings `Seed` in directly, so the code writes `Seed { ... }` with no module name in front.',
        'Both `use` lines sit in the box of `main`, so `main` can use the short names. Pick the parent for functions and the full name for structs and enums.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0425',
      code: r`mod front {
    pub mod hosting {
        pub fn add(a: u32, b: u32) -> u32 {
            a + b
        }
    }
}

use front::hosting::add;

mod sums {
    pub fn total() -> u32 {
        add(1, 3)
    }
}

fn main() {
    println!("{}", sums::total());
}
`,
      ask: '`sums` calls `add(1, 3)`, and `main` calls `sums::total()`. Does it compile? If it does, what does it print?',
      options: ['It prints 4, because a `use` line is copied into every module', 'It prints 4, because the child module sees every name of the root', 'It does not compile: `add` is not found inside `sums`, because the `use` line belongs to the root', 'It does not compile: `sums` must be written before the `use` line'], answer: 2,
      say: 'The `use` line sits at the root, so it gives the short name `add` only there. Inside `sums` the bare name `add` is not found, and the build stops with E0425.',
      twin: {
        id: 'q1t', text: true,
        code: r`mod tools {
    pub fn double(n: u32) -> u32 {
        n * 2
    }
}

use tools::double;

mod report {
    pub fn show() {
        println!("{}", double(4));
    }
}
`,
        ask: '`report` calls `double(4)`, but it has no `use` line of its own. What must be added so that `report` can call `double`?',
        options: ['Nothing: a child module gets the `use` lines of its parent', 'A `use` line for `double` written inside `report`', 'The word `pub` in front of the root `use` line', 'Moving `mod report` above `mod tools`'], answer: 1,
        say: 'A `use` line works only in the module where it is written, so `report` needs its own: `use crate::tools::double;`. Inside `report` the path must start at `crate::` or `super::`. The order of the modules does not matter.' } },
    { id: 'q2', text: true,
      code: r`mod math
  pub fn add(a, b)
mod shop
  pub fn add(price, tax)
use math::add;
use shop::add;
`,
      ask: 'What does the root box get after these two lines?',
      options: ['Two names, `add` from `math` and `add` from `shop`', 'One name `add`, which is the one from `shop`, because the last line wins', 'Two names that clash, so the build stops with E0252', 'Nothing: a `use` line works only in a child module'], answer: 2,
      say: 'Both `use` lines try to give the root box the name `add`. Two items cannot share one name in one module, so the build stops with E0252. The last line does not win.' },
  ],
  rules: [
    '`use path::name;` gives `name` a short name in this module.',
    'A `use` line does not move code. Usual style: for a function, `use` its parent module and call `hosting::add(..)`; for a struct or enum, `use` the full name.',
    'A child module does not get the `use` lines of its parent; it needs its own.',
    '`use path::name as other;` gives the name a second name, so two clashing names can both be used.',
    '`E0425` = a name is not found in this module. `E0252` = two names in one module are the same name.',
  ],
  codes: [
    '`E0425` = a name is not found here, often because a `use` line lives in a different module.',
    '`E0252` = two `use` lines bring in the same name in one module.',
  ],
  bug: {
    id: 'b1', title: 'Two functions with one short name', expect: 'E0252',
    brief: 'The program should print 3. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`mod math {
    pub fn add(a: u32, b: u32) -> u32 {
        a + b
    }
}

mod shop {
    pub fn add(price: u32, tax: u32) -> u32 {
        price + tax
    }
}

use math::add;
use shop::add;

fn main() {
    println!("{}", add(1, 2));
}
`,
    options: [
      { label: 'Write `math::add(1, 2)` in `main`', patch: [['println!("{}", add(1, 2));', 'println!("{}", math::add(1, 2));']],
        why: 'The call changes, but both `use` lines still bring in `add`. The clash is in the `use` lines, so it stays.' },
      { label: 'Write `use shop::add;` a second time', patch: [['use shop::add;', 'use shop::add;\nuse shop::add;']],
        why: 'Copying the same line gives the same name again. A second copy does not give the function a new name.' },
      { label: 'Write `shop.add` with a dot', patch: [['use shop::add;', 'use shop.add;']],
        why: 'A `use` line takes a path, and paths are joined with `::`. A dot is not a path.' },
      { label: 'Write `use shop::add as shop_add;`', patch: [['use shop::add;', 'use shop::add as shop_add;']], expect: { stdout: '3\n' }, correct: true,
        why: 'The `as` gives the second import a new name, so the two no longer share the short name. The call `add(1, 2)` still means [[math::add]].' },
    ],
  },
  sum: {
    ask: 'In your own words: what does a `use` line do, and what does `as` do when two names clash?',
    ref: 'A `use` line gives a long path a short name, but only in the module where it is written. It does not move code, and a child module does not get it. When two names are the same, `as` gives one of them a new name, an alias, so both can be used.',
    points: ['use gives a path a short name in its own module', 'a child module does not get the use line', 'as gives a second name (alias) when two names clash'],
  },
};
