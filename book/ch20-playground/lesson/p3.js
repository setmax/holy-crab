// p3 (20.1): extern "C" calls and static mut. Light part: one rule, three more doors, same unsafe key. E0133.
const r = String.raw;
module.exports = {
  id: 'p3', brown: '20.1', ladder: ['easy', 'medium'], title: 'extern and static mut: the same unsafe key',
  focus: 'A function from C and a [[static mut]] value are checked less than Rust code. Both need the same key as a raw pointer: the `unsafe` block. One rule covers them all.',
  hook: {
    id: 'h1', expect: { stdout: '5\n' },
    code: r`fn main() {
    let x: i32 = -5;
    println!("{}", x.abs());
}
`,
    ask: 'The `abs` here is a safe method from the standard library. The C library also has a function named `abs`. If you called that C function directly, what would have to check the call?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '7 1\n' },
      code: r`unsafe extern "C" {
    fn abs(x: i32) -> i32;
}

static mut COUNTER: i32 = 0;

fn main() {
    let n = unsafe { abs(-7) };
    unsafe {
        COUNTER += 1;
    }
    let v = unsafe { COUNTER };
    println!("{} {}", n, v);
}
`,
      read: [
        'An [[extern block]] lists functions that live in a C library. You write their signature; the compiler cannot see inside the C code, so it trusts you. That is why the block starts with `unsafe`: edition 2024, the one `cargo new` uses now, requires it.',
        'Calling `abs` is one of the doors that needs an [[unsafe block]]. The `unsafe { ... }` around it says: "I checked this myself."',
        'A [[static mut]] value is one global number. Writing it (`COUNTER += 1`) also needs `unsafe`. Reading it, we copy it into `v` inside `unsafe`.',
      ],
      words: [
        ['extern block', 'An `unsafe extern "C" { ... }` block declares functions written in C. You give the signature; Rust does not check the C code.'],
        ['static mut', 'A global variable that can change. It is one value for the whole program. Reading or writing it needs `unsafe`.'],
      ] },
    { id: 'w2', text: true,
      code: r`let n = abs(-7);        // C's abs runs: n = 7. Needs unsafe
COUNTER += 1;           // writes the static: COUNTER = 1. Needs unsafe
let v = COUNTER;        // copies the static out: v = 1. Needs unsafe
`,
      read: [
        'Read it as a trace. `abs(-7)` goes into C and comes back with 7. The compiler cannot see the C code, so the `unsafe` block is your promise.',
        'The write changes one shared value. This part keeps to one thread, so nothing else changes `COUNTER` while the program runs.',
        'Copying the number into `v` first is the safe style. It does not make a reference to the static.',
      ] },
    { id: 'w3', text: true,
      code: `static mut COUNT: u32 = 0;         // every read and write needs unsafe

use std::sync::atomic::{AtomicU32, Ordering};
static COUNT: AtomicU32 = AtomicU32::new(0);
COUNT.fetch_add(1, Ordering::SeqCst);        // no unsafe

use std::sync::{LazyLock, OnceLock};
static TABLE: LazyLock<Vec<i32>> = LazyLock::new(|| vec![1, 2]);   // built on first use
static NAME: OnceLock<String> = OnceLock::new();                   // set once, at run time
NAME.get_or_init(|| "x".to_string());

rule: a static needs a value known at compile time; for anything else, use one of these
`,
      read: [
        "`static mut` is the unsafe key from this part: the compiler cannot check who touches it and when. An atomic does the same job safely, because the type itself controls access.",
        "A plain `static` must be built from constants. `LazyLock` runs your closure the first time someone reads the static. `OnceLock` starts empty and accepts one value, once.",
        "Before you reach for `static mut`, ask which of these three fits.",
      ],
      words: [] },
    { id: 'w4', expect: { stdout: '6\n' },
      code: r`use std::thread;

struct Ptr(*mut i32);

// a promise to the compiler: you, not the compiler, checked it
unsafe impl Send for Ptr {}

fn main() {
    let mut n = 5;
    let p = Ptr(&mut n);

    let handle = thread::spawn(move || {
        let p = p; // take the whole Ptr, not only the pointer inside it
        unsafe {
            *p.0 += 1;
        }
    });
    handle.join().unwrap();

    println!("{}", n);
}
`,
      read: [
        "A raw pointer is not allowed to move to another thread, so a struct that holds one is not allowed either. Without the `unsafe impl` line the build stops with E0277: `*mut i32` cannot be sent between threads safely.",
        "`unsafe impl Send for Ptr {}` tells the compiler to trust you. It is one of the five unsafe powers: implementing an unsafe trait. The line `let p = p;` is needed too: a closure takes only the parts it uses, so with `*p.0` alone it would take the bare pointer, and E0277 comes back.",
        "Here the promise holds, because `main` waits with `join` before it reads `n`. If the promise is wrong, for example two threads write through the same pointer, the compiler stays silent and you get a data race.",
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: 'E0133',
      code: r`unsafe extern "C" {
    fn abs(x: i32) -> i32;
}

static mut COUNTER: i32 = 0;

fn main() {
    let n = abs(-7);
    unsafe {
        COUNTER += 1;
    }
    let v = unsafe { COUNTER };
    println!("{} {}", n, v);
}
`,
      ask: 'The `abs` here is declared in an `extern "C"` block, and this call has no `unsafe` block. Does it compile?',
      options: ['It prints 7 1', 'It does not compile: calling an extern "C" function needs an unsafe block', 'It does not compile: `abs` takes an i32, so -7 is not allowed', 'It compiles and prints 7 0, because the static starts at zero'], answer: 1,
      say: 'The call to `abs` goes through an extern block, so it is one of the doors. The `unsafe` in front of `extern` covers the declaration, not the call. Without an `unsafe` block around the call the build stops with E0133. The `static mut` part is fine, because it still has its block.',
      twin: {
        id: 'q1t', text: true,
        code: r`static mut COUNTER: i32 = 0;

fn main() {
    COUNTER = 5;
    let v = unsafe { COUNTER };
    println!("{}", v);
}
`,
        ask: 'The static is written with no `unsafe` block. Does it compile?',
        options: ['It prints 5', 'It does not compile: writing a static mut needs an unsafe block', 'It prints 0, because the write is ignored', 'It does not compile: a static mut must be a constant'], answer: 1,
        say: 'Writing `COUNTER = 5` is one of the doors. The read on the next line is inside `unsafe`, but the write above it is not. That is E0133.' } },
  ],
  rules: [
    '`unsafe extern "C" { fn name(...); }` declares a C function. Calling it needs `unsafe`.',
    'Reading or writing a `static mut` needs `unsafe`. Copy it out with `let v = COUNTER;` inside `unsafe`.',
    'The five powers of `unsafe`: follow a raw pointer, call an `unsafe fn` or a C function, use a `static mut`, implement an unsafe trait, read a field of a `union` (a C-style type, not used in this book).',
    '`unsafe` does not check the C code or the static for you. You make the promise.',
    '`E0133` = one of these doors was used outside an `unsafe` block.',
  ],
  codes: [
    '`E0133` = a C function or a `static mut` was used outside an `unsafe` block.',
  ],
  bug: {
    id: 'b1', title: 'Writing a static mut outside unsafe', expect: 'E0133',
    brief: 'The program should print 1. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`static mut COUNTER: i32 = 0;

fn bump() {
    COUNTER += 1;
}

fn main() {
    bump();
    let v = unsafe { COUNTER };
    println!("{}", v);
}
`,
    options: [
      { label: 'Make it `static COUNTER` without `mut`', patch: [['static mut COUNTER', 'static COUNTER']],
        why: 'A plain `static` cannot be written at all, so the write inside `bump` still fails.' },
      { label: 'Put the `bump()` call inside an `unsafe` block', patch: [['    bump();', '    unsafe { bump(); }']],
        why: 'The block in `main` covers the call, not the write inside `bump`. That write still runs outside any unsafe block.' },
      { label: 'Change `i32` to `u32`', patch: [['static mut COUNTER: i32 = 0;', 'static mut COUNTER: u32 = 0;']],
        why: 'The type does not matter here. Writing to a `static mut` still needs an unsafe block.' },
      { label: 'Wrap the `COUNTER += 1;` line in an `unsafe` block', patch: [['    COUNTER += 1;', '    unsafe {\n        COUNTER += 1;\n    }']], expect: { stdout: '1\n' }, correct: true,
        why: 'Writing a [[static mut]] is one of the extra doors, and the `unsafe` block opens it. Only that one line sits inside the block.' },
    ],
  },
  sum: {
    ask: 'In your own words: name one call or one access that needs `unsafe`, such as calling a C function from an `extern "C"` block or reading a `static mut`. What do you promise by writing `unsafe`?',
    ref: 'A call to a C function declared in an extern "C" block needs an unsafe block. So does any read or write of a static mut. By writing unsafe, the programmer promises that the C code or the static is used correctly, because the compiler cannot check that part.',
    points: ['an extern "C" call needs an unsafe block', 'a static mut read or write needs an unsafe block', 'the programmer promises what the compiler cannot check'],
  },
};
