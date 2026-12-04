// p9 (20.3, light): type alias and the never type `!`. A match arm with `continue` fits any type. E0308.
const r = String.raw;
module.exports = {
  id: 'p9', brown: '20.3', title: 'Type alias and the never type: continue fits any arm',
  focus: 'A [[type alias]] gives a long type a short name: `type Grid = Vec<Vec<u8>>;`. It is the same type, not a new one. The [[never type]] `!` is the type of an expression that never gives a value, like `continue`, `break`, `return` or `panic!`. Such an expression fits any place that wants a type.',
  ladder: ['easy', 'medium'],
  hook: {
    id: 'h1', expect: { stdout: '11\n' },
    code: r`fn main() {
    let inputs = ["4", "x", "7"];
    let mut total = 0;
    for s in inputs {
        let n: i32 = match s.parse() {
            Ok(n) => n,
            Err(_) => continue,
        };
        total += n;
    }
    println!("{}", total);
}
`,
    ask: '`Ok(n) => n` gives an `i32`, and `Err(_) => continue` is the other arm of the same match. `continue` does not give back a number. What type does it have, and why is the match still allowed?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '3 1\n' },
      code: r`type Grid = Vec<Vec<u8>>;

fn make(rows: usize) -> Grid {
    vec![vec![0, 1]; rows]
}

fn main() {
    let g = make(3);
    println!("{} {}", g.len(), g[0][1]);
}
`,
      read: [
        '`type Grid = Vec<Vec<u8>>;` gives the long type a [[type alias]] name. `Grid` is the same type as `Vec<Vec<u8>>`, so `make` may return it with no conversion.',
        '`make(3)` gives three rows, so `g.len()` is 3. `g[0][1]` is the second number of the first row, which is 1.',
        'The alias changes nothing about how the value works. It is only a shorter name for the type.',
      ],
      words: [
        ['type alias', 'A line `type Name = Type;` gives an old type a new name. It is the same type, not a new one.'],
        ['never type', 'The type `!`. It is the type of `continue`, `break`, `return` and `panic!`. These never give back a value, so they fit any place that wants a type.'],
      ] },
    { id: 'w2', text: true,
      code: r`match s.parse() {
    Ok(n) => n,          // gives n: i32, so the match is i32
    Err(_) => continue,  // gives ! (never), which fits i32
}
`,
      read: [
        'The match has one type for all its arms. The first arm gives `n`, an `i32`, so every other arm must fit `i32`.',
        '`continue` jumps to the next turn of the loop and never gives a value. Its type is the [[never type]] `!`, which fits any type.',
        'So `continue` is allowed in this arm. An arm that gives a `&str` would not fit, and rustc says so with E0308.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '13\n' },
      code: r`type Score = u32;

fn main() {
    let inputs = ["5", "oops", "8"];
    let mut total: Score = 0;
    for s in inputs {
        let n: Score = match s.parse() {
            Ok(n) => n,
            Err(_) => continue,
        };
        total += n;
    }
    println!("{}", total);
}
`,
      ask: 'The hook program with one change: `i32` became the alias `Score`, which is `u32`. What does this program do?',
      options: ['It prints 13', 'It does not compile: `continue` has no type', 'It prints 5', 'It prints 0'], answer: 0,
      say: 'The alias `Score` is the same type as `u32`. The word "oops" hits `continue`, which fits any type, so the loop skips it. 5 + 8 = 13.',
      twin: {
        id: 'q1t', expect: { stdout: '9\n' },
        code: r`type Level = i64;

fn main() {
    let inputs = ["6", "x", "-2", "5"];
    let mut total: Level = 0;
    for s in inputs {
        let n: Level = match s.parse() {
            Ok(n) => n,
            Err(_) => continue,
        };
        total += n;
    }
    println!("{}", total);
}
`,
        ask: 'Different program, same rule: the alias is `i64` now, and the bad word is `x`. What does this program print?',
        options: ['It prints 13', 'It prints 3', 'It prints 9', 'It does not compile: `continue` cannot be used with i64'], answer: 2,
        say: 'The alias `Level` is `i64`. `x` hits `continue`, which fits any type, so the loop skips it. 6 - 2 + 5 = 9.' } },
  ],
  rules: [
    '`type Name = Type;` gives an old type a new name. It is the same type, not a new one.',
    '`continue`, `break`, `return` and `panic!` have the never type `!`, which fits any type.',
    'A match needs one type for all its arms. A `continue` arm can sit next to a `u32` arm.',
    'A `&str` arm next to a `u32` arm does not compile (E0308).',
  ],
  codes: [
    '`E0308` = a value has one type, but the place wants another. Here one match arm gives `&str` and another gives `u32`.',
  ],
  bug: {
    id: 'b1', title: 'A match arm of &str in a u32 match', expect: 'E0308',
    brief: 'The program should print 13. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let inputs = ["5", "oops", "8"];
    let mut total: u32 = 0;
    for s in inputs {
        let n: u32 = match s.parse() {
            Ok(n) => n,
            Err(_) => "none",
        };
        total += n;
    }
    println!("{}", total);
}
`,
    options: [
      { label: 'Write `let n: &str` in place of `let n: u32`', patch: [['        let n: u32 = match', '        let n: &str = match']],
        why: '`parse` cannot read into a `&str`, and `total += n` cannot add a `&str` to a number, so the build still fails.' },
      { label: 'Write `Err(_) => "none".len(),`', patch: [['"none",', '"none".len(),']],
        why: '`len()` gives a `usize`, not a `u32`, so that arm still does not fit the first arm.' },
      { label: 'Write `Err(_) => continue,` in the arm', patch: [['            Err(_) => "none",', '            Err(_) => continue,']], expect: { stdout: '13\n' }, correct: true,
        why: 'The [[never type]] of `continue` fits a `u32`, so the arm is allowed, and the loop skips the bad word.' },
      { label: 'Write `Err(_) => println!("bad"),`', patch: [['"none",', 'println!("bad"),']],
        why: '`println!` gives back `()`, not a number, so the arm still does not fit the `u32` of the first arm.' },
    ],
  },
  sum: {
    ask: 'In your own words: why can `continue` sit in a match arm next to a `u32` arm, while a `&str` cannot?',
    ref: 'A match has one type for all its arms. `continue` never gives a value, so its type, the never type, fits any type. A `&str` is a real type that does not fit a u32, so that arm is E0308.',
    points: ['continue never gives a value, so its type fits any type', 'a match needs one type for all its arms', 'a &str is a real type and does not fit u32'],
  },
};
