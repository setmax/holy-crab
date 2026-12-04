// p12 (20.5): macro_rules! — a rule matches the call and writes code. Compile error text: "no rules expected".
const r = String.raw;
module.exports = {
  id: 'p12', brown: '20.5', title: 'macro_rules!: code that writes code',
  focus: 'You have called macros since chapter 1: `println!`, `vec!`, `assert_eq!`. The `!` marks them. A [[macro]] is not a function. It matches the shape of the call and writes code before the program is compiled, which is how `vec!` can take any number of items.',
  hook: {
    id: 'h1', expect: { stdout: '3 5\n' },
    code: r`fn main() {
    let a = vec![1, 2, 3];
    let b = vec![1, 2, 3, 4, 5];
    println!("{} {}", a.len(), b.len());
}
`,
    ask: 'The first `vec!` takes three items and the second takes five. A normal function has a fixed list of parameters. How can one name take any number of items?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '16\n9\n' },
      code: r`macro_rules! square {
    ($x:expr) => {
        $x * $x
    };
}

fn main() {
    println!("{}", square!(4));
    println!("{}", square!(2 + 1));
}
`,
      read: [
        '`macro_rules! square` makes a macro with one rule: pattern `($x:expr)` on the left, code to write on the right. `$x:expr` matches any one expression and calls it `$x`.',
        '`square!(4)` becomes `4 * 4`, so it prints 16. The macro runs at compile time and the result is checked like code you wrote by hand.',
        '`square!(2 + 1)` prints 9, not 5: `$x` holds the whole expression `2 + 1`, so the result is `(2 + 1) * (2 + 1)`.',
      ],
      words: [
        ['macro', 'A name ending in `!` that matches the shape of its call and writes code at compile time. `macro_rules!` is how you define your own.'],
        ['macro_rules!', 'The way to define a macro: a list of rules, each with a pattern for the call and the code to write. `$x:expr` in a pattern matches one expression.'],
      ] },
    { id: 'w2', text: true,
      code: r`square!(4)       -> rule ($x:expr)  $x = 4        -> writes  4 * 4
square!(2 + 1)   -> rule ($x:expr)  $x = 2 + 1    -> writes  (2 + 1) * (2 + 1)
square!(3, 4)    -> no rule has a comma         -> compile error
`,
      read: [
        'Read each line as: the call, the rule that matches, what `$x` holds, the code written.',
        'The expression stays in one piece, which is why the second line keeps its brackets.',
        'If no rule matches the call, the compiler stops. The third line shows it.',
      ] },
    { id: 'w3', text: true,
      code: r`macro_rules! my_vec {
    ($($x:expr),*) => {
        {
            let mut v = Vec::new();
            $(v.push($x);)*
            v
        }
    };
}

my_vec![1, 2]      -> $($x:expr),* matches 1 and 2, so $x repeats twice
$(v.push($x);)*    -> writes v.push(1); then v.push(2);
the block ends     -> gives v, a Vec holding 1 and 2
`,
      read: [
        'The pattern `$($x:expr),*` matches any number of expressions, with a comma between them. The call `my_vec![1, 2]` has two, so the [[repetition]] matches twice.',
        'On the right, `$(v.push($x);)*` writes one `v.push(...)` line for each match. So `1` gives `v.push(1);` and `2` gives `v.push(2);`.',
        'The block ends with `v`, so `my_vec![1, 2]` is a Vec holding 1 and 2. A call with three items writes three pushes, with no change to the rule.',
      ],
      words: [
        ['repetition', '`$( ... ),*` in a pattern matches the inside any number of times, with commas between. `$( ... )*` on the right writes its inside once for each match.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '12\n' },
      code: r`macro_rules! double {
    ($x:expr) => {
        $x + $x
    };
}

fn main() {
    println!("{}", double!(3) * 2);
}
`,
      ask: 'What does this program print?',
      options: ['9', '12', '6', 'It does not compile'], answer: 1,
      say: 'The macro writes one whole expression `3 + 3`, and that expression is then multiplied by 2: (3 + 3) * 2 = 12. The result does not mix with the code around it the way text pasting would (3 + 3 * 2 = 9).',
      twin: {
        id: 'q1t', expect: { stdout: '18\n' },
        code: r`macro_rules! triple {
    ($x:expr) => {
        $x + $x + $x
    };
}

fn main() {
    println!("{}", triple!(2) * 3);
}
`,
        ask: 'Different macro, same idea. What does this program print?',
        options: ['12', '8', '18', '7'], answer: 2,
        say: '`triple!(2)` is one expression, 2 + 2 + 2 = 6. Then 6 * 3 = 18. A copy-and-paste of the text would give 2 + 2 + 2 * 3 = 10.' } },
    { id: 'q2', text: true,
      code: '',
      ask: 'Which one can a macro do that a normal function cannot?',
      options: ['Take a different number of arguments on each call', 'Be called without the `!`', 'Run only after the program has started', 'Skip the type checker on the code it writes'], answer: 0,
      say: 'A macro matches the shape of the call, so it can accept any count (`vec![1, 2]`, `vec![1, 2, 3]`). Its output is still type-checked like code you wrote.' },
    { id: 'q3', text: true,
      code: '',
      ask: 'In one file, `main` calls `square!(4)` on line 2, and `macro_rules! square { ... }` is written on line 20, below `main`. What happens?',
      options: ['It compiles: the order of items does not matter', 'It does not compile: a macro must be written above the place where it is used', 'It compiles, but only in release mode', 'It prints 16 only after `main` ends'], answer: 1,
      say: 'Unlike functions, a `macro_rules!` macro can only be used after the line that defines it. The compiler says it cannot find the macro.' },
  ],
  rules: [
    '`macro_rules! name { (pattern) => { code }; }` defines a macro. Call it with `name!(...)`.',
    '`$x:expr` matches one expression and keeps it whole, so `square!(2 + 1)` is 9.',
    'A macro is written above its first use, and it runs at compile time, before type checking.',
    'If no rule matches the call, the compiler says `no rules expected ...` and stops.',
  ],
  codes: [],
  bug: {
    id: 'b1', title: 'A call that no rule matches', expect: 'err:no rules expected',
    brief: 'The program should print 3. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`macro_rules! pair_sum {
    ($a:expr, $b:expr) => {
        $a + $b
    };
}

fn main() {
    println!("{}", pair_sum!(1; 2));
}
`,
    options: [
      { label: 'Write the call as `pair_sum!(1 2)`', patch: [['pair_sum!(1; 2)', 'pair_sum!(1 2)']],
        why: 'The rule has a comma between the two expressions. A space still gives the rule nothing to match.' },
      { label: 'Write a comma in the call: `pair_sum!(1, 2)`', patch: [['pair_sum!(1; 2)', 'pair_sum!(1, 2)']], expect: { stdout: '3\n' }, correct: true,
        why: '[[The call must match the pattern]]: expression, comma, expression. Then the macro writes `1 + 2`.' },
      { label: 'Use square brackets: `pair_sum![1; 2]`', patch: [['pair_sum!(1; 2)', 'pair_sum![1; 2]']],
        why: 'The kind of bracket around the call does not change what is inside. The semicolon still has no place in the pattern.' },
      { label: 'Add a third value: `pair_sum!(1; 2; 3)`', patch: [['pair_sum!(1; 2)', 'pair_sum!(1; 2; 3)']],
        why: 'More tokens do not help. The pattern has no place for a semicolon at all.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does a macro_rules! rule do when you call the macro, and why can a macro take a different number of arguments each time?',
    ref: 'A macro matches the call against its rules. The first rule whose pattern fits writes the code on its right side, at compile time, with the matched parts filled in. Because the pattern describes the shape of the call and not a fixed parameter list, one macro can accept different shapes and counts.',
    points: ['it matches the call against the pattern of a rule', 'it writes code at compile time with the matched parts filled in', 'the pattern describes a shape, so the count of arguments can vary'],
  },
};
