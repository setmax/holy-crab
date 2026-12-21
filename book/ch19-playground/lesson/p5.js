// p5 (19.3): destructuring structs, enums and nested values; a struct pattern names the fields; E0026.
const r = String.raw;
module.exports = {
  id: 'p5', brown: '19.3', title: 'Taking structs and enums apart',
  focus: 'A pattern can take a struct apart, the same way `let (a, b) = pair` takes a tuple apart. Each field name in the pattern gets a new variable with that field value. Patterns can also go inside other patterns, so one `match` can look deep into a value.',
  hook: {
    id: 'h1', expect: { stdout: '3 7\n' },
    code: r`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 3, y: 7 };
    let x = p.x;
    let y = p.y;
    println!("{} {}", x, y);
}
`,
    ask: 'This program takes the two fields out one line at a time. You already take a tuple apart in one line: `let (a, b) = pair;`. How would you write the two lines of this program as one line?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'x = 3, y = 7\nrect 4 by 5\n1 2 3\n' },
      code: r`struct Point {
    x: i32,
    y: i32,
}

enum Shape {
    Square(i32),
    Rect { width: i32, height: i32 },
}

fn main() {
    let p = Point { x: 3, y: 7 };
    let Point { x, y } = p;
    println!("x = {}, y = {}", x, y);

    let shape = Shape::Rect { width: 4, height: 5 };
    match shape {
        Shape::Square(side) => println!("square {}", side),
        Shape::Rect { width, height } => println!("rect {} by {}", width, height),
    }

    let pair = ((1, 2), 3);
    let ((a, b), c) = pair;
    println!("{} {} {}", a, b, c);
}
`,
      read: [
        '`Point { x, y }` is a [[struct pattern]]. It takes the struct apart: the field `x` goes into a new variable `x`, and the field `y` goes into a new variable `y`. The names must be field names of the struct.',
        '`Shape::Square(side)` takes apart a tuple variant, with round brackets. `Shape::Rect { width, height }` takes apart a struct variant, with curly brackets and field names. Each arm fits only its own variant.',
        '`((a, b), c)` is a [[nested pattern]]: a tuple inside a tuple. The shape of the pattern copies the shape of the value, so each part gets its own name.',
      ],
      words: [
        ['struct pattern', 'A pattern such as `Point { x, y }` that takes a struct apart. Each field name gets a new variable with the value of that field.'],
        ['field test', 'In a struct pattern, `y: 0` makes no new variable: it tests that the field `y` is 0, and the arm fits only then. A bare `x` names the field.'],
        ['nested pattern', 'A pattern inside another pattern, such as `((a, b), c)`. It takes apart a value that holds other values, one level at a time.'],
        ['tuple variant', 'An enum variant that holds values in round brackets, such as `Square(i32)`. Its pattern uses round brackets too: `Shape::Square(side)`.'],
        ['struct variant', 'An enum variant that holds named fields in curly brackets, such as `Rect { width: i32, height: i32 }`. Its pattern names the fields the same way.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'on the x line, x = 5\nat 2 8\n' },
      code: r`struct Point {
    x: i32,
    y: i32,
}

fn where_is(p: Point) {
    match p {
        Point { x, y: 0 } => println!("on the x line, x = {}", x),
        Point { x, y } => println!("at {} {}", x, y),
    }
}

fn main() {
    where_is(Point { x: 5, y: 0 });
    where_is(Point { x: 2, y: 8 });
}
`,
      ask: 'What does this program print?',
      options: ['on the x line, x = 5, then at 2 8', 'at 5 0, then at 2 8', 'on the x line, x = 5, then on the x line, x = 2', 'It does not compile: the first arm does not name the field y'], answer: 0,
      say: 'In the first arm, `y: 0` is a test: the arm fits only when y is 0. The first point has y 0, so the arm runs and x is 5. The second point has y 8, so the first arm does not fit, and the second arm takes both fields. The first arm does name y, so it compiles.',
      twin: {
        id: 'q1t', text: true,
        code: r`enum Message {
    Move(i32),
    Quit,
}

fn main() {
    let m = Message::Move(9);
}
`,
        ask: 'Which pattern takes the 9 out of `m`?',
        options: ['Message::Move(n)', 'Message::Move { n }', 'Message::Move(n, m)', 'Message::Quit'], answer: 0,
        say: 'A tuple variant takes its value out with round brackets and a name: `Message::Move(n)`. Curly brackets are for a struct variant with field names, and `Move` has no field names. Two names would need two values, and `m` holds only one. `Message::Quit` is a different variant, so it does not fit `Move`.' } },
  ],
  rules: [
    'A struct pattern takes a struct apart: `Point { x, y }` gives a new variable `x` and a new variable `y`, one per field.',
    'In a struct pattern, `y: 0` tests the field: the arm fits only when y is 0. A name alone just takes the value.',
    'A tuple variant takes apart with round brackets, `Shape::Square(side)`. A struct variant takes apart with curly brackets and field names, `Shape::Rect { width, height }`.',
    'Patterns nest: `((a, b), c)` takes apart a tuple that holds another tuple.',
    '`E0026` = the struct pattern names a field that the struct does not have.',
  ],
  codes: [
    '`E0026` = the struct pattern names a field that the struct does not have. Here: `Point` has no field `z`.',
  ],
  bug: {
    id: 'b1', title: 'A struct pattern with a wrong field name', expect: 'E0026',
    brief: 'The program should print 3 7. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 3, y: 7 };
    let Point { x, z } = p;
    println!("{} {}", x, z);
}
`,
    options: [
      { label: 'Write `let Point { x, Z } = p;` with a capital Z', patch: [['{ x, z } = p;', '{ x, Z } = p;']],
        why: 'Field names are case-sensitive. `Z` is not a field of `Point` either, and the `println!` still uses `z`.' },
      { label: 'Change `z` to `y` in the `let` only', patch: [['let Point { x, z } = p;', 'let Point { x, y } = p;']],
        why: 'The `let` now names `y`, but the `println!` still prints `z`, a name the `let` no longer makes.' },
      { label: 'Write `let Point { x, y } = p;` and print `x` and `y`', patch: [['let Point { x, z } = p;', 'let Point { x, y } = p;'], ['{} {}", x, z);', '{} {}", x, y);']], expect: { stdout: '3 7\n' }, correct: true,
        why: '[[`y` is a field of `Point`]]. The pattern names the fields that exist, and the `println!` uses the same new names.' },
      { label: 'Write `println!("{} {}", x, p.z);`', patch: [['{} {}", x, z);', '{} {}", x, p.z);']],
        why: 'Taking a field with a dot does not help here: `p` has no field `z` either. The struct has only `x` and `y`.' },
    ],
  },
  sum: {
    ask: 'In your own words: A struct pattern `Point { x, y }` takes a struct apart, and each name gets a new variable with that field value. What happens if a name is not a field of the struct, and what does a test such as `y: 0` do?',
    ref: 'A struct pattern takes a struct apart. Each field name in the pattern gets a new variable with that field value. The names must be fields the struct really has, or the compiler stops with E0026. A pattern can also test a field with a value, such as y: 0.',
    points: ['a struct pattern gives each named field a new variable', 'each name must be a real field of the struct, or it is E0026', 'a value after a field name, such as y: 0, is a test'],
  },
};
