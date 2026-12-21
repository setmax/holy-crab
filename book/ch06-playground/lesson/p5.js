// p5 (6.2): a match on an Option that holds a String moves the String out (E0382). `match &opt` looks instead. A Copy payload (i32) is copied, so nothing moves.
const r = String.raw;
module.exports = {
  id: 'p5', brown: '6.2', title: 'match can take a value out',
  focus: 'A `match` can take a value out of an `Option`. With a number inside, `opt` stays usable. With a `String` inside, the `match` takes the text, and `opt` cannot be used as a whole afterwards.',
  hook: {
    id: 'h1', expect: { stdout: 'got 7\nSome(7)\n' },
    code: r`fn main() {
    let opt: Option<i32> = Some(7);
    match opt {
        Some(n) => println!("got {}", n),
        None => println!("nothing"),
    }
    println!("{:?}", opt);
}
`,
    ask: 'The `match` looks at `opt` and prints the number. Does `opt` still exist on the last line? Would your answer change if the value inside were a `String` instead of a number? Why?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'got hi\nSome("hi")\n' },
      code: r`fn main() {
    let opt: Option<String> = Some(String::from("hi"));
    match &opt {
        Some(s) => println!("got {}", s),
        None => println!("nothing"),
    }
    println!("{:?}", opt);
}
`,
      read: [
        'The `match` looks at `opt` through a [[reference]]: the `&` in `match &opt` says "look, do not take". Inside the arm, `s` is a `&String`, so `println!` prints the text.',
        'Because nothing was taken, `opt` is still whole on the last line. `println!("{:?}", opt)` prints `Some("hi")`: `{:?}` puts quotes around a `String`.',
        'Without the `&`, the `match` would take the `String` out of `opt`. That is a [[partial move]], and the rest of this part shows what it costs.',
      ],
      words: [
        ['match &opt', 'A `match` on a reference to a value. The arms look at the value, and nothing is taken out of it.'],
        ['partial move', 'Part of a value, such as the `String` inside `Some`, is moved out. The whole value cannot be used after that.'],
      ] },
    { id: 'w2', text: true,
      code: r`match opt {         takes the String out of opt
    Some(s) => println!("got {}", s),
    None => println!("nothing"),
}

match &opt {        looks at opt; nothing is taken
    Some(s) => println!("got {}", s),
    None => println!("nothing"),
}
`,
      read: [
        'The two matches have the same arms. Only the `&` in front of `opt` is different.',
        'Without `&`, the `String` moves out of `opt`, and `opt` cannot be used as a whole again. With `&`, nothing moves.',
        'A number such as an `i32` is copied instead of moved. So an `Option<i32>` never has this problem.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0382',
      code: r`fn main() {
    let opt: Option<String> = Some(String::from("hi"));
    match opt {
        Some(s) => println!("got {}", s),
        None => println!("nothing"),
    }
    println!("{:?}", opt);
}
`,
      ask: '`match opt` has no `&`, and `opt` is used again on the last line. What happens when the program is compiled?',
      options: ['It prints `got hi` and then `Some("hi")`', 'It does not compile: `s` is a `&String`, and `println!` cannot print a reference', 'It prints `got hi` and then `nothing`', 'It does not compile: `opt` was moved by the `match` and is used again on the last line'], answer: 3,
      say: 'Without `&`, `match opt` takes the `String` out of `opt`, and `s` now owns it. The last line uses `opt`, which is partly moved, so the build stops with `E0382`.',
      twin: {
        id: 'q1t', expect: { stdout: 'slot 9\nSome(9)\n' },
        code: r`fn main() {
    let slot: Option<u8> = Some(9);
    match slot {
        Some(v) => println!("slot {}", v),
        None => println!("empty"),
    }
    println!("{:?}", slot);
}
`,
        ask: 'Same shape, but the value inside is a `u8`, not a `String`. What does the program do?',
        options: ['It does not compile: `slot` was moved by the `match`', 'It prints `slot 9` and then `Some(9)`', 'It prints `slot 9` and then `9`', 'It prints `slot 9` and then nothing, because `slot` is empty now'], answer: 1,
        say: 'A `u8` is copied, not moved. The `match` copies the number, so `slot` keeps it and the last line works. Only a value such as a `String` moves.' } },
    { id: 'q2', text: true,
      code: r`fn main() {
    let name: Option<String> = Some(String::from("Ana"));
    match ??? {
        Some(text) => println!("hello {}", text),
        None => println!("hello stranger"),
    }
    println!("{:?}", name);
}
`,
      ask: 'Which change lets `name` be used on the last line and keeps the `String` in it?',
      options: ['Write `match &name` and keep `Some(text)`', 'Write `let mut name` instead of `let name`', 'Write `match name` and keep `Some(text)`', 'Write `match name` and change `Some(text)` to `Some(_text)`'], answer: 0,
      say: '`match &name` only looks, so nothing moves. `let mut` only lets `name` change later, and `Some(_text)` still takes the `String`, because a name that starts with `_` is still a name.' },
  ],
  rules: [
    '`match opt` with a pattern like `Some(s)` takes a `String` out of `opt`, but not a number.',
    'After that, `opt` cannot be used as a whole: the build stops with `E0382`.',
    '`match &opt` looks at `opt` through a reference, so nothing is taken and `opt` stays usable.',
    'A number, such as an `i32`, is copied, so nothing moves.',
    '`E0382` = a value was used after it was moved.',
  ],
  codes: [
    '`E0382` = a value is used after it was moved. Here `opt` lost its `String` to the `match` and is used again.',
  ],
  bug: {
    id: 'b1', title: 'A match that takes the name', expect: 'E0382',
    brief: 'The program should print `hello Ana` and then `Some("Ana")`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let name: Option<String> = Some(String::from("Ana"));
    match name {
        Some(text) => println!("hello {}", text),
        None => println!("hello stranger"),
    }
    println!("{:?}", name);
}
`,
    options: [
      { label: 'Change `{:?}` to `{}`', patch: [['println!("{:?}", name);', 'println!("{}", name);']],
        why: 'The error is about `name` being moved, not about how it is printed. The `match` has already taken the text out.' },
      { label: 'Change `let name` to `let mut name`', patch: [['let name:', 'let mut name:']],
        why: '`mut` lets a variable change later. A move is not a change, so the `match` still takes the text out of `name`.' },
      { label: 'Change `Some(text)` to `Some(_text)`', patch: [['Some(text) => println!("hello {}", text)', 'Some(_text) => println!("hello {}", _text)']],
        why: 'A name that starts with `_` is still a name. The `String` still moves into it, so `name` is still moved.' },
      { label: 'Change `match name` to `match &name`', patch: [['match name {', 'match &name {']], expect: { stdout: 'hello Ana\nSome("Ana")\n' }, correct: true,
        why: 'With [[match &name]] the arms look at `name` through a reference, so nothing is taken and the last line still works.' },
    ],
  },
  sum: {
    ask: 'In your own words: `opt` is an `Option` that holds a `String`, such as `Some(String::from("hi"))`. When does `match opt` take the `String` out of `opt`? How do you stop it?',
    ref: 'When a pattern like `Some(s)` binds a `String`, the `match` moves it out, and `opt` cannot be used as a whole after that. Writing `match &opt` looks at the value through a reference instead, so nothing is taken.',
    points: ['a non-Copy value bound by the pattern is moved out', 'after the move, opt cannot be used (E0382)', 'match &opt looks through a reference and keeps opt whole'],
  },
};
