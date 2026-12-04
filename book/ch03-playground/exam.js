// Chapter exam: 15 questions, one per topic of the chapter. Every program is compiled by build.js.
const r = String.raw;

module.exports = [
  { id: 'e1', expect: 'E0384', ask: 'What happens with this program?',
    code: r`fn main() {
    let x = 5;
    x = 6;
    println!("{}", x);
}
`,
    options: ['It prints 6', 'It prints 5', 'It does not compile: `x` is not `mut`', 'It does not compile: you cannot print a variable'], answer: 2,
    say: 'A variable made with `let` and no `mut` cannot get a new value. The error is E0384.' },
  { id: 'e2', expect: { stdout: '12\n' }, ask: 'What does this program print?',
    code: r`fn main() {
    let mut n = 0;
    let r = loop {
        n = n + 3;
        if n > 10 {
            break n;
        }
    };
    println!("{}", r);
}
`,
    options: ['10', '11', '12', 'Nothing: the loop never stops'], answer: 2,
    say: 'n goes 3, 6, 9, 12. At 12 the condition `n > 10` is true, so `break n;` stops the loop and hands out 12. `r` is 12.' },
  { id: 'e3', expect: { stdout: '7\n' }, ask: 'What does this program print?',
    code: r`fn main() {
    let x = 2;
    let x = x * 5;
    let x = x - 3;
    println!("{}", x);
}
`,
    options: ['2', '10', '7', 'It does not compile: `x` is not `mut`'], answer: 2,
    say: 'Each `let x` is shadowing: a new variable with the same name, worked out from the old one. 2, then 10, then 7.' },
  { id: 'e4', expect: 'err:missing type', ask: 'Will this compile?',
    code: r`const LIMIT = 10;

fn main() {
    println!("{}", LIMIT);
}
`,
    options: ['Yes, it prints 10', 'No: a `const` must have its type written', 'No: a `const` must be written inside `fn main`', 'No: a `const` name must be in small letters'], answer: 1,
    say: 'A `const` always needs a written type, for example `const LIMIT: u32 = 10;`. It can never be `mut`.' },
  { id: 'e5', expect: { stdout: '44\n' }, ask: 'What does this program print?',
    code: r`fn main() {
    let a: u8 = 200;
    println!("{}", a.wrapping_add(100));
}
`,
    options: ['300', '255', '44', 'It panics'], answer: 2,
    say: '`u8` goes up to 255. `wrapping_add` goes round: 200 + 100 = 300, and 300 - 256 = 44.' },
  { id: 'e6', expect: { stdout: '2.5\n' }, ask: 'What does this program print?',
    code: r`fn main() {
    let x = 10.0 / 4.0;
    println!("{}", x);
}
`,
    options: ['2', '3', '2.0', '2.5'], answer: 3,
    say: 'With decimal numbers, division keeps the decimal part. 10.0 / 4.0 is 2.5. (Whole numbers would give 2.)' },
  { id: 'e7', expect: { stdout: 'a true\n' }, ask: 'What does this program print?',
    code: r`fn main() {
    let c: char = 'a';
    let b: bool = 3 > 2;
    println!("{} {}", c, b);
}
`,
    options: ['a true', 'a 1', '97 true', 'It does not compile: `char` needs double quotes'], answer: 0,
    say: 'A `char` is one character in single quotes. `3 > 2` is a `bool`, and it is `true`.' },
  { id: 'e8', expect: { stdout: 'true\n' }, ask: 'What does this program print?',
    code: r`fn main() {
    let t = (1, 2.5, true);
    println!("{}", t.2);
}
`,
    options: ['1', '2.5', 'true', 'false'], answer: 2,
    say: 'A tuple may mix types. `t.2` is the third value, because counting starts at 0.' },
  { id: 'e9', expect: { stdout: '10\n' }, ask: 'What does this program print?',
    code: r`fn main() {
    let (a, _b, c) = (4, 5, 6);
    println!("{}", a + c);
}
`,
    options: ['9', '10', '11', '15'], answer: 1,
    say: 'The tuple is pulled apart into a = 4, _b = 5 and c = 6. `a + c` is 10.' },
  { id: 'e10', expect: 'E0308', ask: 'Will this compile?',
    code: r`fn main() {
    let a: [i32; 3] = [1, 2, 3, 4];
    println!("{}", a[0]);
}
`,
    options: ['Yes, it prints 1', 'Yes, the extra item is dropped', 'No: the length is part of an array type', 'Yes, it prints 4'], answer: 2,
    say: 'The type `[i32; 3]` says the length is exactly 3. Four items do not match it, so the compiler stops.' },
  { id: 'e11', expect: 'err:index out of bounds', ask: 'What happens with this program?',
    code: r`fn main() {
    let a = [1, 2, 3];
    let i = 7;
    println!("{}", a[i]);
}
`,
    options: ['It prints 3', 'It prints 0', 'It reads whatever is in memory after the array', 'It does not compile: the index is past the end'], answer: 3,
    say: 'The array has 3 items, so the indexes are 0, 1 and 2. Rust never reads past the end: here the compiler catches it, and in a program that gets the index while running it would panic instead.' },
  { id: 'e12', expect: 'E0308', ask: 'Will this compile?',
    code: r`fn add_one(n: u32) -> u32 {
    n + 1;
}

fn main() {
    println!("{}", add_one(1));
}
`,
    options: ['Yes, it prints 2', 'Yes, it prints nothing', 'No: the `;` after `n + 1` means nothing is given back', 'Yes, it prints 1'], answer: 2,
    say: 'The function promised to give back a `u32`. The `;` turns `n + 1` into a statement with no value, so nothing comes back. The compiler reports E0308.' },
  { id: 'e13', expect: { stdout: '6\n' }, ask: 'What does this program print?',
    code: r`fn main() {
    let y = {
        let a = 2;
        a * 3
    };
    println!("{}", y);
}
`,
    options: ['2', '3', '6', 'Nothing: the block has no value'], answer: 2,
    say: 'The last line of the block has no `;`, so it is an expression and it is the value of the block. `y` is 6.' },
  { id: 'e14', expect: { stdout: '10\n' }, ask: 'What does this program print?',
    code: r`fn main() {
    let n = 4;
    let v = if n % 2 == 0 { 10 } else { 20 };
    println!("{}", v);
}
`,
    options: ['4', '20', '10', 'It does not compile'], answer: 2,
    say: '4 % 2 is 0, so `n % 2 == 0` is true. The `if` branch gives 10.' },
  { id: 'e15', expect: { stdout: '6\n' }, ask: 'What does this program print?',
    code: r`fn main() {
    let mut c = 0;
    for i in 0..3 {
        c = c + i;
    }
    let mut w = 3;
    while w > 0 {
        w = w - 1;
        c = c + 1;
    }
    println!("{}", c);
}
`,
    options: ['3', '6', '9', '12'], answer: 1,
    say: 'The `for` loop adds 0, 1 and 2 (the end is not included): c is 3. The `while` loop runs three times and adds 1 each time: c is 6.' },
];
