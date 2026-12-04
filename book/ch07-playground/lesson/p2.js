// p2 (7.3, paths and super): absolute (crate::), relative (self::, super::, a name from here). E0433.
const r = String.raw;
module.exports = {
  id: 'p2', brown: '7.3', title: 'Paths: from the top or from here',
  focus: 'A path is the address of an item in the module tree. It can start at the root (`crate::`) or at the place you stand in (a name, `self::`, `super::`).',
  hook: {
    id: 'h1', expect: { stdout: 'added\n' },
    code: r`mod front {
    pub mod hosting {
        pub fn add() {
            println!("added");
        }
    }
}

fn main() {
    front::hosting::add();
}
`,
    ask: 'The function `add` is two modules deep, so `main` writes `front::hosting::add()`. Now imagine code that lives deep inside a different module. Is there a way to write the address so it works from any place in the file?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '5\n5\n105\n' },
      code: r`fn top() -> u32 {
    100
}

mod front {
    pub fn base() -> u32 {
        5
    }

    pub fn total() -> u32 {
        super::top() + self::base()
    }
}

fn main() {
    println!("{}", crate::front::base());
    println!("{}", front::base());
    println!("{}", front::total());
}
`,
      read: [
        'An [[absolute path]] starts at the crate root with `crate::`. `crate::front::base()` works from any place in the file, because it always starts at the top.',
        'A [[relative path]] starts where you stand. `main` is in the root, so `front::base()` is found from there. `self::` means this same module, and [[super]]`::` means one step up to the parent, like `..` in a folder path.',
        '`top` has no `pub`, yet `front::total` may call it: a child module can use the private items of its parents. The other way round is not allowed.',
      ],
      words: [
        ['absolute path', 'A path that starts with `crate::`. It begins at the crate root, so it means the same thing from every module.'],
        ['relative path', 'A path that starts from the module you are in: a plain name, `self::name` or `super::name`.'],
        ['super', '`super::` steps up to the parent module before it looks for the next name.'],
      ] },
    { id: 'w2', text: true,
      code: r`code is inside:  front::total()

crate::top()        absolute: start at the root, find top       -> works
super::top()        relative: one step up (the root), find top  -> works
self::base()        relative: this module, find base            -> works
top()               relative: this module has no top            -> not found
`,
      read: [
        'Read it as a trace from inside `total`. The first three paths all end at a real item. They differ only in where they start.',
        'The last line is a plain name. Rust looks for `top` in `front` only, and `top` is in the root, so the name is not found.',
        'Choose `crate::` when the code may move to another module later. Choose `super::` for a close neighbour that moves together with its parent.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '5\n5\n105\n' },
      code: r`fn top() -> u32 {
    100
}

mod front {
    pub fn base() -> u32 {
        5
    }

    pub fn total() -> u32 {
        crate::top() + self::base()
    }
}

fn main() {
    println!("{}", crate::front::base());
    println!("{}", front::base());
    println!("{}", front::total());
}
`,
      ask: 'This is the worked example with one change: `super::top()` became `crate::top()`. What does it print?',
      options: ['It does not compile: `crate::` works only in `main`', '5, 5, then 105 (the same as before)', '5, 5, then 5, because `crate::top()` is skipped inside a module', 'It does not compile: `top` is private'], answer: 1,
      say: '`super::top()` and `crate::top()` point at the same function: the parent of `front` is the root. A child may call the private items of its parents, so both compile and the last line is 105.',
      twin: {
        id: 'q1t', expect: { stdout: '12\n3\n15\n' },
        code: r`fn fee() -> u32 {
    3
}

mod desk {
    pub fn price() -> u32 {
        12
    }

    pub fn bill() -> u32 {
        self::price() + super::fee()
    }
}

fn main() {
    println!("{}", desk::price());
    println!("{}", crate::fee());
    println!("{}", crate::desk::bill());
}
`,
        ask: 'Different program, same idea. Follow each path and tell what it prints.',
        options: ['12, 3 and 15', '12, 3 and 12', '12, 3 and 3', 'It does not compile: `fee` is private'], answer: 0,
        say: '`desk::price()` is 12 and `crate::fee()` is 3. `bill` adds `self::price()` (12) and `super::fee()` (3, from the root), so the last line is 15.' } },
    { id: 'q2', text: true,
      code: r`fn top() {}

mod front {
    pub fn base() {}
    pub fn open() {
        // which of these calls base() with an ABSOLUTE path?
    }
}
`,
      ask: 'Inside `open`, which line calls `base` with an absolute path?',
      options: ['`self::base();`', '`base();`', '`crate::front::base();`', '`super::base();`'], answer: 2,
      say: 'An absolute path starts with `crate::`. `self::base()` and `base()` start in this module, and `super::base()` starts one step up (and would look for `base` in the root, where it is not).' },
  ],
  rules: [
    'An absolute path starts with `crate::` and begins at the root.',
    'A relative path starts where you are: a plain name, `self::` or `super::`.',
    '`super::` goes one step up to the parent module.',
    'A child module can use the private items of its parents; a parent cannot use the private items of its children.',
    '`E0433` = a module name in the path does not exist (often a typo).',
  ],
  codes: [
    '`E0433` = the path names a module that cannot be found.',
  ],
  bug: {
    id: 'b1', title: 'A path with a wrong module name', expect: 'E0433',
    brief: 'The program should print 3. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`mod front {
    pub mod hosting {
        pub fn add() -> u32 {
            3
        }
    }
}

fn main() {
    println!("{}", front::hostin::add());
}
`,
    options: [
      { label: 'Write `crate::hostin::add()`', patch: [['front::hostin::add()', 'crate::hostin::add()']],
        why: 'The root has no module named `hostin` either, and `hosting` lives inside `front`. A new start point does not fix the name.' },
      { label: 'Write `front::hosting::add()`', patch: [['front::hostin::add()', 'front::hosting::add()']], expect: { stdout: '3\n' }, correct: true,
        why: 'The error says the module `hostin` is not found in `front`. The module is called `hosting`, so the path must spell it that way. It is a [[relative path]]: it starts in the root, where `main` stands.' },
      { label: 'Change `pub fn add` to `fn add`', patch: [['pub fn add', 'fn add']],
        why: 'The name of the module is wrong, not the privacy of the function. Removing `pub` only closes the function.' },
      { label: 'Write `front.hosting.add()` with dots', patch: [['front::hostin::add()', 'front.hosting.add()']],
        why: 'Modules are joined with `::`. Dots are for fields and methods, so this is not a path.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is the difference between an absolute path and a relative path, and what does `super::` do?',
    ref: 'An absolute path starts with `crate::` and always begins at the crate root. A relative path starts in the module you are in, with a plain name, `self::` or `super::`. `super::` steps up one module to the parent.',
    points: ['an absolute path starts with crate:: at the root', 'a relative path starts in the current module (name, self::, super::)', 'super:: goes one step up to the parent'],
  },
};
