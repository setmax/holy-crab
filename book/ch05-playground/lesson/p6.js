// p6 (5.3): associated functions (no self), Self, more than one impl block, Type::name(..) calls. E0599 for a dot call on an associated function.
const r = String.raw;
module.exports = {
  id: 'p6', brown: '5.3', title: 'Type::name(): a function with no self',
  focus: 'A function can belong to a type and need no value. They live in an [[impl]] block, and you call them with the type name and two colons.',
  hook: {
    id: 'h1', expect: { stdout: '9 16\n' },
    code: r`struct Rectangle {
    w: u32,
    h: u32,
}

fn area(r: &Rectangle) -> u32 {
    r.w * r.h
}

fn main() {
    let a = Rectangle { w: 3, h: 3 };
    let b = Rectangle { w: 4, h: 4 };
    println!("{} {}", area(&a), area(&b));
}
`,
    ask: 'Both rectangles here are squares, so each one writes its side twice. If you need a square of side 5 in five places, must you write five struct literals? Is there a way to make a square from one number?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '9\n9\n' },
      code: r`struct Rectangle {
    w: u32,
    h: u32,
}

impl Rectangle {
    fn square(s: u32) -> Self {
        Self { w: s, h: s }
    }

    fn area(&self) -> u32 {
        self.w * self.h
    }
}

fn main() {
    let r = Rectangle::square(3);
    println!("{}", r.area());
    println!("{}", r.area());
}
`,
      read: [
        'Inside an `impl` block, `fn square(s: u32) -> Self` has no `self` parameter. That is an [[associated function]]: it belongs to the type, not to a value.',
        '[[Self]] means the type of the `impl` block, so `-> Self` here means `-> Rectangle`. `Self { w: s, h: s }` builds a `Rectangle`.',
        'You call it with the type name and two colons: `Rectangle::square(3)`. A method such as `area` is called with a dot on a value: `r.area()`.',
      ],
      words: [
        ['associated function', 'A function in an `impl` block with no `self` parameter. You call it as `Type::name(..)`.'],
        ['Self', 'The type that the `impl` block is for. Inside `impl Rectangle`, `Self` means `Rectangle`.'],
      ] },
    { id: 'w2', text: true,
      code: r`impl Rectangle {
    fn new(w: u32, h: u32) -> Self {
        Self { w, h }
    }
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.w * self.h
    }
}

let r = Rectangle::new(2, 3);
`,
      read: [
        'A type can have more than one `impl` block. Both blocks above are for `Rectangle`, and the program sees one type.',
        'The first block has no method that takes `self`. `new` is an associated function, so you call it as `Rectangle::new(2, 3)`.',
        'The second block has `area(&self)`, a method. You call it with a dot on a value: `r.area()`.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '16\n9\n' },
      code: r`struct Rectangle {
    w: u32,
    h: u32,
}

impl Rectangle {
    fn square(s: u32) -> Self {
        Self { w: s, h: s }
    }

    fn area(&self) -> u32 {
        self.w * self.h
    }
}

fn main() {
    let r = Rectangle::square(3);
    println!("{}", Rectangle::square(4).area());
    println!("{}", r.area());
}
`,
      ask: 'This is the worked example with one change: the first `println!` builds a new square of side 4 and calls `area` on it. Follow each call. What does the program print?',
      options: ['`9` and then `16`', '`16` and then `9`', '`16` and then `16`', 'It does not compile: `Rectangle::square(4)` needs a value before `.area()`'], answer: 1,
      say: '`Rectangle::square(4)` builds a square of side 4, and its `area` is 16. The second line uses `r`, the square of side 3, so it prints 9.',
      twin: {
        id: 'q1t', expect: { stdout: '10\n8\n' },
        code: r`struct Counter {
    n: u32,
}

impl Counter {
    fn start(n: u32) -> Self {
        Self { n }
    }

    fn double(&self) -> u32 {
        self.n * 2
    }
}

fn main() {
    let c = Counter::start(5);
    println!("{}", c.double());
    println!("{}", Counter::start(4).double());
}
`,
        ask: 'Different struct, same rule. `Counter::start(4)` builds a value, and `.double()` runs on it. What does the program print?',
        options: ['It does not compile: `Counter::start(4).double()` is not allowed', '`10` and then `5`', '`10` and then `8`', '`8` and then `10`'], answer: 2,
        say: '`c` holds 5, so `c.double()` prints 10. `Counter::start(4)` builds a counter with 4, so `.double()` on it prints 8.' } },
    { id: 'q2', text: true,
      code: r`struct Rectangle {
    w: u32,
    h: u32,
}

impl Rectangle {
    fn square(s: u32) -> Self { Self { w: s, h: s } }
}
`,
      ask: 'The function `square` has no `self`. Which line calls it?',
      options: ['`r.square(3)`', '`Rectangle.square(3)`', '`Rectangle::square`', '`Rectangle::square(3)`'], answer: 3,
      say: 'A function with no `self` is called with the type name and two colons, and with its arguments in brackets. A dot needs a value, and a dot on the type name is not valid.' },
  ],
  rules: [
    'A function in an `impl` block with no `self` is an associated function: call it as `Type::name(..)`.',
    '`Self` inside an `impl` block means the type of that block.',
    'A type can have more than one `impl` block.',
    'A method that takes `&self` is called with a dot on a value: `r.area()`.',
    'A dot call needs `self`: `r.square(3)` for a function with no `self` is `E0599`.',
  ],
  codes: [
    '`E0599` = the name you call does not exist for that value; here `square` has no `self`, so the dot call `r.square(3)` finds nothing.',
  ],
  bug: {
    id: 'b1', title: 'A dot call on an associated function', expect: 'E0599',
    brief: 'The program should print `9 1`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`struct Rectangle {
    w: u32,
    h: u32,
}

impl Rectangle {
    fn square(s: u32) -> Self {
        Self { w: s, h: s }
    }

    fn area(&self) -> u32 {
        self.w * self.h
    }
}

fn main() {
    let r = Rectangle { w: 1, h: 1 };
    let big = r.square(3);
    println!("{} {}", big.area(), r.area());
}
`,
    options: [
      { label: 'Change `r.square(3)` to `r.square(3, 3)`', patch: [['r.square(3)', 'r.square(3, 3)']],
        why: '`square` still has no `self`, so a dot call on `r` still cannot find it.' },
      { label: 'Change `r.square(3)` to `r.square`', patch: [['r.square(3)', 'r.square']],
        why: 'Without the brackets it is still a dot call that looks for something named `square` on `r`, so it still fails.' },
      { label: 'Add `mut` to `let r`', patch: [['let r = Rectangle', 'let mut r = Rectangle']],
        why: '`mut` changes what a binding may do. It does not give a value a function it does not have.' },
      { label: 'Write `Rectangle::square(3)` in place of `r.square(3)`', patch: [['r.square(3)', 'Rectangle::square(3)']], expect: { stdout: '9 1\n' }, correct: true,
        why: 'An [[associated function]] is called with the type name and two colons, so it needs no dot and no `r`.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is an associated function, and how do you call one?',
    ref: 'An associated function is a function inside an `impl` block with no `self`. It belongs to the type, so you call it with the type name and two colons, like `Rectangle::square(3)`. A dot call such as `r.square(3)` looks for a method that takes a value, so it does not find it.',
    points: ['no self parameter, so it belongs to the type', 'call it as Type::name(..)', 'a dot call needs self, so r.square(3) fails (E0599)'],
  },
};
