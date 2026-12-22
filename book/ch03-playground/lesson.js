// Chapter 3 "Start" (Brown 1.2-1.3 and 3.1-3.5; ch2 is cut). Plan: the chapter plan (private). Shape: see build.js.
// Rules: only taught Rust (check-taught.js, map mode), numbers and bools only (no String/&str types), hints are questions.
const r = String.raw;

module.exports = [
  // ------------------------------------------------------------------ p1  first program
  {
    id: 'p1', brown: '1.2, 1.3', title: 'Your first program',
    focus: 'Every Rust program starts at fn main. println! prints a line. A tool called Cargo builds and runs bigger projects.',
    hook: {
      id: 'h1', expect: { stdout: 'Hello, world!\nI am learning Rust.\n' },
      code: r`fn main() {
    println!("Hello, world!");
    println!("I am learning Rust.");
}
`,
      ask: 'You have never seen Rust. Read this program like English. What do you think it prints, and in what order?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'Two plus three is 5\n' },
        code: r`fn main() {
    println!("Two plus three is {}", 2 + 3);
}
`,
        read: [
          '`fn main` is where every Rust program starts. The code between the curly braces runs top to bottom.',
          '`println!` prints one line. The `!` means it is a macro: a helper the compiler expands into longer code for you.',
          '`{}` in the text is a hole. The value after the comma fills it. Here `2 + 3` is worked out first, so the hole shows 5.',
        ],
        words: [['macro', 'A name that ends in `!`. It looks like a function call, but the compiler writes the longer code behind it.']] },
      { id: 'w2', expect: { stdout: 'cargo run prints this\n' },
        code: r`// What cargo does for you in a real project (read only; this page compiles single files):
//   cargo new hello     makes a folder with Cargo.toml and src/main.rs
//   cargo build         compiles the project
//   cargo run           compiles it and runs it
fn main() {
    println!("cargo run prints this");
}
`,
        read: [
          'A real Rust project is a folder. `Cargo.toml` names it, and `src/main.rs` holds the code.',
          '`cargo new` makes that folder. `cargo build` only compiles. `cargo run` compiles and then runs.',
          'Cargo is a tool you run in the terminal, so you will not practise it on this page. You only need to know what the three commands do.',
        ],
        words: [['Cargo', 'Rust\'s build tool. It creates projects, compiles them and runs them.']] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '1 and 2\n6\n' },
        code: r`fn main() {
    println!("{} and {}", 1, 2);
    println!("{}", 10 - 4);
}
`,
        ask: 'What does this program print?',
        options: ['1 and 2\n10 - 4', '{} and {}\n6', '1 and 2\n6', 'It does not compile'], answer: 2,
        say: 'The first `{}` takes the first value after the comma and the second `{}` takes the second. `10 - 4` is worked out before it is printed, so the second line shows 6.',
        twin: {
          id: 'q1t', expect: { stdout: '7-8\n15\n' },
          code: r`fn main() {
    println!("{}-{}", 7, 8);
    println!("{}", 3 * 5);
}
`,
          ask: 'What does this program print?',
          options: ['7-8\n3 * 5', '7-8\n15', '{}-{}\n15', '78\n15'], answer: 1,
          say: 'The two holes are filled in order, with the dash kept between them. `3 * 5` is worked out first, so the second line shows 15.' } },
    ],
    rules: [
      'Every program starts at `fn main`.',
      '`println!` prints one line. The `!` marks a macro.',
      '`{}` in the text is filled by the values after the comma, in order.',
      'Each line of code inside `fn main` ends with `;`.',
      '`E0423` = you wrote `println(...)` like a function. Add the `!`.',
    ],
    bug: {
      id: 'b1', title: 'The missing mark', expect: 'E0423',
      brief: 'This program should print one line. The compiler stops it. Read the error first, then pick the fix.',
      code: r`fn main() {
    println("Hello, Rust!");
}
`,
      options: [
        { label: 'Change `println` to `print`', patch: [['println(', 'print(']], expect: 'E0423',
          why: '`print` is also a macro, so it needs the `!` too. Renaming it does not remove the problem.' },
        { label: 'Put the `!` right after the name: `println!(...)`', patch: [['println(', 'println!(']], expect: 'ok', correct: true,
          why: 'Macros are called with a `!`. The compiler even suggests it in the help line.' },
        { label: 'Use curly braces instead of parentheses', patch: [['println("Hello, Rust!");', 'println{"Hello, Rust!"};']], expect: 'err',
          why: 'The braces do not fix the missing `!`. Without it `println` is still not a macro call.' },
        { label: 'Remove the quotes around the text', patch: [['"Hello, Rust!"', 'Hello, Rust!']], expect: 'err',
          why: 'The quotes mark text. Without them Rust reads the words as code. The `!` is still missing too.' },
      ],
    },
    sum: {
      ask: 'In your own words: what do `fn main` and `println!` do, and what is the difference between `cargo build` and `cargo run`?',
      ref: '`fn main` is where the program starts. `println!` prints a line of text, and `{}` holes get filled with values. `cargo build` only compiles the project. `cargo run` compiles it and then runs it.',
      points: ['`fn main` is the start of the program', '`println!` prints a line; `{}` is filled by a value', '`cargo build` compiles only; `cargo run` compiles and runs'],
    },
  },

  // ------------------------------------------------------------------ p2  variables
  {
    id: 'p2', brown: '3.1', title: 'Variables: let, mut, shadowing, const',
    focus: 'A variable cannot change unless you write mut. Shadowing makes a new variable with the same name. const is a fixed value with a written type.',
    hook: {
      id: 'h2', expect: { stdout: 'Score: 10\nScore: 15\nScore: 18\n' },
      code: r`fn main() {
    println!("Score: {}", 10);
    println!("Score: {}", 10 + 5);
    println!("Score: {}", 10 + 5 + 3);
}
`,
      ask: 'Every line starts again from the number 10. If the score changes as the game goes on, what would you want to be able to do?',
    },
    worked: [
      { id: 'w3', expect: { stdout: 'Start: 10\nNow: 15\n' },
        code: r`fn main() {
    let mut total = 10;
    println!("Start: {}", total);
    total = total + 5;
    println!("Now: {}", total);
}
`,
        read: [
          '`let total = 10;` makes a variable: a name that holds a value. Variables cannot change by default.',
          '`mut` (short for mutable) allows the value to change. Without it, `total = total + 5;` would be refused.',
          'Reading it top to bottom: total starts at 10, then it becomes 15, so the second line prints 15.',
        ],
        words: [['variable', 'A name that holds a value.'], ['mutable', 'Able to change. `mut` is how you ask for it.']] },
      { id: 'w4', expect: { stdout: '5\n10\n' },
        code: r`fn main() {
    let x = 5;
    println!("{}", x);
    let x = x * 2;
    println!("{}", x);
}
`,
        read: [
          'The second `let x` makes a brand new variable that happens to have the same name. This is called shadowing.',
          'The new `x` is worked out from the old one: 5 * 2 is 10. After that line, `x` means the new one.',
          'Shadowing is not `mut`: the old `x` was never changed. A new one took over its name.',
        ],
        words: [['shadowing', 'A new `let` with a name that already exists. The new variable hides the old one.']] },
      { id: 'w5', expect: { stdout: '100\n' },
        code: r`const MAX_SCORE: u32 = 100;

fn main() {
    println!("{}", MAX_SCORE);
}
`,
        read: [
          '`const` makes a fixed value. It can never change, and it can never be `mut`.',
          'A `const` must have its type written after a colon. {{early:scalar-types}}',
          'By habit the name is in CAPITAL LETTERS with underscores, and it can be written outside `fn main`.',
        ],
        words: [['const', 'A value fixed for the whole program. Its type must be written.']] },
    ],
    predict: [
      { id: 'q2', expect: 'E0384',
        code: r`fn main() {
    let count = 3;
    println!("{}", count);
    count = count + 1;
    println!("{}", count);
}
`,
        ask: 'Will this compile?',
        options: ['It compiles and prints 3 then 4', 'It compiles but prints 3 then 3', 'It does not compile: count cannot change', 'It compiles and prints 4 then 4'], answer: 2,
        say: '`count` was made with `let` and no `mut`, so it cannot be given a new value. The error is E0384: assigned twice to an immutable variable.',
        twin: {
          id: 'q2t', expect: { stdout: '7\n8\n' },
          code: r`fn main() {
    let mut level = 7;
    println!("{}", level);
    level = level + 1;
    println!("{}", level);
}
`,
          ask: 'What happens with this program?',
          options: ['It prints 7 then 8', 'It does not compile: level cannot change', 'It prints 7 then 7', 'It does not compile: mut is not allowed on numbers'], answer: 0,
          say: 'This one has `mut`, so `level` may change. The first line prints 7, then level becomes 8 and the second line prints 8.' } },
      { id: 'q3', expect: { stdout: '4\n12\n' },
        code: r`fn main() {
    let n = 4;
    println!("{}", n);
    let n = n * 3;
    println!("{}", n);
}
`,
        ask: 'What does this program print?',
        options: ['4\n4', '4\n12', 'It does not compile: n cannot be changed', '12\n12'], answer: 1,
        say: 'The second `let n` is shadowing. It makes a new `n` worked out from the old one, 4 * 3 = 12. The first `println!` ran before that, so it still shows 4.',
        twin: {
          id: 'q3t', expect: { stdout: '9\n7\n' },
          code: r`fn main() {
    let v = 9;
    println!("{}", v);
    let v = v - 2;
    println!("{}", v);
}
`,
          ask: 'What does this program print?',
          options: ['9\n9', '9\n7', 'It does not compile: v cannot be changed', '7\n7'], answer: 1,
          say: 'Shadowing again: the second `let v` is a new variable, 9 - 2 = 7. The line before it printed the old value, 9.' } },
    ],
    rules: [
      'A variable made with `let` cannot change. Add `mut` to allow it.',
      'Shadowing = a new `let` with an old name. It makes a new variable; nothing is changed.',
      '`const` is fixed. It needs a written type and, by habit, a CAPITAL name.',
      '`E0384` = you gave a new value to a variable that is not `mut`.',
    ],
    bug: {
      id: 'b2', title: 'The counter that will not count', expect: 'E0384',
      brief: 'A lap counter should print 1 and then 2. The compiler stops it. Read the error first, then pick the fix.',
      code: r`fn main() {
    let lap = 1;
    println!("{}", lap);
    lap = lap + 1;
    println!("{}", lap);
}
`,
      options: [
        { label: 'Change `lap + 1` to `lap + 2`', patch: [['lap = lap + 1;', 'lap = lap + 2;']], expect: 'E0384',
          why: 'The problem is not the number. A variable made without `mut` cannot be given any new value.' },
        { label: 'Write `const lap = 1;`', patch: [['let lap = 1;', 'const lap = 1;']], expect: 'err',
          why: '`const` needs a written type, and a `const` can never change anyway, so it is the opposite of what the counter needs.' },
        { label: 'Write `let mut lap = 1;`', patch: [['let lap = 1;', 'let mut lap = 1;']], expect: 'ok', correct: true,
          why: '`mut` allows the value to change, so `lap = lap + 1;` is allowed.' },
        { label: 'Remove the first `println!`', patch: [['    println!("{}", lap);\n    lap', '    lap']], expect: 'E0384',
          why: 'Printing was never the problem. The line that gives `lap` a new value is the one being refused.' },
      ],
    },
    sum: {
      ask: 'In your own words: when do you need `mut`, and how is shadowing different from `mut`?',
      ref: 'You need `mut` when a variable must get a new value later. Shadowing is a new `let` with the same name: it makes a new variable that hides the old one, so nothing is changed in the old one. Shadowing can also change the value by working it out from the old one.',
      points: ['`mut` allows the same variable to change', 'shadowing makes a new variable with the same name', 'without `mut`, giving a new value is an error'],
    },
  },

  // ------------------------------------------------------------------ p3  number types
  {
    id: 'p3', brown: '3.2', title: 'Number types and overflow',
    focus: 'Whole numbers are i (can be negative) or u (never negative) plus a number that sets how big they can get. f64 has decimals. A number that is too big for its type overflows.',
    hook: {
      id: 'h3', expect: { stdout: '3\n3\n' },
      code: r`fn main() {
    println!("{}", 7 / 2);
    println!("{}", 9 / 3);
}
`,
      ask: 'The second line is easy. What do you think the first line prints? Many people expect 3.5.',
    },
    worked: [
      { id: 'w6', expect: { stdout: '200 -5000000000\n' },
        code: r`fn main() {
    let small: u8 = 200;
    let big: i64 = -5000000000;
    println!("{} {}", small, big);
}
`,
        read: [
          'The letter says if a number can be negative: `i` (signed) can, `u` (unsigned) never can. The number says how many bits it uses (a bit is one 0 or 1; more bits hold bigger numbers).',
          '`u8` holds 0 to 255. `i64` holds very big numbers, positive and negative. `i32` is what Rust picks when you write no type.',
          'The type goes after a colon: `let small: u8 = 200;`. If the value does not fit the type, the compiler says so.',
        ],
        words: [['signed', 'Can be negative. `i8`, `i32`, `i64` are signed.'], ['unsigned', 'Never negative. `u8`, `u32`, `u64` are unsigned.']] },
      { id: 'w7', expect: { stdout: '2.5 true R\n' },
        code: r`fn main() {
    let price: f64 = 2.5;
    let ready: bool = true;
    let letter: char = 'R';
    println!("{} {} {}", price, ready, letter);
}
`,
        read: [
          '`f64` is a number with decimals. `f32` is the smaller version. If you write no type, Rust picks `f64`.',
          '`bool` has only two values: `true` and `false`.',
          '`char` is exactly one letter, digit or symbol, written in single quotes: `\'R\'`.',
        ],
        words: [['float', 'A number with a decimal part, like 2.5.']] },
      { id: 'w8', expect: { stdout: '3\n2\n3.4\n' },
        code: r`fn main() {
    println!("{}", 17 / 5);
    println!("{}", 17 % 5);
    println!("{}", 17.0 / 5.0);
}
`,
        read: [
          'Dividing whole numbers gives a whole number: the decimal part is cut off. So 17 / 5 is 3.',
          '`%` gives the remainder. 17 divided by 5 is 3, and 2 is left over.',
          'If you want decimals, use numbers with a decimal point: 17.0 / 5.0 is 3.4. Round brackets work as in school: what is inside happens first.',
        ],
        words: [] },
      { id: 'w9', expect: { stdout: '4\n255\n' },
        code: r`fn main() {
    let x: u8 = 250;
    println!("{}", x.wrapping_add(10));
    println!("{}", x.saturating_add(10));
}
`,
        read: [
          '`u8` stops at 255. Adding 10 to 250 does not fit: this is called overflow.',
          'While you learn, your programs are built in debug mode, with extra safety checks switched on. When the numbers are only known while the program runs, a plain `x + 10` that overflows stops it at once with a message. That stop is called a panic. (If the compiler can already see the overflow, it refuses to build the program instead.)',
          'If you want a different result, ask for it. The dot calls a ready-made tool that belongs to a number: `x.wrapping_add(10)` goes round to 4, and `x.saturating_add(10)` stays at the top, 255.',
        ],
        words: [['overflow', 'The result is too big (or too small) for the type.'], ['panic', 'The program stops right away and prints an error message.']] },
      { id: 'w10', text: true,
        code: `let a: i32 = 100000;
let b: i32 = 100000;

let wrong = (a * b) as i64;      // error: this arithmetic operation will overflow
let right = (a as i64) * (b as i64);   // 10000000000

rule: \`as\` changes the type of ONE value; it cannot rescue math that already overflowed
`,
        read: [
          "The multiplication happens first, in i32, and the answer does not fit. Only then does `as i64` run, which is too late.",
          "Here the compiler sees both numbers and refuses the program. If the compiler could not see the numbers, the same line would panic with \"attempt to multiply with overflow\" in a debug build, and print a wrong number in a release build.",
          "Change the type of each value first, then do the math: `(a as i64) * (b as i64)`.",
        ],
        words: [] },
    ],
    predict: [
      { id: 'q4', expect: { stdout: '3\n2\n' },
        code: r`fn main() {
    println!("{}", 23 / 7);
    println!("{}", 23 % 7);
}
`,
        ask: 'What does this program print?',
        options: ['3.28\n2', '3\n2', '3\n3', '2\n3'], answer: 1,
        say: 'Whole numbers divide to a whole number: 7 fits into 23 three times, so 23 / 7 is 3. The remainder is 23 - 21 = 2.',
        twin: {
          id: 'q4t', expect: { stdout: '6\n1\n' },
          code: r`fn main() {
    println!("{}", 19 / 3);
    println!("{}", 19 % 3);
}
`,
          ask: 'What does this program print?',
          options: ['6.33\n1', '6\n3', '6\n1', '1\n6'], answer: 2,
          say: '3 fits into 19 six times (18), so 19 / 3 is 6. What is left over is 1, so 19 % 3 is 1.' } },
      { id: 'q5', expect: 'err:will overflow',
        code: r`fn main() {
    let x: u8 = 255;
    let y = x + 1;
    println!("{}", y);
}
`,
        ask: 'What happens with this program?',
        options: ['It prints 0', 'It prints 256', 'It compiles and panics when it runs', 'It does not compile: the compiler sees that it overflows'], answer: 3,
        say: 'The compiler can see that 255 + 1 does not fit in `u8`, so it refuses to build the program. When the numbers are only known while running, the program compiles and then panics instead.',
        twin: {
          id: 'q5t', expect: 'err:will overflow',
          code: r`fn main() {
    let big: i8 = 127;
    let next = big + 1;
    println!("{}", next);
}
`,
          ask: 'What happens with this program?',
          options: ['It does not compile: the compiler sees that it overflows', 'It prints -128', 'It prints 128', 'It compiles and panics when it runs'], answer: 0,
          say: '`i8` stops at 127. The compiler sees that 127 + 1 does not fit and refuses to build it.' } },
    ],
    rules: [
      '`i` = can be negative, `u` = never negative, the number = bits. `u8` is 0 to 255. With no type Rust picks `i32` and `f64`.',
      '`bool` is `true` or `false`. `char` is one character in single quotes.',
      '`/` on whole numbers cuts the decimals. `%` is the remainder.',
      'Overflow: a plain `+` panics in debug mode. `wrapping_add` goes round. `saturating_add` stops at the top.',
      '`E0308` = the types do not match. `E0277` = this `+` cannot add a `u32` to a `u8`. Both sides of `+` must be the same type.',
    ],
    bug: {
      id: 'b3', title: 'Two sizes of number', expect: 'E0308',
      brief: 'This program adds two numbers. The compiler stops it. Read the error first, then pick the fix.',
      code: r`fn main() {
    let a: u8 = 10;
    let b: u32 = 20;
    println!("{}", a + b);
}
`,
      options: [
        { label: 'Swap the order: `b + a`', patch: [['a + b', 'b + a']], expect: 'E0308',
          why: 'The order does not matter. A `u8` and a `u32` are still different types, so they cannot be added.' },
        { label: 'Change `+` to `*`', patch: [['a + b', 'a * b']], expect: 'E0308',
          why: 'Multiplying has the same rule: both sides must be the same type.' },
        { label: 'Give both the same type: `let a: u32 = 10;`', patch: [['let a: u8 = 10;', 'let a: u32 = 10;']], expect: 'ok', correct: true,
          why: 'Now both are `u32`, so the two can be added.' },
        { label: 'Add `mut` to both variables', patch: [['let a: u8', 'let mut a: u8'], ['let b: u32', 'let mut b: u32']], expect: 'E0308',
          why: '`mut` is about changing a value later. It does nothing about the types being different.' },
      ],
    },
    sum: {
      ask: 'In your own words: what do `i` and `u` mean in a type like `i32` or `u8`, and what is overflow?',
      ref: '`i` means the number can be negative and `u` means it can never be negative. The number is how many bits the type uses, which sets how big it can get. Overflow is when a result does not fit in the type: in debug mode the program panics, unless you ask for wrapping or saturating.',
      points: ['`i` can be negative, `u` cannot', 'the number of bits sets the biggest value', 'overflow = the result does not fit; debug mode panics'],
    },
  },

  // ------------------------------------------------------------------ p4  tuples and arrays
  {
    id: 'p4', brown: '3.2', title: 'Tuples and arrays',
    focus: 'A tuple groups a few values that can be different types. An array holds many values of one type, in a fixed length. Arrays count from 0.',
    hook: {
      id: 'h4', expect: { stdout: '30 20 10\n' },
      code: r`fn main() {
    let width = 30;
    let height = 20;
    let depth = 10;
    println!("{} {} {}", width, height, depth);
}
`,
      ask: 'Three numbers that belong together live in three separate variables. If a box had 100 measurements, what would you want instead?',
    },
    worked: [
      { id: 'w10', expect: { stdout: '500\n500 6.4 true\n' },
        code: r`fn main() {
    let point: (i32, f64, bool) = (500, 6.4, true);
    println!("{}", point.0);
    let (a, b, c) = point;
    println!("{} {} {}", a, b, c);
}
`,
        read: [
          'A tuple groups a few values in round brackets. The values may have different types, and the length never changes.',
          '`point.0` is the first value, `point.1` the second, and so on. Counting starts at 0.',
          '`let (a, b, c) = point;` pulls the tuple apart into three variables in one line. A name that starts with `_` tells Rust that you will not use it.',
        ],
        words: [['tuple', 'A fixed group of values, possibly of different types.'], ['destructuring', 'Pulling a tuple apart into separate variables.']] },
      { id: 'w11', expect: { stdout: '28\n0\n' },
        code: r`fn main() {
    let days: [i32; 4] = [31, 28, 31, 30];
    println!("{}", days[1]);
    let zeros = [0; 3];
    println!("{}", zeros[2]);
}
`,
        read: [
          'An array holds many values in square brackets. Every value has the same type, and the length is fixed.',
          '`days[1]` is the second value, 28. The number in the brackets is the index, and it starts at 0.',
          '`[0; 3]` is a shortcut for `[0, 0, 0]`: the value, then how many times to repeat it. The type `[i32; 4]` says the type and the length.',
        ],
        words: [['array', 'Many values of one type with a fixed length.'], ['index', 'The position of an item. The first item is index 0.']] },
    ],
    predict: [
      { id: 'q6', expect: { stdout: '7 12\n' },
        code: r`fn main() {
    let t = (7, 3, 9);
    let (x, y, z) = t;
    println!("{} {}", t.0, y + z);
}
`,
        ask: 'What does this program print?',
        options: ['7 3', '7 9', '7 12', '0 12'], answer: 2,
        say: '`t.0` is the first value, 7. The destructuring `let (x, y, z) = t;` makes y = 3 and z = 9, so `y + z` is 12.',
        twin: {
          id: 'q6t', expect: { stdout: '8 9\n' },
          code: r`fn main() {
    let t = (4, 8, 5);
    let (x, y, z) = t;
    println!("{} {}", t.1, x + z);
}
`,
          ask: 'What does this program print?',
          options: ['4 13', '8 9', '8 13', '4 9'], answer: 1,
          say: '`t.1` is the second value, 8. The variables are x = 4 and z = 5, so `x + z` is 9.' } },
      { id: 'q7', expect: 'err:index out of bounds',
        code: r`fn main() {
    let a = [10, 20, 30];
    let i = 3;
    println!("{}", a[i]);
}
`,
        ask: 'What happens with this program?',
        options: ['It prints 30', 'It prints 0', 'It does not compile: the index is past the end of the array', 'It compiles and prints 3, the last item'], answer: 2,
        say: 'The array has 3 items, so the valid indexes are 0, 1 and 2. Index 3 is past the end. The compiler sees this because the index is a plain number; if the number came from the user, the program would panic when it runs. Rust never reads memory past the end.',
        twin: {
          id: 'q7t', expect: 'err:index out of bounds',
          code: r`fn main() {
    let a = [1, 2, 3, 4];
    println!("{}", a[4]);
}
`,
          ask: 'What happens with this program?',
          options: ['It prints 4', 'It does not compile: the index is past the end of the array', 'It prints 1', 'It prints 0'], answer: 1,
          say: 'Four items means the indexes are 0 to 3. Index 4 does not exist, so the compiler stops the program.' } },
    ],
    rules: [
      'Tuple: `(a, b, c)`, mixed types, fixed length. Read with `t.0`, `t.1`, or pull apart with `let (x, y, z) = t;`.',
      'Array: `[a, b, c]`, one type, fixed length. `[0; 3]` repeats a value. Type: `[i32; 3]`.',
      'The first index is 0. An index past the end is stopped (compiler or panic), never read.',
      '`E0308` = the items of an array must all be the same type, and the length must match.',
    ],
    bug: {
      id: 'b4', title: 'The mixed-up scores', expect: 'E0308',
      brief: 'This array holds three scores. The compiler stops it. Read the error first, then pick the fix.',
      code: r`fn main() {
    let scores = [90, 85, 7.5];
    println!("{}", scores[2]);
}
`,
      options: [
        { label: 'Change the last one to a true/false value: `[90, 85, true]`', patch: [['7.5', 'true']], expect: 'E0308',
          why: 'A `bool` is a different type from a whole number, so the three items still do not have one type.' },
        { label: 'Make all three the same kind of number: `[90, 85, 75]`', patch: [['7.5', '75']], expect: 'ok', correct: true,
          why: 'An array needs one type for all items. Three whole numbers are the same type.' },
        { label: 'Put the last one in its own brackets: `[90, 85, [7.5]]`', patch: [['7.5', '[7.5]']], expect: 'E0308',
          why: 'Now the last item is itself an array. It is still a different type from the whole numbers.' },
        { label: 'Add `mut` to `scores`', patch: [['let scores', 'let mut scores']], expect: 'E0308',
          why: '`mut` allows changing values later. It does not change the rule that all items have the same type.' },
      ],
    },
    sum: {
      ask: 'In your own words: how are a tuple and an array different, and what is the first index of an array?',
      ref: 'A tuple groups a few values that may have different types, and you read them with `.0`, `.1`. An array holds many values of one type and its length is fixed, and you read them with an index in square brackets. The first index is 0.',
      points: ['tuple: mixed types, read with `.0`', 'array: one type, fixed length, read with `[i]`', 'the first index is 0'],
    },
  },

  // ------------------------------------------------------------------ p5  functions
  {
    id: 'p5', brown: '3.3, 3.4', title: 'Functions: parameters, return values, expressions',
    focus: 'A function has inputs with types and says what type it gives back. The last line without a ; is the value it gives back. A line with a ; gives no value.',
    hook: {
      id: 'h5', expect: { stdout: '25\n64\n144\n' },
      code: r`fn main() {
    println!("{}", 5 * 5);
    println!("{}", 8 * 8);
    println!("{}", 12 * 12);
}
`,
      ask: 'The same idea, "a number times itself", is written three times. What would you want to write only once?',
    },
    worked: [
      { id: 'w12', expect: { stdout: '25\n144\n' },
        code: r`// square gives back a number times itself
fn square(n: u32) -> u32 {
    n * n
}

fn main() {
    println!("{}", square(5));
    println!("{}", square(12));
}
`,
        read: [
          '`fn square(n: u32) -> u32` reads: a function called `square`, one input `n` of type `u32`, and it gives back a `u32`. Every input needs its type.',
          'The last line, `n * n`, has no `;`. That is the value the function gives back.',
          '`square(5)` calls it: 5 goes in as `n`, and 25 comes out. The line that starts with `//` is a comment: the compiler ignores it, and it is there for people to read.',
        ],
        words: [['function', 'A named block of code that you can call many times.'], ['parameter', 'An input of a function, with a name and a type.'], ['comment', 'Text after `//` that the compiler ignores.']] },
      { id: 'w13', expect: { stdout: '4\n' },
        code: r`fn main() {
    let y = {
        let a = 3;
        a + 1
    };
    println!("{}", y);
}
`,
        read: [
          'A block is the code inside curly brackets `{ }`. It can give back a value: here the block works out `a + 1` and `y` becomes 4.',
          'A line that ends with `;` is a statement: it does something and has no value. A line that works out to a value, with no `;` after it, is an expression.',
          'That is why the last line of a function has no `;`. Adding one turns the value into a statement, and the function then gives back nothing.',
        ],
        words: [['statement', 'A line that does something and gives no value. It ends with `;`.'], ['expression', 'Code that works out to a value. It has no `;` after it.']] },
      { id: 'w14', expect: { stdout: '8\n' },
        code: r`fn double(n: u32) -> u32 {
    n * 2
}

fn main() {
    println!("{}", double(4));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles() {
        assert_eq!(double(4), 8);
    }
}
`,
        read: [
          'The box at the bottom is a test box. It is only used by the exercises; the program above it runs on its own.',
          '`assert_eq!(double(4), 8);` calls your function and checks that the answer is 8. If it is not, the test fails and you see why.',
          'In an exercise, you press Run, and the test box runs your function. Green means every check passed.',
        ],
        words: [['test', 'A small check that calls your code and compares the answer with the one you expect.']] },
    ],
    predict: [
      { id: 'q8', expect: 'E0308',
        code: r`fn five() -> u32 {
    5;
}

fn main() {
    println!("{}", five());
}
`,
        ask: 'Will this compile?',
        options: ['It compiles and prints 5', 'It compiles and prints nothing', 'It does not compile: the `;` makes the last line a statement, so nothing is given back', 'It compiles, and `five()` gives back 0'], answer: 2,
        say: 'The function promised to give back a `u32`. The `;` after the 5 turns it into a statement with no value, so nothing comes back, and the compiler reports E0308.',
        twin: {
          id: 'q8t', expect: 'E0308',
          code: r`fn next(n: u32) -> u32 {
    n + 1;
}

fn main() {
    println!("{}", next(2));
}
`,
          ask: 'Will this compile?',
          options: ['It does not compile: the `;` after `n + 1` means nothing is given back', 'It compiles and prints 3', 'It compiles and prints 2', 'It compiles and prints 0'], answer: 0,
          say: '`n + 1` would be the value, but the `;` turns it into a statement. The function gives back nothing, which does not match `-> u32`.' } },
      { id: 'q9', expect: { stdout: '22\n' },
        code: r`fn area(w: u32, h: u32) -> u32 {
    w * h
}

fn main() {
    println!("{}", area(3, 4) + area(2, 5));
}
`,
        ask: 'What does this program print?',
        options: ['12', '22', '14', '10'], answer: 1,
        say: '`area(3, 4)` is 12 and `area(2, 5)` is 10. The program adds the two answers: 22.',
        twin: {
          id: 'q9t', expect: { stdout: '14\n' },
          code: r`fn volume(a: u32, b: u32) -> u32 {
    a * b * 2
}

fn main() {
    println!("{}", volume(1, 3) + volume(2, 2));
}
`,
          ask: 'What does this program print?',
          options: ['10', '6', '14', '8'], answer: 2,
          say: '`volume(1, 3)` is 1 * 3 * 2 = 6 and `volume(2, 2)` is 2 * 2 * 2 = 8. Together: 14.' } },
    ],
    rules: [
      '`fn name(a: Type, b: Type) -> Type { ... }`. Every parameter needs a type.',
      'The last line without `;` is the value the function gives back.',
      'With `;` a line is a statement (no value). Without it, it is an expression (a value).',
      '`//` starts a comment. The compiler ignores it.',
      '`E0308` = a `;` on the last line, or an input of the wrong type.',
    ],
    bug: {
      id: 'b5', title: 'The wrong kind of input', expect: 'E0308',
      brief: 'This program doubles a number. The compiler stops it. Read the error first, then pick the fix.',
      code: r`fn double(n: u32) -> u32 {
    n * 2
}

fn main() {
    println!("{}", double(2.5));
}
`,
      options: [
        { label: 'Change the return type to `f64`', patch: [['-> u32 {', '-> f64 {']], expect: 'E0308',
          why: 'The problem is the input, not the output. `n` is still a `u32`, and 2.5 is not.' },
        { label: 'Write the call without brackets: `double 2.5`', patch: [['double(2.5)', 'double 2.5']], expect: 'err',
          why: 'A call needs round brackets around its inputs. Without them it is not a call.' },
        { label: 'Call it with a whole number: `double(2)`', patch: [['double(2.5)', 'double(2)']], expect: 'ok', correct: true,
          why: 'Now the input is a whole number, which matches `n: u32`.' },
        { label: 'Give it two inputs: `double(2.5, 1)`', patch: [['double(2.5)', 'double(2.5, 1)']], expect: 'err',
          why: 'The function has one parameter. It does not take two inputs, and 2.5 is still the wrong type.' },
      ],
    },
    sum: {
      ask: 'In your own words: how does a function give back a value, and what is the difference between a statement and an expression?',
      ref: 'The last line of the function, written without a `;`, is the value it gives back, and its type is written after `->`. A statement does something and has no value and ends with `;`. An expression works out to a value and has no `;`.',
      points: ['the last line without `;` is the returned value', 'a statement has no value; an expression does', 'a `;` on the last line makes the function give back nothing'],
    },
  },

  // ------------------------------------------------------------------ p6  if and loop
  {
    id: 'p6', brown: '3.5', title: 'Choices and repeating: if and loop',
    focus: 'if picks a path from a bool. if is an expression, so it can give a value. loop repeats until you break, and break can carry a value.',
    hook: {
      id: 'h6', expect: { stdout: '3\n' },
      code: r`fn bigger(a: u32, b: u32) -> u32 {
    a
}

fn main() {
    println!("{}", bigger(3, 9));
}
`,
      ask: 'This function should give back the bigger of its two inputs, but it always gives back `a`. Which sentence do you wish you could write inside it?',
    },
    worked: [
      { id: 'w15', expect: { stdout: 'medium\nseven\n' },
        code: r`fn main() {
    let n = 7;
    if n > 10 {
        println!("big");
    } else if n > 5 {
        println!("medium");
    } else {
        println!("small");
    }
    if n == 7 {
        println!("seven");
    }
}
`,
        read: [
          'An `if` needs a condition that is a `bool`: `n > 10` is `true` or `false`. A number alone is not a condition.',
          '`else if` adds another question and `else` catches the rest. Only the first branch whose condition is `true` runs.',
          '`==` asks "are these equal?". One `=` gives a value to a variable; two `==` compare.',
        ],
        words: [['condition', 'The `bool` an `if` looks at to choose a path.'], ['branch', 'One of the paths of an `if`.']] },
      { id: 'w16', expect: { stdout: '1\n' },
        code: r`fn main() {
    let n = 7;
    let label = if n > 5 { 1 } else { 0 };
    println!("{}", label);
}
`,
        read: [
          '`if` is an expression, so it can give a value. Here `label` becomes 1.',
          'Each branch is a block whose last line has no `;`. That last line is the value of the branch.',
          'Both branches must have the same type, because `label` can only have one type.',
        ],
        words: [] },
      { id: 'w17', expect: { stdout: '40\n' },
        code: r`fn main() {
    let mut count = 0;
    let result = loop {
        count = count + 1;
        if count == 4 {
            break count * 10;
        }
    };
    println!("{}", result);
}
`,
        read: [
          '`loop` repeats its block again and again until you write `break`. There is no condition.',
          '`break count * 10;` stops the loop and hands out the value 40. The value goes to `result`.',
          'Always give a `loop` a way out. Usually that is a `break`; a panic or leaving the whole function ends it too. With no way out it never stops.',
        ],
        words: [['loop', 'A block that repeats until a `break`.']] },
      { id: 'w18', expect: { stdout: '3\n' },
        code: r`fn main() {
    let mut a = 0;
    'outer: loop {
        loop {
            a = a + 1;
            if a == 3 {
                break 'outer;
            }
        }
    }
    println!("{}", a);
}
`,
        read: [
          'A plain `break` leaves only the loop it is in. Here that would leave the inner loop, and the outer one would start it again forever.',
          '`\'outer:` is a label for the outer loop. `break \'outer;` leaves that loop, and so both loops stop.',
          'Labels are rare. Remember that they exist, and look them up when you need one.',
        ],
        words: [['label', 'A name for a loop, written with a quote mark and a colon: `\'outer:`.']] },
    ],
    predict: [
      { id: 'q10', expect: { stdout: '10\n' },
        code: r`fn main() {
    let x = 5;
    let y = if x > 3 { 10 } else { 20 };
    println!("{}", y);
}
`,
        ask: 'What does this program print?',
        options: ['5', '20', '10', 'It does not compile'], answer: 2,
        say: '`x > 3` is true, so the `if` branch runs and gives the value 10. `y` is 10.',
        twin: {
          id: 'q10t', expect: { stdout: '2\n' },
          code: r`fn main() {
    let n = 8;
    let r = if n > 9 { 1 } else { 2 };
    println!("{}", r);
}
`,
          ask: 'What does this program print?',
          options: ['1', '8', '9', '2'], answer: 3,
          say: '`n > 9` is false, so the `else` branch runs and gives the value 2.' } },
      { id: 'q11', expect: 'E0308',
        code: r`fn main() {
    let n = 5;
    let v = if n > 3 { 10 } else { true };
    println!("{}", v);
}
`,
        ask: 'Will this compile?',
        options: ['It compiles and prints 10', 'It does not compile: the two branches have different types', 'It compiles and prints true', 'It compiles, because only one branch ever runs'], answer: 1,
        say: '`v` can have only one type. One branch gives a number and the other gives a true/false value. The compiler checks both branches, even the one that never runs, so it reports E0308.',
        twin: {
          id: 'q11t', expect: 'E0308',
          code: r`fn main() {
    let ok = true;
    let v = if ok { 1 } else { 2.5 };
    println!("{}", v);
}
`,
          ask: 'Will this compile?',
          options: ['It compiles and prints 1', 'It compiles, because both branches are numbers', 'It compiles and prints 2.5', 'It does not compile: a whole number and a decimal number are different types'], answer: 3,
          say: 'A whole number and a decimal number are different types, so the two branches do not agree on one type for `v`.' } },
    ],
    rules: [
      '`if` needs a `bool` condition. `==` compares, `=` gives a value.',
      '`if` is an expression: `let x = if c { 1 } else { 2 };`. Both branches must have the same type.',
      '`loop` repeats until `break`. `break value;` hands out a value.',
      '`break \'label;` leaves the loop with that label. A plain `break` leaves only the inner loop.',
      '`E0308` = the condition is not a `bool`, or the branches have different types.',
    ],
    bug: {
      id: 'b6', title: 'The number that is not a question', expect: 'E0308',
      brief: 'This program should print yes when n is not zero. The compiler stops it. Read the error first, then pick the fix.',
      code: r`fn main() {
    let n = 3;
    if n {
        println!("yes");
    }
}
`,
      options: [
        { label: 'Write `if n = 3`', patch: [['if n {', 'if n = 3 {']], expect: 'E0308',
          why: 'One `=` gives a value to a variable. It does not compare, and it is not a `bool`.' },
        { label: 'Write `if n > 0`', patch: [['if n {', 'if n > 0 {']], expect: 'ok', correct: true,
          why: '`n > 0` is a `bool`: it is `true` or `false`. That is what an `if` needs.' },
        { label: 'Add an `else` branch', patch: [['    }\n}', '    } else {\n        println!("no");\n    }\n}']], expect: 'E0308',
          why: 'The branches are not the problem. The condition `n` is a number, not a `bool`.' },
        { label: 'Put round brackets around it: `if (n)`', patch: [['if n {', 'if (n) {']], expect: 'E0308',
          why: 'Brackets do not change the type. `(n)` is still a number, not a `bool`.' },
      ],
    },
    sum: {
      ask: 'In your own words: what does an `if` need as its condition, and how can `break` give a value out of a `loop`?',
      ref: 'An `if` needs a `bool` condition, such as `n > 5`, not a plain number. Because `if` is an expression, it can give a value if both branches have the same type. In a `loop`, `break value;` stops the loop and hands out that value.',
      points: ['`if` needs a `bool` condition', 'both branches of an `if` that gives a value need the same type', '`break value;` stops a `loop` and gives the value out'],
    },
  },

  // ------------------------------------------------------------------ p7  while and for
  {
    id: 'p7', brown: '3.5', title: 'Repeating with while and for',
    focus: 'while repeats as long as a condition is true. for walks through a range or an array. The numbers a..b stop just before b.',
    hook: {
      id: 'h7', expect: { stdout: '3\n2\n1\nliftoff\n' },
      code: r`fn main() {
    println!("3");
    println!("2");
    println!("1");
    println!("liftoff");
}
`,
      ask: 'This counts down from 3. How would you write a countdown from 100 without 100 lines?',
    },
    worked: [
      { id: 'w19', expect: { stdout: '3\n2\n1\nliftoff\n' },
        code: r`fn main() {
    let mut n = 3;
    while n > 0 {
        println!("{}", n);
        n = n - 1;
    }
    println!("liftoff");
}
`,
        read: [
          '`while n > 0` checks the condition before every round. While it is `true`, the block runs again.',
          'Something inside must change `n`, here `n = n - 1;`. If nothing changes it, the loop never stops.',
          'When the condition becomes `false`, the loop ends and the program goes on with the next line.',
        ],
        words: [] },
      { id: 'w20', expect: { stdout: '1\n2\n3\n3\n2\n1\n' },
        code: r`fn main() {
    for i in 1..4 {
        println!("{}", i);
    }
    for i in (1..4).rev() {
        println!("{}", i);
    }
}
`,
        read: [
          '`for i in 1..4` walks `i` through 1, 2, 3. The end of a range is not included, so 4 is never reached.',
          'The loop makes `i` for you in every round. You do not write `let`, and you do not count by hand.',
          '`(1..4).rev()` walks the same numbers backwards: 3, 2, 1. `rev` means reverse, and the dot calls it on the range.',
        ],
        words: [['range', '`1..4` is the numbers from 1 up to, but not including, 4.']] },
      { id: 'w21', expect: { stdout: '10\n20\n30\n' },
        code: r`fn main() {
    let a = [10, 20, 30];
    for x in a {
        println!("{}", x);
    }
}
`,
        read: [
          '`for x in a` walks through an array one item at a time. `x` is each item in turn.',
          'You never write an index here, so you can never go past the end by mistake.',
          'This is why `for` is the usual choice. Use `while` when you wait for a condition, and `loop` when you do not know when to stop.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q12', expect: { stdout: '32\n' },
        code: r`fn main() {
    let mut n = 1;
    while n < 20 {
        n = n * 2;
    }
    println!("{}", n);
}
`,
        ask: 'What does this program print?',
        options: ['20', '16', '32', '40'], answer: 2,
        say: 'n goes 1, 2, 4, 8, 16. At 16 the condition `n < 20` is still true, so it doubles once more to 32. Now 32 < 20 is false and the loop stops.',
        twin: {
          id: 'q12t', expect: { stdout: '81\n' },
          code: r`fn main() {
    let mut n = 3;
    while n < 50 {
        n = n * 3;
    }
    println!("{}", n);
}
`,
          ask: 'What does this program print?',
          options: ['27', '81', '50', '150'], answer: 1,
          say: 'n goes 3, 9, 27. At 27 the condition `n < 50` is still true, so it triples to 81, and then the loop stops.' } },
      { id: 'q13', expect: { stdout: '6\n' },
        code: r`fn main() {
    let mut sum = 0;
    for i in 1..4 {
        sum = sum + i;
    }
    println!("{}", sum);
}
`,
        ask: 'What does this program print?',
        options: ['10', '6', '4', '3'], answer: 1,
        say: 'The range `1..4` gives 1, 2 and 3. The end, 4, is not included. 1 + 2 + 3 = 6.',
        twin: {
          id: 'q13t', expect: { stdout: '9\n' },
          code: r`fn main() {
    let mut sum = 0;
    for i in 2..5 {
        sum = sum + i;
    }
    println!("{}", sum);
}
`,
          ask: 'What does this program print?',
          options: ['14', '9', '5', '7'], answer: 1,
          say: 'The range `2..5` gives 2, 3 and 4. The end, 5, is not included. 2 + 3 + 4 = 9.' } },
    ],
    rules: [
      '`while cond { ... }` repeats while `cond` is `true`. Something inside must change what `cond` looks at.',
      '`for i in a..b` walks `i` from `a` up to, but not including, `b`. `(a..b).rev()` goes backwards.',
      '`for x in array` walks through every item. No index is needed.',
      '`loop` when you do not know when to stop, `while` for a condition, `for` for a known list or range.',
      '`E0384` = the `for` variable cannot be changed. Make a new variable with `let`.',
    ],
    bug: {
      id: 'b7', title: 'Changing the loop variable', expect: 'E0384',
      brief: 'This program should print each number doubled. The compiler stops it. Read the error first, then pick the fix.',
      code: r`fn main() {
    for i in 1..4 {
        i = i * 2;
        println!("{}", i);
    }
}
`,
      options: [
        { label: 'Remove the `println!` line', patch: [['        println!("{}", i);\n', '']], expect: 'E0384',
          why: 'Printing was never the problem. The line `i = i * 2;` is the one being refused.' },
        { label: 'Change `for` to `while`', patch: [['for i in 1..4 {', 'while i in 1..4 {']], expect: 'err',
          why: '`while` needs a condition, not `i in 1..4`. It would not fix the problem anyway.' },
        { label: 'Make a new variable: `let i = i * 2;`', patch: [['        i = i * 2;', '        let i = i * 2;']], expect: 'ok', correct: true,
          why: 'A new `let i` hides the loop variable (shadowing), so nothing is changed. The new `i` is the doubled value.' },
        { label: 'Change `=` to `==`', patch: [['i = i * 2;', 'i == i * 2;']], expect: 'ok',
          why: 'It compiles, but `==` only compares. Nothing is doubled, so the program prints 1, 2, 3.' },
      ],
    },
    sum: {
      ask: 'In your own words: when would you pick `loop`, `while` or `for`, and does `1..4` include the 4?',
      ref: 'Use `for` to walk through a known range or an array, `while` to repeat while a condition is true, and `loop` when you do not know when to stop and will `break` yourself. The range `1..4` does not include the 4: it gives 1, 2 and 3.',
      points: ['`for` for a range or an array, `while` for a condition, `loop` with `break`', 'the end of `a..b` is not included'],
    },
  },
];
