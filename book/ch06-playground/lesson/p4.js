// p4 (6.2): every case must be covered (E0004), a catch-all arm (_ or a name), std::cmp::Ordering with a.cmp(&b).
const r = String.raw;
module.exports = {
  id: 'p4', brown: '6.2', title: 'every case needs an arm',
  focus: 'A [[match]] must say what happens for every value. Rust checks this for you: if a case has no arm, the build stops. A catch-all arm covers all the rest.',
  hook: {
    id: 'h1', expect: { stdout: '5\n25\n' },
    code: r`enum Light {
    Red,
    Yellow,
    Green,
}

fn seconds(l: Light) -> u32 {
    match l {
        Light::Red => 30,
        Light::Yellow => 5,
        Light::Green => 25,
    }
}

fn main() {
    println!("{}", seconds(Light::Yellow));
    println!("{}", seconds(Light::Green));
}
`,
    ask: 'Every variant of `Light` has an arm. What does the program print? Now imagine someone adds a fourth variant, `Blue`, to the enum and forgets the function. What should happen: a warning, a crash while the program runs, or a build that refuses to finish?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'two\n9 is another number\nbig is less\n' },
      code: r`fn describe(n: u8) -> String {
    match n {
        1 => String::from("one"),
        2 => String::from("two"),
        other => format!("{} is another number", other),
    }
}

fn main() {
    println!("{}", describe(2));
    println!("{}", describe(9));
    let big = 3;
    let small = 8;
    match big.cmp(&small) {
        std::cmp::Ordering::Less => println!("big is less"),
        std::cmp::Ordering::Equal => println!("same"),
        std::cmp::Ordering::Greater => println!("big is more"),
    }
}
`,
      read: [
        'The last arm `other => ...` is a catch-all: it covers every value the arms above did not, and it gives that value the name `other` so the arm can use it.',
        '`std::cmp::Ordering` is an [[enum]] in the standard library with three variants: `Less`, `Equal` and `Greater`. `big.cmp(&small)` gives back one of them, comparing `big` with `small`.',
        'The three [[Ordering]] arms cover every answer, so that `match` needs no catch-all. Rust checks that a [[match]] covers every case; this check is called [[exhaustive]].',
      ],
      words: [
        ['catch-all', 'An arm that covers every value the arms above did not. Written `_ => ...` (no name) or `other => ...` (the value gets a name).'],
        ['Ordering', 'An enum in the standard library with three variants: `Less`, `Equal`, `Greater`. Write it as `std::cmp::Ordering`.'],
        ['exhaustive', 'A match is exhaustive when it has an arm for every possible value. Rust refuses a match that is not.'],
        ['.cmp(&b)', 'A method that compares `a` with `b` and gives back an `Ordering`. The `&` is there because `cmp` only borrows `b`. It only borrows `a` too: the method call does that for you.'],
      ] },
    { id: 'w2', text: true,
      code: r`match n {
    1 => one,
    2 => two,
    _ => rest,        catch-all: every other value; the value gets no name
}

match n {
    1 => one,
    2 => two,
    other => other,   catch-all: every other value; the value is named "other"
}

match n {
    1 => one,         only 1 and 2 are covered
    2 => two,         the build stops: E0004, the match is not exhaustive
}
`,
      read: [
        'Both catch-alls cover the same values. Choose `_` when you do not need the value, and a name when you need it inside the arm.',
        'Put a catch-all last. It takes every value that reaches it, so an arm after it would never run. The compiler only warns about such an arm.',
        'The third block has no catch-all, so it misses most `u8` values. That is the mistake the bug card of this part shows.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: 'E0004',
      code: r`fn describe(n: u8) -> String {
    match n {
        1 => String::from("one"),
        2 => String::from("two"),
    }
}

fn main() {
    println!("{}", describe(2));
    println!("{}", describe(9));
    let big = 3;
    let small = 8;
    match big.cmp(&small) {
        std::cmp::Ordering::Less => println!("big is less"),
        std::cmp::Ordering::Equal => println!("same"),
        std::cmp::Ordering::Greater => println!("big is more"),
    }
}
`,
      ask: 'The `match` in `describe` has arms for 1 and 2 only. What happens?',
      options: ['It does not compile: the arms do not cover every `u8` value', 'It prints `two` and then stops, because `9` has no arm', 'It prints `two` and then `9 is another number`', 'It does not compile: `other` is no longer a name the match can use'], answer: 0,
      say: '`describe` has arms for 1 and 2 only. A `u8` has 256 values, so the match misses most of them. The build stops with `E0004`. The program never runs, so nothing is printed.',
      twin: {
        id: 'q1t', expect: 'E0004',
        code: r`enum Light {
    Red,
    Yellow,
    Green,
}

fn go(l: Light) -> u8 {
    match l {
        Light::Red => 30,
        Light::Green => 25,
    }
}

fn main() {
    println!("{}", go(Light::Green));
}
`,
        ask: 'What happens?',
        options: ['It prints `25`', 'It prints `30` and then `25`', 'It compiles, and `Yellow` gives `0`', 'It does not compile: the match does not cover `Light::Yellow`'], answer: 3,
        say: '`Light` has three variants, and the match names only two. `Yellow` has no arm, so the build stops with `E0004`, even though `main` never builds a `Yellow`.' } },
    { id: 'q2', text: true,
      code: r`std::cmp::Ordering {
    Less,
    Equal,
    Greater,
}
`,
      ask: 'Which arm matches the `Less` answer of `a.cmp(&b)`?',
      options: ['`std::cmp::Less => ...`', '`std::cmp::Ordering::Less => ...`', '`std::cmp::Ordering::Smaller => ...`', '`Ordering(Less) => ...`'], answer: 1,
      say: '`Less` is a variant of `std::cmp::Ordering`, so the full path is `std::cmp::Ordering::Less`. `Smaller` is not a variant, and a bare `Less` would be read as a new name, not as the variant.' },
  ],
  rules: [
    '`_ => ...` covers every value the arms above did not, and does not give it a name.',
    '`other => ...` covers the same values and gives the value the name `other`.',
    'A `match` must cover every case, or the build stops with `E0004`.',
    '`std::cmp::Ordering` has three variants: `Less`, `Equal`, `Greater`. `a.cmp(&b)` gives one of them.',
  ],
  codes: [
    '`E0004` = the `match` does not cover every case; a value has no arm.',
  ],
  bug: {
    id: 'b1', title: 'A match that misses values', expect: 'E0004',
    brief: 'The program should print `two`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn word_for(n: u8) -> String {
    match n {
        1 => String::from("one"),
        2 => String::from("two"),
    }
}

fn main() {
    println!("{}", word_for(2));
}
`,
    options: [
      { label: 'Remove the `2 => ...` arm', patch: [['        2 => String::from("two"),\n', '']],
        why: 'Fewer arms leave even more values without an answer, so the match still does not cover every `u8`.' },
      { label: 'Add `_ => String::from("other"),` after the `2` arm', patch: [['        2 => String::from("two"),\n', '        2 => String::from("two"),\n        _ => String::from("other"),\n']], expect: { stdout: 'two\n' }, correct: true,
        why: 'The [[catch-all]] `_` covers every value the arms above did not, so the match now covers every `u8`.' },
      { label: 'Add `3 => String::from("three"),`', patch: [['        2 => String::from("two"),\n', '        2 => String::from("two"),\n        3 => String::from("three"),\n']],
        why: 'One more number still leaves 0 and 4 to 255 without an arm. A list of numbers can never cover all of `u8` this way.' },
      { label: 'Change `n: u8` to `n: bool`', patch: [['n: u8', 'n: bool']],
        why: 'Changing the type of `n` does not add an arm for the other values it can hold.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does a catch-all arm do, and what does `E0004` tell you?',
    ref: 'A catch-all arm, `_` or a name such as `other`, covers every value the arms above did not. A `match` must cover every case; when a case has no arm, the build stops with `E0004`.',
    points: ['a catch-all covers the values the arms above did not', 'a match must cover every case (E0004 if one is missing)', 'Ordering has three variants, and a.cmp(&b) gives one of them'],
  },
};
