// p3 (5.2): #[derive(Debug)] and printing a struct with {:?} and {:#?}. E0277 on {} for a struct with no derive.
const r = String.raw;
module.exports = {
  id: 'p3', brown: '5.2', title: 'derive: print a struct in one line',
  focus: 'Printing each field by hand gets long fast. A struct can print as a whole, but the printing code has to be asked for. A `#[...]` line above the struct asks for it.',
  hook: {
    id: 'h1', expect: { stdout: '3 x 4\n' },
    code: r`struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let r = Rectangle { width: 3, height: 4 };
    println!("{} x {}", r.width, r.height);
}
`,
    ask: 'The program prints two fields by hand. A struct with seven fields would need seven lines like this. Is there a way to print the whole struct with one `println!`?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'Rectangle { width: 30, height: 50 }\nRectangle {\n    width: 30,\n    height: 50,\n}\n' },
      code: r`#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let r = Rectangle { width: 30, height: 50 };
    println!("{:?}", r);
    println!("{:#?}", r);
}
`,
      read: [
        'The line `#[derive(Debug)]` sits above the struct. It is a [[derive]] line: it asks Rust to write the code that lets `{:?}` print this struct, the [[Debug]] form.',
        '`{:?}` prints the struct on one line, with the name, then the fields and their values. `{:#?}` prints the same text, but with one field on each line, 4 spaces in, and a comma after the last field.',
        'You wrote no printing code yourself. The one `derive` line is all the struct needs.',
      ],
      words: [
        ['derive', 'An attribute line above a struct, `#[derive(Debug)]`. It asks Rust to write some code for the type.'],
        ['Debug', 'The printing form that `{:?}` and `{:#?}` use. For a struct, `derive` writes it.'],
        ['{:?}', 'Prints a value for the programmer, on one line.'],
        ['{:#?}', 'Prints the same as `{:?}`, with one field on each line.'],
      ] },
    { id: 'w2', text: true,
      code: r`#[derive(Debug)]              the line above the struct
println!("{:?}", r);         Rectangle { width: 30, height: 50 }
println!("{:#?}", r);        Rectangle {
                                 width: 30,
                                 height: 50,
                             }
println!("{}", r);           the build stops: {} needs a way to show the type
`,
      read: [
        'The first line is the `derive`. The next two lines print the same struct: `{:?}` on one line, `{:#?}` with one field on each line.',
        'The pretty form has a comma after every field, the last one too. The spaces before each field are 4.',
        'The last line is the one that stops the build. The bug card at the end of this part shows it.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'Rectangle { width: 30, height: 50 }\nRectangle { width: 30, height: 50 }\n' },
      code: r`#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let r = Rectangle { width: 30, height: 50 };
    println!("{:?}", r);
    println!("{:?}", r);
}
`,
      ask: 'This is the worked example with one change: the second line uses `{:?}` now, not `{:#?}`. What does it print?',
      options: ['`Rectangle { width: 30, height: 50 }` and then `30 50`', 'The same line twice: `Rectangle { width: 30, height: 50 }`', 'It does not compile: `{:?}` cannot be used twice', 'The first line on one line, then `width: 30,` and `height: 50,` on their own lines'], answer: 1,
      say: 'Both lines use `{:?}`, so both print the struct on one line. The struct has `derive(Debug)`, so the code compiles. Only `{:#?}` puts each field on its own line.',
      twin: {
        id: 'q1t', expect: { stdout: 'Box3 {\n    w: 1,\n    h: 2,\n    d: 3,\n}\n' },
        code: r`#[derive(Debug)]
struct Box3 {
    w: u32,
    h: u32,
    d: u32,
}

fn main() {
    let b = Box3 { w: 1, h: 2, d: 3 };
    println!("{:#?}", b);
}
`,
        ask: 'Different struct, one field more, and the other way to print. How does the output look?',
        options: ['Five lines: `Box3 {`, one indented line for each field with a comma at the end, and `}`', 'One line: `Box3 { w: 1, h: 2, d: 3 }`', 'Three lines, one for each field, with no `Box3 {` line', 'It does not compile: `{:#?}` only works for a struct with two fields'], answer: 0,
        say: '`{:#?}` prints the same text as `{:?}`, but with one field on each line, 4 spaces in, and a comma after each. The `Box3 {` line and the closing `}` are there too.' } },
    { id: 'q2', text: true,
      code: r`#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

let r = Rectangle { width: 2, height: 9 };
`,
      ask: 'Which line prints `Rectangle { width: 2, height: 9 }` on one line?',
      options: ['`println!("{} {}", r.width, r.height);`', '`println!("{:#?}", r);`', '`println!("{:?}", r);`', '`println!("{}", r);`'], answer: 2,
      say: '`{:?}` prints the whole struct on one line. `{:#?}` prints it too, but over several lines. Printing the two fields gives `2 9`, not the struct. `{}` does not print a struct at all.' },
  ],
  rules: [
    '`#[derive(Debug)]` above a struct lets `{:?}` print it on one line.',
    '`{:#?}` prints the same text, with one field on each line and 4 spaces in.',
    '`{}` needs a way to show the type; `{:?}` is the one `derive` writes for you; chapter 10 covers the other.',
    'Without the `derive`, `{:?}` on that struct does not compile.',
  ],
  codes: [
    '`E0277` = a `{}` is used on a struct, and the struct has no way for `{}` to show it.',
  ],
  bug: {
    id: 'b1', title: 'Print a struct with {}', expect: 'E0277',
    brief: 'The program should print `Rectangle { width: 2, height: 9 }`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let r = Rectangle { width: 2, height: 9 };
    println!("{}", r);
}
`,
    options: [
      { label: 'Add `#[derive(Copy)]` above the struct', patch: [['struct Rectangle', '#[derive(Copy)]\nstruct Rectangle']],
        why: '`Copy` lets the value be copied. It does not give `{}` a way to show the struct.' },
      { label: 'Change `{}` to `{:#?}` and keep the struct as it is', patch: [['println!("{}", r);', 'println!("{:#?}", r);']],
        why: '`{:#?}` also needs the struct to have the `Debug` form. Without the `derive`, this line still fails.' },
      { label: 'Add `#[derive(Debug)]` above the struct and change `{}` to `{:?}`', patch: [['struct Rectangle', '#[derive(Debug)]\nstruct Rectangle'], ['println!("{}", r);', 'println!("{:?}", r);']], expect: { stdout: 'Rectangle { width: 2, height: 9 }\n' }, correct: true,
        why: 'The [[derive]] writes the code that `{:?}` needs for this struct. Then the `{:?}` line prints the struct on one line.' },
      { label: 'Change `width` and `height` from `u32` to `i32`', patch: [['    width: u32,', '    width: i32,'], ['    height: u32,', '    height: i32,']],
        why: 'The number type does not change whether the struct can be printed. The line with `{}` still has no way to show it.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does `#[derive(Debug)]` give a struct, and why does `println!("{}", r)` fail on a struct that has only the derive?',
    ref: '`#[derive(Debug)]` writes the code that lets `{:?}` and `{:#?}` print the struct. `{}` needs a different way to show the type, and `derive` does not write that one, so `{}` on the struct stops the build.',
    points: ['derive(Debug) lets {:?} and {:#?} print the whole struct', 'with the derive, {:?} prints on one line and {:#?} one field per line', '{} needs its own way to show the type, and derive does not write it'],
  },
};
