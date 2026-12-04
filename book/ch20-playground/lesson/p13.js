// p13 (20.5): procedural macros, words only. Three kinds; they run at compile time; they need their own crate. No code run.
const r = String.raw;
module.exports = {
  id: 'p13', brown: '20.5', words: true, title: 'Procedural macros: code that writes code, from its own crate',
  focus: 'You have used `#[derive(Debug)]` since chapter 5. The `Debug` impl was never written by hand. A [[proc macro]] is a macro written as a Rust program of its own. The compiler runs it while it builds, and it writes the code for you.',
  hook: {
    id: 'h1', expect: { stdout: 'Point { x: 1, y: 2 }\n' },
    code: r`#[derive(Debug)]
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 1, y: 2 };
    println!("{:?}", p);
}
`,
    ask: '`Point` has no `impl Debug` block written by hand, but `{:?}` prints it. Who writes that impl for you, and at what point in the build?',
  },
  worked: [
    { id: 'w1', text: true,
      code: `#[derive(Debug)]              // kind 1: derive, added to a struct or enum
struct Point { x: i32, y: i32 }

#[route(GET, "/")]             // kind 2: attribute-like, placed on an item
fn index() {}

let q = sql!(SELECT * FROM posts);   // kind 3: function-like, looks like a call
`,
      read: [
        'The three lines show the three kinds. A derive is added with `#[derive(...)]` above a struct or enum. An attribute-like macro is written `#[name(...)]` above any item, and the item becomes its input.',
        'A function-like macro is called as `name!(...)`, like `vec!` in chapter 8. Its input is the code inside the brackets, and it can be any code.',
        'All three are written as Rust programs. The compiler runs each one, gives it code, and gets new code back.',
      ],
      words: [
        ['proc macro', 'A [[procedural macro]]: a macro written as a Rust program. It reads code as input and writes new code at compile time. Unlike `macro_rules`, it is not a list of patterns.'],
      ] },
  ],
  predict: [
    { id: 'q1', text: true,
      code: '',
      ask: 'Which list names the three kinds of procedural macro?',
      options: ['derive, attribute-like, function-like', 'derive, attribute-like, macro_rules', 'attribute-like, function-like, inline', 'derive, function-like, generic'], answer: 0,
      say: 'The three kinds are derive (`#[derive(...)]`), attribute-like (`#[name(...)]` on an item) and function-like (`name!(...)`). `macro_rules` from the previous part is not a procedural macro.',
      twin: {
        id: 'q1t', text: true,
        code: `#[derive(Clone)]
struct Pen {
    ink: u8,
}
`,
        ask: 'Which kind of macro is `#[derive(Clone)]` above `Pen`?',
        options: ['Attribute-like: it is placed on an item', 'Function-like: it is called with `!`', 'Derive: it adds an impl to a struct', 'macro_rules: it matches a pattern'], answer: 2,
        say: 'Derive macros are written `#[derive(...)]` above a struct or enum. This one writes a `Clone` impl for `Pen`. It is a procedural macro, not a `macro_rules` one.' } },
    { id: 'q2', text: true,
      code: '',
      ask: 'What runs at compile time for a procedural macro, and what does it do?',
      options: ['The macro itself: it reads the code it is given and writes new Rust code, which is then compiled', 'Your program, after the build, while it runs', 'The compiler deletes the macro text and writes nothing new', 'Nothing: a procedural macro runs only when the program starts'], answer: 0,
      say: 'A procedural macro is a small Rust program. The compiler runs it while it builds your code. It gets code as input and gives back new code, and that new code is compiled with the rest.' },
    { id: 'q3', text: true,
      code: '',
      ask: 'Why must a procedural macro live in its own crate?',
      options: ['The compiler runs it while it builds, so it must be compiled first, as a crate of its own', 'It must be shared with other programs, and only a crate can be shared', 'It runs with the finished program, so it needs a process of its own', 'It needs its own `main` function, so it cannot share a crate with `main`'], answer: 0,
      say: 'The compiler must load the macro before it builds the rest of the code. So the macro is compiled first, as its own crate, and the main crate then uses it. Writing it inside `main.rs` is not possible.' },
  ],
  rules: [
    'A [[proc macro]] is a Rust program that writes code. The compiler runs it while it builds.',
    'Three kinds: derive (`#[derive(...)]`), attribute-like (`#[name(...)]` above an item), function-like (`name!(...)`).',
    'It needs its own crate, because the compiler must compile and load it before the code that uses it.',
    'It is not `macro_rules` (the previous part), which is a list of patterns.',
  ],
  sum: {
    ask: 'In your own words: what is a procedural macro, and why does it need its own crate?',
    ref: 'A procedural macro is a Rust program that the compiler runs while it builds. It takes code as input and writes new code, such as the Debug impl that `#[derive(Debug)]` adds. It has three kinds: derive, attribute-like and function-like. The compiler must load it before it builds the code that uses it, so it lives in its own crate.',
    points: ['a Rust program that writes code while the compiler builds', 'three kinds: derive, attribute-like and function-like', 'it must be compiled first, so it needs its own crate'],
  },
};
