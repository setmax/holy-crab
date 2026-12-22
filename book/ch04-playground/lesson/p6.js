// p6 (4.2 permissions): each name has R (read), W (write), O (own) at each line. Two names for one value (alias): while a reference is used later, the owner gives up W and O. Wrong belief: "two readers and a writer are fine if they never run at the same moment". E0502, E0505.
const r = String.raw;
const W1 = r`fn main() {
    let mut v = Vec::new();
    v.push(10);
    let r = &v;
    println!("{}", r[0]);
    v.push(20);
    println!("{}", v[1]);
}
`;
module.exports = {
  id: 'p6', brown: '4.2', title: 'Permissions: who may read, write, or own',
  focus: 'Each name has permissions at each line. While a reference is still used later, the owner can be read but not written or moved, so two names for one value must take turns.',
  hook: {
    id: 'h1', expect: { stdout: '1\n2\n' },
    code: r`fn main() {
    let mut n = 1;
    let r = &n;
    println!("{}", r);
    n = 2;
    println!("{}", n);
}
`,
    ask: 'What does the program print? `r` is not used after the first `println!`. Is `n` allowed to change after that line?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '10\n20\n' },
      code: W1,
      read: [
        'Each name has [[permission]]s at each line. R is read, W is write, and O is own. `v` is declared `mut`, so it starts with R, W and O: it may be read, written and moved away.',
        'After `let r = &v;`, `r` and `v` are two names for the same numbers. While `r` is still used later, `v` is R only: it cannot be written, and it cannot be moved away.',
        'After the last use of `r`, its permissions are gone and `v` gets W and O back. Permissions come back at the last use, so `v.push(20)` is allowed.',
      ],
      words: [
        ['permission', 'What a name may do at one line: R (read), W (write), O (own: it may be moved away or dropped). The letters are shown in the trace below.'],
      ] },
    { id: 'w2', text: true,
      code: `line                        v (main frame)               r           permissions            heap
let mut v = Vec::new();     v -> pointer, length 0       -           v: R W O               (nothing yet)
v.push(10);                 v -> pointer, length 1       -           v: R W O               [10]
let r = &v;                 v -> pointer, length 1       r -> v      v: R     r: R          [10]
println!("{}", r[0]);       v -> pointer, length 1       r -> v      v: R     r: R          [10]   last use of r
v.push(20);                 v -> pointer, length 2       -           v: R W O               [10 20]
println!("{}", v[1]);       v -> pointer, length 2       -           v: R W O               [10 20]
`,
      read: [
        'Each row shows the state after its line. R is read, W is write, O is own. The permissions column is the new part.',
        'From the `let r = &v;` row to the last use of `r`, `v` is R only: it cannot be written or moved while `r` is still used later.',
        'On the `v.push(20);` row `r` is no longer used, so `v` has R W O again, and the write is allowed.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0502',
      code: r`fn main() {
    let mut v = Vec::new();
    v.push(10);
    let r = &v;
    println!("{}", r[0]);
    v.push(20);
    println!("{}", r[0]);
}
`,
      ask: 'Does this program compile? `r` is used after `v.push(20)`.',
      options: ['It prints `10`, because `r` still points to `v`', 'It prints `20`, because the push comes first', 'It does not compile: `v` cannot be written while `r` is still used later', 'It does not compile: `v` was moved into `r`'], answer: 2,
      say: 'The push writes to `v` while `r` is still used later, so `v` has no W at that line. rustc stops with E0502. Move the push after the last use of `r`, and the same lines compile.',
      twin: {
        id: 'q1t', expect: 'E0505',
        code: r`fn main() {
    let s = String::from("hi");
    let r = &s;
    let t = s;
    println!("{} {}", r, t);
}
`,
        ask: 'Does this program compile? If it does, what does it print? Check whether `r` is used after `let t = s;`.',
        options: ['It prints `hi hi`, because `t` gets a copy of the text', 'It prints `hi hi`, because `r` moves with `s`', 'It prints `hi`, because `t` is empty', 'It does not compile: `s` cannot move into `t` while `r` still uses it'], answer: 3,
        say: 'A move needs O, and `s` has no O while a reference to it is still used later. `r` still uses `s` on the last line, so rustc stops with E0505: cannot move out of `s` because it is borrowed.' } },
    { id: 'q2', expect: { stdout: '4\n8\n' },
      code: r`fn main() {
    let mut n = 3;
    let r = &n;
    println!("{}", *r + 1);
    n = n + 5;
    println!("{}", n);
}
`,
      ask: 'What does the program print? Look at the line where `r` is used for the last time.',
      options: ['`4` and then `3`', '`4` and then `8`', 'It does not compile: `n` changes while `r` exists', 'It does not compile: `r` is a reference, so `n + 5` is not allowed'], answer: 1,
      say: '`r` is last used on the first `println!`. After that line its permissions are gone, so `n` may change, and the second line prints 8.' },
    { id: 'q3', text: true,
      code: r`let mut v = Vec::new();
v.push(10);
let r = &v;
`,
      ask: 'After `let r = &v;`, while `r` is still used later, what permissions does `v` have?',
      options: ['R only: it can be read, but not written or moved', 'R W O: nothing changes for `v`, only `r` is added', 'W only: `v` can be written, but nobody can read it', 'No permission at all: `v` hands its value and its ownership to `r`'], answer: 0,
      say: 'A reference keeps the owner in place, so `v` still owns its numbers. But until the last use of the reference it may only be read: it gives up W (no write) and O (no move).' },
  ],
  rules: [
    'Each name has permissions at each line: R (read), W (write) and O (own).',
    'While a reference is still used later, its owner can be read but not written or moved.',
    'Permissions come back at the last use of the reference.',
    'Two names for one value are fine while no write or move happens during the other name\'s later use.',
    'A write or a move of the owner while a reference is still used later is an error: E0502 for a write, E0505 for a move.',
  ],
  codes: [
    '`E0502` = the owner is written (here by `push`) while a reference to it is still used later.',
    '`E0505` = a value is moved while a reference to it is still used later.',
  ],
  bug: {
    id: 'b1', title: 'A push while the first is still used', expect: 'E0502',
    brief: 'The program should print `1`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let mut v = Vec::new();
    v.push(1);
    let first = &v[0];
    v.push(2);
    println!("{}", first);
}
`,
    options: [
      { label: 'Write `let mut first = &v[0];`', patch: [['    let first = &v[0];', '    let mut first = &v[0];']],
        why: '`mut` on `first` lets the name change. It does not end the use of the reference, so the push still runs while `first` is used later.' },
      { label: 'Print `first` before the push', patch: [['    v.push(2);\n    println!("{}", first);', '    println!("{}", first);\n    v.push(2);']], expect: { stdout: '1\n' }, correct: true,
        why: 'The last use of [[first]] comes before the push, so `v` has its write permission again when the push runs.' },
      { label: 'Print `first` twice, both after the push', patch: [['    v.push(2);\n    println!("{}", first);', '    v.push(2);\n    println!("{}", first);\n    println!("{}", first);']],
        why: 'The reference is still used after the push, so the push still runs while it is in use.' },
      { label: 'Write `&first` in the `println!`', patch: [['println!("{}", first);\n}', 'println!("{}", &first);\n}']],
        why: '`&first` still uses `first` after the push, so the push still runs while the reference is in use.' },
    ],
  },
  sum: {
    ask: 'In your own words: `v` is a list of numbers, and `r` is a reference `&v` that points to it. Why is a `push` (adding an item at the end) to `v` an error while `r` is still used later? When do the permissions come back?',
    ref: 'A reference takes the write and own permissions away from its owner while the reference is still used later. A push writes to `v`, so it is an error (E0502) if the reference is used after it. The permissions come back at the last use of the reference, and then the write is allowed.',
    points: ['a reference takes away write from the owner while it is used later', 'the permissions come back at the last use', 'a write while a reference is still used later is an error'],
  },
};
