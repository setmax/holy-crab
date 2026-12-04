// p7 (20.2): supertrait. A trait can require another trait first. E0277.
const r = String.raw;
module.exports = {
  id: 'p7', brown: '20.2', title: 'Supertrait: a trait that needs another trait first',
  focus: 'A trait can say that any type using it must also have another trait. The required trait is called a [[supertrait]]. Inside the trait, its methods can then use the other trait\'s methods.',
  hook: {
    id: 'h1', expect: { stdout: 'ADA\n' },
    code: r`use std::fmt::Display;

fn shout<T: Display>(t: &T) -> String {
    t.to_string().to_uppercase()
}

struct Name(String);

impl Display for Name {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        write!(f, "{}", self.0)
    }
}

fn main() {
    println!("{}", shout(&Name(String::from("ada"))));
}
`,
    ask: 'The bound `T: Display` lets `shout` call `to_string`. A trait method could need the same thing. How would you tell a trait that every type using it must also be `Display`?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'ADA\n' },
      code: r`use std::fmt::Display;
use std::fmt;

trait Shout: Display {
    fn shout(&self) -> String {
        self.to_string().to_uppercase()
    }
}

struct Name(String);

impl Display for Name {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.0)
    }
}

impl Shout for Name {}

fn main() {
    let n = Name(String::from("ada"));
    println!("{}", n.shout());
}
`,
      read: [
        '`trait Shout: Display` is a [[supertrait]] line. It says: a type may implement `Shout` only if it also implements `Display`.',
        'The default method `shout` calls `to_string`. That method comes from `Display`, so the colon line is what lets the trait use it.',
        '`impl Display for Name` gives Name its own `Display` impl, anywhere in the file. Then `impl Shout for Name {}` is allowed, and `n.shout()` prints `ADA`.',
      ],
      words: [
        ['supertrait', 'A trait named after a colon in another trait, such as `trait Shout: Display`. Every type that implements `Shout` must also implement `Display`. The book uses this word for the required trait.'],
      ] },
    { id: 'w2', text: true,
      code: r`impl Display for Name   -> Name can now be turned into text
impl Shout for Name     -> allowed only because Name is Display
n.shout()               -> calls to_string, then to_uppercase
`,
      read: [
        'Read the first two lines as a requirement. `Name` needs its own `Display` impl somewhere in the file, or the `Shout` impl is refused.',
        'The third line uses the text from `Display`, then makes it uppercase.',
        'If the `Display` impl is missing, the compiler stops with E0277.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0277',
      code: r`use std::fmt::Display;
use std::fmt;

trait Shout: Display {
    fn shout(&self) -> String {
        self.to_string().to_uppercase()
    }
}

struct Name(String);

impl Shout for Name {}

fn main() {
    let n = Name(String::from("ada"));
    println!("{}", n.shout());
}
`,
      ask: 'This is the worked example with one change: the `impl Display for Name` block is gone. Does it compile?',
      options: ['It prints ADA', 'It does not compile: Name has no Display impl, so it cannot implement Shout (E0277)', 'It compiles, because Shout does not need Display', 'It does not compile: `shout` needs `&mut self`'], answer: 1,
      say: 'The supertrait says `Shout` needs `Display`. `Name` has no `Display`, so `impl Shout for Name` fails with E0277.',
      twin: {
        id: 'q1t', expect: 'E0277',
        code: r`use std::fmt::Display;

trait Loud: Display {
    fn loud(&self) -> String {
        format!("{}!", self.to_string())
    }
}

struct Count(u32);

impl Loud for Count {}

fn main() {
    println!("{}", Count(3).loud());
}
`,
        ask: 'Different program, same question. Does it compile?',
        options: ['It prints 3!', 'It does not compile: Count is not Display, so it cannot be Loud (E0277)', 'It prints 0!', 'It does not compile: `format!` cannot join `!` to text'], answer: 1,
        say: '`Loud` asks for `Display` first. `Count` does not have it, so the impl is refused (E0277).' } },
    { id: 'q2', text: true,
      code: '',
      ask: 'What does `trait Outline: Display` demand from a type that wants to implement `Outline`?',
      options: ['Nothing, the colon only gives the trait a default method', 'That the type also implements Display, with its own impl anywhere in the file', 'That the type is a struct with a `String` field', 'That the type has a method named `outline` already'], answer: 1,
      say: 'The colon is a requirement. Each type needs its own `Display` impl, anywhere in the file.' },
  ],
  rules: [
    '`trait Name: Other` is a supertrait: a type may implement `Name` only if it also implements `Other`.',
    'Inside the trait, its default methods may call the methods of the supertrait, such as `to_string` from `Display`.',
    'Each type needs its own supertrait impl (for example `impl Display for Name`), anywhere in the file.',
    'Missing supertrait impls fail with `E0277`: the type does not implement the trait the bound needs.',
  ],
  codes: [
    '`E0277` = a type is used where a trait is required, but the type does not implement that trait.',
  ],
  bug: {
    id: 'b1', title: 'Outline without Display', expect: 'E0277',
    brief: 'The program should print [(1, 3)]. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::fmt::Display;
use std::fmt;

trait Outline: Display {
    fn outline(&self) -> String {
        format!("[{}]", self.to_string())
    }
}

struct Point {
    x: i32,
    y: i32,
}

impl Outline for Point {}

fn main() {
    let p = Point { x: 1, y: 3 };
    println!("{}", p.outline());
}
`,
    options: [
      { label: 'Delete `: Display` from the trait line', patch: [['trait Outline: Display {', 'trait Outline {']],
        why: 'Without the supertrait, `to_string` has no `Display` to use, so the program breaks in another place.' },
      { label: 'Add `#[derive(Debug)]` above `struct Point`', patch: [['struct Point {', '#[derive(Debug)]\nstruct Point {']],
        why: '`Debug` is a different trait from `Display`, so `to_string` still has nothing to use for `Point`.' },
      { label: 'Add `impl Display for Point` next to the Outline impl', patch: [['impl Outline for Point {}', r`impl Display for Point {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "({}, {})", self.x, self.y)
    }
}

impl Outline for Point {}`]], expect: { stdout: '[(1, 3)]\n' }, correct: true,
        why: '[[The supertrait needs a Display impl for Point]], so the trait can call `to_string` on it.' },
      { label: 'Call it the long way: `Outline::outline(&p)`', patch: [['    println!("{}", p.outline());', '    println!("{}", Outline::outline(&p));']],
        why: 'Naming the trait in the call does not give `Point` a `Display` impl, so the same check still fails.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does a supertrait ask for from each type?',
    ref: 'A supertrait is a trait named after a colon, such as `trait Outline: Display`. Every type that implements `Outline` must also implement `Display`. So each type needs its own `Display` impl somewhere in the file, and then its `Outline` impl is allowed.',
    points: ['every implementor must also implement the supertrait', 'each type has its own supertrait impl, anywhere in the file', 'a default method can use the supertrait methods, such as to_string'],
  },
};
