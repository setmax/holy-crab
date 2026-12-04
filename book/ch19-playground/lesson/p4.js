// p4 (19.3): or-patterns, range patterns, literals; a plain name in a pattern shadows (the silent trap); E0004.
const r = String.raw;
module.exports = {
  id: 'p4', brown: '19.3', title: 'One arm, many values: | and ranges',
  focus: 'A `match` arm can take several values with `|` (or) and a run of values with `..=` (a range). Arms are tried from the top, and the first one that fits runs. One trap: a plain name in a pattern is a new variable, not a comparison.',
  hook: {
    id: 'h1', expect: { stdout: 'small\n' },
    code: r`fn main() {
    let n = 2;
    match n {
        1 => println!("small"),
        2 => println!("small"),
        3 => println!("small"),
        _ => println!("big"),
    }
}
`,
    ask: 'Three arms do the same thing. What does this print? How would you write "1, 2 or 3" as one arm, so the line is not repeated?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'three to six\nlate letter\n' },
      code: r`fn main() {
    let n = 5;
    match n {
        1 | 2 => println!("one or two"),
        3..=6 => println!("three to six"),
        _ => println!("other"),
    }

    let c = 'k';
    match c {
        'a'..='j' => println!("early letter"),
        'k'..='z' => println!("late letter"),
        _ => println!("other"),
    }
}
`,
      read: [
        '`1 | 2` reads "1 or 2": the arm fits if the value is either one. `3..=6` is a [[range pattern]]: it fits 3, 4, 5 and 6, both ends included.',
        'Ranges work on numbers and on single characters, such as `\'a\'..=\'j\'`. The arms are tried from the top, and the first one that fits runs, so `5` stops at `3..=6`.',
        'Both `match` blocks end with `_`, which fits anything. Without it the compiler would ask what happens for the values left over.',
      ],
      words: [
        ['range pattern', 'A pattern such as `3..=6` that fits every value from the first number to the last, both included. It works for numbers and characters.'],
        ['|', 'Inside a pattern, `|` means "or": `1 | 2` fits the value 1 and the value 2.'],
        ['plain name in a pattern', 'A name such as `y` in a pattern is a new variable that fits any value. It does not compare with another variable called `y`.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'matched y = 3\nouter y = 10\n' },
      code: r`fn main() {
    let y = 10;
    let value = Some(3);
    match value {
        Some(y) => println!("matched y = {}", y),
        None => println!("none"),
    }
    println!("outer y = {}", y);
}
`,
      ask: 'What does this program print?',
      options: ['matched y = 3, then outer y = 10', 'matched y = 10, then outer y = 10', 'none, then outer y = 10: 3 is not equal to y', 'It does not compile: `y` is already defined'], answer: 0,
      say: 'A plain name in a pattern makes a new variable. `Some(y)` fits any `Some`, and the new `y` holds the 3, hiding the outer `y` inside that arm only. The outer `y` is still 10 afterwards. The pattern did not compare with 10.',
      twin: {
        id: 'q1t', expect: { stdout: 'hit 3\n' },
        code: r`fn main() {
    let target = 7;
    let guess = 3;
    match guess {
        target => println!("hit {}", target),
    }
}
`,
        ask: 'What does this program print?',
        options: ['hit 3', 'Nothing: 3 is not the same as `target`', 'hit 7', 'It does not compile: the match has no arm for the other numbers'], answer: 0,
        say: 'The name `target` is a new variable that fits every number, so the one arm always runs, and `target` holds 3. It does not compare with the outer `target`. To compare, you write the value itself, such as `7 =>`.' } },
  ],
  rules: [
    '`|` means "or": `1 | 2 =>` fits either value. `3..=6` fits 3 to 6, both ends included, for numbers and characters.',
    'Arms are tried from the top. The first arm that fits runs.',
    'A plain name in a pattern is a new variable: it fits every value and hides an outer variable of the same name.',
    'To compare with a value, write the value itself (a literal such as `7`), not a variable name.',
    '`E0004` = the `match` does not cover every possible value. Add arms, or a `_` arm.',
  ],
  codes: [
    '`E0004` = some values of the type fit no arm. Here: a `u8` can be larger than 99, and no arm takes those.',
  ],
  bug: {
    id: 'b1', title: 'A match that does not cover every number', expect: 'E0004',
    brief: 'The program should print "one digit" for 7. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let n: u8 = 7;
    match n {
        0..=9 => println!("one digit"),
        10..=99 => println!("two digits"),
    }
}
`,
    options: [
      { label: 'Write `mut n` instead of `n` in the `let`', patch: [['let n: u8', 'let mut n: u8']],
        why: '`mut` lets `n` change later. It does not add an arm for the numbers that fit no arm.' },
      { label: 'Add a last arm `_ => println!("big")`', patch: [['        10..=99 => println!("two digits"),\n', '        10..=99 => println!("two digits"),\n        _ => println!("big"),\n']], expect: { stdout: 'one digit\n' }, correct: true,
        why: '[[`_` fits every value left over]]. A `u8` can go up to 255, so the arm for the rest closes the gap.' },
      { label: 'Change the type of `n` to `i32`', patch: [['let n: u8', 'let n: i32']],
        why: 'A bigger type has more values, not fewer. Negative numbers and numbers above 99 still fit no arm.' },
      { label: 'Change the second range to `10..=255`', patch: [['10..=99 =>', '10..=255 =>']],
        why: 'This closes the gap for a `u8`, but then the arm prints "two digits" for 200, which is wrong. The arm for the rest should say something else.' },
    ],
  },
  sum: {
    ask: 'In your own words: what happens if you write a plain name like y in a match pattern, and how do you compare with a value instead?',
    ref: 'A plain name in a pattern is a new variable. It fits every value and holds the matched part, hiding any outer variable with the same name inside that arm. It does not compare. To compare with a value you write the value itself, such as a number, in the pattern.',
    points: ['a plain name in a pattern is a new variable that fits everything', 'it hides an outer variable of the same name; it does not compare', 'to compare, write the value itself in the pattern'],
  },
};
