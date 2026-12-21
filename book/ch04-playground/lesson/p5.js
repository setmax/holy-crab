// p5 (4.2 references, light-medium): `&` lends a value to a function; `*` follows it; format! builds text. Wrong belief: "passing &s hands s over". E0382 (by value), E0308 (&i32 used as i32).
const r = String.raw;
const W1 = r`fn shout(word: &String) -> String {
    format!("{}!!", word)
}

fn main() {
    let w = String::from("hey");
    let s = shout(&w);
    let x = 5;
    let r = &x;
    println!("{} {} {}", s, w, *r + 1);
}
`;
module.exports = {
  id: 'p5', brown: '4.2', title: 'References: lend a value without giving it away',
  focus: 'A `&` in front of a name lends the value to a function. The function looks at it, and the owner keeps it.',
  hook: {
    id: 'h1', expect: { stdout: 'hey!! hey\n' },
    code: r`fn shout(word: String) -> String {
    let mut loud = word;
    loud.push_str("!!");
    loud
}

fn main() {
    let w = String::from("hey");
    let s = shout(w.clone());
    println!("{} {}", s, w);
}
`,
    ask: 'What does the program print? `w.clone()` gives `shout` its own copy of the text, so `w` still exists afterwards. What does that copy cost, and could `shout` look at the text without taking it or copying it? {{early:string-api}}',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'hey!! hey 6\n' },
      code: W1,
      read: [
        'The `&` in `&w` makes a [[reference]]: a value that points to `w` without taking it. Making one is called [[borrow]]ing. `shout` borrows `w`, and `main` still owns it.',
        '`format!("{}!!", word)` builds a new `String` the way `println!` builds its text, but it returns the text instead of printing it. [[format!]] is a macro, so the `!` is part of its name.',
        '`*r` follows the reference `r` to the number 5, so `*r + 1` is 6. The star is needed, because `r` itself is not a number.',
      ],
      words: [
        ['reference', 'A value that points to another value without taking it. Written with `&` in front of a name.'],
        ['borrow', 'To use a value through a reference. The owner keeps the value; the borrower only looks at it.'],
        ['format!', 'A macro that builds a `String` from pieces, like `println!`, but returns the text instead of printing it.'],
      ] },
    { id: 'w2', text: true,
      code: `line                         main frame: w                  shout frame: word          heap
let w = String::from("hey");  w -> pointer, length 3          -                          [h e y]
let s = shout(&w);            w -> pointer, length 3          word -> w (a reference)    [h e y]   no copy made
format!("{}!!", word)         w -> pointer, length 3          word -> w                  [h e y]   [h e y ! !] is made
shout returns                 w -> pointer, length 3; s too   frame removed              [h e y]   [h e y ! !] kept by s
`,
      read: [
        'Read the table from top to bottom. The line `let s = shout(&w);` puts no copy on the heap: the frame of `shout` only holds a [[reference]] to `w`.',
        'When `shout` returns, its frame is removed, but `w` is still in `main`. Only the new text that `s` holds is kept.',
        'The `&` is a [[borrow]], not a move, so the line after the call can still use `w`.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'hey? hey 6\n' },
      code: W1.replace('format!("{}!!", word)', 'format!("{}?", word)'),
      ask: 'What does the program print? Check what `shout` returns, and whether `w` can still be printed after `shout(&w)`.',
      options: ['`hey!! hey 6`', '`hey? hey`', '`hey? hey 6`', 'It does not compile: `w` was borrowed, so it cannot be printed after the call'], answer: 2,
      say: 'Only the text inside `format!` changed. `&w` lends `w` to `shout` without taking it, so `w` still prints, and `*r + 1` is still 6.',
      twin: {
        id: 'q1t', expect: { stdout: '[pen] pen\n' },
        code: r`fn label(item: &String) -> String {
    format!("[{}]", item)
}

fn main() {
    let a = String::from("pen");
    let t = label(&a);
    println!("{} {}", t, a);
}
`,
        ask: 'What does it print? Look at what `label` returns, and what `a` still holds after the call.',
        options: ['`pen [pen]`, because `format!` puts the text second', '`[pen] pen`', '`[pen]` only, because `label` took `a` away', 'It does not compile: `label` cannot read `a` after the call'], answer: 1,
        say: 'Passing `&a` lends the text to `label`. `a` is still owned by `main`, so the last `println!` can use it.' } },
    { id: 'q2', expect: 'E0308',
      code: r`fn main() {
    let x = 5;
    let r = &x;
    let y: i32 = r;
    println!("{}", y + 1);
}
`,
      ask: 'Does this program compile? `r` is a reference to the number `x`.',
      options: ['It prints `6`, because `r` gives the number', 'It prints `5`, then `6`', 'It does not compile: `x` cannot be borrowed while `r` is alive', 'It does not compile: `r` is a reference, and `y` needs a plain `i32`'], answer: 3,
      say: 'A reference is not the number. `r` is a `&i32`, so `let y: i32 = r;` does not fit (E0308). `*r` follows the reference to the number.' },
    { id: 'q3', text: true,
      code: r`let s = String::from("hey");
let r = &s;
`,
      ask: 'What does `&s` cost, compared with `s.clone()`?',
      options: ['Nothing on the heap: the reference only points to `s`, and `s` keeps the text', 'A full copy of the text, the same cost as `clone`', 'It moves the text into the call, like passing `s` by value', 'A number that counts the letters, because a reference holds a length'], answer: 0,
      say: '`clone` copies the heap data. A reference does not copy anything: it points to the same text, and the owner stays `s`.' },
  ],
  rules: [
    'A `&` in front of a name makes a reference: it points to the value and does not take it.',
    'Making a reference is called borrowing. The owner keeps the value.',
    '`*r` follows a reference to the value it points to.',
    '`format!` builds a `String` the way `println!` builds text, but returns it instead of printing.',
    'A parameter of type `String` takes the value, so passing `s` moves it (E0382 if `s` is used again).',
  ],
  codes: [
    '`E0382` = a value is used after it was moved, for example into a function that takes a `String`.',
    '`E0308` = a value has a different type than the place expects, for example a `&i32` where an `i32` is needed.',
  ],
  bug: {
    id: 'b1', title: 'Passing the text by value', expect: 'E0382',
    brief: 'The program should print `hey!! hey`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn shout(word: String) -> String {
    format!("{}!!", word)
}

