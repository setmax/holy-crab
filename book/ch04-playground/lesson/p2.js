// p2 (4.1 heap): Box, String, Vec keep their contents on the heap; the variable holds a pointer. Wrong belief: "a String variable holds the text itself". E0308 (Box used as i32).
const r = String.raw;
const W1 = r`fn main() {
    let b = Box::new(5);
    let n = *b + 1;
    let mut text = String::from("ab");
    text.push_str("cd");
    let mut v = Vec::new();
    v.push(10);
    v.push(20);
    println!("{} {} {}", n, text, v[0] + v[1]);
}
`;
module.exports = {
  id: 'p2', brown: '4.1', title: 'The heap: where growing data lives',
  focus: 'A frame has a fixed size, so it cannot hold text that grows. A `Box`, a `String` and a `Vec` keep their contents on the [[heap]], and the variable in the frame holds a [[pointer]] to that place.',
  hook: {
    id: 'h1', expect: { stdout: 'hi there, friend\n' },
    code: r`fn main() {
    let mut s = String::from("hi");
    s.push_str(" there");
    s.push_str(", friend");
    println!("{}", s);
}
`,
    ask: 'The text starts with 2 letters and grows twice. What does the program print? A frame is made when the function starts and has a fixed size. Where could the growing text live, if not in the frame? {{early:string-api}}',
  },
  worked: [
    { id: 'w1', expect: { stdout: '6 abcd 30\n' },
      code: W1,
      read: [
        '`Box::new(5)` puts the number 5 on the [[heap]], and `b` holds a [[pointer]] to it. `*b` follows the pointer to the 5, so `*b + 1` is 6.',
        '`String::from("ab")` also puts its letters on the heap. `push_str("cd")` adds letters, and the heap place can grow, so `text` ends as `abcd`. {{early:string-api}}',
        '`Vec::new()` starts with nothing, and each `push` adds a number on the heap. The frame of `main` keeps a small fixed-size record per variable: `b` is one pointer, and `text` and `v` are a pointer plus a length and a capacity. The letters and numbers themselves are on the heap.',
      ],
      words: [
        ['heap', 'A large area of memory for data that may grow or live longer than one frame. You reach it through a pointer.'],
        ['pointer', 'A value that holds the place of other data. A `Box`, a `String` and a `Vec` each hold one that points to their heap data.'],
      ] },
    { id: 'w2', text: true,
      code: `line                              stack (frame of main)          heap
let b = Box::new(5);              b    -> pointer                [5]
let mut text = String::from("ab"); text -> pointer, length 2      [a b]
text.push_str("cd");              text -> pointer, length 4      [a b c d]   (the place grew)
let mut v = Vec::new();           v    -> pointer, length 0      (nothing yet)
v.push(10); v.push(20);           v    -> pointer, length 2      [10 20]
main returns                      the frame is removed           the heap data is freed too
`,
      read: [
        'The stack column holds small, fixed things: one pointer per variable, and a length for the `String` and the `Vec`. The text and the numbers sit in the heap column. {{early:string-api}}',
        'When the `String` grows, the heap place grows. The variable in the frame stays the same size, so the frame never has to change.',
        'A variable that holds a pointer is not the data itself. That is why `let n: i32 = b;` on a `Box<i32>` is a different thing from `*b`.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '15 abcd 30\n' },
      code: W1.replace('*b + 1', '*b * 3'),
      ask: 'What does the program print? Follow `b` to the number in the box, then multiply it by 3.',
      options: ['`16 abcd 30`', '`15 abcd 30`', '`5 abcd 30`', 'It does not compile: a `Box` cannot be multiplied'], answer: 1,
      say: '`*b` follows the pointer to the 5, so `*b * 3` is 15. The rest of the program is the same: `abcd`, and the two numbers in the `Vec` add up to 30.',
      twin: {
        id: 'q1t', expect: { stdout: 'abcde 5\n' },
        code: r`fn main() {
    let mut s = String::from("ab");
    s.push_str("cde");
    let b = Box::new(s.len());
    println!("{} {}", s, *b);
}
`,
        ask: 'What does it print? Look at what `s` holds when `s.len()` runs. {{early:string-api}} {{early:vec-api}}',
        options: ['`abcde 2`, because the box was made from the first length', '`ab 5`', '`abcde 5`', 'It does not compile: a `Box` cannot hold a length'], answer: 2,
        say: 'By the time `s.len()` runs, `s` already holds `abcde`, so the length is 5 and the box holds 5. `*b` follows the pointer to it.' } },
    { id: 'q2', text: true,
      code: r`let mut text = String::from("ab");
text.push_str("cd");
`,
      ask: 'What does the variable `text` hold in the frame of `main`? {{early:string-api}}',
      options: ['The letters `a b c d` themselves', 'A pointer to the letters on the heap, and the length', 'Only the length; the letters are looked up by name', 'A separate copy of the letters for each line that uses it'], answer: 1,
      say: 'The letters are on the heap. The frame holds a pointer to them and the length, so it stays small and fixed even when the text grows.' },
  ],
  rules: [
    'A frame has a fixed size. A `Box`, a `String` and a `Vec` keep their contents on the heap.',
    'The variable in the frame holds a pointer to the heap data.',
    '`Box::new(x)` puts `x` on the heap, and `*b` follows the pointer to it.',
    'A `String` or a `Vec` can grow, because the heap place can grow while the frame stays the same.',
    'A `Box<i32>` is not an `i32`: write `*b` to get the number (`E0308` otherwise).',
  ],
  codes: [
    '`E0308` = a value has a different type than the place expects. A `Box<i32>` is not an `i32`.',
  ],
  bug: {
    id: 'b1', title: 'A Box is not the number inside it', expect: 'E0308',
    brief: 'The program should print 42. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let b = Box::new(41);
    let n: i32 = b;
    println!("{}", n + 1);
}
`,
    options: [
      { label: 'Change `i32` to `u32`', patch: [['let n: i32', 'let n: u32']],
        why: 'The size of the number is not the problem. `b` is a box, and no number type matches a box.' },
      { label: 'Follow the pointer: write `*b`', patch: [['let n: i32 = b;', 'let n: i32 = *b;']], expect: { stdout: '42\n' }, correct: true,
        why: '`b` holds a pointer to the number on the [[heap]]. The star follows the pointer, so `*b` is the `i32` itself.' },
      { label: 'Write `b[0]`', patch: [['let n: i32 = b;', 'let n: i32 = b[0];']],
        why: 'Square brackets pick an item by its place number. A `Box` holds one value and has no places to pick from.' },
      { label: 'Write `b + 0`', patch: [['let n: i32 = b;', 'let n: i32 = b + 0;']],
        why: 'Adding to a box does not turn it into a number: the `+` needs a number, and `b` is not one.' },
    ],
  },
  sum: {
    ask: 'In your own words: where does the text of a `String` live, and what does the `String` variable itself hold?',
    ref: 'The text lives on the heap. The variable in the frame holds a pointer to it, and the length. Because the heap place can grow, a `String` or a `Vec` can grow while the frame keeps a fixed size. A `Box` works the same way, and `*b` follows its pointer to the value.',
    points: ['the contents are on the heap', 'the variable holds a pointer (and a length) in the frame', 'a star follows a box pointer to the value'],
  },
};
