// p1 (20.1): raw pointers and the `unsafe` block. Five extra powers, every other check stays on. E0133.
const r = String.raw;
module.exports = {
  id: 'p1', brown: '20.1', title: 'unsafe: a block with five extra powers',
  focus: 'A reference is checked: the compiler promises it points at a live value. A [[raw pointer]] is a plain address with no such promise. Making one is safe. Following one is not, so the compiler wants you to write `unsafe` and take the promise yourself.',
  hook: {
    id: 'h1', expect: { stdout: '5\n' },
    code: r`fn main() {
    let x = 5;
    let r = &x;
    println!("{}", *r);
}
`,
    ask: 'The `*r` follows a reference to the number. The compiler is sure `r` points at a live `i32`, because it tracked the borrow. Now imagine an address that nothing tracks. What could go wrong when you follow it?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '6\n6\n' },
      code: r`fn main() {
    let mut num = 5;
    let p = &mut num as *mut i32;
    unsafe {
        *p += 1;
        println!("{}", *p);
    }
    println!("{}", num);
}
`,
      read: [
        '`&mut num as *mut i32` makes a [[raw pointer]]: the address of `num`. This line is safe. A raw pointer may be null, dangling or shared, and the compiler does not track it.',
        'Following it with `*p` is one of five things only an [[unsafe block]] may do. You write `unsafe { ... }` to say: "I checked this myself."',
        'After the block, `num` holds 6. The block did not change how `num` works. It only allowed the one extra power.',
      ],
      words: [
        ['raw pointer', 'An address with no checks. `*const i32` is read-only, `*mut i32` can be written through. You make one with `as`, and you can make one anywhere.'],
        ['unsafe block', 'A block written `unsafe { ... }`. It allows five extra powers, such as following a raw pointer. All the other checks (types, borrows, moves) still run inside it.'],
      ] },
    { id: 'w2', text: true,
      code: r`let mut num = 5;                // num holds 5
let p = &mut num as *mut i32;   // p holds the address of num; nobody tracks it
unsafe { *p += 1; }             // go to that address, add 1: num holds 6
println!("{}", num);            // 6
`,
      read: [
        'Read it as a trace, line by line. The pointer `p` is only an address, so rustc cannot tell if it is still valid.',
        'The `unsafe` line is where the promise lives. If `p` pointed at freed memory, the compiler would not warn you.',
        'The last line uses `num` the normal, checked way. Safe and unsafe code sit side by side.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0133',
      code: r`fn main() {
    let mut num = 5;
    let p = &mut num as *mut i32;
    *p += 1;
    println!("{}", num);
}
`,
      ask: 'This is the worked example with the `unsafe` block removed. Does it compile?',
      options: ['It prints 6', 'It does not compile: following a raw pointer needs an unsafe block', 'It does not compile: you cannot make a raw pointer from `&mut`', 'It compiles and panics at run time'], answer: 1,
      say: 'Making `p` is safe, so that line is fine. The `*p` line follows a raw pointer, which is one of the five powers, so the compiler stops with E0133.',
      twin: {
        id: 'q1t', expect: 'E0133',
        code: r`fn main() {
    let score = 40;
    let p = &score as *const i32;
    let copy = *p;
    println!("{}", copy);
}
`,
        ask: 'Different program, same question. Does it compile?',
        options: ['It does not compile: reading through a raw pointer needs an unsafe block', 'It prints 40', 'It does not compile: a `*const` pointer cannot be made from `&score`', 'It prints the address of `score`'], answer: 0,
        say: 'Even a read-only `*const` pointer needs `unsafe` to follow. The `as *const i32` line is safe; `*p` is not.' } },
    { id: 'q2', text: true,
      code: '',
      ask: 'What does an `unsafe { ... }` block do?',
      options: ['It turns off every compiler check inside the block', 'It allows five extra powers; all other checks stay on', 'It makes the code inside run faster', 'It makes the compiler check the block twice'], answer: 1,
      say: 'It adds five powers and nothing else. Type checks, borrow checks and moves still run inside it.' },
  ],
  rules: [
    '`*const T` and `*mut T` are raw pointers. Making one is safe. Following one with `*p` needs `unsafe`.',
    '`unsafe { }` allows five extra powers. All other checks (types, borrows, moves) stay on inside it.',
    '`unsafe` is a promise: you checked what the compiler cannot see.',
    '`E0133` = a power that needs `unsafe` was used outside an `unsafe` block.',
  ],
  codes: [
    '`E0133` = the code follows a raw pointer (or uses another unsafe power) outside an `unsafe` block or function.',
  ],
  bug: {
    id: 'b1', title: 'Following a raw pointer outside unsafe', expect: 'E0133',
    brief: 'The program should print 2. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn bump(p: *mut i32) {
    *p += 1;
}

fn main() {
    let mut n = 1;
    bump(&mut n);
    println!("{}", n);
}
`,
    options: [
      { label: 'Write `mut p` in the parameter list', patch: [['fn bump(p: *mut i32)', 'fn bump(mut p: *mut i32)']],
        why: '`mut p` lets the pointer variable itself change. It does not make following it any safer: `*p` is still outside an unsafe block.' },
      { label: 'Put the `*p += 1` line inside an `unsafe` block', patch: [['    *p += 1;', '    unsafe {\n        *p += 1;\n    }']], expect: { stdout: '2\n' }, correct: true,
        why: '[[Following a raw pointer is one of the five powers]], and the `unsafe` block is where you allow it. The rest of the function stays checked.' },
      { label: 'Change the parameter to a `*const i32`', patch: [['p: *mut i32', 'p: *const i32']],
        why: 'A `*const` pointer cannot be written through, and following it still needs `unsafe`. This makes the program worse, not better.' },
      { label: 'Add brackets: `(*p) += 1`', patch: [['    *p += 1;', '    (*p) += 1;']],
        why: 'Brackets only group the code. The program still follows a raw pointer outside an `unsafe` block.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does an unsafe block allow, and what does it still not turn off?',
    ref: 'An unsafe block allows five extra powers, such as following a raw pointer. It does not turn off the other checks: types, borrows and moves are still checked inside it. The block means the programmer promises what the compiler cannot check.',
    points: ['an unsafe block allows five extra powers, such as following a raw pointer', 'the other checks (types, borrows, moves) still run inside it', 'it is a promise by the programmer'],
  },
};
