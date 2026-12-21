// p11 (20.4): fn pointers and returning closures. A closure that uses nothing from outside can become a fn. Two closures are two types. E0308.
const r = String.raw;
module.exports = {
  id: 'p11', brown: '20.4', title: 'fn pointers: a closure that uses nothing can be passed as a fn',
  focus: 'A function can take a [[fn pointer]], a type written `fn(i32) -> i32`. A plain function name fits it. A closure fits only if it uses nothing from outside itself. A function that returns a closure gives one closure type, so two different closures do not fit.',
  hook: {
    id: 'h1', expect: { stdout: '10\n' },
    code: r`fn apply(f: fn(i32) -> i32, x: i32) -> i32 {
    f(x)
}

fn double(n: i32) -> i32 {
    n * 2
}

fn main() {
    println!("{}", apply(double, 5));
}
`,
    ask: '`apply` asks for an `fn(i32) -> i32`. `double` is a plain function and fits. Could you pass a closure to `apply` instead, such as `|n| n * 2`? What would have to be true about that closure?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '6\n50\n' },
      code: r`fn apply(f: fn(i32) -> i32, x: i32) -> i32 {
    f(x)
}

fn add_one(n: i32) -> i32 {
    n + 1
}

fn main() {
    println!("{}", apply(add_one, 5));
    println!("{}", apply(|n| n * 10, 5));
}
`,
      read: [
        'The parameter `f: fn(i32) -> i32` is a [[fn pointer]]: any function that takes one `i32` and gives one `i32`. `add_one` is a plain function, so it fits as it is.',
        'The closure `|n| n * 10` uses no variable from outside itself. The compiler turns it into a plain function, so it fits too and prints 50.',
        'Both calls run the same line `f(x)` inside `apply`. Only the value passed in changes.',
      ],
      words: [
        ['fn pointer', 'A type written `fn(i32) -> i32`. It holds the address of a plain function with that shape. It is not a closure, so it cannot keep values from outside.'],
        ['non-capturing closure', 'A closure that uses no variable from outside its own body. Only this kind can be passed where a fn pointer is wanted.'],
      ] },
    { id: 'w2', text: true,
      code: r`apply(add_one, 5)        // add_one is a fn: its address goes in
  f(x) inside apply     // f is add_one, so this is add_one(5) = 6
apply(|n| n * 10, 5)    // uses nothing outside: it becomes a fn
  f(x) inside apply     // the same line: 5 * 10 = 50
`,
      read: [
        'Read each call as: what is passed in, then what `f(x)` does inside `apply`.',
        'The body of `apply` never changes. Only the thing passed as `f` changes.',
        'Next, a closure that uses an outside variable. It has no plain-function form, so it does not fit.',
      ] },
    { id: 'w3', text: true,
      code: `fn make(v: &Vec<i32>) -> Box<dyn Fn() -> usize> {
    Box::new(move || v.len())      // error: lifetime may not live long enough
}

fn make(v: &Vec<i32>) -> Box<dyn Fn() -> usize> {
    let n = v.len();               // take the number, not the borrow
    Box::new(move || n)
}

rule: Box<dyn Trait> with no lifetime written means 'static: it may not hold a borrow
`,
      read: [
        "Without a lifetime, `Box<dyn Fn() -> usize>` means `+ 'static`: the closure inside must not hold any borrow that can end.",
        "The closure holds `v`, a reference that lives only as long as the caller's vector. The compiler cannot prove that is long enough.",
        "Two fixes: move owned data in (as shown), or tell the type how long the borrow lasts: `Box<dyn Fn() -> usize + 'a>` with `&'a Vec<i32>`.",
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: 'E0308',
      code: r`fn apply(f: fn(i32) -> i32, x: i32) -> i32 {
    f(x)
}

fn main() {
    let k = 3;
    println!("{}", apply(|n| n * k, 5));
}
`,
      ask: 'The function `apply` takes a plain `fn(i32) -> i32`. The closure `|n| n * k` uses `k`, a variable from outside it. Does it compile?',
      options: ['It prints 15', 'It does not compile: a closure that uses an outside variable cannot be passed as a fn pointer', 'It does not compile: `k` must be declared `mut`', 'It compiles, and `k` is copied into the fn pointer'], answer: 1,
      say: 'A fn pointer has nowhere to keep `k`, so only a closure that uses nothing from outside can become one. The compiler stops with E0308, a type mismatch.',
      twin: {
        id: 'q1t', expect: 'E0308',
        code: r`fn run(f: fn(u8) -> u8, x: u8) -> u8 {
    f(x)
}

fn main() {
    let offset: u8 = 1;
    println!("{}", run(|b| b + offset, 4));
}
`,
        ask: 'Does it compile?',
        options: ['It prints 5', 'It does not compile: the closure uses `offset` from outside, so it cannot be a fn pointer', 'It prints 4', 'It does not compile: `b + offset` needs a `&` before `offset`'], answer: 1,
        say: 'The closure reads `offset` from outside, so it does not fit `fn(u8) -> u8`. That is E0308 again. Give `offset` a value inside the closure, or pass a plain function, and it fits.' } },
    { id: 'q2', text: true,
      code: '',
      ask: 'Why can one function with `-> impl Fn(i32) -> i32` return only one closure, not two different ones?',
      options: ['Each closure has its own hidden type, and `impl Fn` names one type', 'Closures cannot be returned from a function at all', '`impl Fn` only works with names of plain functions', 'The return value must be wrapped in a `Box` before the compiler accepts it'], answer: 0,
      say: 'Every closure has its own type, even when two look the same. `impl Fn` stands for one of those types, so the function must always return the same one.' },
  ],
  rules: [
    'A `fn(i32) -> i32` parameter takes a plain function name, or a closure that uses nothing from outside.',
    'A closure that uses an outside variable does not fit a `fn` type. That is E0308.',
    'Every closure has its own type. `-> impl Fn(...)` names one of those types, so one function returns one closure type.',
    'To return different closures, box them: `Box<dyn Fn(i32) -> i32>`. `dyn` is from chapter 18.',
  ],
  codes: [
    '`E0308` = mismatched types: a value has a type the code did not expect, such as a closure where a `fn` pointer is wanted, or two different closures in `if` and `else`.',
  ],
  bug: {
    id: 'b1', title: 'Two different closures from one impl Fn', expect: 'E0308',
    brief: 'The program should print 11. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn make_op(add: bool, k: i32) -> impl Fn(i32) -> i32 {
    if add {
        |x| x + k
    } else {
        |x| x * k
    }
}

fn main() {
    let f = make_op(true, 1);
    println!("{}", f(10));
}
`,
    options: [
      { label: 'Add `move` in front of both closures', patch: [['        |x| x + k', '        move |x| x + k'], ['        |x| x * k', '        move |x| x * k']],
        why: '`move` changes what the closure keeps from outside. Each closure still has its own type, so the `if` still has two types.' },
      { label: 'Change the `if` to a `match add { true => ..., false => ... }`', patch: [['    if add {\n        |x| x + k\n    } else {\n        |x| x * k\n    }', '    match add {\n        true => |x| x + k,\n        false => |x| x * k,\n    }']],
        why: 'A `match` has the same rule: every arm must give the same type, so the two closures still clash.' },
      { label: 'Change `impl Fn` to `impl FnMut` in the return type', patch: [['-> impl Fn(i32) -> i32 {', '-> impl FnMut(i32) -> i32 {']],
        why: '`FnMut` is still a single type for the function to name. The two closures are still different types.' },
      { label: 'Return `Box<dyn Fn(i32) -> i32>` and wrap each closure in `Box::new(move ...)`', patch: [['fn make_op(add: bool, k: i32) -> impl Fn(i32) -> i32 {', 'fn make_op(add: bool, k: i32) -> Box<dyn Fn(i32) -> i32> {'], ['        |x| x + k', '        Box::new(move |x| x + k)'], ['        |x| x * k', '        Box::new(move |x| x * k)']],
        expect: { stdout: '11\n' }, correct: true,
        why: 'A [[Box holds a closure of any type]], and `dyn Fn` names the trait, so both branches now give the same type.' },
    ],
  },
  sum: {
    ask: 'In your own words: A function `apply` takes a plain function pointer `fn(i32) -> i32` and a number. `apply(|n| n * 10, 5)` works, but `apply(|n| n * k, 5)` fails when `k` is a variable outside the closure. Why?',
    ref: 'A fn pointer holds only a function address, so a closure can fit only if it keeps nothing from outside. `|n| n * 10` uses no outside variable, so the compiler turns it into a plain function. `|n| n * k` needs `k`, and a fn pointer has nowhere to keep it, so the compiler stops with E0308.',
    points: ['a fn pointer holds only a function address', 'a closure fits only if it uses nothing from outside', 'the closure that uses k has nowhere to keep k, so it fails with E0308'],
  },
};
