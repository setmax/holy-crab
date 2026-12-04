// p2 (19.1): patterns also work in for loops, let, function parameters and closure parameters.
const r = String.raw;
module.exports = {
  id: 'p2', brown: '19.1', title: 'Patterns in parameters and for loops',
  focus: 'In p1 a pattern was a shape for a `match` or a `while let`. You have also used `let (a, b) = t;` since chapter 3. A function parameter, a `for` loop and a closure parameter can use the same kind of shape, so you do not need extra lines to split a pair.',
  hook: {
    id: 'h2', expect: { stdout: '3 4\n' },
    code: r`fn show(p: (i32, i32)) {
    println!("{} {}", p.0, p.1);
}

fn main() {
    show((3, 4));
}
`,
    ask: 'The function reads the pair one number at a time, with `p.0` and `p.1`. The line `let (a, b) = t;` splits a pair in one step. Can the part of `fn show(...)` that takes the pair split it in one step too?',
  },
  worked: [
    { id: 'w2', expect: { stdout: '0 10\n1 20\n2 30\n7\n' },
      code: r`fn f(&(x, y): &(i32, i32)) -> i32 {
    x + y
}

fn main() {
    let v = vec![10, 20, 30];
    for (i, x) in v.iter().enumerate() {
        println!("{} {}", i, x);
    }
    let p = (3, 4);
    println!("{}", f(&p));
}
`,
      read: [
        'In the `for` line, `(i, x)` is a pattern. `enumerate` gives each item as a pair, so `i` gets the position and `x` gets the item.',
        'In `fn f`, the parameter `&(x, y)` is a pattern too. The `&` takes the reference apart, so `x` and `y` are plain numbers, and `f(&p)` passes a reference to the pair `p`.',
        'So a `for` loop, a `let` and a function parameter all take a pattern. The shape rule from p1 works in each of them.',
      ],
      words: [
        ['enumerate', 'An iterator method. It gives each item with its position: first (0, item), then (1, item), and so on.'],
      ] },
  ],
  predict: [
    { id: 'q2', expect: { stdout: '34\n' },
      code: r`fn f(&(x, y): &(i32, i32)) -> i32 {
    x * 10 + y
}

fn main() {
    let p = (3, 4);
    println!("{}", f(&p));
}
`,
      ask: 'What does this program print?',
      options: ['34', '43', '3', '7'], answer: 0,
      say: 'The pattern `&(x, y)` takes the reference apart, so x is 3 and y is 4. Then x * 10 + y = 30 + 4 = 34. 43 swaps the two numbers in the formula. 7 is what the old `x + y` gave. 3 uses only the first number.',
      twin: {
        id: 'q2t', text: true,
        code: r`let pairs = vec![(1, 2), (3, 4)];
let result: Vec<i32> = pairs.iter().map(???).collect();`,
        ask: 'The closure takes ONE item per call, and each item is a reference to a pair. Which closure head takes that reference apart, so that `a` and `b` are plain numbers?',
        options: ['|&(a, b)| a + b', '|a, b| a + b', '|&a, &b| a + b', '|(&a, &b)| a + b'], answer: 0,
        say: '`iter()` gives a reference to each pair. The pattern `&(a, b)` takes that reference apart, so `a` and `b` are plain numbers. Options 2 and 3 give `map` two parameters, but it hands over one item per call. Option 4 puts `&` before each number, but the numbers inside the pair are not references.' } },
  ],
  rules: [
    'A `for` loop, a `let`, a function parameter and a closure parameter all take a pattern, such as `(i, x)`, `(a, b)` or `&(x, y)`.',
    '`&` in a pattern takes a reference apart: `&(x, y)` fits a reference to a pair and gives plain numbers. It does not make a reference.',
    'A pattern with `&` needs a value that is a reference. A plain tuple does not fit it.',
    '`E0308` = the pattern and the value have different types, for example `&(x, y)` against a plain `(i32, i32)`.',
  ],
  codes: [
    '`E0308` = the types do not match. Here: the pattern wants a reference, and the value is a plain tuple.',
  ],
  bug: {
    id: 'b2', title: 'A `&` in the parameter, but the value is not a reference', expect: 'E0308',
    brief: 'The program should print 7. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn f(&(x, y): (i32, i32)) -> i32 {
    x + y
}

fn main() {
    println!("{}", f((3, 4)));
}
`,
    options: [
      { label: 'Write `: &(i32, i32)` as the type', patch: [[': (i32, i32)) -> i32', ': &(i32, i32)) -> i32']],
        why: 'The call still passes a plain tuple, not a reference. The types still do not match.' },
      { label: 'Write `f(&(3, 4))` in `main`', patch: [['f((3, 4))', 'f(&(3, 4))']],
        why: 'The call now passes a reference, but the parameter type is still a plain tuple. The types still do not match.' },
      { label: 'Remove the `&` from the parameter pattern', patch: [['fn f(&(x, y): (i32, i32))', 'fn f((x, y): (i32, i32))']], expect: { stdout: '7\n' }, correct: true,
        why: 'The value is a plain tuple, so the pattern must be a plain tuple too: `(x, y)`. Then x is 3, y is 4, and the sum is 7.' },
      { label: 'Write `*x + *y` in the sum', patch: [['    x + y', '    *x + *y']],
        why: 'Here x and y are plain numbers, so there is nothing to undo with `*`. The problem is the parameter, not the sum.' },
    ],
  },
  sum: {
    ask: 'In your own words: can a function parameter be a pattern? Give one example, and say what the `&` in a pattern does.',
    ref: 'Yes. A function parameter, a closure parameter, a for loop and a let all take a pattern, such as (x, y) or &(x, y). The & in a pattern takes a reference apart: &(x, y) fits a reference to a pair and gives plain numbers. It does not make a reference, so the value must be a reference too.',
    points: ['yes: a function parameter takes a pattern, like (x, y)', 'the & in a pattern takes a reference apart; it does not make one', 'a pattern with & needs a reference value, or the error is E0308'],
  },
};
