// p11 (4.3 safe + 4.5, light): two &mut into different tuple numbers work; two &mut into array elements a[0] and a[1] do not (E0499). Wrong belief: "if rustc rejects it, it is dangerous". Ownership vs garbage collector in a text card.
const r = String.raw;
const W1 = r`fn main() {
    let mut pair = (1, 2);
    let x = &mut pair.0;
    let y = &mut pair.1;
    *x += 10;
    *y += 20;
    println!("{} {}", pair.0, pair.1);
}
`;
module.exports = {
  id: 'p11', brown: '4.3', ladder: ['hard'], title: 'Two &mut: numbers work, array slots do not',
  focus: 'Two `&mut` at the same time are allowed when they point to two different numbers of one tuple. Rust checks the same thing for array slots, and it refuses them, even when the indexes differ.',
  hook: {
    id: 'h1', expect: { stdout: '11 2\n' },
    code: r`fn main() {
    let mut pair = (1, 2);
    let x = &mut pair.0;
    *x += 10;
    println!("{} {}", pair.0, pair.1);
}
`,
    ask: 'What does the program print? `x` is a `&mut` to the first number of `pair`. Does changing it change `pair.0`?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '11 22\n' },
      code: W1,
      read: [
        'Here two `&mut` are alive at the same time. That is allowed, because `pair.0` and `pair.1` are two separate places in the tuple.',
        'The borrow checker looks at each number by its own place. It sees that `x` and `y` never touch the same number, so both are accepted.',
        'Each `*x += 10` and `*y += 20` edits one number, so the program prints 11 and 22.',
      ],
      words: [] },
    { id: 'w2', text: true,
      code: `line                       pair (a tuple on the stack)                   permissions
let mut pair = (1, 2);     pair.0 = 1, pair.1 = 2                        pair: R W O
let x = &mut pair.0;      x -> pair.0 only                              pair.0: - - -   x: R W   pair.1: R W O
let y = &mut pair.1;      y -> pair.1 only (a different place, so it is fine)   pair.0: - - -   pair.1: - - -   x: R W   y: R W
*x += 10; *y += 20;       pair.0 = 11, pair.1 = 22                      pair.0: - - -   pair.1: - - -   x: R W (last use)   y: R W (last use)
println! line            pair.0 = 11, pair.1 = 22                      pair: R W O (x and y not used again)
`,
      read: [
        'Read the table from top to bottom. While `x` is used, `pair.0` has no permissions; while `y` is used, `pair.1` has none. `x` and `y` each point to one number, not to the whole tuple.',
        'Two numbers are two separate places, so two `&mut` can point at them at the same time.',
        'Once both lines that change the numbers are done, the program prints 11 and 22.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0499',
      code: r`fn main() {
    let mut a = [1, 2];
    let x = &mut a[0];
    let y = &mut a[1];
    *x += 10;
    *y += 20;
    println!("{} {}", a[0], a[1]);
}
`,
      ask: 'What happens? Look at whether `x` is still used after `y` is made.',
      options: ['`11 22`, because `a[0]` and `a[1]` are different places, as the numbers were', 'It prints `11 2`, because `y` cannot change `a[1]`', 'It does not compile: the second `&mut` borrows the whole array while `x` is still alive', 'It does not compile: an array cannot be changed through a `&mut`'], answer: 2,
      say: 'Rust does not compare the index numbers. `a[0]` and `a[1]` both go through the whole array, so `x` and `y` overlap and the build stops. Tuple numbers are separate places; array slots are not.',
      twin: {
        id: 'q1t', expect: 'E0499',
        code: r`fn main() {
    let mut v = vec![1, 2];
    let x = &mut v[0];
    let y = &mut v[1];
    *x += 10;
    *y += 20;
    println!("{} {}", v[0], v[1]);
}
`,
        ask: 'What happens? Look at which lines use `x` and `y`, and in what order.',
        options: ['It prints `11 22`, because a `Vec` is split into two halves', 'It does not compile: `x` and `y` both need `v` mutably at the same time', 'It prints `11 2`, because the second change is lost', 'It prints `11 22` only when `v` is made into an array'], answer: 1,
        say: 'Indexing a `Vec` goes through the whole `Vec` too. Two `&mut` into it at once overlap, so the build stops.' } },
    { id: 'q2', text: true,
      code: '// no code: a comparison of two ways to free memory',
      ask: 'A language with a garbage collector (such as Java or Go) frees unused memory while the program runs. What does Rust do instead?',
      options: ['The compiler checks at build time who owns each value, and frees it when its owner goes out of scope, with no collector running', 'A background collector frees unused memory while the program runs', 'Nothing is freed; the program keeps every value until it exits', 'A count is kept for each value, and it is freed when the count reaches zero'], answer: 0,
      say: 'Rust has no garbage collector. Ownership is checked when you build, so a value is freed at a known point, and the run time does not pause to look for unused memory.' },
  ],
  rules: [
    'Two `&mut` at the same time are fine when they point to two different numbers of a tuple.',
    'Two `&mut` into one array, at `a[0]` and `a[1]`, are refused, because both go through the whole array.',
    'Rust refuses some safe programs. A refusal means the check could not prove safety, not that the code is dangerous.',
    'To fix two `&mut`, finish using one before the other is made.',
    'Rust has no garbage collector: it checks ownership when you build the program.',
  ],
  codes: [
    '`E0499` = two `&mut` to the same thing are alive at the same time.',
  ],
  bug: {
    id: 'b1', title: 'Two &mut into one array at once', expect: 'E0499',
    brief: 'The program should print `11 22`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let mut a = [1, 2];
    let x = &mut a[0];
    let y = &mut a[1];
    *x += 10;
    *y += 20;
    println!("{} {}", a[0], a[1]);
}
`,
    options: [
      { label: 'Write `let y = &a[1];` (a plain `&`)', patch: [['let y = &mut a[1];', 'let y = &a[1];']],
        why: 'A `&` still overlaps the `&mut` of `a[0]` while `x` is used, and `*y += 20` cannot change through a plain `&`.' },
      { label: 'Remove `mut` from `let mut a`', patch: [['let mut a = [1, 2];', 'let a = [1, 2];']],
        why: 'Without `mut` the array cannot be changed through a `&mut`, so the program still does not build.' },
      { label: 'Write `a.0` and `a.1` instead of `a[0]` and `a[1]`', patch: [['&mut a[0]', '&mut a.0'], ['&mut a[1]', '&mut a.1']],
        why: 'Arrays have no parts called `.0` and `.1`. Those names belong to tuples.' },
      { label: 'Finish `x` before `y` is made: put `*x += 10;` above `let y`', patch: [['    let x = &mut a[0];\n    let y = &mut a[1];\n    *x += 10;\n', '    let x = &mut a[0];\n    *x += 10;\n    let y = &mut a[1];\n']], expect: { stdout: '11 22\n' }, correct: true,
        why: 'After the [[last use of x]], the first `&mut` is over, so `y` can be made safely.' },
    ],
  },
  sum: {
    ask: 'In your own words: `&mut` is a changeable reference. Why do `&mut pair.0` and `&mut pair.1` work together for the tuple `pair`, but `&mut a[0]` and `&mut a[1]` do not for the array `a`? Is a refusal the same as dangerous code?',
    ref: 'Tuple numbers are separate places, so the borrow checker sees that the two `&mut` never overlap. Array slots are all part of one array, so two `&mut` into it overlap as far as the check can tell. A refusal only means the check could not prove the program safe. It does not prove the program dangerous.',
    points: ['tuple numbers are separate places; array slots are one array', 'a refusal means not proven safe, not proven dangerous'],
  },
};
