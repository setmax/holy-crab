// p3 (8.2): build a String: String::new, push_str, push, format!. + moves the left String and needs &str on the right. E0308 (a + b with two String).
const r = String.raw;
const W1 = r`fn main() {
    let mut s = String::from("tea");
    s.push_str(" time");
    s.push('!');
    println!("{}", s);
    let a = String::from("one");
    let b = String::from("two");
    let c = format!("{}-{}", a, b);
    println!("{}", c);
    println!("{} {}", a, b);
}
`;
module.exports = {
  id: 'p3', brown: '8.2', title: 'Build a String',
  focus: 'A `String` can grow. You add text to it, join two of them with `+`, or build a new one with `format!`. Each way treats the values on its sides in a different way.',
  hook: {
    id: 'h1', expect: { stdout: 'Hello, Ana\n' },
    code: r`fn main() {
    let hello = String::from("Hello, ");
    let name = String::from("Ana");
    let greeting = hello + &name;
    println!("{}", greeting);
}
`,
    ask: 'The program prints one line: `Hello, Ana`. On the line with `+`, one of the two Strings is used up and cannot be used again. Which one is it: `hello` or `name`?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'tea time!\none-two\none two\n' },
      code: W1,
      read: [
        'A `String` must be `mut` to grow. `s.[[push_str]](" time")` adds a piece of text at the end. The piece is a `&str`, so it has double quotes.',
        '`s.push(\'!\')` adds one char at the end. A char has single quotes, and it is a different type from a piece of text.',
        '`format!` works like `println!`, but it gives back a new `String` and prints nothing. It only borrows `a` and `b`, so both are still usable on the last line.',
      ],
      words: [
        ['push_str', 'Adds a piece of text to the end of a `String`. It takes a `&str`.'],
        ['format!', 'Works like `println!`, but gives back the text as a `String` instead of printing it.'],
      ] },
    { id: 'w2', text: true,
      code: r`let mut s = String::new();      an empty String
s.push_str("ab");             s is "ab"
s.push('c');                  s is "abc"
let t = s + "!";              s is moved into t: t is "abc!"
let u = format!("{}{}", t, 1); t is only borrowed: u is "abc!1"
`,
      read: [
        'The `+` moves the left `String` into the result. After `let t = s + "!"` you cannot use `s` again.',
        '`format!` borrows `t`, so `t` is still usable after that line.',
        '`String::new()` makes an empty `String`. Use `push_str` for a piece of text and `push` for one char.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'tea time!!\none-two\none two\n' },
      code: W1.replace("s.push('!');", 's.push_str("!!");'),
      ask: 'What does the program print? Check what `push_str` adds to the end of `s`.',
      options: ['`tea time!!`, then `one-two`, then `one two`', '`tea time!`, then `one-two`, then `one two`', 'It does not compile: `push_str` needs a `char`, not text', '`tea time!!`, then `one-two`, then a panic'], answer: 0,
      say: '`push_str` adds the two `!` marks at the end, so the first line is `tea time!!`. The `format!` line and the last line print the same text as without `push_str`, because `format!` only borrows `a` and `b`.',
      twin: {
        id: 'q1t', expect: { stdout: '[Examples]\nExamples\n' },
        code: r`fn main() {
    let mut title = String::from("Ex");
    title.push_str("ample");
    title.push('s');
    let note = format!("[{}]", title);
    println!("{}", note);
    println!("{}", title);
}
`,
        ask: 'What does the program print? Think about whether `format!` takes `title` away or only reads it.',
        options: ['`[Ex]`, then `Examples`', '`Examples`, then `[Examples]`', '`[Examples]`, then `Examples`', 'It does not compile: `format!` moves `title`'], answer: 2,
        say: '`title` becomes `Examples`. `format!` builds `[Examples]` and only borrows `title`, so `title` is still there for the last line.' } },
    { id: 'q2', text: true,
      code: r`fn main() {
    let a = String::from("Good ");
    let b = String::from("day");
    let c = a + b;
    println!("{}", c);
}
`,
      ask: 'What happens when this program is built?',
      options: ['It prints `Good day`', 'It does not compile: the right side of `+` must be `&str`, not a `String`', 'It compiles, and `a` can still be used on the next line', 'It does not compile: `a` must be `mut` before you can add to it'], answer: 1,
      say: 'The right side of `+` must be a `&str`. `b` is a whole `String`, so the build stops with E0308. The fix is `a + &b`, which you will do in the bug card below.' },
  ],
  rules: [
    '`String::from("x")` makes a `String`, and `String::new()` makes an empty one.',
    '`push_str` adds a piece of text at the end, and `push` adds one char. The `String` must be `mut`.',
    '`s + &t` moves `s` into the result and adds the borrowed `t` at its end. `s` cannot be used afterward.',
    '`format!` gives back a new `String` and only borrows its parts, so nothing is moved.',
    '`a + b` with two `String` values does not compile: the right side must be a `&str`.',
  ],
  codes: [
    '`E0308` = a value has the wrong type. Here `+` wants a `&str` on the right, and it got a whole `String`.',
  ],
  bug: {
    id: 'b1', title: 'The right side of + must be text', expect: 'E0308',
    brief: 'The program should print `Good day`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let a = String::from("Good ");
    let b = String::from("day");
    let c = a + b;
    println!("{}", c);
}
`,
    options: [
      { label: 'Write `a.clone() + b`', patch: [['a + b;', 'a.clone() + b;']],
        why: 'Copying `a` does not help, because the right side `b` is still a whole `String`, and `+` needs a `&str` there.' },
      { label: 'Write `a + b.clone()`', patch: [['a + b;', 'a + b.clone();']],
        why: 'Cloning `b` still gives a `String`, not a `&str`, so the right side is still the wrong type.' },
      { label: 'Borrow the right side: `a + &b`', patch: [['a + b;', 'a + &b;']], expect: { stdout: 'Good day\n' }, correct: true,
        why: '`+` wants a [[borrowed piece of text]] on the right, and `&b` lends `b` without moving it.' },
      { label: 'Change `let c` to `let mut c`', patch: [['let c', 'let mut c']],
        why: '`mut` lets `c` change later, but it does not change the type that `+` needs on the right.' },
    ],
  },
  sum: {
    ask: 'In your own words: how do you add text to a `String`, and what happens to the left side of `+`?',
    ref: 'Pick `push_str` to add a piece of text and `push` to add one char. `s + &t` moves `s` into the result and adds the borrowed `t`, so `s` cannot be used afterward. `format!` builds a new `String` and only borrows its parts.',
    points: ['push_str adds text and push adds one char', '`+` moves the left String and needs a &str on the right', 'format! borrows its parts and gives back a new String'],
  },
};
