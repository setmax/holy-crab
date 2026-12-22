// p9 (4.3 copy): Copy types are copied on assignment; a String or Vec item cannot be taken out of a Vec by indexing (E0507). Wrong belief: "indexing a Vec takes the element out". E0507, E0502.
const r = String.raw;
const W1 = r`fn main() {
    let nums = vec![10, 20, 30];
    let n = nums[0];
    let names = vec![String::from("ann"), String::from("bo")];
    let first = &names[0];
    println!("{} {} {} {}", n, nums[0], first, names[1]);
}
`;
module.exports = {
  id: 'p9', brown: '4.3', title: 'Copy types and taking out of a Vec',
  focus: 'Certain values are [[Copy]] types: assigning them makes a copy, so the old variable stays usable. A `Vec` keeps every item it owns, so an item that is not Copy cannot be taken out of it by indexing.',
  hook: {
    id: 'h1', expect: { stdout: '20 20\n' },
    code: r`fn main() {
    let v = vec![10, 20, 30];
    let x = v[1];
    println!("{} {}", x, v[1]);
}
`,
    ask: 'What does the program print? Does `x` take the 20 out of `v`, or does `v` keep it?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '10 10 ann bo\n' },
      code: W1,
      read: [
        'Indexing with `[0]` gives the item. `n` gets its own copy of the 10, and `nums[0]` still holds it. Numbers are [[Copy]] types, so `nums` stays usable.',
        '`names[0]` is a `String`, and a `String` is not Copy: it owns its text on the heap. So `first` looks at the item with `&`, and the `Vec` keeps it.',
        'The list keeps every item it owns. Taking the `String` out of it by indexing alone is not allowed, and Rust stops the build.',
      ],
      words: [
        ['Copy', 'A type whose values are copied on assignment, so the old value stays usable. Integers, `bool`, and tuples of them are Copy.'],
      ] },
    { id: 'w2', text: true,
      code: `line                          stack (frame of main)                        heap                  permissions
let nums = vec![10, 20, 30];  nums -> pointer, length 3                    [10 20 30]            nums: R O
let n = nums[0];              n = 10 (a copy); nums unchanged              [10 20 30] unchanged  nums: R O   n: R O
let names = vec![ann, bo];    names -> pointer, length 2                   [ann, bo]             nums: R O   n: R O   names: R O
let first = &names[0];        first -> the item "ann"; nothing is taken    unchanged             names: R   first: R
println! line                 all four variables still usable              unchanged             names: R   first: R (last use)
`,
      read: [
        'Read the table from top to bottom. The permissions column shows R (read), W (write) and O (own) for each name, at each line.',
        'No item is taken out of `nums` or `names`. `n` is a copy. `first` points into `names`, so `names` keeps R but loses O while `first` is still used: it cannot be moved. No name has W, because none is declared `mut`.',
        'Only a copy or a pointer goes into a variable. The list keeps its items, which is why `names[0]` alone cannot be used.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0507',
      code: W1.replace('let first = &names[0];', 'let first = names[0];'),
      ask: 'What happens? Look at the type of the items in `names`, and at the line `let first = names[0];`.',
      options: ['`10 10 ann bo`, because `names[0]` is a copy, just like `nums[0]`', 'It does not compile: a `String` cannot be taken out of a `Vec` by indexing', 'It prints `10 10 ann bo` only after `names` is made `mut`', 'It prints `10 10 ` and then stops with an error while the program runs'], answer: 1,
      say: 'A number is copied, but a `String` is not. Taking it out would leave the `Vec` without an item it owns, so the build stops. Adding `mut` does not change that.',
      twin: {
        id: 'q1t', expect: { stdout: '3 2\n' },
        code: r`fn main() {
    let pts = vec![(1, 2), (3, 4)];
    let p = pts[1];
    println!("{} {}", p.0, pts[0].1);
}
`,
        ask: 'What does the program print? Check the type of each item in `pts`, and what `p` gets from `pts[1]`.',
        options: ['`3 4`, because `p` is the whole second item', 'It does not compile: a tuple cannot be taken out of a `Vec`', '`1 2`, because `pts[1]` is still the first item', '`3 2`, because the tuple is copied and `pts[0].1` is 2'], answer: 3,
        say: 'A tuple of two numbers is Copy, like one number. `p` gets its own copy, and `pts[0].1` is still 2.' } },
    { id: 'q2', expect: 'E0502',
      code: r`fn main() {
    let mut v = vec![1, 2, 3];
    let first = &v[0];
    v.push(4);
    println!("{}", first);
}
`,
      ask: 'Does this compile? `first` looks at slot 0 of `v`, and it is still used after the `push`.',
      options: ['It does not compile: `v` cannot change while `first` still looks at it', '`1`, because `first` is a copy of the number', 'It prints `4`, because `push` changes slot 0 only at the end', 'It compiles, but `first` may show a different number after the push'], answer: 0,
      say: 'The `push` may move the items of `v` to a new place, so `first` would point at nothing useful. Rust refuses the program while `first` is still needed.' },
    { id: 'q3', text: true,
      code: r`let v = vec![String::from("a")];
let s = v[0];
`,
      ask: 'Why does `let x = v[0];` work for a `Vec<i32>`, but `let s = v[0];` fails for a `Vec<String>`?',
      options: ['Indexing always copies, so the `String` is copied too', 'The `String` is bigger, so the `Vec` refuses to lend it', 'An `i32` is Copy, so `v` keeps its value. A `String` is not Copy, so `v` would lose an item it owns', 'Indexing a `Vec` is always safe, because the compiler moves the item into a new variable and puts it back'], answer: 2,
      say: 'Indexing does not take the element out by itself. Rust copies a Copy type. A `String` is not Copy, so taking it out is refused.' },
  ],
  rules: [
    'A type that is Copy is copied on assignment, so the old variable stays usable.',
    'Integers, `bool`, and tuples of them are Copy. `String` and `Vec` are not.',
    'Indexing with `[i]` does not take the item out of a `Vec`.',
    'To look at a `String` inside a `Vec` without taking it, write `&` in front of the index.',
    'Taking a non-Copy item out of a `Vec` by indexing stops the build.',
  ],
  codes: [
    '`E0507` = you tried to take a value out of a `Vec` by indexing, but the item is not Copy, so the `Vec` cannot give it away.',
    '`E0502` = you changed a `Vec` while a `&` that looks into it is still used later.',
  ],
  bug: {
    id: 'b1', title: 'Taking a String out of a Vec', expect: 'E0507',
    brief: 'The program should print `ann bo`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let names = vec![String::from("ann"), String::from("bo")];
    let first = names[0];
    println!("{} {}", first, names[1]);
}
`,
    options: [
      { label: 'Write `let mut first = names[0];`', patch: [['let first = names[0];', 'let mut first = names[0];']],
        why: '`mut` lets `first` change later. It does not let `first` take the `String` out of the `Vec`.' },
      { label: 'Write `let first = names;`', patch: [['let first = names[0];', 'let first = names;']],
        why: 'This moves the whole list into `first`, so `names[1]` cannot be used afterwards.' },
      { label: 'Write `let first = &names[0];`', patch: [['let first = names[0];', 'let first = &names[0];']], expect: { stdout: 'ann bo\n' }, correct: true,
        why: 'The `&` [[only looks at the item]], so the `Vec` keeps its `String` and `first` shows it.' },
      { label: 'Write `let first: i32 = names[0];`', patch: [['let first = names[0];', 'let first: i32 = names[0];']],
        why: 'A `String` is not an `i32`, so changing the type cannot make the item fit.' },
    ],
  },
  sum: {
    ask: 'In your own words: `nums` is a list of numbers, and `names` is a list of `String`s (both are `Vec`s). Why can `nums[0]` be used twice, but `names[0]` cannot be taken out of `names`?',
    ref: 'An `i32` is Copy, so indexing gives a copy and the `Vec` keeps its number. A `String` is not Copy, and the `Vec` owns it, so indexing cannot take it out. A `&` in front of `names[0]` looks at the item instead.',
    points: ['i32 is Copy, so indexing copies it', 'a String is not Copy, so it cannot be taken out of the Vec', 'write & to look at it instead'],
  },
};
