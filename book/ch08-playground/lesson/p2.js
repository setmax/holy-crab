// p2 (8.1): loop over a Vec (&v, &mut v and *x), a Vec of enum values, drop. E0502 (reference into a Vec, then push).
const r = String.raw;
const W1 = r`fn main() {
    let mut v = vec![100, 32, 57];
    for x in &v {
        println!("{}", x);
    }
    for x in &mut v {
        *x += 50;
    }
    for x in &v {
        println!("{}", x);
    }
}
`;
module.exports = {
  id: 'p2', brown: '8.1', title: 'Loop over a Vec, and change it',
  focus: 'A `for` loop can hand you the items of a `Vec` one by one. You can read them, or change them in place. A `Vec` that holds an enum can keep different kinds of value in one list.',
  hook: {
    id: 'h1', expect: { stdout: '100\n32\n57\n' },
    code: r`fn main() {
    let v = vec![100, 32, 57];
    for i in 0..v.len() {
        println!("{}", v[i]);
    }
}
`,
    ask: 'What does the program print? The loop counts places 0, 1 and 2 only to read each item. Is there a loop that hands you the items themselves, so you never count places?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '100\n32\n57\n150\n82\n107\n' },
      code: W1,
      read: [
        '`for x in &v` goes through the items one by one. To [[iterate]] is to visit every item in turn. Here `x` is a reference to the item, and `v` is still yours after the loop.',
        '`for x in &mut v` gives `x` as a `&mut` reference, so you can change the item. To reach the number itself you write `*x`: `*x += 50` adds 50 to the item in place.',
        'The second loop reads the changed items: 150, 82 and 107. The `Vec` itself is `mut`, because the items inside it change.',
      ],
      words: [
        ['iterate', 'To go through the items of a list one by one, in order, doing something with each.'],
      ] },
    { id: 'w2', text: true,
      code: r`enum Value {
    Num(f64),
    Text(String),
}

let values = vec![Value::Num(3.5), Value::Text(String::from("hi")), Value::Num(1.0)];

for c in &values {
    match c {
        Value::Num(n) => println!("number {}", n),
        Value::Text(t) => println!("text {}", t),
    }
}

prints:  number 3.5
         text hi
         number 1
`,
      read: [
        'A `Vec` holds one type only. All three items here are `Value`, so the list is fine, even though one holds a number and one holds text.',
        'The enum is the trick: each item is exactly one variant, and the `match` in the loop tells you which one you got.',
        'When the `Vec` goes out of scope, it is dropped, and so are all the items inside it, including the `String`.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '100\n32\n57\n200\n64\n114\n' },
      code: W1.replace('*x += 50;', '*x *= 2;'),
      ask: 'What does the program print? Look at what the middle loop does to each item.',
      options: ['`100`, `32`, `57`, then `100`, `32`, `57` again', '`100`, `32`, `57`, then `200`, `64`, `114`', 'Only `200`, `64` and `114`', 'It does not compile: `*x *= 2` is not allowed'], answer: 1,
      say: 'The first loop only reads, so it prints 100, 32 and 57. The second loop doubles each item in place. The last loop reads the doubled items: 200, 64 and 114.',
      twin: {
        id: 'q1t', expect: { stdout: '60\n' },
        code: r`fn main() {
    let mut scores = vec![1, 2, 3];
    for s in &mut scores {
        *s = *s * 10;
    }
    let mut sum = 0;
    for s in &scores {
        sum += *s;
    }
    println!("{}", sum);
}
`,
        ask: 'What does the program print? Follow the items through both loops.',
        options: ['`6`, because the first loop does not change the `Vec`', '`60`', 'It does not compile: `s` is a reference, so `*s * 10` is not allowed', '`30`'], answer: 1,
        say: 'The first loop turns 1, 2, 3 into 10, 20, 30 in place. The second loop adds the changed items: 10 + 20 + 30 = 60.' } },
    { id: 'q2', text: true,
      code: r`let mut v = vec![100, 32, 57];
for x in &mut v {
    *x += 50;
}
`,
      ask: 'Inside the loop, what is `x`?',
      options: ['A copy of the item, so the change would be lost', 'The place number of the item, 0 then 1 then 2', 'A `&mut` reference to the item, and `*x` is the item itself', 'A new `Vec` that holds one item'], answer: 2,
      say: '`x` points at the item inside the `Vec`. The star follows the reference to the number, so `*x += 50` changes the item in the `Vec` itself.' },
  ],
  rules: [
    '`for x in &v` reads each item through a reference, and `v` stays usable afterward.',
    '`for x in &mut v` gives `&mut` references; write `*x` to change the item itself.',
    'A `Vec` of an enum can hold different kinds of value: read each item with `match`.',
    'When a `Vec` goes out of scope, it and all its items are dropped.',
    '`E0502` = a reference into a `Vec` is still used after something changed the `Vec`.',
  ],
  codes: [
    '`E0502` = you borrowed the `Vec` as `mut` (here `push`) while a shared reference to it is still used later.',
  ],
  bug: {
    id: 'b1', title: 'A reference into a Vec, then push', expect: 'E0502',
    brief: 'The program should print `first: 1`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let mut v = vec![1, 2, 3, 4, 5];
    let first = &v[0];
    v.push(6);
    println!("first: {}", first);
}
`,
    options: [
      { label: 'Change `&v[0]` to `&mut v[0]`', patch: [['&v[0]', '&mut v[0]']],
        why: 'A `&mut` borrow is even stricter: `push` needs the `Vec` for itself, and `first` is still alive, so the two uses still clash.' },
      { label: 'Wrap the push in its own block `{ v.push(6); }`', patch: [['    v.push(6);', '    {\n        v.push(6);\n    }']],
        why: 'A block does not end the borrow in `first`. The reference is used again on the next line, so it is alive while the block runs.' },
      { label: 'Print `first` before the `push`', patch: [['    v.push(6);\n    println!("first: {}", first);', '    println!("first: {}", first);\n    v.push(6);']], expect: { stdout: 'first: 1\n' }, correct: true,
        why: '`first` is last used before the `push`, so its borrow is over. A `push` may [[move the whole list]] to a new place when it grows, so a reference into the old place must not live through it.' },
      { label: 'Remove `mut` from `let mut v`', patch: [['let mut v', 'let v']],
        why: 'Without `mut` the `push` is not allowed at all. This does not remove the clash, it only changes the error.' },
    ],
  },
  sum: {
    ask: 'In your own words: how do you change every item of a `Vec` in a loop, using `for x in &mut v` and `*x`? Why can you not call `push`, which adds an item at the end, while you still hold a reference to one of the items?',
    ref: 'You loop with `for x in &mut v` and write `*x` to change each item in place. A reference into a `Vec` must not live while you `push`, because a `push` may move the whole list to new memory when it grows, and the reference would point at nothing. The compiler stops this with `E0502`.',
    points: ['for x in &mut v gives references; *x changes the item', 'a reference into a Vec must not live across a push (the list may move)', 'the compiler reports E0502'],
  },
};
