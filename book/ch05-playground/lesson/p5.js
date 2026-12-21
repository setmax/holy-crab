// p5 (5.3): a method that takes self by value. The whole value moves into the method. E0382 after the call, E0507 for a String field behind &self.
const r = String.raw;
const USER = r`struct User {
    name: String,
    email: String,
}
`;
module.exports = {
  id: 'p5', brown: '5.3', title: 'self by value: the method takes the whole value',
  focus: 'A method can take `self` in three ways. This part is the one that takes the whole value: the caller gives its variable away, and the variable cannot be used after the call.',
  hook: {
    id: 'h1', expect: { stdout: 'ana\n' },
    code: USER + r`
fn take_name(u: User) -> String {
    u.name
}

fn main() {
    let u = User {
        name: String::from("ana"),
        email: String::from("ana@mail.com"),
    };
    let n = take_name(u);
    println!("{}", n);
}
`,
    ask: 'The function `take_name` takes a whole `User` and gives back its name. What does the program print? After `take_name(u)` runs, can the program still use `u`?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'ana\n' },
      code: USER + r`
impl User {
    fn into_name(self) -> String {
        self.name
    }
}

fn main() {
    let u = User {
        name: String::from("ana"),
        email: String::from("ana@mail.com"),
    };
    let n = u.into_name();
    println!("{}", n);
}
`,
      read: [
        'Inside an `impl` block, `fn into_name(self) -> String` is a method that takes `self` with no `&`. That is a [[self by value]]: the method gets the whole `User`, not a reference to it.',
        '`u.into_name()` gives the `User` to the method. The variable `u` is moved into the call, the same way `take_name(u)` moved it in the hook.',
        'Inside the method you own `self`, so you may move a field out of it: `self.name` is returned.',
      ],
      words: [
        ['self by value', 'A method whose first parameter is `self` with no `&`. It takes the whole value into the method, so the caller variable is moved.'],
      ] },
    { id: 'w2', text: true,
      code: r`fn area(&self) -> u32              borrows: the method only reads the value
fn grow(&mut self, by: u32)           borrows: the method may change the value
fn into_name(self) -> String          takes: the method owns the whole value

let n = u.into_name();                the caller's u is gone after this line
`,
      read: [
        'The three ways are a ladder from chapter 4: `&self` reads, `&mut self` writes, and plain `self` takes the value away.',
        'Only the last signature gives the value away. After `u.into_name()`, the name `u` cannot be used any more, because it was moved.',
        'Use plain `self` when the method must own the value, for example to hand one of its fields out. Use `&self` when you only read.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0382',
      code: USER + r`
impl User {
    fn into_name(self) -> String {
        self.name
    }
}

fn main() {
    let u = User {
        name: String::from("ana"),
        email: String::from("ana@mail.com"),
    };
    let n = u.into_name();
    println!("{}", n);
    println!("{}", u.email);
}
`,
      ask: '`main` reads `u.email` after the call. Follow `u` through the line `u.into_name()`. What happens?',
      options: ['It prints `ana` and then `ana@mail.com`', 'It prints `ana` and then nothing, because `email` was cleared', 'It does not compile: `u` was moved into `into_name`, so `u.email` cannot be read', 'It prints `ana` twice'], answer: 2,
      say: '`u.into_name()` moves the whole `u` into the method. Reading `u.email` after that line uses a value that was moved, so the build stops.',
      twin: {
        id: 'q1t', expect: 'E0382',
        code: r`struct Car {
    brand: String,
    year: u32,
}

impl Car {
    fn into_brand(self) -> String {
        self.brand
    }
}

fn main() {
    let c = Car { brand: String::from("Ford"), year: 2015 };
    let b = c.into_brand();
    println!("{} {}", b, c.year);
}
`,
        ask: '`c.into_brand()` takes the whole `c`. What happens with the last line?',
        options: ['It does not compile: `c` was moved into `into_brand`, so `c.year` cannot be read', 'It prints `Ford 2015`', 'It prints `Ford 0`', 'It prints `Ford` and then `2015`'], answer: 0,
        say: '`c.into_brand()` moves the whole `c`. The `year` is a number that would be copied, but the value it belongs to was already moved, so `c.year` on the last line fails to compile.' } },
    { id: 'q2', text: true,
      code: r`let n = u.one_method();        the signature of one_method is one of the choices below
`,
      ask: 'Which signature stops `u` from being used after that line?',
      options: ['fn area(&self) -> u32', 'fn grow(&mut self, by: u32)', 'fn is_named(&self) -> bool', 'fn into_name(self) -> String'], answer: 3,
      say: 'Only plain `self` takes the whole value. The other three borrow `u`, so `u` is still there after the call.' },
  ],
  rules: [
    '`self` with no `&` takes the whole value: the caller variable is moved into the method.',
    'After that call the variable cannot be used: reading it is `E0382`.',
    'Inside a method that takes `self`, you own the value, so you may return one of its fields.',
    'A `&self` method only borrows, so it cannot move a `String` field out of `self`: that is `E0507`.',
    'To give out a `String` field from `&self`, return a `.clone()` of it.',
  ],
  codes: [
    '`E0382` = you use a value after it was moved; here the whole `u` moved into a method that takes `self`.',
    '`E0507` = you try to move a value out of something you only borrow; here a `String` field behind `&self`.',
  ],
  bug: {
    id: 'b1', title: 'A name out of &self', expect: 'E0507',
    brief: 'The program should print `ana`. The compiler stops the build. Read the error first, then pick the fix.',
    code: USER + r`
impl User {
    fn name_of(&self) -> String {
        self.name
    }
}

fn main() {
    let u = User {
        name: String::from("ana"),
        email: String::from("ana@mail.com"),
    };
    println!("{}", u.name_of());
}
`,
    options: [
      { label: 'Change `&self` to `&mut self`', patch: [['fn name_of(&self)', 'fn name_of(&mut self)']],
        why: 'A `&mut self` borrow does not own the value either, so the `String` field still cannot leave `self`.' },
      { label: 'Write `let mut u` in place of `let u`', patch: [['let u = User', 'let mut u = User']],
        why: '`mut` lets a binding change. It does not let a method move a field out of a borrow.' },
      { label: 'Write `self.name.clone()` in place of `self.name`', patch: [['self.name', 'self.name.clone()']], expect: { stdout: 'ana\n' }, correct: true,
        why: 'A [[clone]] makes a new `String`, so the method hands out a copy and the field stays in `self`.' },
      { label: 'Add `.clone()` after `u.name_of()` in `main`', patch: [['u.name_of()', 'u.name_of().clone()']],
        why: 'The move happens inside `name_of`, where `self.name` is taken. Cloning the result in `main` comes too late.' },
    ],
  },
  sum: {
    ask: 'In your own words: a struct `User` has a `String` field `name`. The method `into_name(self)` takes the whole `User` and returns `self.name`. What happens to `u` after `u.into_name()`? Why can a method with `&self` not return `self.name`?',
    ref: '`u.into_name()` moves the whole `u` into the method, so `u` cannot be used after that line. A `&self` method only borrows the value, so it cannot move a `String` field out; it can return a `clone` of the field instead.',
    points: ['the whole value moves into a method that takes self', 'after that call the variable cannot be used (E0382)', 'a &self method only borrows, so a String field cannot leave (E0507); clone it instead'],
  },
};