fn main() {
    let w = String::from("hey");
    let s = shout(w);
    println!("{} {}", s, w);
}
`,
    options: [
      { label: 'Add `mut` before `w` in `let w`', patch: [['let w = String', 'let mut w = String']],
        why: '`mut` lets a variable change. It does not stop `shout(w)` from handing `w` over, so the last line still fails.' },
      { label: 'Write `&w` in the call, but keep `word: String`', patch: [['shout(w);', 'shout(&w);']],
        why: 'The function still asks for an owned `String`, so a reference does not fit that place.' },
      { label: 'Write `&` in the parameter and in the call', patch: [['fn shout(word: String)', 'fn shout(word: &String)'], ['shout(w);', 'shout(&w);']], expect: { stdout: 'hey!! hey\n' }, correct: true,
        why: 'With `&`, `shout` only [[borrows]] `w`, so `main` keeps it and can still print it.' },
      { label: 'Change the return type of `shout` to `usize`', patch: [['fn shout(word: String) -> String', 'fn shout(word: String) -> usize']],
        why: 'The return type is not what takes `w`. The call still hands `w` over, so the last line still fails.' },
    ],
  },
  sum: {
    ask: 'In your own words: a function `shout` takes a `&String` and returns the text with `!!` added. `w` is a `String` holding "hey". After `shout(&w)`, what does the `&` do, and who still owns the text in `w`?',
    ref: 'A `&` makes a reference: a value that points to a variable without taking it. The function borrows the text, and the caller still owns it, so the caller can use it after the call. A `*` follows a reference to the value it points to.',
    points: ['a `&` makes a reference that does not take the value', 'the caller still owns the text after the call', 'a `*` follows a reference to the value'],
  },
};
