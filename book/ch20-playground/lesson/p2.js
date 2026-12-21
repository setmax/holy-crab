// p2 (20.1): unsafe fn and a safe wrapper. A safe function may hide an unsafe step after it checks. E0499, E0133.
const r = String.raw;
module.exports = {
  id: 'p2', brown: '20.1', title: 'unsafe fn: a safe wrapper checks first',
  focus: 'An [[unsafe fn]] is a function whose caller must make a promise. A safe function can hide the unsafe step inside, after it checks what it needs. The standard library does this to split one slice into two `&mut` halves.',
  hook: {
    id: 'h1', expect: { stdout: '[10, 2, 30, 4]\n' },
    code: r`fn main() {
    let mut v = vec![1, 2, 3, 4];
    let (a, b) = v.split_at_mut(2);
    a[0] = 10;
    b[0] = 30;
    println!("{:?}", v);
}
`,
    ask: 'The two halves `a` and `b` are both `&mut` into `v`, and both are alive at once. The borrow rules from chapter 4 should stop that. Why does this program compile anyway?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '4\n[9, 2, 3]\n' },
      code: r`unsafe fn read_first(p: *const i32) -> i32 {
    *p
}

fn main() {
    let n = 4;
    let x = unsafe { read_first(&n as *const i32) };
    println!("{}", x);
    let mut v = [1, 2, 3];
    let s = unsafe { std::slice::from_raw_parts_mut(v.as_mut_ptr(), 2) };
    s[0] = 9;
    println!("{:?}", v);
}
`,
      read: [
        'A function written [[unsafe fn]] can only be called inside an `unsafe` block. Its body may follow raw pointers, because the caller has promised the pointer is valid.',
        '`v.as_mut_ptr()` gives a [[as_mut_ptr]] raw pointer to the first item of `v`.',
        '[[from_raw_parts_mut]] turns that pointer and a length into a `&mut` slice of 2 items. Writing `s[0] = 9` changes `v[0]`. The `unsafe` block is the promise that the 2 items are really there.',
      ],
      words: [
        ['unsafe fn', 'A function written `unsafe fn`. Callers must put the call inside an `unsafe` block, because the function relies on a promise the compiler cannot check.'],
        ['as_mut_ptr', 'A slice method that gives a raw `*mut` pointer to the first item. It is safe to call; following the pointer is not.'],
        ['from_raw_parts_mut', 'A std function, `std::slice::from_raw_parts_mut(ptr, len)`. It makes a `&mut` slice of `len` items from a raw pointer. It is unsafe, so it needs an `unsafe` block.'],
      ] },
    { id: 'w2', text: true,
      code: r`read_first(&n as *const i32)   // no unsafe block: E0133
unsafe { read_first(..) }         // the caller promises: p is valid
slice::from_raw_parts_mut(p, 2)   // the caller promises: 2 items live at p
s[0] = 9                          // writes v[0], through the new slice
`,
      read: [
        'Read the first line as the mistake. Calling an `unsafe fn` is one of the five powers from chapter 20.1, so it needs the block.',
        'The block does not check anything. It only says: "I checked this myself."',
        'A safe function can hold this promise inside it, after it checks. Callers then need no `unsafe` at all.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0133',
      code: r`unsafe fn read_first(p: *const i32) -> i32 {
    *p
}

fn main() {
    let n = 4;
    let x = read_first(&n as *const i32);
    println!("{}", x);
    let mut v = [1, 2, 3];
    let s = unsafe { std::slice::from_raw_parts_mut(v.as_mut_ptr(), 2) };
    s[0] = 9;
    println!("{:?}", v);
}
`,
      ask: 'The function `read_first` is an `unsafe fn`, and the call to it in `main` has no `unsafe` block. Does it compile?',
      options: ['It prints 4 and then [9, 2, 3]', 'It does not compile: calling an unsafe fn needs an unsafe block', 'It does not compile: `&n as *const i32` needs an unsafe block', 'It compiles and prints 0'], answer: 1,
      say: 'The function is marked `unsafe fn`, so every call to it needs an `unsafe` block. That is E0133. The raw pointer cast itself is safe.',
      twin: {
        id: 'q1t', expect: 'E0133',
        code: r`unsafe fn double(p: *mut i32) {
    *p *= 2;
}

fn main() {
    let mut score = 21;
    double(&mut score as *mut i32);
    println!("{}", score);
}
`,
        ask: 'Does it compile?',
        options: ['It prints 42', 'It does not compile: calling an unsafe fn needs an unsafe block', 'It prints 21', 'It does not compile: `*p *= 2` needs a `mut` binding'], answer: 1,
        say: 'The body of `double` is allowed to follow the pointer. The call from `main` is not, because `main` did not write `unsafe`. That is E0133.' } },
    { id: 'q2', text: true,
      code: '',
      ask: 'A safe function `split_halves` gives two `&mut` halves of a slice, and it uses raw pointers inside. What makes it fine to offer to callers with no `unsafe` at the call?',
      options: ['It has no unsafe code in its body, so the compiler checks all of it', 'It is marked unsafe, so callers may skip the checks', 'It checks that the split point is in range, and the two halves never overlap', 'It returns references, so the compiler tracks the raw pointers'], answer: 2,
      say: 'The check makes the promise true, and the halves never share an item. The raw pointer step is the only unsafe part, and it stays inside the function.' },
  ],
  rules: [
    'An `unsafe fn` may be called only inside an `unsafe` block, or the build stops with E0133.',
    'A safe function may hide unsafe code inside it, if it checks the promise first (for example with `assert!`).',
    '`unsafe` does not turn off the borrow check: two live `&mut` to one value stops the build with E0499.',
    'For two `&mut` parts of one slice, use `split_at_mut` first.',
  ],
  codes: [
    '`E0133` = an `unsafe fn` (or another unsafe power) was used outside an `unsafe` block.',
    '`E0499` = two `&mut` borrows of the same value are alive at the same time.',
  ],
  bug: {
    id: 'b1', title: 'Two &mut slices of one list', expect: 'E0499',
    brief: 'The program should print [10, 2, 30, 4]. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let mut v = vec![1, 2, 3, 4];
    let left = &mut v[..2];
    let right = &mut v[2..];
    left[0] = 10;
    right[0] = 30;
    println!("{:?}", v);
}
`,
    options: [
      { label: 'Wrap the `let left` line in an `unsafe` block', patch: [['    let left = &mut v[..2];', '    let left = unsafe { &mut v[..2] };']],
        why: '`unsafe` does not turn off the borrow check, so the two `&mut` borrows still overlap.' },
      { label: 'Make `left` a shared borrow: `&v[..2]`', patch: [['    let left = &mut v[..2];', '    let left = &v[..2];']],
        why: 'Now `left[0] = 10` tries to write through a shared borrow, so the fix only moves the problem.' },
      { label: 'Use `v.split_at_mut(2)` for both halves', patch: [['    let left = &mut v[..2];\n    let right = &mut v[2..];', '    let (left, right) = v.split_at_mut(2);']], expect: { stdout: '[10, 2, 30, 4]\n' }, correct: true,
        why: '[[split_at_mut]] gives two `&mut` halves that never overlap, and the borrow checker accepts that. This is the safe tool the rules sheet names.' },
      { label: 'Write `v[0] = 10;` instead of `left[0] = 10;`', patch: [['    left[0] = 10;', '    v[0] = 10;']],
        why: 'The `v[0] = 10;` line borrows `v` again while `right` is still used later, so the same clash remains.' },
    ],
  },
  sum: {
    ask: 'In your own words: `split_halves` splits a slice into two `&mut` halves using raw pointers, and callers need no `unsafe`. Why is it safe to give out two `&mut` halves that the borrow rules would normally stop?',
    ref: 'The function first checks with `assert!` that the split point is inside the slice. The two halves cover different items and never overlap, so no item has two writers. The unsafe code is only the step that turns the raw pointers into slices. Callers need no `unsafe`.',
    points: ['the assert checks that the split point is in range', 'the two halves never overlap', 'the unsafe block covers only the raw pointer step'],
  },
};
