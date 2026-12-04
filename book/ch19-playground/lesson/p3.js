// p3 (19.2): refutable and irrefutable patterns; E0005; let ... else.
const r = String.raw;
module.exports = {
  id: 'p3', brown: '19.2', title: 'Can the pattern fail? let, if let, let else',
  focus: 'Some patterns always fit, like `(a, b)` against a pair. Others may not fit, like `Some(x)` against an `Option`. `let` only accepts the first kind. For the second kind you need `if let`, `match` or `let ... else`.',
  hook: {
    id: 'h1', expect: { stdout: '3 4 5\n' },
    code: r`fn main() {
    let pair = (3, 4);
    let (a, b) = pair;
    let maybe: Option<i32> = Some(5);
    if let Some(x) = maybe {
        println!("{} {} {}", a, b, x);
    }
}
`,
    ask: 'Both `let (a, b) = pair` and `if let Some(x) = maybe` take a pattern apart. Which of the two can never fail to fit? What could `maybe` hold so that the other one does not fit?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '5\nnone\n' },
      code: r`fn show(value: Option<i32>) {
    let Some(x) = value else {
        println!("none");
        return;
    };
    println!("{}", x);
}

fn main() {
    show(Some(5));
    show(None);
}
`,
      read: [
        'A pattern that always fits is [[irrefutable]]: `(a, b)` fits every pair. A pattern that may not fit is [[refutable]]: `Some(x)` does not fit `None`.',
        '`let` needs a pattern that always fits, because it has no second path. `let ... else` gives it one: when the pattern does not fit, the `else` block runs.',
        'The `else` block must leave the function (or loop): here it prints and returns. After the `let`, `x` is a plain number you can use.',
      ],
      words: [
        ['irrefutable', 'A pattern that always fits the value, such as `(a, b)` for a pair or a plain name like `x`.'],
        ['refutable', 'A pattern that may not fit some value, such as `Some(x)`, which does not fit `None`.'],
        ['let ... else', 'A `let` with a refutable pattern and an `else` block. If the value does not fit, the `else` block runs, and it must leave with `return`, `break`, `continue` or a panic.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0005',
      code: r`fn main() {
    let o: Option<i32> = Some(7);
    let Some(x) = o;
    println!("{}", x);
}
`,
      ask: 'Does this program compile? If not, why?',
      options: ['It prints 7', 'It does not compile: `o` could be `None`, and a plain `let` has no path for that', 'It does not compile: `x` needs `mut`', 'It compiles, and panics if `o` is `None`'], answer: 1,
      say: '`Some(x)` is refutable: it does not fit `None`. A plain `let` has no `else` path, so the compiler refuses with E0005. Even though `o` holds `Some(7)` here, the compiler checks the type, not the value.',
      twin: {
        id: 'q1t', expect: 'err:irrefutable',
        code: r`#![deny(irrefutable_let_patterns)]

fn main() {
    let pair = (2, 9);
    if let (a, b) = pair {
        println!("{}", a + b);
    }
}
`,
        ask: 'This program carries one extra line at the top: it makes the compiler treat a certain warning as an error, so you can see the message. Does it compile?',
        options: ['It does not compile: the pattern `(a, b)` always fits, so `if let` is useless here', 'It does not compile: `if let` cannot take a tuple', 'It prints 11', 'It prints nothing, because `if let` needs an `else`'], answer: 0,
        say: 'The pattern `(a, b)` fits every pair, so the `if let` can never skip its body. Normally this is only a warning; the top line turned it into an error.' } },
  ],
  rules: [
    'Irrefutable pattern = always fits (`(a, b)`, `x`). Refutable pattern = may not fit (`Some(x)`, `Ok(n)`).',
    '`let` and function parameters need an irrefutable pattern. `if let`, `while let` and `match` arms take refutable ones.',
    '`let ... else { ... }` takes a refutable pattern. The `else` block must leave with `return`, `break`, `continue` or a panic.',
    '`E0005` = a `let` has a pattern that may not fit. Fix it with `let ... else`, `if let` or `match`.',
  ],
  codes: [
    '`E0005` = the pattern in a plain `let` may not fit some value of its type, so the `let` has no path for that case.',
  ],
  bug: {
    id: 'b1', title: 'A let with a pattern that may not fit', expect: 'E0005',
    brief: 'The program should print 42. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let Ok(n) = "42".parse::<i32>();
    println!("{}", n);
}
`,
    options: [
      { label: 'Write `mut n` instead of `n`', patch: [['let Ok(n) =', 'let Ok(mut n) =']],
        why: '`mut` lets the name change later. It does not change which values fit the pattern: `Err` still has no path.' },
      { label: 'Add an `else` block that returns, after the value', patch: [['.parse::<i32>();', '.parse::<i32>() else {\n        return;\n    };']], expect: { stdout: '42\n' }, correct: true,
        why: '[[`let ... else` gives the `let` a second path]]. If the text is not a number, the `else` block runs and leaves; if it is, `n` holds the number.' },
      { label: 'Write brackets around the pattern: `let (Ok(n)) =`', patch: [['let Ok(n) =', 'let (Ok(n)) =']],
        why: 'Brackets around a pattern do not change its shape. `Ok(n)` still does not fit an `Err`.' },
      { label: 'Write `let Err(n) =` instead', patch: [['let Ok(n) =', 'let Err(n) =']],
        why: 'This swaps the shape, but `Err(n)` is just as refutable: it does not fit an `Ok`.' },
    ],
  },
  sum: {
    ask: 'In your own words: why does a plain let refuse the pattern Some(x), and what can you write instead?',
    ref: 'A plain let needs a pattern that always fits, because it has no second path. Some(x) is refutable: it does not fit None. You can use let else with an else block that leaves, or if let, or match, which all have a path for the value that does not fit.',
    points: ['a plain let needs a pattern that always fits (irrefutable)', 'Some(x) may not fit, so it is refutable', 'use let else, if let or match to give the other case a path'],
  },
};
