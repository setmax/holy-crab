// p7 (4.2 &mut): a &mut reference lets a function change the value. One &mut at a time, and the place must be mut. Wrong belief: "&mut is just a mutable &". E0499. (E0596 is not named in prose: the map flags it as a ch5 word.)
const r = String.raw;
const W1 = r`fn add_ten(n: &mut i32) {
    *n = *n + 10;
}

fn main() {
    let mut x = 5;
    add_ten(&mut x);
    println!("{}", x);
}
`;
module.exports = {
  id: 'p7', brown: '4.2', title: 'Mutable references: changing what you borrow',
  focus: 'A `&` reference only reads. A [[mutable reference]], written `&mut`, lets a function change the value it points to. The [[borrow checker]] checks these rules at compile time.',
  hook: {
    id: 'h1', expect: { stdout: '5 15\n' },
    code: r`fn add_ten(mut n: i32) -> i32 {
    n = n + 10;
    n
}

fn main() {
    let x = 5;
    let y = add_ten(x);
    println!("{} {}", x, y);
}
`,
    ask: 'The function gets `n` and changes it. Does `x` in `main` change too? What does the program print?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '15\n' },
      code: W1,
      read: [
        'The type `&mut i32` is a [[mutable reference]]. `*n` follows it to the number in `main`, just like `*b` followed a box in p2, and the write changes `x`.',
        'To lend `x` this way, write `&mut x`. The place `x` must be declared with `mut`, or the lend is refused.',
        'The [[borrow checker]] checks each lend while the code is compiled, so a broken lend never runs.',
      ],
      words: [
        ['mutable reference', 'A reference that may change the value it points to. It is written `&mut`, and the place must be declared `mut`.'],
        ['borrow checker', 'The part of the compiler that checks every borrow when the code is compiled. It stops a bad borrow before the program runs.'],
      ] },
    { id: 'w2', text: true,
      code: `line                    x (value, R W O)   r (a mutable reference)
let mut x = 5;          5, R W O           -
let r = &mut x;         5, - - O           R W     x is lent out: no read, no write
*r = *r + 10;           15, - - O          R W     the number in x is now 15
println!("{}", x);      15, R W O          (not used again)   the loan ends here
`,
      read: [
        'Read it top to bottom. While `r` is alive, `x` has only the O permission: it keeps its value, but `main` cannot read or write it.',
        'The [[lifetime]] of `r` is the time it is used. It ends after the last line that uses `r`, not at the closing brace, so `x` gets R and W back on the line after that.',
        'Only the reference `r` can read and write the number while it is alive. That is why one `&mut` at a time is safe.',
      ],
      words: [
        ['lifetime', 'How long a reference is used. Rust checks it for you; you do not have to write it yet.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '10\n' },
      code: W1.replace('*n = *n + 10;', '*n = *n * 2;'),
      ask: 'This is the worked example with one change: `add_ten` now doubles the number instead of adding 10. What does the program print?',
      options: ['`5`, because the number is never changed', '`10`', '`15`, because the function still adds 10', 'It does not compile: `add_ten` cannot change a number that `main` owns'], answer: 1,
      say: 'The `&mut` still reaches the number in `x`. Doubling 5 gives 10. The function changes `x` in `main`, just as before.',
      twin: {
        id: 'q1t', expect: { stdout: '12\n' },
        code: r`fn double_it(v: &mut i32) {
    *v = *v * 2;
}

fn main() {
    let mut a = 3;
    double_it(&mut a);
    double_it(&mut a);
    println!("{}", a);
}
`,
        ask: 'Different program, same idea. `double_it` gets a mutable reference to `a` on each call. What does the program print?',
        options: ['`6`, because the function runs only once', '`3`, because `a` is never changed', '`12`, because each call doubles the number', 'It does not compile: `a` is lent twice'], answer: 2,
        say: 'Each call gets a new mutable reference to `a` and doubles the number. 3 becomes 6, then 12. Lending `a` twice in a row is fine, because the first lend has ended.' } },
    { id: 'q2', expect: 'E0499',
      code: r`fn main() {
    let mut x = 1;
    let a = &mut x;
    let b = &mut x;
    *a = *a + 1;
    *b = *b + 1;
    println!("{}", x);
}
`,
      ask: 'Does this program compile? Look at when `a` and `b` are alive.',
      options: ['It prints `3`', 'It prints `2`', 'It does not compile: `x` is not declared `mut`', 'It does not compile: `b` is made while `a` is still used later'], answer: 3,
      say: '`a` is still used on the line after `b` is made, so two `&mut` to `x` are alive at once. Rust allows only one at a time. The error is E0499.' },
    { id: 'q3', text: true,
      code: r`let mut x = 1;
let r = &mut x;
*r = 2;
println!("{}", x);
`,
      ask: 'When can `main` use `x` again after `let r = &mut x;`?',
      options: ['Never, once `r` exists', 'Right after `let r = &mut x;`, on the next line', 'On the line after `*r = 2;`, because `r` is not used after that', 'Only at the closing brace of `main`'], answer: 2,
      say: 'The lend lasts until the last use of `r`. On the next line `r` is not used any more, so `x` has its R and W permissions back.' },
  ],
  rules: [
    'A `&mut` reference lets a function change the value it points to.',
    'The place that is lent with `&mut` must be declared with `mut`.',
    'At most one `&mut` to a value may be alive at a time, and no `&` while it is alive.',
    'The lend ends at the last line that uses the reference; then the owner can read and write again.',
    'The borrow checker checks these rules when the code is compiled.',
  ],
  codes: [
    '`E0499` = two `&mut` to the same value are alive at the same time, and Rust allows only one.',
    '`E0596` = you made a `&mut` to a variable that was not declared `mut`.',
  ],
  bug: {
    id: 'b1', title: 'A place that is not mut', expect: 'E0596',
    brief: 'The program should print 15. The compiler stops the build. Read the error first, then pick the fix.',
    code: W1.replace('let mut x = 5;', 'let x = 5;'),
    options: [
      { label: 'Change `&mut x` to `&x`', patch: [['add_ten(&mut x);', 'add_ten(&x);']],
        why: '`&x` only reads, but `add_ten` has to write, so the write is still not allowed.' },
      { label: 'Remove the `*` from `*n = *n + 10;`', patch: [['*n = *n + 10;', 'n = *n + 10;']],
        why: 'Without the star, `n` is the reference itself, not the number, so the write does not change the number in `x`.' },
      { label: 'Declare `x` with `mut`: `let mut x = 5;`', patch: [['let x = 5;', 'let mut x = 5;']], expect: { stdout: '15\n' }, correct: true,
        why: 'A [[mutable reference]] may only be made to a place that is declared `mut`. Now `x` is allowed to change.' },
      { label: 'Call `add_ten` a second time', patch: [['    add_ten(&mut x);\n', '    add_ten(&mut x);\n    add_ten(&mut x);\n']],
        why: 'The second call asks for the same write on a place that is not `mut`, so the error stays.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does a `&mut` reference let a function do, and when can the owner use the value again?',
    ref: 'A `&mut` reference lets a function change the value it points to. The place must be declared `mut`. While a `&mut` is alive, the owner cannot read or write the value, and only one `&mut` may be alive at a time. The lend ends at the last line that uses the reference, and then the owner can use the value again.',
    points: ['a &mut lets the function change the value', 'the place must be declared mut', 'the owner gets its permissions back after the last use of the reference'],
  },
};
