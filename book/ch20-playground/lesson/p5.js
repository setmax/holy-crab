// p5 (20.2): operator overloading with impl Add, type Output, and the Rhs = Self default. E0369, E0308.
const r = String.raw;
module.exports = {
  id: 'p5', brown: '20.2', title: 'Add: giving + a meaning for your own type',
  focus: 'The `+` sign calls the [[Add]] trait. A type gets `+` only when it has an `impl Add`. The impl names the result type and the type on the right side. Both have a default.',
  hook: {
    id: 'h1', expect: { stdout: '4 6\n' },
    code: r`struct Point {
    x: i32,
    y: i32,
}

fn add_points(a: Point, b: Point) -> Point {
    Point { x: a.x + b.x, y: a.y + b.y }
}

fn main() {
    let p = add_points(Point { x: 1, y: 2 }, Point { x: 3, y: 4 });
    println!("{} {}", p.x, p.y);
}
`,
    ask: 'This function adds two points, and it works. You would like to write `p1 + p2` instead. What must the compiler know about `+` for `Point` before that line can work?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '4 6\n' },
      code: r`use std::ops::Add;

struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = Point;

    fn add(self, other: Point) -> Point {
        Point { x: self.x + other.x, y: self.y + other.y }
    }
}

fn main() {
    let p = Point { x: 1, y: 2 } + Point { x: 3, y: 4 };
    println!("{} {}", p.x, p.y);
}
`,
      read: [
        'The `impl Add for Point` block says what `+` does for `Point`. In `add`, `self` is the left side and `other` is the right side.',
        '`type [[Output]] = Point;` names the type that `+` gives back. The right side is written with no name, because the default [[Rhs]] is `Self`, which means `Point`.',
        'Inside `add`, the numbers are added field by field: x with x, y with y. The result is a new `Point`, and `main` prints 4 6.',
      ],
      words: [
        ['Add', 'The std trait behind `+`. Write `use std::ops::Add;`, then `impl Add for Point`, to give `+` a meaning for your type.'],
        ['Output', 'The `type Output = ...;` line in an impl names the type the operation gives back.'],
        ['Rhs', 'Short for right-hand side: the type of the value on the right of `+`. If you do not write it, it is `Self`.'],
      ] },
    { id: 'w2', text: true,
      code: r`let a = Point { x: 1, y: 2 };   // a: x = 1, y = 2
let b = Point { x: 3, y: 4 };   // b: x = 3, y = 4
let p = a + b;                  // calls Add::add(a, b)
// inside add: x = 1 + 3 = 4, y = 2 + 4 = 6
`,
      read: [
        'Read it as a trace. The `+` is only a call. The compiler turns `a + b` into a call to `add`, with `a` as `self` and `b` as `other`.',
        'Nothing magic adds the numbers. The body of `add` does it, field by field.',
        'The result has the type named by `Output`, so `p` is a `Point`.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0308',
      code: r`use std::ops::Add;

struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = Point;

    fn add(self, other: Point) -> Point {
        Point { x: self.x + other.x, y: self.y + other.y }
    }
}

fn main() {
    let p = Point { x: 1, y: 2 } + 5;
    println!("{} {}", p.x, p.y);
}
`,
      ask: 'This is the worked example with one change: the right side of `+` is `5`, not a `Point`. Does it compile?',
      options: ['It prints 6 2, because 5 is added to x only', 'It does not compile: the right side must be a Point', 'It does not compile: `Point` has no `Add` impl', 'It compiles and prints 1 2'], answer: 1,
      say: 'The impl uses the default `Rhs = Self`, so the right side must be a `Point`. A plain `5` is the wrong type, and the compiler stops with E0308. The `impl` itself is fine.',
      twin: {
        id: 'q1t', expect: { stdout: '9 12\n' },
        code: r`use std::ops::Add;

struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = Point;

    fn add(self, other: Point) -> Point {
        Point { x: self.x + other.x, y: self.y + other.y }
    }
}

fn main() {
    let p = Point { x: 1, y: 2 } + Point { x: 3, y: 4 } + Point { x: 5, y: 6 };
    println!("{} {}", p.x, p.y);
}
`,
        ask: 'Different program, same rule: both sides of `+` are a `Point`. Does it compile, and what does it print?',
        options: ['It does not compile: a chain of + needs parentheses', 'It prints 9 12', 'It prints 1 2', 'It does not compile: `Point` can only be added once'], answer: 1,
        say: 'Each `+` takes a `Point` on the right and gives a `Point` back. So the chain adds up to 9 12.' } },
    { id: 'q2', text: true,
      code: '',
      ask: 'What does the default `Rhs = Self` mean for `impl Add for Point`?',
      options: ['The right side of `+` must be an i32 number', 'The right side of `+` must be a Point', 'The right side must be written out every time', 'The result type is Rhs, so the result is an i32'], answer: 1,
      say: 'When you do not name `Rhs`, it is `Self`. In `impl Add for Point`, `Self` is `Point`, so `+` takes a `Point` on the right. `Output` is the result type, not `Rhs`.' },
  ],
  rules: [
    '`+` calls the `Add` trait. Without an `impl Add` for your type, `+` on it is an error (E0369).',
    '`impl Add for Point` means `impl Add<Point> for Point`: the right side is a `Point`. That default is `Rhs = Self`.',
    '`type Output = ...;` names the type that `+` gives back.',
    'To add a different type on the right, name it: `impl Add<Meters> for Millimeters`.',
    '`E0308` = a value has the wrong type for the impl, such as a number where a `Point` is needed.',
  ],
  codes: [
    '`E0369` = the type has no `+`, because it has no `Add` impl.',
    '`E0308` = mismatched types: the right side of `+` is not the type the impl expects.',
  ],
  bug: {
    id: 'b1', title: '+ on a type with no Add', expect: 'E0369',
    brief: 'The program should print 4 6. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let a = Point { x: 1, y: 2 };
    let b = Point { x: 3, y: 4 };
    let c = a + b;
    println!("{} {}", c.x, c.y);
}
`,
    options: [
      { label: 'Write `a.add(b)` instead of `a + b`', patch: [['    let c = a + b;', '    let c = a.add(b);']],
        why: 'The method `add` only exists once the `Add` trait is implemented, so this fails for the same reason.' },
      { label: 'Put `a + b` inside an `unsafe` block', patch: [['    let c = a + b;', '    let c = unsafe { a + b };']],
        why: '`unsafe` does not give a type new operators, so `+` still has no meaning for `Point`.' },
      { label: 'Add `#[derive(Add)]` above the struct', patch: [['struct Point {', '#[derive(Add)]\nstruct Point {']],
        why: 'The standard library has no derive for `Add`, so the struct still has no `+`.' },
      { label: 'Add an `impl Add for Point` block, with `type Output = Point;`', patch: [['fn main() {', 'impl std::ops::Add for Point {\n    type Output = Point;\n\n    fn add(self, other: Point) -> Point {\n        Point { x: self.x + other.x, y: self.y + other.y }\n    }\n}\n\nfn main() {']], expect: { stdout: '4 6\n' }, correct: true,
        why: 'An [[impl Add]] block gives `+` its meaning for `Point`, and `type Output` says what it gives back. Nothing else in the program changes.' },
    ],
  },
  sum: {
    ask: 'In your own words: what must a type have before `a + b` works, and what does `Rhs = Self` mean?',
    ref: 'The type needs an impl Add block. The `type Output` line names the type that `+` gives back. `Rhs = Self` is the default right-hand type: when you write `impl Add for Point`, the right side must also be a `Point`. To accept a different type, name it, as in `impl Add<Meters> for Millimeters`.',
    points: ['the type needs an impl Add block', 'type Output names the result type', 'Rhs = Self makes the right side a Point by default'],
  },
};
