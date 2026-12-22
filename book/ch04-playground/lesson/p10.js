// p10 (4.4 slice): a slice is a look into part of data, with no copy; the data cannot change while a slice of it is used (E0502). Wrong belief: "a slice is a copy". as_bytes is part of this concept (taught here).
const r = String.raw;
const W1 = r`fn first_word(s: &str) -> &str {
    let bytes = s.as_bytes();
    for i in 0..bytes.len() {
        if bytes[i] == b' ' {
            return &s[0..i];
        }
    }
    s
}

fn main() {
    let text = String::from("hello world");
    let word = first_word(&text);
    println!("{}", word);
    println!("{}", &text[6..11]);
}
`;
module.exports = {
  id: 'p10', brown: '4.4', title: 'Slices: a look into part of the data',
  focus: 'A [[slice]] is a view into part of a String, an array or a Vec: a start and an end that point into data that already exists. A `&str` is a slice of text.',
  hook: {
    id: 'h1', expect: { stdout: '5 bye\n' },
    code: r`fn main() {
    let mut s = String::from("hello world");
    let end = 5;
    s = String::from("bye");
    println!("{} {}", end, s);
}
`,
    ask: 'The number `end` is meant as the end of the first word. What does the program print? Does `end` change when `s` gets new text?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'hello\nworld\n' },
      code: W1,
      read: [
        'The function turns the text into bytes with `as_bytes` and walks the positions with `bytes.len()`. It stops at the first space and returns `&s[0..i]`. {{early:vec-api}}',
        '`&s[0..i]` is a [[slice]]: it looks at the bytes from 0 up to i, and it does not make a new copy of them.',
        '`&text[6..11]` is a slice too. It starts at position 6 and stops before 11, so it prints `world`.',
      ],
      words: [
        ['slice', 'A view into part of some data, made with a start and an end. It looks at the original data and makes no copy.'],
        ['&str', 'A slice of text. A function that takes `&str` also accepts a `&String`.'],
      ] },
    { id: 'w2', text: true,
      code: `line                                     text (a String)            word (a slice)            permissions
let text = String::from("hello world");  text -> [hello world]      (none yet)                text: R O
let word = first_word(&text);            unchanged                  word -> bytes 0..5 of text  text: R   word: R
println!("{}", word);                    unchanged                  prints hello              text: R   word: R (last use)
println!("{}", &text[6..11]);            unchanged                  prints world              text: R O   (word not used again)
`,
      read: [
        'Read the table from top to bottom. The permissions column shows what each name may do at that line: R (read), W (write) and O (own).',
        'The `word` row does not hold new text: it only points at positions 0 to 5 of `text`. A slice is not a copy, so while `word` is used, `text` is R only and cannot be moved. It has no W in any row, because it is not declared `mut`.',
        'After the third row `word` is not used again, so `text` gets O back. The bug card at the end shows what goes wrong when a change comes first.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'hello\nlo wo\n' },
      code: W1.replace('&text[6..11]', '&text[3..8]'),
      ask: 'What does the program print? Positions start at 0, and a slice stops before its end number. {{early:vec-api}}',
      options: ['`hello` and then `world`', '`hello` and then `lo wo`', '`hello` and then `ello w`', 'It does not compile: a slice cannot start in the middle of a String'], answer: 1,
      say: 'Position 3 is the second `l`, and position 8 is the `r`, so the slice stops before it. That gives `lo wo`.',
      twin: {
        id: 'q1t', expect: { stdout: 'rust fun\n' },
        code: r`fn main() {
    let s = String::from("rust is fun");
    let a = &s[0..4];
    let b = &s[8..11];
    println!("{} {}", a, b);
}
`,
        ask: 'What does the program print? Count the positions in `s` from 0, and check where each slice stops.',
        options: ['`rust fun`', '`rust is`', '`rust f`', 'It does not compile: two slices of one String are not allowed'], answer: 0,
        say: 'Both slices only look at `s`. Positions 0 to 4 give `rust`, and positions 8 to 11 give `fun`. Two looks at the same data are fine.' } },
    { id: 'q2', expect: 'E0502',
      code: r`fn main() {
    let mut s = String::from("hello");
    let part = &s[0..3];
    s.clear();
    println!("{}", part);
}
`,
      ask: 'Does this compile? `part` is a slice of `s`, and it is used after `s.clear()`.',
      options: ['`hel` is printed, because `part` is a copy of the first three letters', 'It prints an empty line, because `clear` runs first', 'It does not compile: `s` cannot change while `part` still looks into it', 'It compiles and prints `hel`, because `clear` only changes the length'], answer: 2,
      say: 'A slice is a look into `s`, not a copy. `clear` would change the text that `part` looks at while `part` is still used, so the build stops.' },
    { id: 'q3', text: true,
      code: r`fn shout(s: &String) {
    println!("{}", s);
}
`,
      ask: 'Which parameter type is better for a function that only reads the text: `&String` or `&str`?',
      options: ['`&String`, because only a `String` can be looked into', '`&String`, because a `&str` cannot be made from a `String`', 'They are the same for every use, so it does not matter', '`&str`, because it accepts a `&String` and a string literal such as "hi"'], answer: 3,
      say: 'A `&str` is a slice, so it works for any text that can be looked into, and it still accepts a `&String`. It does not copy the text.' },
  ],
  rules: [
    'A slice is a look into part of a String, an array or a Vec. It makes no copy.',
    'Write `&s[a..b]` to get the part from position a up to, but not including, b.',
    'The data a slice looks into cannot change while the slice is still used.',
    'Write `&str` for a function that reads text, and `&[i32]` for a function that reads numbers.',
    'A `&String` can be passed where a `&str` is wanted.',
  ],
  codes: [
    '`E0502` = you changed the data while a slice of it, or any other look into it, is still used later.',
  ],
  bug: {
    id: 'b1', title: 'A slice still in use', expect: 'E0502',
    brief: 'The program should print `hello`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let mut s = String::from("hello world");
    let word = &s[0..5];
    s.clear();
    println!("{}", word);
}
`,
    options: [
      { label: 'Write `let mut word = &s[0..5];`', patch: [['let word = &s[0..5];', 'let mut word = &s[0..5];']],
        why: '`mut` lets `word` point somewhere else later. It does not stop `clear` from changing the text that `word` looks into.' },
      { label: 'Move `s.clear();` below the `println!`', patch: [['    s.clear();\n    println!("{}", word);', '    println!("{}", word);\n    s.clear();']], expect: { stdout: 'hello\n' }, correct: true,
        why: 'The last use of `word` comes before the `clear`, so the text is [[never changed while the slice is in use]].' },
      { label: 'Write `let word = s[0..5];`', patch: [['let word = &s[0..5];', 'let word = s[0..5];']],
        why: 'Without `&`, `word` would try to hold the text itself, and that text has no fixed size, so this does not build.' },
      { label: 'Write `s = String::new();` instead of `s.clear();`', patch: [['    s.clear();', '    s = String::new();']],
        why: 'A new value for `s` still changes the text that `word` looks into while `word` is used.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is a slice, and why can you not change the String while a slice of it is still used?',
    ref: 'A slice is a look into part of a String, an array or a Vec. It holds a start and an end, and it does not copy the data. While the slice is used, the original data must stay the same, because the slice looks straight into it. So a change must wait until the last use of the slice.',
    points: ['a slice looks into part of the data, with no copy', 'the data cannot change while the slice is used', '&str is a slice of text'],
  },
};
