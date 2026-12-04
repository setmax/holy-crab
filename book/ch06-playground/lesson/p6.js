// p6 (6.3): if let for one pattern, let ... else for the happy path (the else must leave the function), matches! for true or false. E0005 (a let with a pattern that can fail and no else).
const r = String.raw;
module.exports = {
  id: 'p6', brown: '6.3', title: 'if let, let...else, matches!',
  focus: 'Often a `match` only cares about one case. Rust has shorter forms for that: `if let` for one pattern, `let ... else` when the value is needed to go on, and `matches!` for a plain true or false.',
  hook: {
    id: 'h1', expect: { stdout: 'got 4\n' },
    code: r`fn main() {
    let opt: Option<i32> = Some(4);
    match opt {
        Some(n) => println!("got {}", n),
        _ => (),
    }
}
`,
    ask: 'This `match` does one thing for one case, and nothing for every other case. What does the program print? Is there a shorter way to write the same thing? What would you write?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'a has 4\nb is empty\n' },
      code: r`fn main() {
    let a: Option<i32> = Some(4);
    let b: Option<i32> = None;
    if let Some(n) = a {
        println!("a has {}", n);
    } else {
        println!("a is empty");
    }
    if let Some(n) = b {
        println!("b has {}", n);
    } else {
        println!("b is empty");
    }
}
`,
      read: [
        '`if let PATTERN = value { .. } else { .. }` checks one pattern. When the pattern matches, the first block runs, and `n` holds the number.',
        'When the pattern does not match, the `else` block runs. That is why `b` prints `b is empty`.',
        'Use [[if let]] when only one case matters. Use `match` when every case needs its own code.',
      ],
      words: [
        ['if let', 'A short form of `match` for one pattern. The `else` block is for every other case, and it is optional.'],
      ] },
    { id: 'w2', text: true,
      code: r`match o {                        every case, one match
    Some(n) => println!("{}", n),
    None => println!("none"),
}

if let Some(n) = o {                     one case; the rest is skipped
    println!("{}", n);
}

let Some(n) = o else { return };         one case; the rest leaves the function

matches!(o, Some(_))                     true or false
`,
      read: [
        '`if let` and `let ... else` check one pattern. `matches!` does not take the value out: it only gives `true` or `false`.',
        'With [[let...else]] the value is needed to go on. Its `else` block must leave the function, for example with `return`, so the rest of the code stays flat.',
        'Use [[matches!]] when you only need a yes or a no. Its first part is the value, and its second part is the pattern.',
      ],
      words: [
        ['let...else', 'Takes the value out when the pattern matches. If it does not match, the `else` block runs, and it must leave the function (with `return`).'],
        ['matches!', 'A built-in macro that gives `true` when the value fits the pattern, and `false` when it does not.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'a has 4\nb has 9\n' },
      code: r`fn main() {
    let a: Option<i32> = Some(4);
    let b: Option<i32> = Some(9);
    if let Some(n) = a {
        println!("a has {}", n);
    } else {
        println!("a is empty");
    }
    if let Some(n) = b {
        println!("b has {}", n);
    } else {
        println!("b is empty");
    }
}
`,
      ask: 'This is the worked example with one change: `b` is now `Some(9)`. What does the program print?',
      options: ['`a has 4` and then `b is empty`', '`a has 4` and then `b has 9`', '`a has 9` and then `b has 4`', 'It does not compile: an `if let` cannot have an `else`'], answer: 1,
      say: 'The pattern `Some(n)` matches `Some(9)`, so the first block runs and prints `b has 9`. The first line does not change, because `a` is still `Some(4)`.',
      twin: {
        id: 'q1t', expect: { stdout: 'no first\nsecond 4\n' },
        code: r`fn main() {
    let first: Option<i32> = None;
    let second: Option<i32> = Some(3);
    if let Some(n) = first {
        println!("first {}", n);
    } else {
        println!("no first");
    }
    if let Some(n) = second {
        println!("second {}", n + 1);
    }
}
`,
        ask: 'Different values, same rule. The second `if let` has no `else`. What does the program print?',
        options: ['`first 0` and then `second 4`', 'It does not compile: an `if let` without an `else` is not allowed', '`no first` and then `second 3`', '`no first` and then `second 4`'], answer: 3,
        say: '`first` is `None`, so its pattern does not fit and the `else` block prints `no first`. `second` is `Some(3)`, so `n` is 3 and the block prints `second 4`. An `if let` may leave the `else` out: then nothing happens when the pattern does not fit.' } },
    { id: 'q2', text: true,
      code: r`fn has_value(o: Option<i32>) -> bool {
    ???
}
`,
      ask: 'Which line fills in `???`, so the function gives `true` when `o` holds a number and `false` when it does not?',
      options: ['`let Some(_) = o;`', '`if o { true } else { false }`', '`matches!(o, Some(_))`', '`o.len() > 0`'], answer: 2,
      say: '`matches!(o, Some(_))` gives `true` for `Some(...)` and `false` for `None`. `if o` does not work, because an `Option` is not a `bool`, and `o.len()` is not a method of `Option`.' },
  ],
  rules: [
    '`if let PAT = value { .. } else { .. }` checks one pattern. The `else` part is optional.',
    '`let PAT = value else { .. };` takes the value out, or runs the `else` block, which must leave the function.',
    '`matches!(value, PAT)` gives `true` or `false`.',
    'Use `match` when every case needs its own code.',
    'A plain `let Some(n) = o;` is refused: `o` may be `None`, and there is no `else` block to say what then.',
  ],
  codes: [
    'The compiler refuses a `let` whose pattern, such as `Some(n)`, may not match when no `else` block is given. Here `o` may be `None`.',
  ],
  bug: {
    id: 'b1', title: 'A let that can fail', expect: 'E0005',
    brief: 'The program should print `18` and then `0`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn tripled(o: Option<i32>) -> i32 {
    let Some(n) = o;
    n * 3
}

fn main() {
    println!("{}", tripled(Some(6)));
    println!("{}", tripled(None));
}
`,
    options: [
      { label: 'Add `mut` to the pattern: `let mut Some(n) = o;`', patch: [['let Some(n) = o;', 'let mut Some(n) = o;']],
        why: '`mut` lets a name change later. It has nothing to do with what happens when the pattern does not fit.' },
      { label: 'Change `-> i32` to `-> Option<i32>`', patch: [['-> i32 {', '-> Option<i32> {']],
        why: 'The function must give back a number, and `n * 3` is a number. A different return type does not fix the `let`.' },
      { label: 'Change the `let` to `let Some(n) = o else {};`', patch: [['let Some(n) = o;', 'let Some(n) = o else {};']],
        why: 'An `else` block must leave the function, for example with `return`. An empty block does not, so there is no `n` to use.' },
      { label: 'Add `else { return 0; }` after the pattern', patch: [['    let Some(n) = o;\n', '    let Some(n) = o else {\n        return 0;\n    };\n']], expect: { stdout: '18\n0\n' }, correct: true,
        why: 'A [[let...else]] takes the number out when there is one, and leaves the function with 0 when there is none.' },
    ],
  },
  sum: {
    ask: 'In your own words: when do you pick `if let`, `let ... else` or `matches!`?',
    ref: 'Use `if let` when one pattern needs code, and the other case can be skipped or given an `else` block. Use `let ... else` when the value is needed to go on, and the other case must leave the function. Use `matches!` when you only need true or false.',
    points: ['if let checks one pattern, with an optional else', 'let ... else takes the value or leaves the function', 'matches! gives true or false'],
  },
};
