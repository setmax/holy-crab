// p1 (4.1 stack, light): each call has its own frame on the stack. Wrong belief: "all variables live in one place". E0425.
const r = String.raw;
const W1 = r`fn g(b: i32) -> i32 {
    let c = b + 1;
    println!("in g: b = {}, c = {}", b, c);
    c * 2
}

fn f(a: i32) -> i32 {
    let x = a + 1;
    println!("in f: a = {}, x = {}", a, x);
    let r = g(x);
    println!("back in f: x = {}, r = {}", x, r);
    r + x
}

fn main() {
    let answer = f(1);
    println!("main: answer = {}", answer);
}
`;
module.exports = {
  id: 'p1', brown: '4.1', title: 'The stack: one frame per call',
  focus: 'Every time a function is called, Rust makes a [[frame]] for it: a block that holds that call\'s variables. Frames sit on the [[stack]], and a function can only see its own frame.',
  hook: {
    id: 'h1', expect: { stdout: '8\n' },
    code: r`fn g(b: i32) -> i32 {
    let c = b + 1;
    c * 2
}

fn f(a: i32) -> i32 {
    let x = a + 1;
    g(x) + x
}

fn main() {
    println!("{}", f(1));
}
`,
    ask: 'What does the program print? While `g` runs, `f` is still waiting for its answer, so `f` still has `x`. Where do you think `a`, `x`, `b` and `c` are kept, and what happens to them when a function ends?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'in f: a = 1, x = 2\nin g: b = 2, c = 3\nback in f: x = 2, r = 6\nmain: answer = 8\n' },
      code: W1,
      read: [
        'The first number is the order of the calls: `main` calls `f`, and `f` calls `g`. Each call gets its own [[frame]], so `f` has `a` and `x`, and `g` has `b` and `c`.',
        'Frames pile up on the [[stack]]: `main`, then `f` on top of it, then `g` on top of that. Only the top frame is running.',
        'When `g` returns, its frame is removed, and `b` and `c` are gone. `f` is on top again, and its `x` is still 2.',
      ],
      words: [
        ['frame', 'A block of memory that holds the variables of one function call. It exists while that call runs.'],
        ['stack', 'The pile of frames. A call puts a new frame on top, and a return takes the top frame off.'],
      ] },
    { id: 'w2', text: true,
      code: `step  what runs          the stack (the last frame is on top)
1     main starts        main { answer = ? }
2     f(1) is called     main { answer = ? }  f { a = 1, x = ? }
3     x = a + 1          main { answer = ? }  f { a = 1, x = 2 }
4     g(2) is called     main { answer = ? }  f { a = 1, x = 2 }  g { b = 2, c = ? }
5     c = b + 1          main { answer = ? }  f { a = 1, x = 2 }  g { b = 2, c = 3 }
6     g returns 6        main { answer = ? }  f { a = 1, x = 2 }        g's frame is gone
7     f returns 8        main { answer = 8 }                            f's frame is gone

at step 6 the variable c does not exist any more
`,
      read: [
        'Read the table from top to bottom. A call adds a frame on the right, and a return removes the last one.',
        'Each frame holds only its own call\'s variables. At step 5, `g` cannot see `x`, and `f` cannot see `c`.',
        'The only way to get a value out of a call is to return it: `g` hands back 6 before its frame goes away.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0425',
      code: W1.replace('println!("main: answer = {}", answer);', 'println!("main: c = {}", c);'),
      ask: 'This is the worked example with one change: the last line of `main` now prints `c`. What happens?',
      options: ['It prints `main: c = 3`, because `g` ran earlier', 'It does not compile: `c` lives only in the frame of `g`, which is gone', 'It prints `main: c = 0`, the value of a variable that was never set', 'It does not compile: `g` is called before it is defined'], answer: 1,
      say: 'The name `c` is made inside `g`. `main` has its own frame and never made a `c`, so the compiler cannot find it. The order of the functions in the file does not matter.',
      twin: {
        id: 'q1t', expect: { stdout: 'inside: 16\noutside: 16\n' },
        code: r`fn square(n: i32) -> i32 {
    let result = n * n;
    println!("inside: {}", result);
    result
}

fn main() {
    let s = square(4);
    println!("outside: {}", s);
}
`,
        ask: 'Different program, same idea. The variable `result` is made in `square`, and its frame is gone when `square` returns. What does the program print?',
        options: ['It does not compile: `result` is gone, so `square` cannot give it back', '`inside: 16` and then `outside: 0`', '`inside: 16` and then `outside: 16`', 'Only `inside: 16`, because `s` is never filled'], answer: 2,
        say: 'The variable `result` is gone, but its value was returned to `main`, which keeps it in its own variable `s`. A returned value is handed to the caller before the frame is removed.' } },
    { id: 'q2', text: true,
      code: r`fn inner() -> i32 {
    let k = 7;
    k
}

fn outer() -> i32 {
    let a = inner();
    a + 1
}
`,
      ask: 'While `inner` is running, which frames are on the stack, from bottom to top? (Assume `main` called `outer`.)',
      options: ['Only `inner`, because the other calls are finished', '`inner`, `outer`, `main`', '`main`, `outer`, `inner`', '`main` and `inner`; `outer` has no frame because it has no argument'], answer: 2,
      say: 'Every call that has not returned yet still has its frame. `main` is at the bottom, `outer` sits on it, and `inner` is on top.' },
  ],
  rules: [
    'Each function call gets its own frame on the stack, and the frame holds that call\'s variables.',
    'A call puts a new frame on top; a return removes it, and its variables are gone.',
    'A function sees its own frame only, plus what the caller passes in.',
    'To get a value out of a call, return it.',
  ],
  codes: [
    '`E0425` = the name is not found in this function: it was made in another frame, or not made at all.',
  ],
  bug: {
    id: 'b1', title: 'A variable from another frame', expect: 'E0425',
    brief: 'The program should print 7. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn make_total() {
    let total = 3 + 4;
}

fn main() {
    make_total();
    println!("{}", total);
}
`,
    options: [
      { label: 'Write `make_total::total` in the `println!`', patch: [['println!("{}", total)', 'println!("{}", make_total::total)']],
        why: 'A function has no path to its variables. They sit in a frame that is gone when the function returns.' },
      { label: 'Change `let total` to `let mut total` inside `make_total`', patch: [['    let total = 3 + 4;', '    let mut total = 3 + 4;']],
        why: '`mut` lets a variable change. It does not make the variable visible to `main` or keep its frame alive.' },
      { label: 'Call `make_total();` a second time before the `println!`', patch: [['    make_total();\n', '    make_total();\n    make_total();\n']],
        why: 'Every call makes a new frame and removes it on return, so the second call leaves nothing behind for `main` either.' },
      { label: 'Return the value from `make_total` and keep it in `main`', patch: [['fn make_total() {\n    let total = 3 + 4;\n}', 'fn make_total() -> i32 {\n    let total = 3 + 4;\n    total\n}'], ['    make_total();\n', '    let total = make_total();\n']], expect: { stdout: '7\n' }, correct: true,
        why: 'The frame of `make_total` goes away, but a returned value is [[handed to the caller]] before that. `main` keeps it in its own variable.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is a frame, and what happens to the variables of a function when it returns?',
    ref: 'Every call of a function gets its own frame on the stack, and the frame holds that call\'s variables. When the function returns, its frame is removed and its variables are gone. A function sees only its own frame, so a value that must outlive the call has to be returned.',
    points: ['each call has its own frame on the stack', 'the frame is removed when the function returns', 'return a value to get it out of a call'],
  },
};
