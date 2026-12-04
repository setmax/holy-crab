// p8 (4.2 + 4.3 returned references): a function can return a reference only if Rust can tell which input it points into; no reference to a local. Wrong belief: "a function can always return a reference". E0106, E0515, E0597.
const r = String.raw;
const W1 = r`fn first_of(list: &Vec<String>) -> &String {
    &list[0]
}

fn main() {
    let mut names = Vec::new();
    names.push(String::from("ann"));
    names.push(String::from("bo"));
    let f = first_of(&names);
    println!("{}", f);
}
`;
module.exports = {
  id: 'p8', brown: '4.2', title: 'Returned references and the flow permission',
  focus: 'A function may give back a reference, but only into a value that it was given. The [[flow]] permission (F) decides where a reference may go. A reference must never outlive the value it points to.',
  hook: {
    id: 'h1', expect: { stdout: 'apple\n' },
    code: r`fn longer(a: String, b: String) -> String {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let x = String::from("apple");
    let y = String::from("kiwi");
    let best = longer(x, y);
    println!("{}", best);
}
`,
    ask: 'What does the program print? Then think: what if `longer` gave back a reference to the longer text, instead of the text itself? {{early:vec-api}}',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'ann\n' },
      code: W1,
      read: [
        '`first_of` takes one reference and gives back a reference. It has only one reference input, so Rust can tell that the result points into `list`.',
        '`&list[0]` makes a reference to the first `String`. The result `f` is used by `println!`, and the function call hands it back.',
        'The result `f` carries a [[flow]] from `names`. The lend that `&names` made is still alive while `f` is.',
      ],
      words: [
        ['flow', 'The F permission: a reference may leave the frame it was made in, as a return value or a value kept in an outer variable.'],
      ] },
    { id: 'w2', text: true,
      code: `line                              names (value, R W O)   f (a reference)   F
let mut names = Vec::new();       empty, R W O           -                -
names.push(String::from("ann"));  1 item, R W O          -                -
names.push(String::from("bo"));   2 items, R W O         -                -
let f = first_of(&names);         2 items, R O           f                f flows from names
println!("{}", f);                2 items, R O           f (last use)     -
(the end of main)                 2 items, R W O         (gone)           -
`,
      read: [
        'Read it top to bottom. While `f` is alive, `names` keeps R and O, but loses W: nobody may change it. When `f` is used for the last time, `names` gets W back.',
        'The F column tracks where the reference may go. `f` may carry the lend out of `first_of`, because the result points into `names`.',
        'A [[dangling]] reference points to a value that is already gone. Rust refuses to make one, and that is the reason for the next rules.',
      ],
      words: [
        ['dangling', 'A reference that points to a value that is already gone. Rust never lets one be used.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0106',
      code: W1.replace('fn first_of(list: &Vec<String>) -> &String {', 'fn first_of(list: &Vec<String>, other: &Vec<String>) -> &String {').replace('let f = first_of(&names);', 'let f = first_of(&names, &names);'),
      ask: 'This is the worked example with one change: `first_of` now takes a second reference, `other`, and `main` passes `names` twice. Does it compile?',
      options: ['It prints `ann`', 'It does not compile: `first_of` has two reference inputs, so Rust cannot tell which one the result points to', 'It does not compile: `names` is lent twice at the same time', 'It does not compile: `other` is never used'], answer: 1,
      say: 'With two reference inputs, Rust cannot tell which one the returned reference points into, so it stops the build. Two shared lends of `names` at once are fine; the problem is the return type.',
      twin: {
        id: 'q1t', expect: { stdout: '2\n' },
        code: r`fn total(a: &Vec<String>, b: &Vec<String>) -> usize {
    a.len() + b.len()
}

fn main() {
    let mut x = Vec::new();
    x.push(String::from("ab"));
    let mut y = Vec::new();
    y.push(String::from("c"));
    println!("{}", total(&x, &y));
}
`,
        ask: 'Different program, same idea. Two references go in, but this time the result is a number, not a reference. Does it compile, and what does it print? {{early:vec-api}}',
        options: ['1', '3', '2', 'It does not compile: a function cannot take two references'], answer: 2,
        say: 'A number holds no pointer, so there is nothing to tie to an input. The function builds, and the two lengths add up to 2.' } },
    { id: 'q2', expect: 'E0515',
      code: r`fn make(seed: &String) -> &String {
    let s = format!("{}!", seed);
    &s
}

fn main() {
    let seed = String::from("hi");
    let t = make(&seed);
    println!("{}", t);
}
`,
      ask: 'Does this program compile? The text is made inside `make`, and `make` gives back a reference to it.',
      options: ['It prints `hi!`', 'It does not compile: `s` is a `String`, and the result must be a `String` too', 'It does not compile: the `format!` makes a second value', 'It does not compile: `s` is gone when `make` returns, so `&s` would point to nothing'], answer: 3,
      say: 'The input `seed` is a reference, so the signature is fine. But `s` is a local value: it is gone when `make` returns, so the reference would be [[dangling]]. Rust stops it.' },
    { id: 'q3', text: true,
      code: r`fn main() {
    let r;
    {
        let s = String::from("hi");
        r = &s;
    }
    println!("{}", r);
}
`,
      ask: 'Why does this program not compile? (It is error E0597.)',
      options: ['It is fine: `r` keeps the text after the inner block ends', 'The `println!` cannot read a reference', 'The inner block is too short: `s` is dropped at its closing brace, so `r` would point to nothing', 'Rust does not allow `let r;` without a value'], answer: 2,
      say: 'When the inner block ends, `s` is dropped. `r` would still point to it, and the last line would read a value that is gone.' },
  ],
  rules: [
    'A function may return a reference only if Rust can tell which input the reference points into.',
    'A reference must never outlive the value it points to.',
    'A function cannot return a reference to a value it made itself: that value is gone when the function returns.',
    'The F permission lets a reference leave its frame; the owner gets its permissions back at the last use.',
    'When the result must stand on its own, return an owned `String` instead of a reference.',
  ],
  codes: [
    '`E0106` = the function returns a reference, but Rust cannot tell which input it points into.',
    '`E0515` = the function returns a reference to a value it made itself, and that value is gone when it returns.',
    '`E0597` = a value is dropped while a reference to it is still used later.',
  ],
  bug: {
    id: 'b1', title: 'Two inputs, one reference out', expect: 'E0106',
    brief: 'The program should print apple. The compiler stops the build. Read the error first, then pick the fix. {{early:vec-api}}',
    code: r`fn longer(a: &String, b: &String) -> &String {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let x = String::from("apple");
    let y = String::from("kiwi");
    println!("{}", longer(&x, &y));
}
`,
    options: [
      { label: 'Change `a.len() >= b.len()` to `a.len() > b.len()`', patch: [['a.len() >= b.len()', 'a.len() > b.len()']],
        why: 'The comparison is not the problem. The result still has to point into one of the two inputs, and Rust cannot tell which.' },
      { label: 'Take both texts by value: `a: String, b: String`', patch: [['a: &String, b: &String', 'a: String, b: String']],
        why: 'Without reference inputs the result has nothing to point into, so the `&String` return type still fails.' },
      { label: 'Return a `String` of its own: `-> String` and `.clone()` both branches', patch: [['-> &String {', '-> String {'], ['{ a } else { b }', '{ a.clone() } else { b.clone() }']], expect: { stdout: 'apple\n' }, correct: true,
        why: 'The function now gives back a [[String of its own]], so nothing in the result points into `x` or `y`.' },
      { label: 'Add `mut` to both parameters', patch: [['a: &String, b: &String', 'mut a: &String, mut b: &String']],
        why: 'Making the parameters `mut` does not change the return type, so the result still has no clear input to point into.' },
    ],
  },
  sum: {
    ask: 'In your own words: when may a function return a reference, and what is the fix when it cannot?',
    ref: 'A function may return a reference only if Rust can tell which input it points into. A reference must never outlive its value, so a function cannot return a reference to a value it made itself. When the result must stand on its own, return an owned String, for example by cloning the text.',
    points: ['a returned reference must point into one input', 'a reference to a local value is gone when the function returns', 'return an owned String instead'],
  },
};
