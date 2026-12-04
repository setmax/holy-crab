// p3 (4.1 move): a String or a Vec moves to its new owner; the old name cannot be used (E0382). Wrong belief: "`let b2 = b` copies". Drop at the end of the scope is one rules line.
const r = String.raw;
const W1 = r`fn main() {
    let a = String::from("abc");
    let b = a;
    let mut c = Vec::new();
    c.push(1);
    let d = c;
    println!("{} {}", b, d[0]);
}
`;
module.exports = {
  id: 'p3', brown: '4.1', title: 'Move: one owner for each heap value',
  focus: 'When a `String` or a `Vec` goes to another variable, its heap data [[move]]s. The new name becomes the [[owner]], and the old name cannot be used any more.',
  hook: {
    id: 'h1', expect: { stdout: 'hi\n' },
    code: r`fn main() {
    let a = String::from("hi");
    let b = a;
    println!("{}", b);
}
`,
    ask: 'What does the program print? The text sits on the heap, and `a` holds a pointer to it. After the line `let b = a;`, which variable holds that pointer?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'abc 1\n' },
      code: W1,
      read: [
        'The line `let b = a;` does not make a second text. The heap data [[move]]s: `b` is now the [[owner]] of `abc`, and `a` cannot be used any more.',
        'The same happens to the `Vec`. `let d = c;` gives the whole `Vec`, which holds the number 1, to `d`, and `c` is not used again. Each heap value has one owner at a time.',
        'When `main` ends, `b` and `d` go out of scope and their heap data is freed. Two owners would free the same data twice, which is [[undefined behavior]].',
      ],
      words: [
        ['move', 'Handing a value to a new variable. The old variable can no longer be used.'],
        ['owner', 'The one variable that is responsible for a value. Only the owner frees its heap data.'],
        ['undefined behavior', 'A program that breaks rules in a way the language does not define, so anything can happen. Rust stops it at compile time.'],
      ] },
    { id: 'w2', text: true,
      code: `line                            stack (frame of main)                  heap
let a = String::from("abc");    a -> pointer, length 3                 [a b c]
let b = a;                      a -> moved, do not use                 [a b c]
                                b -> pointer, length 3                 (the same place)
let mut c = Vec::new();         c -> pointer, length 0                 (nothing yet)
c.push(1);                      c -> pointer, length 1                 [1]
let d = c;                      c -> moved, do not use                 [1]
                                d -> pointer, length 1                 (the same place)
end of main                     b and d go out of scope                [a b c] and [1] are freed
`,
      read: [
        'Read the stack column. After `let b = a;` the name `a` still exists, but it has no right to the data any more: it is marked moved.',
        'The heap column does not change at the move. Only the owner in the stack column changes.',
        'Each heap place is freed once, by its owner, when the owner goes out of scope.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0382',
      code: W1.replace('println!("{} {}", b, d[0]);', 'println!("{} {}", a, d[0]);'),
      ask: 'This is the worked example with one change: the `println!` now prints `a` instead of `b`. What happens?',
      options: ['It prints `abc 1`, because `let b = a;` only copied the pointer', 'It prints `abc 1`, because `a` and `b` share the text', 'It does not compile: `a` was moved into `b`, so `a` cannot be used', 'It does not compile: `d[0]` cannot read a number from a `Vec`'], answer: 2,
      say: 'At `let b = a;` the text moved to `b`. Using `a` after that is an error, `E0382`: a moved value cannot be used.',
      twin: {
        id: 'q1t', expect: { stdout: '4\n' },
        code: r`fn main() {
    let mut nums = Vec::new();
    nums.push(4);
    let kept = nums;
    println!("{}", kept[0]);
}
`,
        ask: 'Different program, same idea. `nums` hands its heap data to `kept`, and the program never uses `nums` again. What does it print?',
        options: ['It does not compile: `nums` cannot be pushed to', '`4`', 'It does not compile: `nums` is used after the move', 'It prints nothing, because the `Vec` is empty after the move'], answer: 1,
        say: 'The move gives the `Vec` to `kept`. `kept[0]` is the 4 that was pushed. Nothing uses `nums` after the move, so there is no error.' } },
    { id: 'q2', expect: { stdout: 'hi\nhi\n' },
      code: r`fn show(s: String) -> String {
    println!("{}", s);
    s
}

fn main() {
    let s = String::from("hi");
    let t = show(s);
    println!("{}", t);
}
`,
      ask: 'What does the program print? `show` takes the text, prints it, and gives it back.',
      options: ['`hi` once, then it does not compile: `s` was moved', '`hi` once, because `t` is empty', '`hi` twice, on two lines', 'It does not compile: `show` cannot give back a `String`'], answer: 2,
      say: 'Passing `s` into `show` moves the text to the parameter. `show` returns it, so `t` is the new owner. `s` is not used again, so the program runs and prints `hi` twice.' },
    { id: 'q3', text: true,
      code: r`let a = String::from("hi");
let b = a;
`,
      ask: 'Why would two owners of the same heap data be a bug?',
      options: ['The program would be slower, because the text would be copied twice', 'The heap data would be freed twice, and freeing it again is [[undefined behavior]]', 'The two names would hold different numbers, so the output would change', 'The frame of `main` would be too small to hold two names'], answer: 1,
      say: 'Each owner frees the data when it goes out of scope. Freeing the same place twice can break the program in ways nobody can predict, so Rust allows only one owner.' },
  ],
  rules: [
    'Giving a `String` or a `Vec` to a new name, as in `let b = a;`, moves it: `b` is the owner and `a` cannot be used.',
    'A value has one owner at a time. Passing a value into a function moves it too.',
    'When the owner goes out of scope, its heap data is freed.',
    'Two owners would free the same data twice, which is undefined behavior, so Rust refuses it at compile time.',
  ],
  codes: [
    '`E0382` = a value was used after it moved to another variable or function. The old name no longer owns it.',
  ],
  bug: {
    id: 'b1', title: 'A name used after its owner moved', expect: 'E0382',
    brief: 'The program should print `hi hi`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let a = String::from("hi");
    let b = a;
    println!("{} {}", a, b);
}
`,
    options: [
      { label: 'Add `mut` to `a`', patch: [['let a = String', 'let mut a = String']],
        why: '`mut` lets a value change. It does not stop the move from `a` to `b`.' },
      { label: 'Delete the line `let b = a;`', patch: [['    let b = a;\n', '']],
        why: 'The `println!` still needs `b`, so removing the line only leaves a name with no value.' },
      { label: 'Print `b` twice', patch: [['println!("{} {}", a, b);', 'println!("{} {}", b, b);']], expect: { stdout: 'hi hi\n' }, correct: true,
        why: 'After the move, [[the new owner]] is `b`. The `println!` reads from `b` and never touches `a`.' },
      { label: 'Print `a` twice', patch: [['println!("{} {}", a, b);', 'println!("{} {}", a, a);']],
        why: 'The move already happened on the line before, so reading `a` again fails the same way.' },
    ],
  },
  sum: {
    ask: 'In your own words: what happens to the heap data when you write `let b = a;` for a `String`, and what happens to `a`?',
    ref: 'The heap data is not duplicated. It moves to `b`, the new owner. `a` cannot be used any more, and the data is freed once, when its owner goes out of scope. Two owners would free it twice, which is undefined behavior.',
    points: ['the heap data moves to the new owner, nothing is duplicated', 'the old name cannot be used (E0382)', 'one owner frees the data when its scope ends'],
  },
};
