// p10 (20.3): sized and unsized types. A generic T is assumed to have a known size; ?Sized lifts that. E0277.
const r = String.raw;
module.exports = {
  id: 'p10', brown: '20.3', title: 'Sized types: T must have a known size',
  focus: 'Most types have a size the compiler knows at compile time: an `i32` is 4 bytes. [[str]] has no size of its own, so you only meet it behind a reference, as `&str`. A generic `T` is assumed to have a known size, unless you write [[?Sized]].',
  hook: {
    id: 'h1', expect: { stdout: 'value: 5\nvalue: hi\n' },
    code: r`use std::fmt::Display;

fn show<T: Display>(t: &T) {
    println!("value: {}", t);
}

fn main() {
    show(&5);
    show(&String::from("hi"));
}
`,
    ask: 'The function `show` takes `&T`, a reference to any type `T` that can be shown. The next line in `main` could be `show("hi")`, with a text literal. Do you think that compiles? Why or why not?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'value: hi\nvalue: 5\n' },
      code: r`use std::fmt::Display;

fn show<T: Display + ?Sized>(t: &T) {
    println!("value: {}", t);
}

fn main() {
    show("hi");
    show(&5);
}
`,
      read: [
        '`T: Display + ?Sized` lifts the hidden bound that every generic `T` has a known size. With `?Sized`, `T` may be a type with no known size, such as `str`.',
        'The argument stays `&T`. A `&str` is a pointer plus a length, so its size is always known, even though `str` has no size of its own.',
        '`show("hi")` makes `T` the type `str`. `show(&5)` makes `T` the type `i32`. Both calls print.',
      ],
      words: [
        ['Sized', 'The trait the compiler gives to a type whose size it knows at compile time. Every generic `T` is assumed to have it.'],
        ['?Sized', 'Written `T: ?Sized`, it lifts that assumption, so `T` may be a type with no known size, such as `str`.'],
        ['str', 'The text type. It has no size of its own, so you meet it only behind a reference, as `&str`.'],
      ] },
    { id: 'w2', text: true,
      code: r`fn show<T: Display>(t: &T)           // T must have a known size: "hi" gives E0277
fn show<T: Display + ?Sized>(t: &T)  // T may be str: the call with "hi" works
show("hi")                            // T = str, behind the &
show(&5)                              // T = i32, size 4
`,
      read: [
        'Read the first two lines as the change: one `?Sized` in the bound, and nothing else.',
        'The argument stays `&T`. The reference is the part with a known size, so the call is fine.',
        'Lines three and four are the two calls. `T` is `str` in one and `i32` in the other.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0277',
      code: r`use std::fmt::Display;

fn show<T: Display>(t: &T) {
    println!("value: {}", t);
}

fn main() {
    show("hi");
}
`,
      ask: 'The generic `show` has `T: Display` and no `?Sized`. Does the call `show("hi")` compile?',
      options: ['It prints value: hi', 'It does not compile: the size of `str` is not known at compile time', 'It does not compile: `"hi"` is not a Display', 'It prints value: "hi"'], answer: 1,
      say: 'With `T: Display` alone, `T` must have a known size. `str` has none, so `show("hi")` is E0277. Adding `?Sized` lifts that rule.',
      twin: {
        id: 'q1t', expect: { stdout: '[ok]\n[7]\n' },
        code: r`use std::fmt::Display;

fn label<T: Display + ?Sized>(t: &T) -> String {
    format!("[{}]", t)
}

fn main() {
    println!("{}", label("ok"));
    println!("{}", label(&7));
}
`,
        ask: 'What does the program print?',
        options: ['It does not compile: E0277 for "ok"', 'It prints [ok] and [7]', 'It prints [7] only', 'It does not compile: E0308 for "ok"'], answer: 1,
        say: 'With `T: Display + ?Sized`, `T` can be `str`, so `label("ok")` works. `label(&7)` works too, because `i32` is sized.' } },
    { id: 'q2', text: true,
      code: '',
      ask: 'A function `fn show<T: Display + ?Sized>(t: &T)` is called as `show("hi")`. Why does this call compile?',
      options: ['Because `&str` is a pointer plus a length, so its size is known, even though `str` has no size', 'Because `str` is turned into a `String` before the call', 'Because `?Sized` turns off the Display check', 'Because `T` is always `&str` in every generic call'], answer: 0,
      say: 'The reference `&str` always has a known size. `?Sized` lets `T` be the unsized `str`, and the call only ever holds `&T`.' },
  ],
  rules: [
    'Every generic `T` is assumed to have a size the compiler knows. That is the hidden bound `Sized`.',
    '`str` has no size the compiler knows, so it only exists behind a pointer, such as `&str`.',
    'To allow a `T` with no known size, write `T: ?Sized`.',
    'With `?Sized`, take the argument as `&T`, because a reference always has a known size.',
    'A call that makes `T` a `str` without `?Sized` gives E0277.',
  ],
  codes: [
    '`E0277` = a type does not meet a bound it needs. Here the size of `str` is not known at compile time.',
  ],
  bug: {
    id: 'b1', title: 'Passing a str to a generic T', expect: 'E0277',
    brief: 'The program should print item: apple. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::fmt::Display;

fn describe<T: Display>(item: &T) -> String {
    format!("item: {}", item)
}

fn main() {
    println!("{}", describe("apple"));
}
`,
    options: [
      { label: 'Pass a `String` instead of the text', patch: [['describe("apple")', 'describe(String::from("apple"))']],
        why: 'Now the argument is a `String`, not a `&T`, so it no longer fits the signature of `describe`.' },
      { label: 'Add `?Sized` to the bound on `T`', patch: [['fn describe<T: Display>', 'fn describe<T: Display + ?Sized>']], expect: { stdout: 'item: apple\n' }, correct: true,
        why: 'The [[?Sized]] lifts the hidden size bound, so `T` may be `str`, and the `&T` argument fits "apple".' },
      { label: 'Print the value with `*item`', patch: [['format!("item: {}", item)', 'format!("item: {}", *item)']],
        why: 'The call still makes `T` a `str`, so the size problem at `describe("apple")` stays.' },
      { label: 'Add `mut` to the parameter', patch: [['(item: &T)', '(mut item: &T)']],
        why: 'A `mut` on the parameter changes nothing about the size of `T`, so the call still fails.' },
    ],
  },
  sum: {
    ask: 'In your own words: A generic function `describe<T: Display>(x: &T)` is called with the string slice "apple". Why does that fail, and what does adding `?Sized` to `T` change?',
    ref: 'A generic `T` must have a size the compiler knows. The text "apple" makes `T` the type `str`, which has no fixed size, so the call is E0277. `T: Display + ?Sized` removes that assumption, and the argument stays `&T`, which always has a known size.',
    points: ['T is assumed to have a known size', 'str has no known size, so the call fails with E0277', '?Sized removes the size assumption and the argument stays &T'],
  },
};
