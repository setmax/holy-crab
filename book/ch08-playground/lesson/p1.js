// p1 (8.1): create, push, read a Vec. v[i] panics, v.get(i) gives an Option. E0308 (get as a plain number).
const r = String.raw;
const W1 = r`fn main() {
    let mut v = vec![10, 20, 30];
    v.push(40);
    println!("{:?}", v);
    println!("second: {}", v[1]);
    println!("length: {}", v.len());
    match v.get(2) {
        Some(n) => println!("third: {}", n),
        None => println!("no third"),
    }
    match v.get(10) {
        Some(n) => println!("tenth: {}", n),
        None => println!("no tenth"),
    }
}
`;
module.exports = {
  id: 'p1', brown: '8.1', title: 'Vec: a list that can grow',
  focus: 'An array has a fixed size. A [[vector]] (`Vec`) holds many values of one type and can grow while the program runs. This part shows how to make one, grow it and read from it.',
  hook: {
    id: 'h1', expect: { stdout: '60\n' },
    code: r`fn main() {
    let scores = [10, 20, 30];
    let mut total = 0;
    for i in 0..3 {
        total += scores[i];
    }
    println!("{}", total);
}
`,
    ask: 'The array holds exactly three numbers, and the loop runs three times. What does the program print? Now a fourth score arrives while the program runs. Can an array take it? What would you need instead?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '[10, 20, 30, 40]\nsecond: 20\nlength: 4\nthird: 30\nno tenth\n' },
      code: W1,
      read: [
        '`vec![10, 20, 30]` makes a `Vec` with three numbers. `v.push(40)` adds one at the end, so the list grows to four. The `Vec` must be `mut` to grow.',
        'Two ways to read. `v[1]` gives the item at [[index]] 1, and the first item is index 0, so this is 20. `v.len()` gives how many items there are.',
        '`v.get(2)` does not give the number. It gives an `Option` (chapter 6): `Some(30)` when the place exists, `None` when it does not. So `v.get(10)` is `None`, and the `match` reaches its `None` arm.',
      ],
      words: [
        ['vector', 'A list of values of one type that can grow and shrink while the program runs. Its type is `Vec`.'],
        ['index', 'The place number of an item in a vector. The first item is index 0.'],
      ] },
    { id: 'w2', text: true,
      code: r`let v = vec![10, 20, 30];

v[1]        the item at place 1            20
v[10]       place 10 does not exist        the program PANICS
v.get(1)    maybe an item                  Some(20)
v.get(10)   maybe an item                  None
v.len()     how many items                 3

places are numbered 0, 1, 2: the last place is len - 1
`,
      read: [
        '`v[i]` is short but it trusts you. If `i` is past the end, the program stops with a panic at run time, and the compiler cannot warn you.',
        '`v.get(i)` never panics. It gives you an `Option` and you decide what to do for `None`.',
        'Use `v[i]` when a missing place would be a bug in your program. Use `v.get(i)` when the place may really not exist.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { panic: 'index out of bounds' },
      code: W1.replace('v[1]', 'v[100]'),
      ask: 'What does the program print? Count the items in `v` after the `push`, then think about the place `v[100]`.',
      options: ['It prints `[10, 20, 30, 40]`, then panics with an "index out of bounds" message', 'It prints `[10, 20, 30, 40]` and then `second: 0`', 'It does not compile: the compiler sees that 100 is too big', 'It prints `[10, 20, 30, 40]` and then `second: 40`, the last item'], answer: 0,
      say: 'The first line prints. Then `v[100]` asks for a place that does not exist, and the program stops with a panic (exit status 101). The compiler does not look at the length of a `Vec`, so it cannot catch this before the program runs.',
      twin: {
        id: 'q1t', expect: { panic: 'index out of bounds: the len is 3 but the index is 3' },
        code: r`fn main() {
    let prices = vec![5, 8, 13];
    let mut sum = 0;
    for i in 0..4 {
        sum += prices[i];
        println!("sum so far: {}", sum);
    }
}
`,
        ask: 'What happens when this program runs? Count the items in `prices`, then count the turns of the loop.',
        options: ['It prints `sum so far: 5`, `13` and `26`, then panics on the fourth turn', 'It prints three lines and ends normally, because the last turn is skipped', 'It does not compile: the compiler sees that the loop is too long', 'It prints four lines, and the fourth one shows 26 again'], answer: 0,
        say: 'The turns for `i` = 0, 1 and 2 are fine and print 5, 13 and 26. On the turn `i` = 3 the place does not exist, so `prices[3]` panics. The message says the len is 3 but the index is 3.' } },
    { id: 'q2', text: true,
      code: r`fn main() {
    let v = vec![1, 2, 3];
    match v.get(100) {
        Some(n) => println!("got {}", n),
        None => println!("none"),
    }
}
`,
      ask: 'What does this program do?',
      options: ['It panics, because place 100 does not exist', 'It prints `got 0`', 'It does not compile: the index is too big', 'It prints `none` and ends normally'], answer: 3,
      say: '`get` gives `None` when the place does not exist, so the `None` arm runs and the program prints `none`. Only `v[100]` panics.' },
  ],
  rules: [
    '`vec![a, b, c]` makes a `Vec`. `v.push(x)` adds at the end, and `v` must be `mut`.',
    'The first item is index 0. `v.len()` is how many items there are.',
    '`v[i]` gives the item, and it panics at run time when `i` is past the end.',
    '`v.get(i)` gives `Some(item)` or `None` and never panics.',
    'A panic stops the program. Chapter 9 covers panics fully.',
  ],
  codes: [
    '`E0308` = a value has another type than the place expects. Here `get` gives an `Option`, not the number.',
  ],
  bug: {
    id: 'b1', title: 'get does not give the number', expect: 'E0308',
    brief: 'The program should print 20. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let v = vec![10, 20, 30];
    let x: i32 = v.get(1);
    println!("{}", x);
}
`,
    options: [
      { label: 'Change `i32` to `u32`', patch: [['let x: i32', 'let x: u32']],
        why: 'The number type is not the problem. `get` still gives a maybe-value, and no number type matches that.' },
      { label: 'Write `v.get[1]` with square brackets', patch: [['v.get(1)', 'v.get[1]']],
        why: '`get` is a method, so it needs round brackets to be called. Square brackets do not call it.' },
      { label: 'Handle both cases with a `match` on `v.get(1)`', patch: [['    let x: i32 = v.get(1);\n    println!("{}", x);', '    match v.get(1) {\n        Some(n) => println!("{}", n),\n        None => println!("none"),\n    }']], expect: { stdout: '20\n' }, correct: true,
        why: '`get` gives an `Option`, so you [[open it with match]]: the `Some` arm has the number, and the `None` arm says what to do when the place is missing.' },
      { label: 'Change `let x` to `let mut x`', patch: [['let x: i32', 'let mut x: i32']],
        why: '`mut` lets a variable change later. It does not change what type `get` gives back.' },
    ],
  },
  sum: {
    ask: 'In your own words: how does `v[i]` differ from `v.get(i)`, and when would you use each?',
    ref: 'A `Vec` is a list that can grow with `push`. `v[i]` gives the item at index `i` and panics at run time if the place does not exist. `v.get(i)` gives `Some(item)` or `None` and never panics, so you use it when the place may be missing and handle `None` with a `match`.',
    points: ['v[i] gives the item and panics if the place is past the end', 'v.get(i) gives Some or None and never panics', 'pick get when the place may be missing; match handles None'],
  },
};
