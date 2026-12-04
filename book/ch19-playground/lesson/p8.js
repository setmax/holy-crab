// p8 (19.3): a match guard adds an `if` after the pattern; `id @ pattern` tests and names the value at once.
const r = String.raw;
module.exports = {
  id: 'p8', brown: '19.3', title: 'Extra tests and names: guards and @',
  focus: 'Two more tools for a `match` arm. A guard adds an `if` after the pattern, so the arm runs only when both the pattern fits and the test is true. An `@` binding tests a pattern and gives the matched value a name in one step.',
  hook: {
    id: 'h1', expect: { stdout: 'high\n' },
    code: r`fn main() {
    let n = 7;
    match n {
        1..=5 => println!("low"),
        _ => println!("high"),
    }
}
`,
    ask: 'This prints `high` for 7. Now you also want a test that a range cannot give, such as "above 5 and even". Where could an extra test go in the arm? Would you put it before or after the pattern?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'big 7\nschool age 5\n' },
      code: r`fn main() {
    let pair = Some(7);
    match pair {
        Some(x) if x > 5 => println!("big {}", x),
        Some(x) => println!("small {}", x),
        None => println!("none"),
    }

    let age = 5;
    match age {
        n @ 3..=7 => println!("school age {}", n),
        _ => println!("other"),
    }
}
`,
      read: [
        'The `if x > 5` after `Some(x)` is a [[match guard]]. First the pattern must fit `Some(7)`, then the guard must be true. 7 is above 5, so the first arm runs.',
        'If the guard is false, the arm is skipped and the next arm is tried. Here `Some(x)` fits again, so the second arm prints "small".',
        '`n @ 3..=7` is an [[@ binding]]. It tests the range, and it gives the matched number the name `n` in the same step. The arm prints 5 as `n`.',
      ],
      words: [
        ['match guard', 'An `if` after a pattern in a `match` arm. The arm runs only if the pattern fits and the `if` test is true.'],
        ['@ binding', 'A name written before `@`, such as `n @ 3..=7`. It holds the value only if the value fits the pattern after the `@`.'],
        ['rest @ ..', 'In a slice pattern, `rest @ ..` gives the name `rest` to all the items left over, as a smaller slice. It is the `@` binding with `..` after it.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'prints B\n' },
      code: r`fn main() {
    let n = 1;
    let ok = false;
    match n {
        1 | 2 if ok => println!("prints A"),
        1 | 2 => println!("prints B"),
        _ => println!("prints C"),
    }
}
`,
      ask: 'What does this program print?',
      options: ['prints A: the guard only checks the 2, so a 1 takes the first arm', 'prints B: the guard is false, so the next arm runs', 'prints C: a guard on `1 | 2` blocks both numbers', 'It does not compile: a guard cannot come after `|`'], answer: 1,
      say: 'The guard belongs to the whole arm: `1 | 2 if ok` means `(1 | 2) if ok`. The pattern fits the 1, but `ok` is false, so the arm is skipped. The next arm `1 | 2` takes the 1 and prints B. The code compiles.',
      twin: {
        id: 'q1t', expect: { stdout: 'high 12\n' },
        code: r`fn main() {
    let score = 12;
    match score {
        low @ 1..=9 => println!("low {}", low),
        high @ 10..=20 => println!("high {}", high),
        _ => println!("off the scale"),
    }
}
`,
        ask: 'What does this program print?',
        options: ['high 12', 'high 10', 'low 12', 'off the scale'], answer: 0,
        say: '12 does not fit `1..=9`, so the first arm is skipped. It fits `10..=20`, so the second arm runs, and `high` holds the matched number 12. The name is the value itself, not the start of the range.' } },
  ],
  rules: [
    'A guard is an `if` after the pattern: `Some(x) if x > 5 =>`. The pattern must fit first, then the guard must be true.',
    'If the guard is false, the arm is skipped and the next arm is tried. A guard covers the whole arm: `1 | 2 if c` means `(1 | 2) if c`.',
    '`id @ 3..=7` tests the range and gives the value the name `id` at once.',
    '`E0425` = a name is used that was never defined. Bind it first, here with `id @`.',
    '`E0004` = the `match` does not cover every value. A guard does not count for this, so add a `_` arm.',
  ],
  codes: [
    '`E0425` = a name is used that was never defined. Here: `id` is never bound in the arm.',
    '`E0004` = the `match` does not cover every value. A guard does not count for this, so add a `_` arm.',
  ],
  bug: {
    id: 'b1', title: 'A name in an arm that was never bound', expect: 'E0425',
    brief: 'The program should print "in range 10". The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let total = 5;
    match total * 2 {
        6..=14 => println!("in range {}", id),
        _ => println!("out"),
    }
}
`,
    options: [
      { label: 'Print `total` instead of `id`', patch: [['"in range {}", id)', '"in range {}", total)']],
        why: 'The arm would print `total`, not the number that matched. The job was to print the matched number.' },
      { label: 'Write `let id = 0;` above the `match`', patch: [['    match total * 2 {', '    let id = 0;\n    match total * 2 {']],
        why: 'This makes `id` a fixed number, not the number that matched. The arm should print the matched number.' },
      { label: 'Write `id @ 6..=14` in the arm', patch: [['6..=14 => println', 'id @ 6..=14 => println']], expect: { stdout: 'in range 10\n' }, correct: true,
        why: '[[`id @ 6..=14` binds the value]]. The arm tests the range and gives the matched number the name `id`, so `id` exists inside the arm.' },
      { label: 'Add a guard `if id > 0` after the range', patch: [['6..=14 => println', '6..=14 if id > 0 => println']],
        why: 'A guard reads a name, it does not create one. `id` is still never defined.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does a guard do, and what does `id @ 3..=7` give you that `3..=7` alone does not?',
    ref: 'A guard is an if after the pattern. The pattern must fit first, then the guard must be true. If the guard is false, the arm is skipped and the next arm is tried. `id @ 3..=7` tests the range and gives the matched value the name `id` at once, so the arm can print or use that value.',
    points: ['a guard runs after the pattern fits; if it is false, the next arm is tried', '`@` tests a pattern and gives the matched value a name in the same step', 'a range alone does not name the value; `id @` does'],
  },
};
