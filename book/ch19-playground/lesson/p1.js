// p1 (19.1): a pattern is a shape; `while let` repeats while the value fits the shape.
const r = String.raw;
module.exports = {
  id: 'p1', brown: '19.1', title: 'A pattern is a shape: while let',
  focus: 'You have written patterns since chapter 6: `Some(x)` in a `match` arm, `(a, b)` in a `let`. Now the rule has a name. A pattern is a shape. `while let` keeps looping while a value fits the shape, and stops at the first value that does not.',
  hook: {
    id: 'h1', expect: { stdout: '3\n2\n1\n' },
    code: r`fn main() {
    let mut stack = vec![1, 2, 3];
    loop {
        match stack.pop() {
            Some(top) => println!("{}", top),
            None => break,
        }
    }
}
`,
    ask: 'This loop takes numbers off the end of the list until none are left. Which line decides when the loop stops? It uses five lines to say "while a number comes out, use it". Is there a shorter way to write the same loop?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '3\n2\n1\nempty: 0\n' },
      code: r`fn main() {
    let mut stack = vec![1, 2, 3];
    while let Some(top) = stack.pop() {
        println!("{}", top);
    }
    println!("empty: {}", stack.len());
}
`,
      read: [
        '`Some(top)` is a [[pattern]]: a shape. While the list has numbers, `stack.pop()` gives `Some(number)`, and that fits the shape, so `top` becomes the number.',
        'When the list is empty, `pop` gives `None`. `None` does not fit `Some(top)`, so the loop ends. Nothing else is needed to stop it.',
        'You already used patterns: every `match` arm, every `if let`, and `let (a, b) = pair` each have one. `while let` is the same idea in a loop.',
      ],
      words: [
        ['pattern', 'A shape that a value is tested against, such as `Some(top)` or `(a, b)`. If the value fits, the names in the shape get the matching parts.'],
        ['while let', 'A loop that runs its body each time the value fits the pattern, and ends the first time it does not.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '30\n20\n10\n' },
      code: r`fn main() {
    let mut stack = vec![1, 2, 3];
    while let Some(top) = stack.pop() {
        println!("{}", top * 10);
    }
}
`,
      ask: 'What does this program print?',
      options: ['30, 20, 10', '10, 20, 30', '30 only: the loop stops after one number', '30, 20, 10, then it panics on the empty list'], answer: 0,
      say: '`pop` takes from the end, so the numbers come out as 3, 2, 1, and each is multiplied by 10. After 1 the list is empty, `pop` gives `None`, the pattern does not fit, and the loop ends quietly. There is no panic.',
      twin: {
        id: 'q1t', expect: { stdout: '8\n3\n5\n' },
        code: r`fn main() {
    let mut stack = vec![5, 8];
    while let Some(top) = stack.pop() {
        println!("{}", top);
        if top == 8 {
            stack.push(3);
        }
    }
}
`,
        ask: 'What does this program print?',
        options: ['8, 3, 5', '8, 5', '5, 8, 3', 'It never stops: the loop keeps pushing'], answer: 0,
        say: 'The first `pop` gives 8, which is printed, and 3 is pushed back. The next `pop` gives that 3, then 5. Only the number 8 pushes, and it comes out once, so the list runs dry and the loop ends.' } },
  ],
  rules: [
    'A pattern is a shape that a value is tested against. `match` arms, `if let`, `let` and `while let` all take patterns.',
    '`while let PATTERN = value { ... }` runs the body while the value fits the pattern, and ends at the first value that does not.',
    '`while let Some(x) = stack.pop()` ends when `pop` gives `None`.',
    '`E0308` = the pattern and the value have different types, for example `Some(x)` against a `Vec`.',
  ],
  codes: [
    '`E0308` = the types do not match. Here: the pattern is an `Option` shape and the value is a `Vec`.',
  ],
  bug: {
    id: 'b1', title: 'A pattern against the wrong kind of value', expect: 'E0308',
    brief: 'The loop should print 3, 2, 1. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let mut stack = vec![1, 2, 3];
    while let Some(top) = stack {
        println!("{}", top);
    }
}
`,
    options: [
      { label: 'Write `while let top = stack`', patch: [['while let Some(top) = stack {', 'while let top = stack {']],
        why: 'The name `top` fits every value, so it holds the whole list, not a number. Nothing takes numbers off the list, and `top` is not a number to print.' },
      { label: 'Write `while let Some(top) = &stack`', patch: [['= stack {', '= &stack {']],
        why: '`&stack` is a reference to the whole list, still not an `Option`. The shape `Some(top)` still does not fit it.' },
      { label: 'Write `while let Some(top) = stack.pop()`', patch: [['= stack {', '= stack.pop() {']], expect: { stdout: '3\n2\n1\n' }, correct: true,
        why: '[[The pattern `Some(top)` needs an `Option`]]. `pop` gives `Some(number)` or `None`, so the types match and the loop ends when the list is empty.' },
      { label: 'Write `while let Some(top) = stack.len()`', patch: [['= stack {', '= stack.len() {']],
        why: '`len` gives a plain number, not an `Option`, so the shape `Some(top)` does not fit it either.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is a pattern, and when does a while let loop stop?',
    ref: 'A pattern is a shape that a value is tested against. If the value fits the shape, the names in the pattern get the matching parts. A while let loop keeps running while the value fits the pattern and stops the first time it does not, for example when pop gives None.',
    points: ['a pattern is a shape that a value is tested against', 'while let repeats while the value fits the pattern', 'it stops at the first value that does not fit, such as None'],
  },
};
