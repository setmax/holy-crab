// p6 (19.3 + book gap): a pattern that binds a non-Copy part moves it; `match opt` moves the String out, `match &opt` only borrows.
const r = String.raw;
module.exports = {
  id: 'p6', brown: '19.3', title: 'Does the match take it? Move or borrow',
  focus: 'A pattern does not only test a value. It also names the parts it finds, like `s` in `Some(s)`. If the part is a String, the name can take it away from the whole value, or only look at it. The `&` before the value decides which.',
  hook: {
    id: 'h6', expect: { stdout: 'got 5\nSome(5)\n' },
    code: r`fn main() {
    let opt = Some(5);
    match opt {
        Some(n) => println!("got {}", n),
        None => println!("nothing"),
    }
    println!("{:?}", opt);
}
`,
    ask: 'The match reads the number inside `opt`, and then `opt` is printed again. Did the match take `opt` away? Guess, then read on.',
  },
  worked: [
    { id: 'w6', expect: { stdout: 'hello Ana\nSome("Ana")\n' },
      code: r`fn main() {
    let name = Some(String::from("Ana"));
    match &name {
        Some(s) => println!("hello {}", s),
        None => println!("no name"),
    }
    println!("{:?}", name);
}
`,
      read: [
        '`match &name` looks at the value through a `&`. The `Some(s)` arm fits, and `s` names the String inside: a reference to it, not the String itself.',
        'Because the match only borrowed, `name` is still whole. The last line prints `Some("Ana")`.',
        'Now take away the `&`: `match name`. A String cannot be copied, so the arm takes it out of `name`. This is the next card.',
      ],
      words: [
        ['payload', 'The value inside `Some` or `Ok`. In `Some(s)` the payload is the String, and `s` is the name that gets it.'],
        ['partly moved', 'A value whose inside was taken out by a pattern. The rest cannot be used whole any more, so the compiler stops you.'],
        ['borrow', 'Look at a value through a `&` without taking it. The value stays where it is and stays usable.'],
      ] },
  ],
  predict: [
    { id: 'q6', expect: { stdout: 'hello Ana\ndone\n' },
      code: r`fn main() {
    let name = Some(String::from("Ana"));
    match name {
        Some(s) => println!("hello {}", s),
        None => println!("no name"),
    }
    println!("done");
}
`,
      ask: 'What does the program print? Look at what the `match` does to `name`, and what the last line prints.',
      options: ['hello Ana, then done', 'It does not compile: the match took the name, so nothing can follow it', 'hello Ana, then Some("Ana"), then done', 'done only: the match prints nothing when there is a name'], answer: 0,
      say: 'Without the `&`, the arm takes the String out of `name` and gives it to `s`. The last line does not use `name`, so nothing is wrong. It prints "hello Ana", then "done". The last line does not print `name`, so there is no `Some("Ana")` line.',
      twin: {
        id: 'q6t', text: true,
        code: r`// Version A
let opt = Some(String::from("hi"));
match opt {
    Some(s) => println!("{}", s),
    None => println!("none"),
}
println!("{:?}", opt);

// Version B
let opt = Some(String::from("hi"));
match &opt {
    Some(s) => println!("{}", s),
    None => println!("none"),
}
println!("{:?}", opt);`,
        ask: 'In which version can `opt` still be used whole on the last line?',
        options: ['Version B only: `&opt` borrows, so `opt` stays whole', 'Version A only: the match takes the String out of `opt`', 'Both: a match never takes anything out of a value', 'Neither: a match always takes the String, even with `&`'], answer: 0,
        say: 'In version A, `s` takes the String out of `opt`, so `opt` is partly moved and cannot be used whole. In version B, `&opt` only borrows, so `s` is a reference and `opt` stays whole. The other answers do not match this rule.' } },
  ],
  rules: [
    '`match opt { Some(s) => ... }` moves a String payload out of `opt` into `s`. Then `opt` is partly moved, and you cannot use it whole.',
    '`match &opt { Some(s) => ... }` only borrows. `s` is a reference to the String, and `opt` stays whole.',
    'A Copy payload such as `i32` is copied, not moved, so `match opt` on an `Option<i32>` leaves `opt` usable.',
    'If the value you match is already a reference, such as a parameter `opt: &Option<String>`, the match borrows too.',
    '`E0382` = a value is used after it was moved. `E0507` = you tried to move a value out of a reference, such as `*r` where `r` is a `&String`.',
  ],
  codes: [
    '`E0382` = a value is used after it was moved. Here: the match moved the String out of `opt`, and then `opt` is used again.',
  ],
  bug: {
    id: 'b6', title: 'The match took the String, then `opt` was used again', expect: 'E0382',
    brief: 'The program should print `hello Ana`, then `Some("Ana")`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let opt = Some(String::from("Ana"));
    match opt {
        Some(s) => println!("hello {}", s),
        None => println!("no name"),
    }
    println!("{:?}", opt);
}
`,
    options: [
      { label: 'Rename `s` to `name` in the arm', patch: [['Some(s) => println!("hello {}", s)', 'Some(name) => println!("hello {}", name)']],
        why: 'A new name does not change the move. The match still takes the String out of `opt`, so the last line still cannot use it.' },
      { label: 'Write `match &opt` instead of `match opt`', patch: [['    match opt {', '    match &opt {']], expect: { stdout: 'hello Ana\nSome("Ana")\n' }, correct: true,
        why: 'With `&opt` the match only borrows. `s` is a reference to the String, so `opt` is still whole for the last line.' },
      { label: 'Delete the last `println!` line', patch: [['    println!("{:?}", opt);\n', '']],
        why: 'It removes the error, but the program no longer prints `opt`. The task asks for that last line.' },
      { label: 'Print `opt.is_some()` instead of `opt`', patch: [['println!("{:?}", opt);', 'println!("{:?}", opt.is_some());']],
        why: '`is_some` still reads `opt`, and the match already took the String out of it. The move is still the problem.' },
    ],
  },
  sum: {
    ask: 'In your own words: An `Option<String>` named `opt` holds `Some(String)`. When does `match opt` move the String out of `opt`, and when does `match &opt` only borrow it, so `opt` stays whole?',
    ref: 'When the pattern names a String inside opt, like Some(s), and you match opt itself, the String moves into s, so opt is partly moved and cannot be used whole. When you match &opt, the match only borrows, s is a reference, and opt stays whole. A Copy payload like i32 is copied, so it does not move.',
    points: ['match opt moves the String out into s, so opt cannot be used whole after it', 'match &opt only borrows: s is a reference and opt stays usable', 'a Copy payload like i32 is copied, so there is no move'],
  },
};
