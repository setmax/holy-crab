// Chapter 6 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Compiled questions are checked by their expect in build.js;
// `text: true` questions are MCQs with no program.
const r = String.raw;

module.exports = [
  { id: 'e1', text: true, code: '',
    ask: 'What is true of an enum value?',
    options: ['It can hold two variants at the same time', 'It is exactly one of its variants at a time', 'It keeps a list of all its variants, and each one has a value', 'It must hold data in every variant'], answer: 1,
    say: 'An enum value is one variant at a time. `Light::Red` is a `Light`, and it is not `Light::Green` at the same time.' },
  { id: 'e2', expect: { stdout: 'Write("hi")\n' },
    code: r`#[derive(Debug)]
enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
}

fn main() {
    let m = Message::Write(String::from("hi"));
    println!("{:?}", m);
}
`,
    ask: 'What does this program print?',
    options: ['Write(hi)', 'Message::Write("hi")', 'hi', 'Write("hi")'], answer: 3,
    say: 'A variant that holds a tuple of values prints its name and its data: `Write("hi")`. The enum name is not printed, and the `String` keeps its quotes.' },
  { id: 'e3', expect: { stdout: '-1\n' },
    code: r`enum Dir {
    Up,
    Down,
}

impl Dir {
    fn step(&self) -> i32 {
        match self {
            Dir::Up => 1,
            Dir::Down => -1,
        }
    }
}

fn main() {
    let d = Dir::Down;
    println!("{}", d.step());
}
`,
    ask: 'What does this program print?',
    options: ['-1', '1', 'Down', 'It does not compile: an enum cannot have a method'], answer: 0,
    say: 'An `impl` block works on an enum like on a struct. `step` matches on the variant: `Dir::Down` gives -1.' },
  { id: 'e4', text: true, code: '',
    ask: 'Why does Rust use `Option<T>` instead of `null`?',
    options: ['Because `Option<T>` makes numbers faster to add', 'Because `null` still exists, and `Option` is only a new name for it', 'Because the type says a value may be missing, so the code has to check for it', 'Because `Option<T>` holds a value of every type at once'], answer: 2,
    say: 'With `Option<T>` the type itself says that a value may be missing. The code must open the `Option` and deal with `None`, so a missing value is not forgotten.' },
  { id: 'e5', expect: { stdout: 'Some(7) None\n' },
    code: r`fn main() {
    let a: Option<i32> = Some(7);
    let b: Option<i32> = None;
    println!("{:?} {:?}", a, b);
}
`,
    ask: 'What does this program print?',
    options: ['7 None', 'Some(7) None', 'Some(7) Some(None)', 'It does not compile: None needs a value'], answer: 1,
    say: '`Some(7)` prints as `Some(7)`, and `None` prints as `None`. Both are printed with `{:?}`, and neither one is turned into a number.' },
  { id: 'e6', expect: 'E0277',
    code: r`fn main() {
    let a: i8 = 3;
    let b: Option<i8> = Some(4);
    println!("{}", a + b);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints 7', 'It prints Some(7)', 'It prints 3, because Some(4) counts as nothing', 'It does not compile: an i8 cannot be added to an Option<i8>'], answer: 3,
    say: '`b` is an `Option<i8>`, not an `i8`. The `+` needs two numbers of the same type, so the build stops with `E0277`. Open the `Option` first with `match`.' },
  { id: 'e7', expect: { stdout: 'any\n' },
    code: r`fn main() {
    let n = 1;
    let text = match n {
        _ => "any",
        1 => "one",
    };
    println!("{}", text);
}
`,
    ask: 'What does this program print? The arms are checked from the top.',
    options: ['any', 'one', 'It does not compile: `_` must be the last arm', 'It does not compile: a match cannot use numbers as patterns'], answer: 0,
    say: 'The first arm `_` matches every value, so the arm `1` is never reached. The compiler only warns about it, and the program prints `any`.' },
  { id: 'e8', text: true, code: '',
    ask: 'What happens when this line is compiled? `let x = match n { 1 => 10, _ => "none" };`',
    options: ['x is a number for every n, and the text arm is ignored', 'It prints none when n is 1', 'It does not compile: the two arms give different types', 'It compiles, and x is text when n is 1 and a number otherwise'], answer: 2,
    say: 'Every arm of a `match` must give the same type. `10` is a number and `"none"` is text, so the build fails. Make both arms give the same kind of value.' },
  { id: 'e9', expect: { stdout: '42\n' },
    code: r`fn main() {
    let o: Option<i32> = Some(21);
    let doubled = match o {
        Some(n) => n * 2,
        None => 0,
    };
    println!("{}", doubled);
}
`,
    ask: 'What does this program print?',
    options: ['21', '42', '0', 'It does not compile: n is not defined'], answer: 1,
    say: 'The pattern `Some(n)` binds the value inside `Some` to a new name `n`. So `n` is 21, and `n * 2` is 42.' },
  { id: 'e10', expect: 'E0004',
    code: r`enum Light {
    Red,
    Yellow,
    Green,
}

fn main() {
    let l = Light::Red;
    let s = match l {
        Light::Red => "stop",
        Light::Green => "go",
    };
    println!("{}", s);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints stop', 'It prints go', 'It compiles, and prints nothing for Yellow', 'It does not compile: `Light::Yellow` is not covered by any arm'], answer: 3,
    say: 'A `match` must cover every variant. The arm for `Light::Yellow` is missing, so the build stops with `E0004`. Add an arm for it, or add `_ => ...`.' },
  { id: 'e11', text: true, code: '',
    ask: 'Which arm catches every value that no arm above has matched, and does not give that value a name?',
    options: ['`_ => ...`', '`None => ...`', '`Some(0) => ...`', '`Light::Red => ...`'], answer: 0,
    say: '`_` is a catch-all that does not name the value. A name such as `other => ...` also catches all the other values, but it gives the value a name you can use.' },
  { id: 'e12', expect: 'E0382',
    code: r`fn main() {
    let opt: Option<String> = Some(String::from("hi"));
    match opt {
        Some(s) => println!("{}", s),
        None => println!("none"),
    }
    println!("{:?}", opt);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints Some("hi") again', 'It prints None', 'It does not compile: opt was partly moved by the match, so it cannot be used after', 'It panics at run time'], answer: 2,
    say: '`Some(s)` moves the `String` out of `opt`. After the match, `opt` is partly moved, so using it gives `E0382`. `match &opt` would borrow it instead.' },
  { id: 'e13', expect: { stdout: 'hi\nSome("hi")\n' },
    code: r`fn main() {
    let opt: Option<String> = Some(String::from("hi"));
    match &opt {
        Some(s) => println!("{}", s),
        None => println!("none"),
    }
    println!("{:?}", opt);
}
`,
    ask: 'What does this program print?',
    options: ['hi', 'hi and then Some("hi")', 'hi and then none', 'It does not compile: a match cannot look at a reference'], answer: 1,
    say: '`match &opt` borrows the value, so `opt` is still there after the match. The first line is `hi`, and the second is `Some("hi")`.' },
  { id: 'e14', text: true, code: '',
    ask: '`if let Some(x) = o { ... }` is a shorter form of which `match`?',
    options: ['`match o { Some(x) => { ... } }`, which compiles as it is, because the other case does nothing', '`match o { x => { ... } }`, which gives x the whole Option', '`match &o { Some(x) => { ... } _ => {} }`, which gives x a reference', '`match o { Some(x) => { ... } _ => {} }`'], answer: 3,
    say: '`if let` runs one arm and does nothing for every other value. That is the same as a match with the arm `_ => {}`. Without the second arm, the match does not compile.' },
  { id: 'e15', expect: { stdout: '9\n0\n' },
    code: r`fn first_or_zero(o: Option<i32>) -> i32 {
    let Some(v) = o else {
        return 0;
    };
    v
}

fn main() {
    println!("{}", first_or_zero(Some(9)));
    println!("{}", first_or_zero(None));
}
`,
    ask: 'What does this program print?',
    options: ['Some(9) and then 0, on two lines', '9 and then None, on two lines', '9 and then 0, on two lines', 'It does not compile: let...else is not allowed in a function'], answer: 2,
    say: '`let Some(v) = o else { ... }` keeps the happy path flat. The `else` must leave the function, here with `return 0`. The first call prints `9`, and the second prints `0`.' },
];
