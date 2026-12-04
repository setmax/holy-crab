// p1 (7.1, 7.2 + pub): package, crate, module tree, private by default. E0603.
const r = String.raw;
module.exports = {
  id: 'p1', brown: '7.1-7.2', title: 'Modules: boxes with a lid',
  focus: 'One long file with many functions gets hard to read. A [[module]] is a named box inside the file. Everything inside is private by default; `pub` opens the lid for one item.',
  hook: {
    id: 'h1', expect: { stdout: 'seat\ncook\npour\n' },
    code: r`fn seat_guest() {
    println!("seat");
}

fn cook_meal() {
    println!("cook");
}

fn pour_drink() {
    println!("pour");
}

fn main() {
    seat_guest();
    cook_meal();
    pour_drink();
}
`,
    ask: 'A restaurant program: the front desk, the kitchen and the bar all put their functions in one flat list. Now the kitchen and the bar both want a function named `serve`. What goes wrong, and how could you keep the two apart?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'cook\n' },
      code: r`mod kitchen {
    pub fn cook() {
        println!("cook");
    }
}

fn main() {
    kitchen::cook();
}
`,
      read: [
        '`mod kitchen { ... }` makes a [[module]] named `kitchen`. The function `cook` lives inside it, so its full name is `kitchen::cook`.',
        'Items in a module are private: that is the [[privacy]] rule. `pub` in front of `fn cook` is the lid that opens: it lets code outside the module call it.',
        'This one file is a whole [[crate]], and `main` sits at the [[crate root]], the top of the file. The folder with `Cargo.toml` and the crate is a [[package]].',
      ],
      words: [
        ['module', 'A named box of code written as `mod name { ... }`. It keeps names apart: `kitchen::serve` and `bar::serve` can both exist.'],
        ['privacy', 'The rule about who may use an item. Inside a module an item is private until it has `pub`.'],
        ['crate', 'One unit that the compiler builds. A program is a binary crate; a shared library is a library crate. This page builds one file as one crate.'],
        ['crate root', 'The file the compiler starts at. For a program it is `src/main.rs`, and it is the top of the module tree.'],
        ['package', 'What `cargo new` makes: a `Cargo.toml` plus one or more crates. A package can hold one library crate and any number of binary crates.'],
      ] },
    { id: 'w2', text: true,
      code: r`crate (the crate root: main.rs)
├── fn main
├── front
│   ├── hosting
│   └── serving
└── back
    └── kitchen
        └── fn cook   (pub)
`,
      read: [
        'Read it as a family tree. `front` and `back` are children of the root. `hosting` and `serving` are children of `front`, and they are [[siblings]].',
        'The root is the parent of `front`, and `front` is the parent of `hosting`. The whole picture is the [[module tree]].',
        'A module never shows its contents to the outside by itself. `cook` can be reached from `main` only because it carries `pub` (and the modules on the path to it are reachable).',
      ],
      words: [
        ['siblings', 'Two modules with the same parent, like `hosting` and `serving`.'],
        ['module tree', 'All the modules of a crate drawn as a tree. The crate root is the trunk.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0603',
      code: r`mod kitchen {
    fn cook() {
        println!("cook");
    }
}

fn main() {
    kitchen::cook();
}
`,
      ask: 'This is the worked example with one change: `pub` is gone from `fn cook`. Does it compile?',
      options: ['It prints cook', 'It does not compile: `cook` is private to the `kitchen` module', 'It does not compile: a module cannot hold a function', 'It prints nothing, because private functions are skipped'], answer: 1,
      say: 'Everything in a module is private until you add `pub`. `main` is outside `kitchen`, so it cannot call `cook`, and the build stops with E0603.',
      twin: {
        id: 'q1t', expect: 'E0603',
        code: r`mod bar {
    pub fn pour() {
        println!("pour");
    }

    fn wash() {
        println!("wash");
    }
}

fn main() {
    bar::pour();
    bar::wash();
}
`,
        ask: 'Different program, same rule. `main` calls both functions of `bar`. Does it compile?',
        options: ['It prints pour and wash', 'It prints pour, then stops with an error at run time', 'It does not compile: only `wash` is private, and `main` calls it', 'It does not compile: a module can hold only one function'], answer: 2,
        say: '`pour` has `pub`, so the first call is fine. `wash` has no `pub`, so the second call stops the build with E0603.' } },
    { id: 'q2', text: true,
      code: r`crate
├── front
│   ├── hosting
│   └── serving
└── back
    └── kitchen
`,
      ask: 'Look at the tree. Which pair is correct for the module `hosting`?',
      options: ['Parent `crate`, sibling `back`', 'Parent `front`, sibling `serving`', 'Parent `serving`, sibling `front`', 'Parent `front`, sibling `kitchen`'], answer: 1,
      say: '`hosting` sits right under `front`, so `front` is its parent. `serving` has the same parent, so it is a sibling. `kitchen` lives under `back`, a different branch.' },
  ],
  rules: [
    '`mod name { ... }` makes a module. A module is a box with a name.',
    'Everything inside a module is private. Code outside cannot use it.',
    '`pub` in front of an item opens that one item to the outside.',
    'Call an item with its path: `kitchen::cook()`.',
    '`E0603` = the item you named is private.',
  ],
  codes: [
    '`E0603` = you named a function that is private, so the code outside the module may not use it.',
  ],
  bug: {
    id: 'b1', title: 'A public module with a private function', expect: 'E0603',
    brief: 'The program should print 4. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`pub mod kitchen {
    fn cook() -> u32 {
        4
    }
}

fn main() {
    println!("{}", kitchen::cook());
}
`,
    options: [
      { label: 'Move `fn main` inside `mod kitchen`', patch: [['fn main() {\n    println!("{}", kitchen::cook());\n}\n', ''], ['    fn cook() -> u32 {\n        4\n    }\n', '    fn cook() -> u32 {\n        4\n    }\n\n    fn main() {\n        println!("{}", cook());\n    }\n']],
        why: 'The program starts at `main` in the crate root. A `main` hidden inside a module is not the start of the program.' },
      { label: 'Write `kitchen.cook()` with a dot', patch: [['kitchen::cook()', 'kitchen.cook()']],
        why: 'A dot is for methods on a value. A function inside a module is reached with `::`, so the dot does not help.' },
      { label: 'Add `pub` in front of `fn cook`', patch: [['    fn cook()', '    pub fn cook()']], expect: { stdout: '4\n' }, correct: true,
        why: 'The `pub` on the module only lets `main` see the [[module]] itself. Each item inside needs its own `pub`. Now `cook` is open too.' },
      { label: 'Remove `pub` from `pub mod kitchen`', patch: [['pub mod kitchen', 'mod kitchen']],
        why: 'The error is about `cook`, not about the module. Taking `pub` off the module changes nothing for the function.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is a module, and why does a function inside one need its own `pub`?',
    ref: 'A module is a named box inside a crate that keeps names apart. Everything in it is private by default. `pub` on an item opens only that item to code outside the module, and `pub` on the module itself does not open what is inside.',
    points: ['a module is a named box of code', 'items inside are private by default', 'each item needs its own pub; pub on the module does not open its contents'],
  },
};
