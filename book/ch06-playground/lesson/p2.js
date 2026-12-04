// p2 (6.1): Option<T>, Some, None: why it exists, and why Option<i32> is not i32. E0277 (add an Option), E0308 (annotation). Opening an Option is p3.
const r = String.raw;
const FIRST = r`fn first_big(a: i32, b: i32) -> Option<i32> {
    if a > 10 {
        Some(a)
    } else if b > 10 {
        Some(b)
    } else {
        None
    }
}
`;
module.exports = {
  id: 'p2', brown: '6.1', title: 'Option: a value, or nothing',
  focus: 'Some questions have no answer. Rust has no `null`. It has [[Option]]: a value that is `Some(answer)` or `None`, and the type tells you which kind of value you hold.',
  hook: {
    id: 'h1', expect: { stdout: '1\n-1\n' },
    code: r`fn index_of_five(a: i32, b: i32, c: i32) -> i32 {
    if a == 5 {
        0
    } else if b == 5 {
        1
    } else if c == 5 {
        2
    } else {
        -1
    }
}

fn main() {
    println!("{}", index_of_five(1, 5, 3));
    println!("{}", index_of_five(1, 2, 3));
}
`,
    ask: 'The function gives the place of the 5, or `-1` when there is no 5. What does the program print? Now think of a function that looks for a temperature, where `-1` is a real answer. Can the caller tell "not found" from a real answer? Is there a type that says "maybe nothing"?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'Some(5) None\nSome(20)\nNone\n' },
      code: FIRST + r`
fn main() {
    let x: Option<i32> = Some(5);
    let y: Option<i32> = None;
    println!("{:?} {:?}", x, y);
    println!("{:?}", first_big(3, 20));
    println!("{:?}", first_big(1, 2));
}
`,
      read: [
        '`Option<i32>` is an enum from the standard library with two variants: `Some(value)` and `None`. Read `<i32>` as "of what": an `Option` of `i32`.',
        '`None` holds nothing: it means "there is no answer". `Some(20)` holds the answer. `first_big` gives `Some(...)` when it finds a number bigger than 10, and `None` when it does not.',
        'You do not need a `use` line: `Option`, `Some` and `None` are always there. Rust has no `null`; the type says when a value may be missing.',
      ],
      words: [
        ['Option', 'An enum with two variants: `Some(value)` when there is a value, and `None` when there is not. `Option<i32>` is read "an Option of i32".'],
      ] },
    { id: 'w2', text: true,
      code: r`i32           a number. It is always there.
Option<i32>   Some(number)  or  None.   It may be missing.

100 + 20            fine: two numbers
100 + Some(20)      not allowed: a number plus a "maybe a number"

Some(20) is not 20.  To use the 20 you have to open the Option first.
`,
      read: [
        'An `i32` and an `Option<i32>` are two different types. Rust does not turn one into the other for you.',
        'That is the point: if a value may be missing, the compiler makes you deal with the missing case before you use it. With `null` in other languages, forgetting this check is a bug that shows up while the program runs.',
        'This part shows the two types and what goes wrong when you mix them. Opening an `Option` to get the number out is the next job.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0277',
      code: FIRST + r`
fn main() {
    println!("{}", 100 + first_big(3, 20));
}
`,
      ask: 'This is the worked example with one change: the program now adds 100 to the result of `first_big(3, 20)`. What happens?',
      options: ['It prints `120`', 'It prints `Some(120)`', 'It does not compile: a number and an `Option<i32>` cannot be added', 'It prints `100`, because `Some(20)` counts as nothing'], answer: 2,
      say: '`first_big(3, 20)` gives `Some(20)`, which is an `Option<i32>`, not a number. `+` is defined for two numbers, not for a number and an `Option`, so the build stops with `E0277`.',
      twin: {
        id: 'q1t', expect: 'E0277',
        code: r`fn main() {
    let a: u8 = 7;
    let b: Option<u8> = Some(3);
    let total = a + b;
    println!("{}", total);
}
`,
        ask: 'Different types, same rule. What happens?',
        options: ['It prints `10`', 'It prints `Some(10)`', 'It prints `7`', 'It does not compile: `u8` and `Option<u8>` are different types, so `+` does not work'], answer: 3,
        say: '`b` is `Some(3)`, an `Option<u8>`. Adding it to a `u8` is the same mistake as in the first card, so the build stops with `E0277`.' } },
    { id: 'q2', text: true,
      code: r`fn find_user(id: u32) -> ??? {
    // sometimes there is a user name, sometimes there is no such user
}
`,
      ask: 'Which return type says "a name as a `String`, or nothing"?',
      options: ['`String`, and give back an empty text when there is no user', '`Option<String>`', '`Some<String>`', '`i32`, and give back -1 when there is no user'], answer: 1,
      say: '`Option<String>` is `Some(name)` when there is a user and `None` when there is not. An empty text could be a real name, and `-1` is not even a `String`: the type would not say "maybe nothing".' },
  ],
  rules: [
    '`Option<T>` is an enum from the standard library: `Some(value)` or `None`. Read `<i32>` as "of what".',
    '`None` replaces `null`: it says there is no value, and the type says a value may be missing.',
    '`Option<i32>` is a different type from `i32`: you cannot add them, and you cannot pass one where the other is wanted.',
    'To use the value inside `Some` you have to open the `Option` first.',
    '`E0277` = the types cannot be added. `E0308` = a value has a different type than the one written.',
  ],
  codes: [
    '`E0277` = the operation does not work for these two types, such as `i32 + Option<i32>`.',
    '`E0308` = a value has a different type than the type written for it, such as `Some(5)` for an `i32`.',
  ],
  bug: {
    id: 'b1', title: 'Some(5) in an i32 variable', expect: 'E0308',
    brief: 'The program should print `Some(5)`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let x: i32 = Some(5);
    println!("{:?}", x);
}
`,
    options: [
      { label: 'Change `{:?}` to `{}`', patch: [['{:?}', '{}']],
        why: 'The error is about the type of `x`, not about how it is printed. `x` is still an `Option` stored in an `i32` variable.' },
      { label: 'Change `i32` to `i64`', patch: [['x: i32', 'x: i64']],
        why: 'The number type is not the problem. `Some(5)` is not a number of any size, it is an `Option`.' },
      { label: 'Change `Some(5)` to `5`', patch: [['Some(5)', '5']],
        why: 'This makes the types agree, but the program then prints `5`, not `Some(5)`, and there is no `Option` any more.' },
      { label: 'Change `i32` to `Option<i32>`', patch: [['x: i32', 'x: Option<i32>']], expect: { stdout: 'Some(5)\n' }, correct: true,
        why: 'The value is an `Option` of a number, so the [[type]] written for `x` must say so: `Option<i32>`.' },
    ],
  },
  sum: {
    ask: 'In your own words: why does Rust have `Option` instead of `null`, and why can you not add an `Option<i32>` to an `i32`?',
    ref: '`Option<T>` is `Some(value)` or `None`, so the type says a value may be missing. There is no `null`. An `Option<i32>` and an `i32` are different types, so you cannot add them; you have to open the `Option` first, and that makes you deal with the missing case.',
    points: ['Option is Some(value) or None; the type says it may be missing', 'Option<i32> is a different type from i32 (E0277 when added)', 'you must open the Option before using the value'],
  },
};
