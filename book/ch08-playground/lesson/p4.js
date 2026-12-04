// p4 (8.2): a String is UTF-8 bytes. len() counts bytes, chars() goes through chars, no s[0] (E0277), a slice can panic on a char boundary.
const r = String.raw;
const W1 = r`fn main() {
    let s = "Здравствуйте";
    println!("bytes: {}", s.len());
    let mut count = 0;
    for _ in s.chars() {
        count += 1;
    }
    println!("chars: {}", count);
}
`;
module.exports = {
  id: 'p4', brown: '8.2', title: 'Letters, bytes and UTF-8',
  focus: 'A `String` holds text as [[UTF-8]] bytes. A letter can take more than one byte, so a number of bytes is not a number of letters. This part shows how to count and visit the letters right.',
  hook: {
    id: 'h1', expect: { stdout: '12\n' },
    code: r`fn main() {
    let word = "Привет";
    println!("{}", word.len());
}
`,
    ask: 'The word `Привет` has six letters. What number does the program print: 6, or another number? Guess before you read on.',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'bytes: 24\nchars: 12\n' },
      code: W1,
      read: [
        'Each Cyrillic letter takes two bytes in [[UTF-8]]. The word has 12 letters, so `s.len()` counts 24 bytes.',
        '`s.[[chars()]]` goes through the text one char at a time. A char is one [[scalar value]]. The counter goes up once for each char, so it ends at 12.',
        'The loop variable is `_` because we do not need the letter itself. We only count the turns.',
      ],
      words: [
        ['UTF-8', 'The way a `String` stores its text. A letter takes one to four bytes.'],
        ['scalar value', 'One unit of text in Unicode, such as one letter. A `char` holds exactly one.'],
        ['chars()', 'Goes through a text one char at a time. A char is one scalar value: one code point, such as a letter.'],
      ] },
    { id: 'w2', text: true,
      code: r`let s = "café";

s.len()       bytes               5
s.bytes()     each byte           5 items
s.chars()     each char           4 items: c, a, f, é

the é takes two bytes, so 4 chars make 5 bytes
`,
      read: [
        'A [[grapheme]] is what a reader sees as one letter. It can be more than one char, such as `e` plus an accent mark. The standard library does not count graphemes.',
        'Pick `s.bytes()` when you need the raw bytes, and `s.chars()` when you need the letters.',
        'You cannot pick a letter with `s[0]`. A slice like `&s[0..1]` cuts by bytes, and it panics at run time when a cut falls inside a letter: a [[char boundary]] problem.',
      ],
      words: [
        ['bytes()', 'Goes through a text one byte at a time.'],
        ['grapheme', 'One letter as a reader sees it. It can be made of several chars.'],
        ['char boundary', 'A byte place where a char starts or ends. A cut in the middle of a char is not allowed.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'bytes: 12\nchars: 6\n' },
      code: W1.replace('"Здравствуйте"', '"Привет"'),
      ask: 'This is the worked example with one change: the word is now `"Привет"`. What does the program print?',
      options: ['`bytes: 6` and `chars: 6`', '`bytes: 12` and `chars: 6`', '`bytes: 6` and `chars: 12`', '`bytes: 12` and `chars: 12`'], answer: 1,
      say: 'Six letters, two bytes each: `len()` gives 12. The loop counts six chars.',
      twin: {
        id: 'q1t', expect: { stdout: 'bytes: 5\nchars: 4\n' },
        code: r`fn main() {
    let name = "café";
    println!("bytes: {}", name.len());
    let mut count = 0;
    for _ in name.chars() {
        count += 1;
    }
    println!("chars: {}", count);
}
`,
        ask: 'Different word, same idea. What does it print?',
        options: ['`bytes: 4` and `chars: 4`', '`bytes: 5` and `chars: 5`', '`bytes: 4` and `chars: 5`', '`bytes: 5` and `chars: 4`'], answer: 3,
        say: 'The `é` takes two bytes, so the word has five bytes. It has only four chars.' } },
    { id: 'q2', text: true,
      code: r`let s = String::from("Здравствуйте");
let part = &s[0..1];
`,
      ask: 'What happens when this line runs?',
      options: ['It gives `З`, the first letter', 'It does not compile: a `String` cannot be sliced', 'It panics: byte index 1 is not a char boundary', 'It gives an empty text'], answer: 2,
      say: 'The first letter `З` takes bytes 0 and 1, so the cut at byte 1 falls inside it. The program compiles, and then it panics at run time with the message "byte index 1 is not a char boundary".' },
  ],
  rules: [
    '`s.len()` counts bytes. In UTF-8 a letter can take more than one byte.',
    '`s.chars()` goes through the chars one at a time. Use it in a `for` loop to visit the letters.',
    '`s[0]` does not compile on a `String`: the compiler stops with E0277.',
    '`&s[a..b]` panics at run time when a cut falls inside a letter.',
    'A grapheme is what a reader sees as one letter. The standard library does not count graphemes.',
  ],
  codes: [
    '`E0277` = the type cannot be indexed by the number you gave. A `String` has no `s[0]`, because a letter may take more than one byte.',
  ],
  bug: {
    id: 'b1', title: 'A String has no index', expect: 'E0277',
    brief: 'The program should print `H`, `i` and `!`, one per line. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let s = String::from("Hi!");
    for i in 0..3 {
        println!("{}", s[i]);
    }
}
`,
    options: [
      { label: 'Change `0..3` to `0..s.len()`', patch: [['0..3', '0..s.len()']],
        why: 'The loop count is not the problem, because `s[i]` is still not allowed on a `String`, for any `i`.' },
      { label: 'Write `s[i].to_string()`', patch: [['println!("{}", s[i]);', 'println!("{}", s[i].to_string());']],
        why: 'The `to_string` comes after the `[i]`, so the index is still there and still not allowed.' },
      { label: 'Loop over `s.chars()` instead', patch: [['    for i in 0..3 {\n        println!("{}", s[i]);\n    }', '    for c in s.chars() {\n        println!("{}", c);\n    }']], expect: { stdout: 'H\ni\n!\n' }, correct: true,
        why: '`s.chars()` hands you each [[char in turn]], so you never need a number to pick a letter.' },
      { label: 'Change `let s` to `let mut s`', patch: [['let s =', 'let mut s =']],
        why: '`mut` lets `s` change later, but it does not make `s[i]` allowed.' },
    ],
  },
  sum: {
    ask: 'In your own words: why is `s.len()` not the number of letters, and how do you go through the letters of a `String`?',
    ref: 'In UTF-8 a letter can take one to four bytes, so `len()` counts bytes, not letters. `s.chars()` goes through the chars one at a time in a `for` loop. You cannot index a `String` with `s[0]`, and a slice `&s[a..b]` panics when a cut falls inside a letter.',
    points: ['len() counts bytes; a letter may take more than one', 'Pick chars() in a for loop to visit the letters', 's[0] does not compile on a String (E0277); a bad slice panics'],
  },
};
