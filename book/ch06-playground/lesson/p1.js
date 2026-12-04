// p1 (6.1): enum, variants (unit, tuple, struct-like), build each, impl on an enum. E0599 (no such variant).
const r = String.raw;
const MSG = r`#[derive(Debug)]
enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
}
`;
module.exports = {
  id: 'p1', brown: '6.1', title: 'enum: one of several kinds',
  focus: 'Sometimes a value is one of a few kinds, and each kind may carry different data. An [[enum]] lists the kinds, and a value is exactly one of them.',
  hook: {
    id: 'h1', expect: { stdout: 'move by 5\n' },
    code: r`fn handle(kind: u8, value: i32) {
    if kind == 1 {
        println!("quit");
    } else if kind == 2 {
        println!("move by {}", value);
    } else if kind == 3 {
        println!("write {}", value);
    }
}

fn main() {
    handle(2, 5);
    handle(7, 5);
}
`,
    ask: 'The number `kind` says which message it is: 1 is quit, 2 is move, 3 is write. What does the program print? What does `kind: 7` mean, and does the compiler say anything? A write message needs text, not a number: where would the text go?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'Quit\nMove { x: 1, y: 2 }\nWrite("hi")\n' },
      code: MSG + r`
impl Message {
    fn new_move(x: i32, y: i32) -> Message {
        Message::Move { x, y }
    }
}

fn main() {
    let a = Message::Quit;
    let b = Message::new_move(1, 2);
    let c = Message::Write(String::from("hi"));
    println!("{:?}", a);
    println!("{:?}", b);
    println!("{:?}", c);
}
`,
      read: [
        '`enum Message { ... }` makes a new type. Each name inside is a [[variant]]. A `Message` value is exactly one variant: `Quit`, or `Move`, or `Write`, never two at once.',
        'A variant may hold nothing (`Quit`), named fields (`Move { x: 1, y: 2 }`), or a tuple of values (`Write(String::from("hi"))`). You write the enum name, two colons, and the variant: `Message::Quit`.',
        'All three have the same type, `Message`. An `impl` block works on an enum like on a struct: `Message::new_move(1, 2)` is a function that builds one variant.',
      ],
      words: [
        ['enum', 'A type you define that lists the kinds a value can be. A value is exactly one of them.'],
        ['variant', 'One kind inside an enum, such as `Quit` or `Write(String)`. It can hold nothing, named fields, or a tuple of values.'],
      ] },
    { id: 'w2', text: true,
      code: r`enum Message {
    Quit,                      no data              Message::Quit
    Move { x: i32, y: i32 },   named fields         Message::Move { x: 1, y: 2 }
    Write(String),             one String           Message::Write(String::from("hi"))
}

a value of type Message is ONE of these at a time
the type is Message; Quit, Move and Write are not types
`,
      read: [
        'The left column is the list of kinds. The right column is how you build each one. The data of a variant is part of the value.',
        'The three variants hold different shapes of data, but a function that takes a `Message` accepts all three.',
        'Compare with the hook: there the kind was a number and the text had no place. Here the kind is a name, and each kind carries the data it needs.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'Write("bye")\nMove { x: 1, y: 2 }\nWrite("hi")\n' },
      code: MSG + r`
impl Message {
    fn new_move(x: i32, y: i32) -> Message {
        Message::Move { x, y }
    }
}

fn main() {
    let a = Message::Write(String::from("bye"));
    let b = Message::new_move(1, 2);
    let c = Message::Write(String::from("hi"));
    println!("{:?}", a);
    println!("{:?}", b);
    println!("{:?}", c);
}
`,
      ask: 'This is the worked example with one change: `a` is now a `Write` variant with the text `bye`. What does the first line print?',
      options: ['`Message::Write("bye")`', '`bye`', '`Write("bye")`', '`Write(bye)`'], answer: 2,
      say: '`{:?}` prints the variant name, then its data the way `{:?}` prints that data. A `String` is printed with quotes, so the line is `Write("bye")`. The enum name is not printed.',
      twin: {
        id: 'q1t', expect: { stdout: 'Circle(1.5)\nRect { w: 2.0, h: 3.0 }\n' },
        code: r`#[derive(Debug)]
enum Shape {
    Dot,
    Circle(f64),
    Rect { w: f64, h: f64 },
}

fn main() {
    let a = Shape::Circle(1.5);
    let b = Shape::Rect { w: 2.0, h: 3.0 };
    println!("{:?}", a);
    println!("{:?}", b);
}
`,
        ask: 'Different enum, same idea. What does the program print?',
        options: ['`Circle(1.5)` and then `Rect { w: 2.0, h: 3.0 }`', '`Circle { 1.5 }` and then `Rect(2.0, 3.0)`', '`Shape::Circle(1.5)` and then `Shape::Rect { w: 2.0, h: 3.0 }`', 'It does not compile: a variant cannot hold an `f64`'], answer: 0,
        say: 'A tuple variant prints with round brackets, and a variant with named fields prints with braces and the field names. A `f64` such as `2.0` keeps its `.0` in `{:?}`. `Dot` is never built, and that is fine.' } },
    { id: 'q2', text: true,
      code: r`enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
}
`,
      ask: 'Which line makes a `Message` that holds the text "hi"?',
      options: ['`Write::Message(String::from("hi"))`', '`Message { text: String::from("hi") }`', '`Message::Quit(String::from("hi"))`', '`Message::Write(String::from("hi"))`'], answer: 3,
      say: 'You write the enum name, two colons, the variant, and the data that variant holds. `Write` holds one `String`, so `Message::Write(String::from("hi"))` is the one. `Quit` holds nothing.' },
  ],
  rules: [
    '`enum Name { A, B(T), C { f: T } }` lists the kinds. A value is exactly one variant.',
    'A variant may hold nothing, a tuple of values, or named fields.',
    'You build one with `Name::Variant`. Every variant has the same type, `Name`.',
    '`impl Name { ... }` works on an enum like on a struct.',
    '`E0599` = the enum has no variant or function with that name.',
  ],
  codes: [
    '`E0599` = there is no variant (or associated function) with that name on the type.',
  ],
  bug: {
    id: 'b1', title: 'A variant that does not exist', expect: 'E0599',
    brief: 'The program should print `Quit`. The compiler stops the build. Read the error first, then pick the fix.',
    code: MSG + r`
fn main() {
    let m = Message::Quite;
    println!("{:?}", m);
}
`,
    options: [
      { label: 'Write `Message::Quite()` with brackets', patch: [['Message::Quite;', 'Message::Quite();']],
        why: 'Brackets do not create a variant. The name is still not one of the variants of `Message`.' },
      { label: 'Write `message::Quit` with a small `m`', patch: [['Message::Quite;', 'message::Quit;']],
        why: 'The type is called `Message` with a capital letter. This changes the name of the type, not the variant.' },
      { label: 'Change `Quite` to `Quit`', patch: [['Message::Quite;', 'Message::Quit;']], expect: { stdout: 'Quit\n' }, correct: true,
        why: 'Use a name from the list inside the enum. `Quit` is a [[variant]] of `Message`; `Quite` is not.' },
      { label: 'Change `let m` to `let mut m`', patch: [['let m = ', 'let mut m = ']],
        why: '`mut` lets a variable change later. It does not make the name `Quite` a variant of `Message`.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is an enum, and what can a variant hold?',
    ref: 'An enum is a type that lists the kinds a value can be, and a value is exactly one of them. Each variant can hold nothing, named fields, or a tuple of values. You build one with the enum name, two colons and the variant, and all variants have the same type.',
    points: ['an enum value is exactly one variant', 'a variant can hold nothing, a tuple or named fields', 'Name::Variant builds one; all share the type Name'],
  },
};
