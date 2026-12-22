// Chapter 15 "Smart pointers" (Brown 15.1-15.6). Plan: the chapter plan (private). Contract: ../plans/chapter-template.md.
// Shape: see build.js. Hard chapter: 3 predict cards per part, each with a twin. Parts written so far: p1-p10.
const r = String.raw;

module.exports = [
  // ------------------------------------------------------------------ p1  Box and recursive types (15.1)
  {
    id: 'p1', brown: '15.1', title: 'Box and types that hold themselves',
    focus: 'A type that holds itself has no size. A Box is a pointer, and a pointer has a size, so the recursive part goes in a Box.',
    hook: {
      id: 'h1', expect: { stdout: 'write hi\n' },
      code: r`enum Message {
    Quit,
    Write(String),
    Move { x: i32, y: i32 },
}

fn main() {
    let m = Message::Write(String::from("hi"));

    match m {
        Message::Quit => println!("quit"),
        Message::Write(text) => println!("write {}", text),
        Message::Move { x, y } => println!("move {} {}", x, y),
    }
}
`,
      ask: 'Rust must know how many bytes a Message takes before the program runs. It plans room for the biggest variant. Now add a variant Again(Message): a message that holds another message. How much room would the biggest variant need? What do you think the compiler says?',
    },
    worked: [
      { id: 'w1', expect: { stdout: '1 then 2\n' },
        code: r`enum List {
    Cons(i32, Box<List>),
    Nil,
}

use List::{Cons, Nil};

fn main() {
    let list = Cons(1, Box::new(Cons(2, Box::new(Nil))));

    match list {
        Cons(first, rest) => match *rest {
            Cons(second, after) => println!("{} then {}", first, second),
            Nil => println!("only {}", first),
        },
        Nil => println!("empty"),
    }
}
`,
        read: [
          'A `List` is either `Cons`, one number plus the rest of the list, or `Nil`, the end. The rest of the list is another `List`, so the type holds itself.',
          'The rest sits inside a `Box<List>`. A `Box` keeps its value on the heap, and the `Box` itself is one pointer. So the compiler knows the size of `Cons`: one number and one pointer.',
          '`*rest` takes the `List` back out of the box (chapter 4). Chain more `Cons` and the list can be any length.',
        ],
        words: [['smart pointer', 'A value that points to data and [[b:does a little more than a plain reference]]. `Box` is the first one you meet; the next parts show more.']] },
      { id: 'w2', text: true,
        code: `Cons(i32, List)                  no Box
  size of List = size of Cons
  size of Cons = a number + size of List
  size of List = a number + a number + size of List ...   never ends

Cons(i32, Box<List>)             with Box
  size of Cons = a number + one pointer
  a pointer has the same size for any List
  size of List = known                                     stops here
`,
        read: [
          'Without the `Box`, to find the size of a `List` the compiler must add the size of another `List` inside it, and then another, and the sum never ends.',
          'With the `Box`, the inside is one pointer. A pointer has a fixed size, so the sum stops after one step.',
          'The `List` inside the `Box` can still be any length: it sits on the heap, away from the `Cons`.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '3\n' },
        code: r`enum List {
    Cons(i32, Box<List>),
    Nil,
}

use List::{Cons, Nil};

fn count(list: List) -> i32 {
    match list {
        Cons(value, rest) => 1 + count(*rest),
        Nil => 0,
    }
}

fn main() {
    let list = Cons(7, Box::new(Cons(8, Box::new(Cons(9, Box::new(Nil))))));

    println!("{}", count(list));
}
`,
        ask: 'What does this program print?',
        options: ['3', '9', '24', 'It does not compile: count calls itself'], answer: 0,
        say: '`count` adds 1 for every `Cons` and 0 for `Nil`. There are three `Cons`, so it prints 3. A function that calls itself is fine: the `Box` only changes where the rest of the list lives.',
        twin: {
          id: 'q1t', expect: { stdout: '15\n' },
          code: r`enum List {
    Cons(i32, Box<List>),
    Nil,
}

use List::{Cons, Nil};

fn sum(list: List) -> i32 {
    match list {
        Cons(n, rest) => n + sum(*rest),
        Nil => 0,
    }
}

fn main() {
    let list = Cons(5, Box::new(Cons(10, Box::new(Nil))));

    println!("{}", sum(list));
}
`,
          ask: 'What does this program print?',
          options: ['5', '10', '15', 'It does not compile: *rest cannot be used on a Box'], answer: 2,
          say: '`sum` adds each number and then the sum of the rest: 5 + (10 + 0) = 15. `*rest` takes the `List` out of its `Box`, which is allowed.' } },
      { id: 'q2', expect: 'E0072',
        code: r`enum List {
    Cons(i32, Option<List>),
}

fn main() {
    let list = List::Cons(1, None);

    match list {
        List::Cons(n, next) => println!("{}", n),
    }
}
`,
        ask: 'What happens when this program is built?',
        options: ['It prints 1', 'It does not compile: List has an infinite size', 'It does not compile: Option cannot hold an enum', 'It builds, but stops when it runs'], answer: 1,
        say: '`Option<List>` keeps a `List` right inside the `Cons`, so the size never ends. `Option` does not add a pointer. Only a pointer such as `Box` breaks the cycle.' },
    ],
    rules: [
      'A type that holds itself directly [[has no size]] (E0072).',
      'A `Box<T>` is [[one pointer]] to data on the heap. Its size is known, whatever `T` holds.',
      'Put the recursive part in a `Box`: `Cons(i32, Box<List>)`. `Option<List>` does not help.',
      '`*rest` takes the value out of a `Box`.',
      'A smart pointer points to data and does a little more than a plain reference. `Box` is the simplest.',
    ],
    codes: [
      '`E0072` = a type contains itself with no pointer in between, so its size would never end. Put a `Box` in the cycle.',
    ],
    bug: {
      id: 'b1', title: 'The list that holds a list', expect: 'E0072',
      brief: 'The program should print the first number of the list, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`enum List {
    Cons(i32, List),
    Nil,
}

use List::{Cons, Nil};

fn main() {
    let list = Cons(1, Nil);

    match list {
        Cons(n, rest) => println!("first {}", n),
        Nil => println!("empty"),
    }
}
`,
      options: [
        { label: 'Write `let mut list`', patch: [['let list', 'let mut list']],
          why: '`mut` lets a variable change. It does not give the type a size. The error is about the shape of `List`, not about the variable.' },
        { label: 'Write `Box<List>` in the type and `Box::new(Nil)` in the call', patch: [['Cons(i32, List)', 'Cons(i32, Box<List>)'], ['Cons(1, Nil)', 'Cons(1, Box::new(Nil))']], expect: { stdout: 'first 1\n' }, correct: true,
          why: 'The `Box` is one pointer, so `Cons` is a number and a pointer, and [[its size is known]]. The call must wrap the rest in `Box::new` to match.' },
        { label: 'Write `Option<List>` and `None`', patch: [['Cons(i32, List)', 'Cons(i32, Option<List>)'], ['Cons(1, Nil)', 'Cons(1, None)']],
          why: '`Option<List>` still keeps a `List` inside the `Cons`. `Option` adds no pointer, so the size still never ends.' },
        { label: 'Write `&List` in the type and `&Nil` in the call', patch: [['Cons(i32, List)', 'Cons(i32, &List)'], ['Cons(1, Nil)', 'Cons(1, &Nil)']],
          why: 'A reference has a known size, but the compiler now asks how long it lives (E0106). A reference also does not own the rest of the list, so it is not what a list wants.' },
      ],
    },
    sum: {
      ask: 'In your own words: why does a type that holds itself not compile, and how does a Box fix it?',
      ref: 'A type that holds itself directly would need endless room: the compiler adds the size of the inner value to the size of the outer one and never stops (E0072). A Box is one pointer whose size is known, and the value it points to sits on the heap. [[Putting the recursive part in a Box]], as in Cons(i32, Box<List>), gives the type a known size, so it compiles.',
      points: ['a type that holds itself directly has no size (E0072)', 'a Box is a pointer of known size and the data sits on the heap', 'put the recursive part in a Box'],
    },
  },

  // ------------------------------------------------------------------ p2  Deref: treat a smart pointer like a reference (15.2)
  {
    id: 'p2', brown: '15.2', title: 'Deref: using * on your own type',
    focus: 'The * operator follows a reference. A type that implements Deref gets the same * for free: Rust runs *(y.deref()).',
    hook: {
      id: 'h1', expect: { stdout: 'true\ntrue\n' },
      code: r`fn main() {
    let x = 5;
    let y = &x;
    println!("{}", x == *y);

    let b = Box::new(5);
    println!("{}", 5 == *b);
}
`,
      ask: '*y follows the reference y to the number 5. A Box holds a 5 too, and *b works the same way. What does the type Box need so that * works on it? Could you give a type of your own the same power?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'true\n' },
        code: r`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}

fn main() {
    let x = 5;
    let y = MyBox::new(x);

    println!("{}", 5 == *y);
}
`,
        read: [
          '`Deref` is a trait with one method, `deref`. It gives back a plain reference to the inner value. `type Target = T` says what type `*` gives.',
          'When you write `*y`, Rust runs `*(y.deref())`: it calls `deref` to get a `&T`, then follows that reference.',
          'Without the `Deref` impl, `*y` does not work on `MyBox`. A `Box` already has this impl, so `*b` works.',
        ],
        words: [['Deref', 'A trait that says what the `*` operator gives for a type. Implement it and your type works with `*` like a reference.']] },
      { id: 'w2', text: true,
        code: `let y = MyBox::new(5)      y owns a MyBox that holds 5
5 == *y                    Rust sees * on y
*(y.deref())               it runs deref first
y.deref()                  returns &5, a plain reference to the inner 5
*(&5)                      follows the reference and gives 5
5 == 5                     true
`,
        read: [
          'Each line is one step Rust takes for `5 == *y`. The `*` you typed becomes a call to `deref` and then a plain `*` on a reference.',
          'This is why `deref` [[b:returns a reference, not the value]]: the value stays inside `MyBox`, and `*` follows the reference to it.',
          'You never call `deref` yourself here. Rust inserts the call.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: 'hello 5\n' },
        code: r`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}

fn main() {
    let b = MyBox(String::from("hello"));

    println!("{} {}", *b, (*b).len());
}
`,
        ask: 'What does this program print?',
        options: ['hello 5', 'hello 0', 'It does not compile: * cannot give a String', '5 hello'], answer: 0,
        say: '`*b` runs `deref`, which returns `&String`, and `*` follows it to the `String` "hello". So `*b` is the text and `(*b).len()` is 5.',
        twin: {
          id: 'q1t', expect: { stdout: '8\n' },
          code: r`use std::ops::Deref;

struct Holder<T>(T);

impl<T> Deref for Holder<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}

fn main() {
    let h = Holder(7);

    println!("{}", *h + 1);
}
`,
          ask: 'What does this program print?',
          options: ['7', '8', 'It does not compile: Holder cannot be added to', 'It prints the address of 7'], answer: 1,
          say: '`*h` gives the `7` inside. Then `7 + 1` is 8. `Holder` works with `*` because it implements `Deref`.' } },
      { id: 'q2', expect: 'E0308',
        code: r`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        self.0
    }
}

fn main() {
    let y = MyBox(5);

    println!("{}", *y);
}
`,
        ask: 'What happens when this program is built?',
        options: ['It prints 5', 'It does not compile: deref must return a reference, and self.0 is a value', 'It does not compile: Deref needs a second method', 'It prints 0'], answer: 1,
        say: 'The signature says `deref` returns `&T`, but `self.0` is a `T`. Write `&self.0`. `deref` hands out a reference; the value stays inside the `MyBox`.' },
    ],
    rules: [
      '`*` follows a reference to the value. A smart pointer such as `Box` works with `*` too.',
      '`Deref` has `type Target` and one method: `fn deref(&self) -> &Self::Target`.',
      '`*y` runs `*(y.deref())`: call `deref`, [[then follow the reference]].',
      '[[Return a reference]]: `&self.0`, not `self.0` (E0308).',
      'A type without `Deref` cannot use `*` (E0614).',
    ],
    codes: [
      '`E0614` = `*` was used on a type that cannot be followed. Give the type a `Deref` impl.',
      '`E0308` = the types do not match. Here `deref` must return a reference, not the value.',
    ],
    bug: {
      id: 'b1', title: 'The * that nothing can follow', expect: 'E0614',
      brief: 'The program should print true, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}

fn main() {
    let x = 5;
    let y = MyBox::new(x);

    println!("{}", 5 == *y);
}
`,
      options: [
        { label: 'Write `5 == y`', patch: [['5 == *y', '5 == y']],
          why: 'Without the `*` the program compares a number with a `MyBox`. They are different types, so the compiler says it cannot compare them (E0277).' },
        { label: 'Write `5 == **y`', patch: [['5 == *y', '5 == **y']],
          why: 'A second `*` asks to follow `MyBox` again, and it still cannot be followed. More stars do not give the type a `Deref` impl.' },
        { label: 'Add `use std::ops::Deref;` and `impl<T> Deref for MyBox<T>` with `type Target = T;` and `fn deref(&self) -> &T { &self.0 }`', patch: [['struct MyBox<T>(T);\n', 'use std::ops::Deref;\n\nstruct MyBox<T>(T);\n\nimpl<T> Deref for MyBox<T> {\n    type Target = T;\n\n    fn deref(&self) -> &T {\n        &self.0\n    }\n}\n']], expect: { stdout: 'true\n' }, correct: true,
          why: 'With a `Deref` impl, `*y` runs `*(y.deref())` and gives the number 5. This is what `Box` already has.' },
        { label: 'Write `5 == *y.0`', patch: [['5 == *y', '5 == *y.0']],
          why: '`y.0` is already the number 5, and a plain number cannot be followed with `*`.' },
      ],
    },
    sum: {
      ask: 'In your own words: what does *y really do for a type that implements Deref, and what must the deref method return?',
      ref: 'For a type that implements Deref, *y is written by Rust as *(y.deref()): it calls deref, which returns a plain reference to the inner value (&Target), and then follows that reference. [[deref must return a reference]], not the value itself. Without a Deref impl, * on the type is an error (E0614).',
      points: ['*y runs *(y.deref())', 'deref returns a reference to the inner value', 'without a Deref impl, * gives E0614'],
    },
  },

  // ------------------------------------------------------------------ p3  Deref coercion (15.2)
  {
    id: 'p3', brown: '15.2', title: 'Deref coercion: why &String fits &str',
    focus: 'When a function wants one reference type and gets another, Rust calls deref for you, as many times as it takes, until the types match.',
    hook: {
      id: 'h1', expect: { stdout: 'Hello, Rust!\nHello, world!\n' },
      code: r`fn hello(name: &str) {
    println!("Hello, {}!", name);
}

fn main() {
    let owned = String::from("Rust");

    hello(&owned);
    hello("world");
}
`,
      ask: 'hello wants a &str. The first call gives it &owned, which is a &String. A &String and a &str are two different types, yet the program works. What do you think Rust does with &owned?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'Hello, Rust!\n' },
        code: r`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}

fn hello(name: &str) {
    println!("Hello, {}!", name);
}

fn main() {
    let m = MyBox::new(String::from("Rust"));

    hello(&m);
}
`,
        read: [
          '`&m` is a `&MyBox<String>`, but `hello` wants a `&str`. The types differ, so Rust looks for a way to turn one into the other.',
          'Because `MyBox` implements `Deref`, Rust calls `deref` on `&m` and gets a `&String`. `String` also has a `Deref` impl whose `Target` is `str`, so Rust calls `deref` again and gets a `&str`.',
          'This is deref coercion. It happens by itself when you pass a reference to a function. You write `hello(&m)`; Rust adds the `deref` calls.',
        ],
        words: [['deref coercion', 'Rust turns a reference to one type into a reference to another type by calling `deref` for you, as many times as needed, [[b:until the types match the function]].']] },
      { id: 'w2', text: true,
        code: `let m = MyBox::new(String::from("Rust"))   m owns a MyBox that holds a String
hello(&m)                                  &m is a &MyBox<String>, hello wants a &str
&MyBox<String> to &String                  Rust calls deref: Target of MyBox<String> is String
&String to &str                            Rust calls deref again: Target of String is str
hello(&str)                                the types match, hello runs
`,
        read: [
          'Each line is one step. The steps repeat until the type fits, and the program only ever names `&m`.',
          'Without coercion you would have to write the steps yourself: `hello(&(*m)[..])`. Coercion saves you that line noise.',
          'All of this is worked out when the program is built, so it costs nothing when the program runs.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '4\n' },
        code: r`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}

fn length(text: &str) -> usize {
    text.len()
}

fn main() {
    let b = MyBox(String::from("ruby"));

    println!("{}", length(&b));
}
`,
        ask: 'What happens when this program is built and run?',
        options: ['It prints 4', 'It does not compile: length wants a &str and &b is a &MyBox<String>', 'It prints 0', 'It does not compile: MyBox needs its own len method'], answer: 0,
        say: '`&b` is a `&MyBox<String>`. Rust calls `deref` to get a `&String`, then `deref` again to get a `&str`. Then `length` runs on "ruby", which has 4 letters.',
        twin: {
          id: 'q1t', expect: { stdout: 'true\n' },
          code: r`use std::ops::Deref;

struct Name(String);

impl Deref for Name {
    type Target = String;

    fn deref(&self) -> &String {
        &self.0
    }
}

fn no_text(text: &str) -> bool {
    text.len() == 0
}

fn main() {
    let n = Name(String::new());

    println!("{}", no_text(&n));
}
`,
          ask: 'What happens when this program is built and run?',
          options: ['It prints true', 'It prints false', 'It does not compile: Name is not a &str', 'It does not compile: Name has no type parameter'], answer: 0,
          say: '`&n` is a `&Name`. Rust calls `deref` to get a `&String`, then `deref` again to get a `&str`. The text is empty, so its length is 0 and the answer is `true`.' } },
      { id: 'q2', expect: { stdout: '[abc]\n[x]\n' },
        code: r`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}

fn show(text: &str) {
    println!("[{}]", text);
}

fn main() {
    let b = MyBox(String::from("abc"));

    show(&b);
    show("x");
}
`,
        ask: 'What does this program print?',
        options: ['[abc] then [x]', '[MyBox] then [x]', 'It does not compile: show wants a &str and b is a MyBox', '[abc] then [abc]'], answer: 0,
        say: '`show(&b)` is coerced to a `&str` that holds "abc". `show("x")` already has a `&str`, so nothing changes. The output is `[abc]` then `[x]`.' },
    ],
    rules: [
      'Deref coercion turns `&MyBox<String>` into `&String`, then into `&str`, by calling `deref` [[as often as needed]].',
      'It happens when you pass a reference to a function whose parameter is a different reference type.',
      'It [[only works on references]]: pass `&b`, not `b` (E0308).',
      'The type needs a `Deref` impl. Without it, Rust cannot turn `&MyBox<String>` into `&str` (E0308).',
      'Rust works this out when the program is built, so it costs nothing at run time.',
    ],
    codes: [
      '`E0308` = the types do not match. Here a `&MyBox<String>` was given where a `&str` was wanted, and `MyBox` has no `Deref` impl to bridge them.',
    ],
    bug: {
      id: 'b1', title: 'The box that hello cannot read', expect: 'E0308',
      brief: 'The program should print Hello, Rust!, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}

fn hello(name: &str) {
    println!("Hello, {}!", name);
}

fn main() {
    let m = MyBox::new(String::from("Rust"));

    hello(&m);
}
`,
      options: [
        { label: 'Write `hello(m)`', patch: [['hello(&m)', 'hello(m)']],
          why: 'Now the call gives a `MyBox<String>` itself, not a reference. The parameter still wants a `&str`, so the types still do not match.' },
        { label: 'Write `hello(*m)`', patch: [['hello(&m)', 'hello(*m)']],
          why: '`*` needs a type that can be followed. `MyBox` has no `Deref` impl, so `*m` is an error (E0614), as you saw in the last part.' },
        { label: 'Change the parameter to `name: &MyBox<String>`', patch: [['fn hello(name: &str)', 'fn hello(name: &MyBox<String>)']],
          why: 'Now the types match, but `println!` cannot show a `MyBox`: it has no way to turn into text (E0277). It also makes `hello` work for boxes only, not for plain text.' },
        { label: 'Add `use std::ops::Deref;` and `impl<T> Deref for MyBox<T>` with `type Target = T;` and `fn deref(&self) -> &T { &self.0 }`', patch: [['struct MyBox<T>(T);\n', 'use std::ops::Deref;\n\nstruct MyBox<T>(T);\n\nimpl<T> Deref for MyBox<T> {\n    type Target = T;\n\n    fn deref(&self) -> &T {\n        &self.0\n    }\n}\n']], expect: { stdout: 'Hello, Rust!\n' }, correct: true,
          why: 'With a `Deref` impl, Rust turns `&MyBox<String>` into `&String`, and then into `&str`. The call `hello(&m)` is unchanged.' },
      ],
    },
    sum: {
      ask: 'In your own words: what is deref coercion, when does Rust apply it, and what must your type have for it to work?',
      ref: 'Deref coercion is Rust calling deref for you to turn a reference to one type into a reference to another type, as many times as needed, until it matches what a function wants, for example &MyBox<String> to &String to &str. It applies when you pass a reference to a function whose parameter has a different reference type. [[The type must implement Deref]]; without it the types do not match (E0308).',
      points: ['Rust calls deref for you, as many times as needed', 'it applies to references passed to a function', 'the type needs a Deref impl'],
    },
  },

  // ------------------------------------------------------------------ p4  Drop: code that runs at the end of a scope (15.3)
  {
    id: 'p4', brown: '15.3', title: 'Drop: clean up when a value leaves',
    focus: 'Rust runs the drop method of a value when it leaves its scope, in reverse order of creation. To clean up early, call drop(x), never x.drop().',
    hook: {
      id: 'h1', expect: { stdout: 'start\nmade inner\nend of block\n' },
      code: r`fn main() {
    println!("start");

    {
        let inner = String::from("inner");
        println!("made {}", inner);
    }

    println!("end of block");
}
`,
      ask: 'Rust frees `inner` at the closing brace of the block. You never wrote code for that. Imagine you could add code that runs at that exact moment, for example one that prints "bye inner". Between which two lines would the message appear?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'made\nbye a\n' },
        code: r`struct Guard {
    name: String,
}

impl Drop for Guard {
    fn drop(&mut self) {
        println!("bye {}", self.name);
    }
}

fn main() {
    let g = Guard { name: String::from("a") };

    println!("made");
}
`,
        read: [
          '`Drop` is a trait with one method, `drop(&mut self)`. Rust calls it for you when the value leaves its scope. You never write `g.drop()`.',
          'Here `g` leaves its scope at the closing brace of `main`. So "made" prints first, and "bye a" prints after the last line of `main`.',
          'The body of `drop` is your own code. It can print, write to a log, or close a file. Rust frees the memory after `drop` has run.',
        ],
        words: [['Drop', 'A trait whose method `drop` Rust runs by itself when a value leaves its scope, just before the memory is freed.']] },
      { id: 'w2', text: true,
        code: `let g = Guard { name: String::from("a") }   g is created and owns the name "a"
println!("made")                            prints made
} the end of main                           g leaves its scope
g.drop() runs                               Rust calls it, so "bye a" prints
the memory of g is freed                    after drop has finished
`,
        read: [
          'The `drop` call is not in your code. It is added at the closing brace, at the point where `g` leaves its scope.',
          'It runs once per value, always after the value is last used and before its memory goes.',
          'A move does not run it: if `g` is moved into a function, the function now owns it and `drop` runs when that function ends.',
        ],
        words: [] },
      { id: 'w3', expect: { stdout: 'made\nbye a\nafter\n' },
        code: r`struct Guard {
    name: String,
}

impl Drop for Guard {
    fn drop(&mut self) {
        println!("bye {}", self.name);
    }
}

fn main() {
    let g = Guard { name: String::from("a") };

    println!("made");
    drop(g);
    println!("after");
}
`,
        read: [
          '`drop(g)` is a plain function that comes with Rust. It takes `g` by value, so `g` is moved into it and leaves its scope right there.',
          'That is how you clean up early: "bye a" now prints before "after", not at the end of `main`.',
          'After `drop(g)` the name `g` is gone. Using `g` again is a move error, as in chapter 4.',
        ],
        words: [['drop(x)', 'A plain function that takes a value and [[b:ends its life at once]]. It runs the value\'s `drop` method now, not at the end of the scope.']] },
      { id: 'w4', text: true,
        code: `#[derive(Clone, Copy)]
struct Tag;
impl Drop for Tag { fn drop(&mut self) {} }   // error[E0184]: Copy and Drop cannot be on one type

struct Pair { first: Loud, second: Loud }
let p = Pair { second: Loud("2"), first: Loud("1") };
// Loud prints its name when dropped. End of the block prints: drop 1, then drop 2

rule: fields drop in the order they are DECLARED, not the order you wrote them
`,
        read: [
          "A type with `Drop` cannot also be `Copy`. A copy would run the cleanup twice for one value, so the compiler stops you with E0184.",
          "The fields of a struct are cleaned up in the order they are written in the struct definition. Here `first` is declared first, so it drops first, even though the value was built second.",
          "This is the opposite of variables in a block: variables drop last to first, fields drop first to last. For fields only the struct definition counts, not the order in your `let`.",
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: 'end\nbye b\nbye a\n' },
        code: r`struct Guard {
    name: String,
}

impl Drop for Guard {
    fn drop(&mut self) {
        println!("bye {}", self.name);
    }
}

fn main() {
    let a = Guard { name: String::from("a") };
    let b = Guard { name: String::from("b") };

    println!("end");
}
`,
        ask: 'a is created first and b second. What does this program print?',
        options: ['end, bye b, bye a', 'end, bye a, bye b', 'bye a, bye b, end', 'end, bye ab'], answer: 0,
        say: 'Values leave their scope in the reverse order of creation. `b` was made last, so it is dropped first. The last value in is the first one out.',
        twin: {
          id: 'q1t', expect: { stdout: 'in\nbye y\nbye x\nafter\n' },
          code: r`struct Guard {
    name: String,
}

impl Drop for Guard {
    fn drop(&mut self) {
        println!("bye {}", self.name);
    }
}

fn main() {
    {
        let x = Guard { name: String::from("x") };
        let y = Guard { name: String::from("y") };

        println!("in");
    }

    println!("after");
}
`,
          ask: 'The two guards live in an inner block. What does this program print?',
          options: ['in, bye y, bye x, after', 'in, after, bye y, bye x', 'in, bye x, bye y, after', 'in, after, bye x, bye y'], answer: 0,
          say: 'The block ends before `after` prints, so both guards leave their scope there. Inside the block the order is reverse: `y` first, then `x`.' } },
      { id: 'q2', expect: { stdout: 'took a\nbye a\nback\n' },
        code: r`struct Guard {
    name: String,
}

impl Drop for Guard {
    fn drop(&mut self) {
        println!("bye {}", self.name);
    }
}

fn take(g: Guard) {
    println!("took {}", g.name);
}

fn main() {
    let g = Guard { name: String::from("a") };

    take(g);
    println!("back");
}
`,
        ask: 'g is moved into take. What does this program print?',
        options: ['took a, bye a, back', 'took a, back, bye a', 'back, took a, bye a', 'bye a, took a, back'], answer: 0,
        say: 'The move gives `g` to `take`, so `take` owns it and it leaves its scope at the end of `take`. "bye a" prints before `main` goes on with "back".' },
    ],
    rules: [
      '`Drop` has one method: `fn drop(&mut self)`. Rust runs it when a value leaves its scope.',
      'Variables are dropped in [[reverse order]] of creation: the last one made goes first. The fields of one struct go in the order they are declared.',
      'A move does not run `drop`. It runs once, when the final owner leaves its scope.',
      'To clean up early, write `drop(x)`. [[Never write]] `x.drop()` (E0040).',
    ],
    codes: [
      '`E0040` = you called the `drop` method yourself. Rust would run it again at the end of the scope and clean up twice. Use `drop(x)` instead.',
    ],
    bug: {
      id: 'b1', title: 'The goodbye that Rust refuses to call', expect: 'E0040',
      brief: 'The program should print bye a before after, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`struct Guard {
    name: String,
}

impl Drop for Guard {
    fn drop(&mut self) {
        println!("bye {}", self.name);
    }
}

fn main() {
    let g = Guard { name: String::from("a") };

    println!("made");
    g.drop();
    println!("after");
}
`,
      options: [
        { label: 'Delete the line `g.drop();`', patch: [['    g.drop();\n', '']],
          why: 'This builds, but the cleanup now runs at the end of `main`, after "after". The goal was to clean up before "after".' },
        { label: 'Write `drop(g);`', patch: [['g.drop();', 'drop(g);']], expect: { stdout: 'made\nbye a\nafter\n' }, correct: true,
          why: '`drop(g)` moves `g` into a plain function, so `g` leaves its scope at once and Rust runs its `drop` method one time. "bye a" prints before "after".' },
        { label: 'Write `Guard::drop(&mut g);` and make `g` mutable', patch: [['let g =', 'let mut g ='], ['g.drop();', 'Guard::drop(&mut g);']],
          why: 'This is the same call with a longer name. Rust refuses every explicit call of `drop` (E0040), because `g` would be cleaned up a second time at the end of the scope.' },
        { label: 'Write `g.close();`', patch: [['g.drop();', 'g.close();']],
          why: '`Guard` has no method named `close`. You can only call methods that exist, and Rust does not call `drop` under another name.' },
      ],
    },
    sum: {
      ask: 'In your own words: when does Rust run the drop method, in what order for several values, and how do you clean up early?',
      ref: 'Rust runs the drop method of a value when the value leaves its scope, just before the memory is freed. Several values are dropped in the reverse order of creation. A move does not drop; it runs once when the final owner leaves. To clean up early you [[call the plain function drop(x)]], which takes the value and ends it at once. Calling x.drop() yourself is an error (E0040).',
      points: ['drop runs when a value leaves its scope', 'reverse order of creation', 'drop(x) cleans up early; x.drop() is E0040'],
    },
  },

  // ------------------------------------------------------------------ p5  Rc: many owners of one value (15.4)
  {
    id: 'p5', brown: '15.4', title: 'Rc: one value, many owners',
    focus: 'Rc keeps a count of owners. Rc::clone adds an owner and copies nothing. The value is freed when the count reaches 0. Through an Rc you can only read.',
    hook: {
      id: 'h1', expect: { stdout: '18\n' },
      code: r`enum List {
    Cons(i32, Box<List>),
    Nil,
}

use List::{Cons, Nil};

fn sum(list: &List) -> i32 {
    match list {
        Cons(n, rest) => n + sum(rest),
        Nil => 0,
    }
}

fn main() {
    let a = Cons(5, Box::new(Cons(10, Box::new(Nil))));
    let b = Cons(3, Box::new(a));

    println!("{}", sum(&b));
}
`,
      ask: 'The list b owns a, because `Box::new(a)` moved it in. Now you also want a list c = Cons(4, ...) that ends in the same a. Who would own the cells of a then? Who frees them, and when?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'count after creating a = 1\ncount after creating b = 2\ncount after creating c = 3\ncount after c goes out of scope = 2\n' },
        code: r`use std::rc::Rc;

enum List {
    Cons(i32, Rc<List>),
    Nil,
}

use List::{Cons, Nil};

fn main() {
    let a = Rc::new(Cons(5, Rc::new(Cons(10, Rc::new(Nil)))));
    println!("count after creating a = {}", Rc::strong_count(&a));

    let b = Cons(3, Rc::clone(&a));
    println!("count after creating b = {}", Rc::strong_count(&a));

    {
        let c = Cons(4, Rc::clone(&a));
        println!("count after creating c = {}", Rc::strong_count(&a));
    }

    println!("count after c goes out of scope = {}", Rc::strong_count(&a));
}
`,
        read: [
          '`Rc<T>` (short for reference counted) holds a value and a count of its owners. `Rc::new` makes the first owner. `use std::rc::Rc;` brings the name in.',
          '`Rc::clone(&a)` adds one owner. It does not copy the list: `b` and `c` both point to the one list that `a` points to. `Rc::strong_count(&a)` reads the count.',
          'When an owner leaves its scope, the count goes down by one. The list is freed only when the count reaches 0.',
        ],
        words: [['Rc', 'A pointer with a count of owners. Many variables can own the same value; the value is freed when the last owner leaves.'], ['Rc::clone', 'Adds one owner to an `Rc` and raises the count. It [[b:does not copy the data inside]].']] },
      { id: 'w2', text: true,
        code: `let a = Rc::new(the list 5, 10)           a is the only owner                      count 1
let b = Cons(3, Rc::clone(&a))            the list b also owns the tail            count 2
{ let c = Cons(4, Rc::clone(&a))          the list c owns the tail too             count 3
} the block ends                          c leaves its scope: one owner less       count 2
the end of main                           b, then a leave: the count reaches 0, the tail is freed
`,
        read: [
          'Read the right column from top to bottom: 1, 2, 3, 2. A clone adds one, a scope end takes one away.',
          'Nobody copies the tail. There is one tail with a growing and shrinking number of owners.',
          'With `Box` only one owner is allowed, so `c` would have had to take `a` away from `b`. `Rc` is the answer to that.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '2\n1\n' },
        code: r`use std::rc::Rc;

fn main() {
    let a = Rc::new(String::from("shared"));

    {
        let b = Rc::clone(&a);
        println!("{}", Rc::strong_count(&a));
    }

    println!("{}", Rc::strong_count(&a));
}
`,
        ask: 'What does this program print?',
        options: ['2, then 1', '2, then 2', '1, then 1', '1, then 2'], answer: 0,
        say: 'Inside the block there are two owners: `a` and `b`. When the block ends, `b` leaves its scope and the count goes back to 1.',
        twin: {
          id: 'q1t', expect: { stdout: '2\n' },
          code: r`use std::rc::Rc;

fn main() {
    let a = Rc::new(5);
    let b = Rc::clone(&a);
    let c = Rc::clone(&a);

    drop(b);

    println!("{}", Rc::strong_count(&a));
}
`,
          ask: 'There are three owners, then one of them is dropped. What does this program print?',
          options: ['2', '3', '1', 'It does not compile: b was moved'], answer: 0,
          say: '`a`, `b` and `c` make a count of 3. `drop(b)` ends one owner, so the count is 2. The clone `c` still lives until the end of `main`.' } },
      { id: 'q2', expect: 'E0596',
        code: r`use std::rc::Rc;

fn main() {
    let a = Rc::new(vec![1, 2, 3]);

    a.push(4);

    println!("{:?}", a);
}
`,
        ask: 'What happens when this program is built?',
        options: ['It prints [1, 2, 3, 4]', 'It does not compile: you cannot change the data inside an Rc', 'It prints [1, 2, 3]', 'It does not compile: Rc::new needs a Box'], answer: 1,
        say: 'An `Rc` has many owners. If any of them could change the value, another owner could be reading it at the same time. So an `Rc` gives out only read access (E0596).' },
    ],
    rules: [
      '`Rc<T>` lets several variables own one value. The value is [[freed when the last owner leaves]].',
      '`Rc::clone(&a)` adds an owner and raises the count. It [[copies no data]].',
      '`Rc::strong_count(&a)` reads the number of owners.',
      'Through an `Rc` you can only read. Trying to change the value is E0596.',
      'A `Box` has one owner. Moving it into a second list is E0382.',
    ],
    codes: [
      '`E0382` = you used a value after it was moved. `Box::new(a)` moved `a`, so `a` cannot be used again.',
      '`E0596` = you asked for a `&mut` where only a shared reference exists. An `Rc` gives only shared references.',
    ],
    bug: {
      id: 'b1', title: 'Two lists, one tail', expect: 'E0382',
      brief: 'The program should print 37, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`enum List {
    Cons(i32, Box<List>),
    Nil,
}

use List::{Cons, Nil};

fn sum(list: &List) -> i32 {
    match list {
        Cons(n, rest) => n + sum(rest),
        Nil => 0,
    }
}

fn main() {
    let a = Cons(5, Box::new(Cons(10, Box::new(Nil))));
    let b = Cons(3, Box::new(a));
    let c = Cons(4, Box::new(a));

    println!("{}", sum(&b) + sum(&c));
}
`,
      options: [
        { label: 'Write `let mut a`', patch: [['let a =', 'let mut a =']],
          why: '`mut` lets a variable change. It does not let one value have two owners. `a` is still moved into `b`.' },
        { label: 'Write `Box::new(a.clone())` in the line of c', patch: [['let c = Cons(4, Box::new(a));', 'let c = Cons(4, Box::new(a.clone()));']],
          why: '`List` has no `clone` method. The compiler cannot copy it, and copying would give two separate lists anyway, not one shared tail.' },
        { label: 'Write `Box::new(&a)` in the line of c', patch: [['let c = Cons(4, Box::new(a));', 'let c = Cons(4, Box::new(&a));']],
          why: '`Cons` holds a `Box<List>`, and `&a` is a reference to a `List`. The types do not match.' },
        { label: 'Hold the tail in an `Rc`, and give `b` and `c` an `Rc::clone(&a)`', patch: [['Cons(i32, Box<List>)', 'Cons(i32, Rc<List>)'], ['use List::{Cons, Nil};', 'use List::{Cons, Nil};\nuse std::rc::Rc;'], ['let a = Cons(5, Box::new(Cons(10, Box::new(Nil))));', 'let a = Rc::new(Cons(5, Rc::new(Cons(10, Rc::new(Nil)))));'], ['let b = Cons(3, Box::new(a));', 'let b = Cons(3, Rc::clone(&a));'], ['let c = Cons(4, Box::new(a));', 'let c = Cons(4, Rc::clone(&a));']], expect: { stdout: '37\n' }, correct: true,
          why: 'Now the tail is one value with several owners. `b` and `c` each add an owner with `Rc::clone(&a)`, and `a` is not moved. The sums are 18 and 19, so the total is 37.' },
      ],
    },
    sum: {
      ask: 'In your own words: what does Rc do that Box cannot, what does Rc::clone really do, and what can you not do through an Rc?',
      ref: 'Rc lets several variables own the same value. A Box allows only one owner, so a second owner is a move error (E0382). Rc keeps a count of owners: Rc::clone adds one owner and raises the count without copying the data, and the value is freed when the count reaches 0. Through an Rc you can [[only read]]; you cannot change the value (E0596).',
      points: ['Rc gives many owners of one value; Box gives one', 'Rc::clone adds an owner and copies no data; the value is freed at count 0', 'an Rc gives read access only'],
    },
  },

  // ------------------------------------------------------------------ p6  RefCell: the borrow rules at run time (15.5)
  {
    id: 'p6', brown: '15.5', title: 'RefCell: change data through &self',
    focus: 'RefCell lets you change a value behind a shared reference. It checks the borrow rules while the program runs: breaking them is a panic, not a compile error.',
    hook: {
      id: 'h1', expect: 'E0596',
      code: r`struct Log {
    lines: Vec<String>,
}

impl Log {
    fn add(&self, text: &str) {
        self.lines.push(String::from(text));
    }
}

fn main() {
    let log = Log { lines: Vec::new() };

    log.add("first");
    log.add("second");

    println!("{}", log.lines.len());
}
`,
      ask: 'The method add takes &self, so the compiler thinks it only reads. But add must push a line. You know this error from chapter 4. What is the usual fix? And what if many parts of a program must share the log and cannot all hold a &mut?',
    },
    worked: [
      { id: 'w1', expect: { stdout: '5\n6\n' },
        code: r`use std::cell::RefCell;

fn main() {
    let c = RefCell::new(5);

    println!("{}", c.borrow());

    *c.borrow_mut() += 1;

    println!("{}", c.borrow());
}
`,
        read: [
          '`RefCell<T>` holds a value. `c.borrow()` gives read access and `c.borrow_mut()` gives write access. `use std::cell::RefCell;` brings the name in.',
          'Look at `let c`: there is no `mut`, and the value still changes. The change goes through `borrow_mut`, not through the name `c`.',
          'The borrow rules still hold: many readers, or one writer. But `RefCell` checks them while the program runs, instead of when it is built.',
        ],
        words: [['RefCell', 'A box for one value that gives out read access with `borrow()` and write access with `borrow_mut()`, and checks the borrow rules while the program runs.'], ['interior mutability', '[[b:Changing a value that sits behind a shared reference]], through a type that checks the rules for you. `RefCell` is the main tool for it.']] },
      { id: 'w2', text: true,
        code: `let c = RefCell::new(5)                  no borrow alive
let r = c.borrow()                       one reader alive: allowed
let r2 = c.borrow()                      two readers alive: allowed
let w = c.borrow_mut()                   a writer is asked while readers live: panic
`,
        read: [
          'The rule is the same as for `&` and `&mut`: any number of readers, or exactly one writer, never both together.',
          'The difference is the moment of the check. The compiler cannot see it, so the check runs at the line `borrow_mut` and stops the program there.',
          'A borrow ends when the value that `borrow()` or `borrow_mut()` gave you leaves its scope or is dropped.',
        ],
        words: [] },
      { id: 'w3', expect: { stdout: '5\n' },
        code: r`use std::cell::RefCell;

struct Meter {
    total: RefCell<i32>,
}

impl Meter {
    fn plus(&self, n: i32) {
        *self.total.borrow_mut() += n;
    }

    fn read(&self) -> i32 {
        *self.total.borrow()
    }
}

fn main() {
    let meter = Meter { total: RefCell::new(0) };

    meter.plus(2);
    meter.plus(3);

    println!("{}", meter.read());
}
`,
        read: [
          'This is the answer to the hook: `plus` takes `&self`, and still changes the total, because the number sits inside a `RefCell`.',
          '`*self.total.borrow_mut() += n` takes the write access and adds `n` to the value it points to.',
          '`meter` is not `mut`, and you can call `plus` as often as you like. The `RefCell` decides who may write.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '[1, 2, 3]\n4\n' },
        code: r`use std::cell::RefCell;

fn main() {
    let c = RefCell::new(vec![1, 2]);

    c.borrow_mut().push(3);
    println!("{:?}", c.borrow());

    c.borrow_mut().push(4);
    println!("{}", c.borrow().len());
}
`,
        ask: 'What does this program print?',
        options: ['[1, 2, 3] then 4', '[1, 2] then 2', 'It panics: c is borrowed twice', '[1, 2, 3, 4] then 4'], answer: 0,
        say: 'Each `borrow_mut()` and `borrow()` here ends at the end of its own line, so no two borrows overlap and nothing panics. The vec grows by one number at a time.',
        twin: {
          id: 'q1t', expect: { stdout: 'ab\n4\n' },
          code: r`use std::cell::RefCell;

fn main() {
    let c = RefCell::new(String::from("a"));

    c.borrow_mut().push('b');
    println!("{}", c.borrow());

    c.borrow_mut().push_str("cd");
    println!("{}", c.borrow().len());
}
`,
          ask: 'What does this program print?',
          options: ['ab then 4', 'a then 1', 'It panics: c is borrowed twice', 'ab then 2'], answer: 0,
          say: 'Every borrow is over at the end of its line, so the next one is free. The text becomes "ab", then "abcd", which has 4 letters.' } },
      { id: 'q2', expect: { panic: 'already mutably borrowed' },
        code: r`use std::cell::RefCell;

fn main() {
    let c = RefCell::new(5);

    let w = c.borrow_mut();

    println!("{}", c.borrow());
}
`,
        ask: 'What happens when this program is built and run?',
        options: ['It panics: a writer is alive and a reader is asked', 'It prints 5', 'It does not compile: c is not mut', 'It prints 0'], answer: 0,
        say: '`w` holds the write access until `main` ends. Asking for `c.borrow()` while it lives breaks the rule, and `RefCell` stops the program at that line. It compiled, because the check is not done at build time.' },
    ],
    rules: [
      '`RefCell<T>` checks the borrow rules [[while the program runs]], not when it is built.',
      '`c.borrow()` reads and `c.borrow_mut()` writes. Both work through `&self`, and `c` does not need `mut`.',
      '[[Many readers, or one writer]], never both at once. Break it and the program panics.',
      'A borrow ends when the value you got leaves its scope or is dropped.',
      'Reach for `RefCell` only when you know the rules hold but the compiler cannot see it.',
    ],
    codes: [
      '`E0596` = you changed data behind a `&self`. `RefCell` is one way out: change it through `borrow_mut()`.',
      '`already borrowed: BorrowMutError` = a write was asked while another borrow was alive. `already mutably borrowed: BorrowError` = a read was asked while a writer was alive. Both are run-time panics.',
    ],
    bug: {
      id: 'b1', title: 'The second writer', expect: { panic: 'already borrowed' },
      brief: 'The program should push 2 and print 2. It builds, but when it runs it stops with a panic. Read the panic first, then pick the fix.',
      code: r`use std::cell::RefCell;

fn main() {
    let c = RefCell::new(vec![1]);

    let first = c.borrow_mut();
    let mut second = c.borrow_mut();
    second.push(2);

    println!("{}", first.len());
}
`,
      options: [
        { label: 'Write `let mut c`', patch: [['let c =', 'let mut c =']],
          why: '`mut` on the name changes nothing here. The problem is two writers alive at once, and `RefCell` checks that while the program runs.' },
        { label: 'Use one write line and then one read line: `c.borrow_mut().push(2);` and `c.borrow().len()`', patch: [['    let first = c.borrow_mut();\n    let mut second = c.borrow_mut();\n    second.push(2);\n\n    println!("{}", first.len());', '    c.borrow_mut().push(2);\n\n    println!("{}", c.borrow().len());']], expect: { stdout: '2\n' }, correct: true,
          why: 'Each borrow ends at the end of its line, so there are [[never two alive together]]. The push happens, then the length is read: 2.' },
        { label: 'Take `c.borrow()` for the second one and print its length', patch: [['    let mut second = c.borrow_mut();\n    second.push(2);\n', '    let second = c.borrow();\n'], ['first.len()', 'second.len()']],
          why: '`first` is a writer and it is still alive. Asking for a reader while a writer lives is also a panic. It does not push 2 either.' },
        { label: 'Add `drop(second);` after the push', patch: [['    second.push(2);\n', '    second.push(2);\n    drop(second);\n']],
          why: 'The panic happens earlier, on the line that asks for `second`, while `first` is alive. Dropping `second` afterwards comes too late.' },
      ],
    },
    sum: {
      ask: 'In your own words: what does RefCell let you do, when are its borrow rules checked, and what happens when you break them?',
      ref: 'RefCell lets you change a value through a shared reference or a name that is not mut, using borrow() to read and borrow_mut() to write. The rules are the same as for references: many readers or one writer. But they are checked while the program runs, not at build time, so breaking them (for example two borrow_mut at once) [[compiles and then panics]].',
      points: ['RefCell changes data through &self using borrow and borrow_mut', 'the rules are checked at run time, not build time', 'breaking the rules is a panic'],
    },
  },

  // ------------------------------------------------------------------ p7  A mock object with RefCell (15.5)
  {
    id: 'p7', brown: '15.5', title: 'A test double that records calls',
    focus: 'A mock object stands in for the real thing and records every call. The trait method takes &self, so the record sits in a RefCell.',
    hook: {
      id: 'h1', expect: { stdout: 'sent: over 90%\n' },
      code: r`trait Messenger {
    fn send(&self, msg: &str);
}

struct Printer;

impl Messenger for Printer {
    fn send(&self, msg: &str) {
        println!("sent: {}", msg);
    }
}

fn check<T: Messenger>(messenger: &T, percent: usize) {
    if percent >= 90 {
        messenger.send("over 90%");
    } else if percent >= 75 {
        messenger.send("over 75%");
    }
}

fn main() {
    check(&Printer, 95);
}
`,
      ask: 'You want a test that checks that check sends "over 90%" when the percent is 95. A test cannot read what println printed. What could you pass to check instead of a Printer, so that the test can see which messages were sent?',
    },
    worked: [
      { id: 'w1', expect: { stdout: '["over 75%", "over 90%"]\n' },
        code: r`use std::cell::RefCell;

trait Messenger {
    fn send(&self, msg: &str);
}

struct MockMessenger {
    sent: RefCell<Vec<String>>,
}

impl MockMessenger {
    fn new() -> MockMessenger {
        MockMessenger { sent: RefCell::new(Vec::new()) }
    }
}

impl Messenger for MockMessenger {
    fn send(&self, msg: &str) {
        self.sent.borrow_mut().push(String::from(msg));
    }
}

fn check<T: Messenger>(messenger: &T, percent: usize) {
    if percent >= 90 {
        messenger.send("over 90%");
    } else if percent >= 75 {
        messenger.send("over 75%");
    }
}

fn main() {
    let mock = MockMessenger::new();

    check(&mock, 80);
    check(&mock, 95);
    check(&mock, 10);

    println!("{:?}", mock.sent.borrow());
}
`,
        read: [
          'A mock object is a stand-in for the real thing. `MockMessenger` implements the same trait as `Printer`, so `check` accepts it. But instead of printing, `send` writes the message into a list.',
          'The trait says `send(&self, ..)`, so the impl must take `&self` too. A plain `Vec` field could not be pushed to. A `RefCell<Vec<String>>` can: `borrow_mut().push(..)` works through `&self`.',
          'After the calls, the test (here `main`) reads the record with `mock.sent.borrow()`. `check(&mock, 10)` sent nothing, so there are two messages.',
        ],
        words: [['mock object', 'A stand-in that has the same trait as the real thing but [[b:records the calls it gets]], so a test can read them afterwards.']] },
      { id: 'w2', text: true,
        code: `let mock = MockMessenger::new()          the record is an empty list inside a RefCell
check(&mock, 80)                         80 >= 75, so send("over 75%") runs
  send takes &self                       it pushes through borrow_mut: the record has 1 line
check(&mock, 95)                         95 >= 90, so send("over 90%") runs: 2 lines
check(&mock, 10)                         10 is below 75: send is not called: still 2 lines
mock.sent.borrow()                       the test reads the 2 lines
`,
        read: [
          'The mock never decides anything. `check` decides, and the mock only writes down what `check` asked for.',
          'Every `borrow_mut()` ends at the end of the line inside `send`, so the borrow rules from the last part never clash.',
          'The test compares the record with what it expects. That is how a mock lets you test code that would otherwise print or send.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '2\n' },
        code: r`use std::cell::RefCell;

trait Messenger {
    fn send(&self, msg: &str);
}

struct MockMessenger {
    sent: RefCell<Vec<String>>,
}

impl Messenger for MockMessenger {
    fn send(&self, msg: &str) {
        self.sent.borrow_mut().push(String::from(msg));
    }
}

fn check<T: Messenger>(messenger: &T, percent: usize) {
    if percent >= 90 {
        messenger.send("over 90%");
    } else if percent >= 75 {
        messenger.send("over 75%");
    }
}

fn main() {
    let mock = MockMessenger { sent: RefCell::new(Vec::new()) };

    check(&mock, 50);
    check(&mock, 76);
    check(&mock, 100);

    println!("{}", mock.sent.borrow().len());
}
`,
        ask: 'What does this program print?',
        options: ['2', '3', '1', '0'], answer: 0,
        say: '50 is below 75, so `send` is not called. 76 and 100 each cause one call. The record holds 2 messages.',
        twin: {
          id: 'q1t', expect: { stdout: '[4, 5, 6]\n' },
          code: r`use std::cell::RefCell;

trait Sink {
    fn put(&self, n: i32);
}

struct Spy {
    seen: RefCell<Vec<i32>>,
}

impl Sink for Spy {
    fn put(&self, n: i32) {
        self.seen.borrow_mut().push(n);
    }
}

fn store_all<T: Sink>(sink: &T, items: &[i32]) {
    for n in items {
        sink.put(*n);
    }
}

fn main() {
    let spy = Spy { seen: RefCell::new(Vec::new()) };

    store_all(&spy, &[4, 5, 6]);

    println!("{:?}", spy.seen.borrow());
}
`,
          ask: 'What does this program print?',
          options: ['[4, 5, 6]', '[6, 5, 4]', '[]', 'It does not compile: put takes &self and pushes'], answer: 0,
          say: 'The loop calls `put` once for each number, in order. `put` takes `&self` and still pushes, because `seen` is a `RefCell`. The spy ends up holding 4, 5 and 6.' } },
      { id: 'q2', expect: 'E0053',
        code: r`trait Messenger {
    fn send(&self, msg: &str);
}

struct Mock {
    sent: Vec<String>,
}

impl Messenger for Mock {
    fn send(&mut self, msg: &str) {
        self.sent.push(String::from(msg));
    }
}

fn main() {
    let mut m = Mock { sent: Vec::new() };

    m.send("hi");
}
`,
        ask: 'The impl asks for &mut self so it can push. What happens when this program is built?',
        options: ['It does not compile: the trait says &self and the impl says &mut self', 'It prints hi', 'It compiles, and send records hi', 'It does not compile: a Vec cannot be a field'], answer: 0,
        say: 'An impl must have the same shape as the trait. The trait promises `&self`, so the impl may not ask for `&mut self` (E0053). That is why the mock needs a `RefCell`.' },
    ],
    rules: [
      'A mock object has [[the same trait as the real thing]] and records the calls it gets.',
      'A trait method with `&self` [[cannot push]] into a plain `Vec` field (E0596).',
      'Keep the record in `RefCell<Vec<String>>` and write with `borrow_mut()`.',
      'The impl must match the trait: `&self` stays `&self` (E0053).',
      'The test reads the record after the calls with `mock.sent.borrow()`.',
    ],
    codes: [
      '`E0596` = you changed data behind a `&self`. In a mock, put the record in a `RefCell`.',
      '`E0053` = a method in an impl is not shaped like the method in the trait, for example `&mut self` where the trait says `&self`.',
    ],
    bug: {
      id: 'b1', title: 'The mock that cannot write', expect: 'E0596',
      brief: 'The program should print 1, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`trait Messenger {
    fn send(&self, msg: &str);
}

struct MockMessenger {
    sent: Vec<String>,
}

impl MockMessenger {
    fn new() -> MockMessenger {
        MockMessenger { sent: Vec::new() }
    }
}

impl Messenger for MockMessenger {
    fn send(&self, msg: &str) {
        self.sent.push(String::from(msg));
    }
}

fn check<T: Messenger>(messenger: &T, percent: usize) {
    if percent >= 90 {
        messenger.send("over 90%");
    }
}

fn main() {
    let mock = MockMessenger::new();

    check(&mock, 95);

    println!("{}", mock.sent.len());
}
`,
      options: [
        { label: 'Write `let mut mock`', patch: [['let mock =', 'let mut mock =']],
          why: '`mock` is not the problem. The push happens inside `send`, which has only `&self`. A `mut` name outside does not change what `send` is allowed to do.' },
        { label: 'Change `send` in the impl to take `&mut self`', patch: [['fn send(&self, msg: &str) {', 'fn send(&mut self, msg: &str) {']],
          why: 'The impl now differs from the trait, which still says `&self` (E0053). The trait is what `check` relies on, so the impl must keep its shape.' },
        { label: 'Keep the record in `RefCell<Vec<String>>` and write with `borrow_mut()`', patch: [['struct MockMessenger {', 'use std::cell::RefCell;\n\nstruct MockMessenger {'], ['    sent: Vec<String>,', '    sent: RefCell<Vec<String>>,'], ['MockMessenger { sent: Vec::new() }', 'MockMessenger { sent: RefCell::new(Vec::new()) }'], ['self.sent.push(', 'self.sent.borrow_mut().push('], ['mock.sent.len()', 'mock.sent.borrow().len()']], expect: { stdout: '1\n' }, correct: true,
          why: 'The `RefCell` lets `send` change the list through `&self`. The trait stays the same, and the program reads the record with `borrow()`.' },
        { label: 'Change the trait and the impl to `&mut self`', patch: [['fn send(&self, msg: &str);', 'fn send(&mut self, msg: &str);'], ['fn send(&self, msg: &str) {', 'fn send(&mut self, msg: &str) {']],
          why: 'Now `check` only has a `&T`, and `send` wants `&mut self`. The same error moves to `check`. And `mock` is not `mut` either.' },
      ],
    },
    sum: {
      ask: 'In your own words: what is a mock object for, why does it need a RefCell, and how does a test use it?',
      ref: 'A mock object is a stand-in for the real thing that implements the same trait and records the calls it gets, so a test can check them. The trait method takes &self, so a plain Vec field cannot be pushed to (E0596) and the impl cannot ask for &mut self (E0053). Keeping the record in a RefCell<Vec<String>> [[lets send push through &self]]. After the calls, the test reads the record with borrow() and compares it with what it expects.',
      points: ['a mock records the calls it gets so a test can read them', 'send takes &self, so the record needs a RefCell', 'the test reads the record with borrow() after the calls'],
    },
  },

  // ------------------------------------------------------------------ p8  Rc<RefCell<T>>: many owners who can all change it (15.5)
  {
    id: 'p8', brown: '15.5', title: 'Rc and RefCell together',
    focus: 'Put a RefCell inside an Rc. Many owners share one value, and every owner can change it. The run-time borrow rules still apply.',
    hook: {
      id: 'h1', expect: { stdout: '0 0\n' },
      code: r`use std::rc::Rc;

fn main() {
    let counter = Rc::new(0);
    let a = Rc::clone(&counter);
    let b = Rc::clone(&counter);

    println!("{} {}", a, b);
}
`,
      ask: 'a and b own the same number. An Rc gives only read access. Both a and b want to add to the number, and everybody should see the new total. You know a type that changes data through a shared reference. What would you put inside the Rc?',
    },
    worked: [
      { id: 'w1', expect: { stdout: '11\n' },
        code: r`use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let counter = Rc::new(RefCell::new(0));
    let a = Rc::clone(&counter);
    let b = Rc::clone(&counter);

    *a.borrow_mut() += 1;
    *b.borrow_mut() += 10;

    println!("{}", counter.borrow());
}
`,
        read: [
          '`Rc<RefCell<i32>>` reads from the inside out: a number, inside a `RefCell` that checks the borrow rules, inside an `Rc` that counts the owners.',
          '`a`, `b` and `counter` are three owners of the same cell. `a.borrow_mut()` reaches the `RefCell` through the `Rc`, and `+= 1` changes the number there.',
          'There is only one number. `b` adds 10 to the same value that `a` added 1 to, so `counter` reads 11.',
        ],
        words: [['Rc<RefCell<T>>', '[[b:Many owners of one value]] that every owner may change. `Rc` counts the owners, `RefCell` checks the borrow rules while the program runs.']] },
      { id: 'w2', text: true,
        code: `let counter = Rc::new(RefCell::new(0))   one cell holds 0, one owner
let a = Rc::clone(&counter)              the same cell, 2 owners
let b = Rc::clone(&counter)              the same cell, 3 owners
*a.borrow_mut() += 1                     a writes through the cell: the cell holds 1
*b.borrow_mut() += 10                    b writes through the same cell: it holds 11
counter.borrow()                         reads 11: every owner sees every change
`,
        read: [
          '`Rc::clone` never copies the cell. The count of owners grows, and the number stays in one place.',
          'Each `borrow_mut()` is over at the end of its line, so the writers take turns and nothing panics.',
          'Two owners can both change the value, but they must not hold borrows at the same moment. That is the part you must watch.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '[1, 2, 3] 3\n' },
        code: r`use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let shared = Rc::new(RefCell::new(vec![1]));
    let a = Rc::clone(&shared);
    let b = Rc::clone(&shared);

    a.borrow_mut().push(2);
    b.borrow_mut().push(3);

    println!("{:?} {}", shared.borrow(), Rc::strong_count(&shared));
}
`,
        ask: 'What does this program print?',
        options: ['[1, 2, 3] 3', '[1] 3', '[1, 2, 3] 1', '[1, 2] 2'], answer: 0,
        say: 'There is one vec. `a` pushes 2 and `b` pushes 3, both into it. `shared`, `a` and `b` are three owners, so the count is 3.',
        twin: {
          id: 'q1t', expect: { stdout: 'hi there 3\n' },
          code: r`use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let text = Rc::new(RefCell::new(String::new()));
    let x = Rc::clone(&text);
    let y = Rc::clone(&text);

    x.borrow_mut().push_str("hi ");
    y.borrow_mut().push_str("there");

    println!("{} {}", text.borrow(), Rc::strong_count(&text));
}
`,
          ask: 'What does this program print?',
          options: ['hi there 3', 'there 3', 'hi there 1', 'hi  there 2'], answer: 0,
          say: 'Both `x` and `y` write into the same string, one after the other. Three names own it.' } },
      { id: 'q2', expect: { panic: 'already borrowed' },
        code: r`use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let shared = Rc::new(RefCell::new(5));
    let a = Rc::clone(&shared);
    let b = Rc::clone(&shared);

    let reader = a.borrow();
    *b.borrow_mut() += 1;

    println!("{}", reader);
}
`,
        ask: 'What happens when this program is built and run?',
        options: ['It panics: a reader is alive and b asks to write', 'It prints 6', 'It prints 5', 'It does not compile: a and b are both owners'], answer: 0,
        say: 'The cell is shared, so there is one set of borrow rules for all owners. `reader` is alive until `main` ends, and a writer may not start while it lives. It compiles, and panics at run time.' },
    ],
    rules: [
      '`Rc<RefCell<T>>` is [[many owners of one value]] that all of them can change.',
      'Add an owner with `Rc::clone(&x)`. Write with `x.borrow_mut()` and read with `x.borrow()`.',
      'Every owner sees every change: there is only one value.',
      'The run-time rules apply to all owners together: a live `borrow()` and a `borrow_mut()` panic.',
      'An `Rc` alone [[cannot change its value]] (E0594). A `RefCell` alone has one owner.',
    ],
    codes: [
      '`E0594` = you assigned to data that sits behind a shared reference or an `Rc`. Put a `RefCell` inside and write through `borrow_mut()`.',
    ],
    bug: {
      id: 'b1', title: 'The number that two owners cannot change', expect: 'E0594',
      brief: 'The program should print 6, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`use std::rc::Rc;

fn main() {
    let a = Rc::new(5);
    let b = Rc::clone(&a);

    *a = 6;

    println!("{}", b);
}
`,
      options: [
        { label: 'Write `let mut a`', patch: [['let a =', 'let mut a =']],
          why: '`mut` on the name does not change what an `Rc` allows. The value inside has many owners, so the `Rc` gives out only read access.' },
        { label: 'Write `**a = 6;`', patch: [['*a = 6;', '**a = 6;']],
          why: '`*a` is already the number. A second `*` tries to follow a number, which cannot be followed.' },
        { label: 'Put the number in a `RefCell`, write with `*a.borrow_mut() = 6;` and print `b.borrow()`', patch: [['use std::rc::Rc;', 'use std::cell::RefCell;\nuse std::rc::Rc;'], ['Rc::new(5)', 'Rc::new(RefCell::new(5))'], ['*a = 6;', '*a.borrow_mut() = 6;'], ['println!("{}", b);', 'println!("{}", b.borrow());']], expect: { stdout: '6\n' }, correct: true,
          why: 'The `RefCell` lets any owner change the number through `borrow_mut()`. `b` points to [[the same cell]], so it reads 6.' },
        { label: 'Use `Box::new(5)` instead of `Rc::new(5)`', patch: [['Rc::new(5)', 'Box::new(5)']],
          why: 'A `Box` has one owner, and `Rc::clone(&a)` wants an `Rc`. The types do not match, and the point of two owners is lost anyway.' },
      ],
    },
    sum: {
      ask: 'In your own words: why do you put a RefCell inside an Rc, what can two owners do then, and what can still go wrong?',
      ref: 'An Rc gives many owners of one value but only read access, so no owner can change it (E0594). Putting a RefCell inside, as Rc<RefCell<T>>, lets every owner change the value through borrow_mut(), and [[every owner sees every change]] because there is only one value. What can still go wrong: the RefCell checks the borrow rules at run time for all owners together, so a live borrow() while another owner calls borrow_mut() panics.',
      points: ['Rc alone is read only; RefCell inside lets every owner change the value', 'all owners share one value and see every change', 'overlapping borrows still panic at run time'],
    },
  },

  // ------------------------------------------------------------------ p9  Reference cycles (15.6)
  {
    id: 'p9', brown: '15.6', title: 'Cycles: values that keep each other alive',
    focus: 'A value is freed when its strong count reaches 0. If two values hold an Rc to each other, neither count ever reaches 0, and nothing is freed.',
    hook: {
      id: 'h1', expect: { stdout: '2 1\n' },
      code: r`use std::rc::Rc;

struct Node {
    name: String,
    next: Option<Rc<Node>>,
}

fn main() {
    let a = Rc::new(Node { name: String::from("a"), next: None });
    let b = Rc::new(Node { name: String::from("b"), next: Some(Rc::clone(&a)) });

    println!("{} {}", Rc::strong_count(&a), Rc::strong_count(&b));
}
`,
      ask: 'a is owned by the name a and by the next of b, so its count is 2. Now imagine that a also pointed back to b. At the end of main both names a and b leave their scope. Would both nodes be freed?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'a=2 b=1\ndrop b\ndrop a\n' },
        code: r`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    name: String,
    next: RefCell<Option<Rc<Node>>>,
}

impl Drop for Node {
    fn drop(&mut self) {
        println!("drop {}", self.name);
    }
}

fn main() {
    let a = Rc::new(Node { name: String::from("a"), next: RefCell::new(None) });
    let b = Rc::new(Node { name: String::from("b"), next: RefCell::new(Some(Rc::clone(&a))) });

    println!("a={} b={}", Rc::strong_count(&a), Rc::strong_count(&b));
}
`,
        read: [
          'The `next` link is now inside a `RefCell`, so it can be changed later. `Drop` prints a line each time a node is freed, so you can see when that happens.',
          'At the end of `main`, `b` leaves first. Its count goes 1 to 0, so "drop b" prints and the link to `a` goes with it: the count of `a` goes 2 to 1.',
          'Then `a` leaves: 1 to 0, and "drop a" prints. With a chain, everything is freed, as the chapter has taught so far.',
        ],
        words: [] },
      { id: 'w2', expect: { stdout: 'a=2 b=2\n' },
        code: r`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    name: String,
    next: RefCell<Option<Rc<Node>>>,
}

impl Drop for Node {
    fn drop(&mut self) {
        println!("drop {}", self.name);
    }
}

fn main() {
    let a = Rc::new(Node { name: String::from("a"), next: RefCell::new(None) });
    let b = Rc::new(Node { name: String::from("b"), next: RefCell::new(Some(Rc::clone(&a))) });

    *a.next.borrow_mut() = Some(Rc::clone(&b));

    println!("a={} b={}", Rc::strong_count(&a), Rc::strong_count(&b));
}
`,
        read: [
          'One new line: `*a.next.borrow_mut() = Some(Rc::clone(&b))` makes `a` point to `b`. Now `a` and `b` point to each other: this is a reference cycle.',
          'Both counts are 2: each node has its own name and the link from the other node.',
          'Look at the output: no "drop" line prints at all. The program ended, and neither node was freed.',
        ],
        words: [['reference cycle', 'Values that hold an `Rc` to each other, so [[b:each one keeps the other alive]] and none of their counts can reach 0.']] },
      { id: 'w3', text: true,
        code: `let a = Rc::new(a node)          count of a is 1
let b = Rc::new(b node)          b holds a clone of a: count of a is 2, count of b is 1
a points to b                    count of b is 2
the end of main: name b leaves   count of b goes 2 to 1: not 0, so b is not freed
the end of main: name a leaves   count of a goes 2 to 1: not 0, so a is not freed
what is left                     a holds b and b holds a: nobody can reach them, and nobody frees them
`,
        read: [
          'Every step is fine on its own. The counts only reach 0 when no owner is left, but each node is the last owner of the other.',
          'Nothing warns you. The program compiles, runs and ends. Rust calls this safe: a leak is not a crash and not a wrong read.',
          'The only sign is in the numbers and in the missing "drop" lines. The next part gives you a link that does not keep a value alive.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '2 2\n' },
        code: r`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    next: RefCell<Option<Rc<Node>>>,
}

fn main() {
    let a = Rc::new(Node { next: RefCell::new(None) });
    let b = Rc::new(Node { next: RefCell::new(Some(Rc::clone(&a))) });

    *a.next.borrow_mut() = Some(Rc::clone(&b));

    println!("{} {}", Rc::strong_count(&a), Rc::strong_count(&b));
}
`,
        ask: 'What does this program print?',
        options: ['2 2', '1 1', '2 1', '3 3'], answer: 0,
        say: '`a` has its own name and the link from `b`: 2. `b` has its own name and the link from `a`: 2.',
        twin: {
          id: 'q1t', expect: { stdout: '2\n' },
          code: r`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    next: RefCell<Option<Rc<Node>>>,
}

fn main() {
    let a = Rc::new(Node { next: RefCell::new(None) });

    *a.next.borrow_mut() = Some(Rc::clone(&a));

    println!("{}", Rc::strong_count(&a));
}
`,
          ask: 'A node points to itself. What does this program print?',
          options: ['2', '1', '3', 'It does not compile: a node cannot point to itself'], answer: 0,
          say: 'The name `a` is one owner. The link inside `a` is a second owner of the same node. So the count is 2, and it can never fall to 0.' } },
      { id: 'q2', expect: { stdout: 'inside\noutside\n' },
        code: r`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    name: String,
    next: RefCell<Option<Rc<Node>>>,
}

impl Drop for Node {
    fn drop(&mut self) {
        println!("drop {}", self.name);
    }
}

fn main() {
    {
        let a = Rc::new(Node { name: String::from("a"), next: RefCell::new(None) });
        let b = Rc::new(Node { name: String::from("b"), next: RefCell::new(Some(Rc::clone(&a))) });

        *a.next.borrow_mut() = Some(Rc::clone(&b));

        println!("inside");
    }

    println!("outside");
}
`,
        ask: 'a and b live in an inner block and point to each other. What does this program print?',
        options: ['inside, outside', 'inside, drop b, drop a, outside', 'inside, drop a, drop b, outside', 'drop b, drop a, inside, outside'], answer: 0,
        say: 'The names `a` and `b` leave at the end of the block, but each node is still held by the link from the other. The counts go from 2 to 1, not to 0, so no `drop` runs.' },
    ],
    rules: [
      'A value is freed when its strong count [[reaches 0]], and not before.',
      'If `a` holds an `Rc` to `b` and `b` holds an `Rc` to `a`, each keeps the other\'s count at 1 or more. That is a reference cycle.',
      'A cycle [[is never freed]]. The program still compiles and runs: Rust calls a leak safe.',
      'The signs are the counts that stay above 0 and the `drop` lines that never print.',
      'You can break a cycle by clearing one link (`= None`), but then the two values no longer point to each other.',
    ],
    codes: [
      'There is no error code for a cycle. The program compiles and runs. The problem shows only in the counts and in the missing `drop` lines.',
    ],
    bug: {
      id: 'b1', title: 'The count that stays at 2', expect: { panic: 'assertion' },
      brief: 'The program builds, but when it runs it stops at the assert. After `drop(b)` it expects only the name `a` to own the node `a` (count 1). Read the panic first, then pick the fix.',
      code: r`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    name: String,
    next: RefCell<Option<Rc<Node>>>,
}

impl Drop for Node {
    fn drop(&mut self) {
        println!("drop {}", self.name);
    }
}

fn main() {
    let a = Rc::new(Node { name: String::from("a"), next: RefCell::new(None) });
    let b = Rc::new(Node { name: String::from("b"), next: RefCell::new(Some(Rc::clone(&a))) });

    *a.next.borrow_mut() = Some(Rc::clone(&b));

    drop(b);

    assert_eq!(Rc::strong_count(&a), 1);
}
`,
      options: [
        { label: 'Write `let mut a`', patch: [['let a =', 'let mut a =']],
          why: '`mut` on the name changes nothing. `b` is still held by the link inside `a`, and `a` is still held by the link inside `b`.' },
        { label: 'Remove the line `drop(b);`', patch: [['    drop(b);\n\n', '']],
          why: 'Without `drop(b)` the count of `a` is still 2, so the assert fails in the same way. `drop(b)` was not the problem.' },
        { label: 'Change the 1 in the assert to 2', patch: [['strong_count(&a), 1)', 'strong_count(&a), 2)']],
          why: 'Now the check agrees with the leak, and the program ends quietly. But no "drop" line prints: both nodes are still never freed.' },
        { label: 'Clear the link of `a` before `drop(b)`: `*a.next.borrow_mut() = None;`', patch: [['    drop(b);\n', '    *a.next.borrow_mut() = None;\n    drop(b);\n']], expect: { stdout: 'drop b\ndrop a\n' }, correct: true,
          why: 'With the link from `a` to `b` cleared, [[the cycle is gone]]. `drop(b)` takes `b` to count 0 and frees it, which releases its link to `a`, so the count of `a` is 1. At the end of `main`, `a` is freed too.' },
      ],
    },
    sum: {
      ask: 'In your own words: how do two Rc values make a reference cycle, why are they never freed, and how can you see it?',
      ref: 'A value is freed only when its strong count reaches 0. If a holds an Rc to b and b holds an Rc to a, each node is held by the other, so when the names leave their scope the counts only fall from 2 to 1 and nothing is freed. The program still compiles and runs, because a leak is memory safe. You can see it in the counts that stay above 0 and in the drop messages that never print. [[Clearing one link breaks the cycle]].',
      points: ['a value is freed only at count 0', 'two Rc values that hold each other keep each count above 0 (a cycle)', 'nothing warns you; the signs are the counts and missing drop lines'],
    },
  },

  // ------------------------------------------------------------------ p10  Weak: a link that does not own (15.6)
  {
    id: 'p10', brown: '15.6', title: 'Weak: a link that does not keep a value alive',
    focus: 'Rc::downgrade makes a Weak link. A Weak link does not own: it does not raise the strong count, so it cannot make a cycle. upgrade gives an Option.',
    hook: {
      id: 'h1', expect: { stdout: '5 3\n' },
      code: r`use std::rc::Rc;

struct Node {
    value: i32,
    children: Vec<Rc<Node>>,
}

fn main() {
    let leaf = Rc::new(Node { value: 3, children: Vec::new() });
    let branch = Rc::new(Node { value: 5, children: vec![Rc::clone(&leaf)] });

    println!("{} {}", branch.value, branch.children[0].value);
}
`,
      ask: 'The branch owns the leaf, through an Rc in its children. Now the leaf needs a way to find its parent branch. If the leaf also held an Rc to the branch, what would the last part tell you? What kind of link would you want instead: one that points at the branch but does not own it?',
    },
    worked: [
      { id: 'w1', expect: { stdout: '1 1\nSome(5)\nNone\n' },
        code: r`use std::rc::{Rc, Weak};

fn main() {
    let a = Rc::new(5);
    let w: Weak<i32> = Rc::downgrade(&a);

    println!("{} {}", Rc::strong_count(&a), Rc::weak_count(&a));
    println!("{:?}", w.upgrade());

    drop(a);

    println!("{:?}", w.upgrade());
}
`,
        read: [
          '`Rc::downgrade(&a)` makes a `Weak<i32>`: a link to the value that does not own it. The strong count stays 1, and a second count, the weak count, becomes 1.',
          '`w.upgrade()` asks: is the value still alive? It gives `Some(an Rc)` while at least one strong owner is left, and `None` once the value has been freed.',
          'The value is freed when the strong count reaches 0, whatever the weak count is. After `drop(a)` the last owner is gone, so `upgrade` gives `None`.',
        ],
        words: [['Weak', 'A link made with `Rc::downgrade`. It points at the value but does not own it, so it [[b:does not keep the value alive]].'], ['upgrade', 'A method of `Weak` that gives `Some(Rc)` if the value is still alive and `None` if it has been freed.']] },
      { id: 'w2', expect: { stdout: 'None\nSome(5)\n1 1\n2 0\nNone\n1 0\n' },
        code: r`use std::cell::RefCell;
use std::rc::{Rc, Weak};

struct Node {
    value: i32,
    parent: RefCell<Weak<Node>>,
    children: RefCell<Vec<Rc<Node>>>,
}

impl Node {
    fn parent_value(&self) -> Option<i32> {
        match self.parent.borrow().upgrade() {
            Some(p) => Some(p.value),
            None => None,
        }
    }
}

fn main() {
    let leaf = Rc::new(Node { value: 3, parent: RefCell::new(Weak::new()), children: RefCell::new(Vec::new()) });
    println!("{:?}", leaf.parent_value());

    let branch = Rc::new(Node { value: 5, parent: RefCell::new(Weak::new()), children: RefCell::new(vec![Rc::clone(&leaf)]) });
    *leaf.parent.borrow_mut() = Rc::downgrade(&branch);

    println!("{:?}", leaf.parent_value());
    println!("{} {}", Rc::strong_count(&branch), Rc::weak_count(&branch));
    println!("{} {}", Rc::strong_count(&leaf), Rc::weak_count(&leaf));

    drop(branch);

    println!("{:?}", leaf.parent_value());
    println!("{} {}", Rc::strong_count(&leaf), Rc::weak_count(&leaf));
}
`,
        read: [
          'The parent owns its children through `Rc`, and a child points up through `Weak`. `Weak::new()` is a link to nothing yet, and `Rc::downgrade(&branch)` fills it in.',
          'The counts show there is no cycle: `branch` has strong count 1 (only its name) and weak count 1 (the leaf). `leaf` has strong count 2: its name and the branch\'s children.',
          'After `drop(branch)` the branch is freed, because only strong owners count. That releases its hold on `leaf`: the strong count of `leaf` falls back to 1, and `parent_value` gives `None`.',
        ],
        words: [] },
      { id: 'w3', text: true,
        code: `leaf = a node with no parent                     leaf: strong 1, weak 0     parent_value is None
branch = a node that owns leaf                   leaf: strong 2             branch: strong 1, weak 0
leaf.parent points up to branch (Weak)           branch: strong 1, weak 1   parent_value is Some(5)
drop(branch)                                     branch strong 1 to 0: it is freed, weak does not matter
                                                 its hold on leaf goes: leaf strong 2 to 1
leaf.parent.upgrade()                            None: the branch is gone
`,
        read: [
          'Compare with the last part: if the parent link had been an `Rc`, branch would have had strong count 2, and `drop(branch)` would not have freed it.',
          'A good rule for a tree: the owner points down with `Rc`, and the way back up is a `Weak`.',
          'Because `upgrade` gives an `Option`, a child can ask "is my parent still there?" and handle both answers.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '1 2\n' },
        code: r`use std::rc::Rc;

fn main() {
    let a = Rc::new(String::from("x"));
    let w1 = Rc::downgrade(&a);
    let w2 = Rc::downgrade(&a);

    println!("{} {}", Rc::strong_count(&a), Rc::weak_count(&a));
}
`,
        ask: 'What does this program print? (the strong count first, then the weak count)',
        options: ['1 2', '3 0', '1 0', '3 2'], answer: 0,
        say: '`downgrade` does not add a strong owner, so the strong count stays 1. It adds one weak link each time: two calls, weak count 2.',
        twin: {
          id: 'q1t', expect: { stdout: '2 1\n' },
          code: r`use std::rc::Rc;

fn main() {
    let a = Rc::new(7);
    let b = Rc::clone(&a);
    let w = Rc::downgrade(&a);

    println!("{} {}", Rc::strong_count(&a), Rc::weak_count(&a));
}
`,
          ask: 'What does this program print? (the strong count first, then the weak count)',
          options: ['2 1', '3 0', '1 2', '2 0'], answer: 0,
          say: '`Rc::clone` adds a strong owner: `a` and `b` make 2. `Rc::downgrade` adds one weak link: weak count 1.' } },
      { id: 'q2', expect: { stdout: 'Some(5)\nNone\n' },
        code: r`use std::rc::Rc;

fn main() {
    let w = {
        let a = Rc::new(5);
        let w = Rc::downgrade(&a);

        println!("{:?}", w.upgrade());

        w
    };

    println!("{:?}", w.upgrade());
}
`,
        ask: 'The Weak link w leaves the block, but a does not. What does this program print?',
        options: ['Some(5), then None', 'Some(5), then Some(5)', 'None, then None', 'It does not compile: w outlives a'], answer: 0,
        say: 'Inside the block `a` is alive, so `upgrade` gives `Some(5)`. At the end of the block `a` is freed (a Weak link does not keep it). The link `w` survives and now `upgrade` gives `None`.' },
    ],
    rules: [
      '`Rc::downgrade(&a)` makes a `Weak`. It raises the weak count, not the strong count.',
      'A value is freed when its strong count reaches 0, [[whatever the weak count is]].',
      '`w.upgrade()` gives `Some(Rc)` while the value is alive and `None` after it is freed.',
      'In a tree, the parent owns children with `Rc` and a child points up with `Weak`. That makes [[no cycle]].',
      '`Rc::strong_count` and `Rc::weak_count` show both counts.',
    ],
    codes: [
      '`E0382` = you used a value after it was moved. `drop(branch)` moves `branch`, so it cannot be read again.',
    ],
    bug: {
      id: 'b1', title: 'The parent that holds on', expect: { panic: 'assertion' },
      brief: 'The program builds, but when it runs it stops at the assert. The leaf points to its parent, and the branch should still be owned only by its name (count 1). Read the panic first, then pick the fix. The last line must say that the leaf has a parent.',
      code: r`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    value: i32,
    parent: RefCell<Option<Rc<Node>>>,
    children: RefCell<Vec<Rc<Node>>>,
}

fn main() {
    let leaf = Rc::new(Node { value: 3, parent: RefCell::new(None), children: RefCell::new(vec![]) });
    let branch = Rc::new(Node { value: 5, parent: RefCell::new(None), children: RefCell::new(vec![Rc::clone(&leaf)]) });

    *leaf.parent.borrow_mut() = Some(Rc::clone(&branch));

    assert_eq!(Rc::strong_count(&branch), 1);

    println!("leaf has a parent: {}", leaf.parent.borrow().is_some());
}
`,
      options: [
        { label: 'Write `let mut branch`', patch: [['let branch =', 'let mut branch =']],
          why: '`mut` on the name changes nothing. The leaf still holds an owner of the branch, so its count is 2.' },
        { label: 'Delete the line that sets the parent of the leaf', patch: [['    *leaf.parent.borrow_mut() = Some(Rc::clone(&branch));\n\n', '']],
          why: 'The assert passes now, but only because the link is gone. The last line says false: the leaf no longer has a parent.' },
        { label: 'Write `drop(branch);` before the assert', patch: [['    assert_eq!(Rc::strong_count(&branch), 1);', '    drop(branch);\n    assert_eq!(Rc::strong_count(&branch), 1);']],
          why: '`drop(branch)` moves `branch` away, so the assert on the next line cannot use it (E0382). It also does not solve the problem: the leaf would keep the branch alive.' },
        { label: 'Make the parent link a `Weak`: `RefCell<Weak<Node>>`, `Weak::new()` and `Rc::downgrade(&branch)`', patch: [['use std::rc::Rc;', 'use std::rc::{Rc, Weak};'], ['parent: RefCell<Option<Rc<Node>>>,', 'parent: RefCell<Weak<Node>>,'], ['parent: RefCell::new(None), children: RefCell::new(vec![]) });', 'parent: RefCell::new(Weak::new()), children: RefCell::new(vec![]) });'], ['parent: RefCell::new(None), children: RefCell::new(vec![Rc::clone(&leaf)]) });', 'parent: RefCell::new(Weak::new()), children: RefCell::new(vec![Rc::clone(&leaf)]) });'], ['= Some(Rc::clone(&branch));', '= Rc::downgrade(&branch);'], ['leaf.parent.borrow().is_some()', 'leaf.parent.borrow().upgrade().is_some()']], expect: { stdout: 'leaf has a parent: true\n' }, correct: true,
          why: 'A `Weak` link [[does not raise the strong count]], so the branch stays at count 1. The leaf still finds its parent: `upgrade` gives `Some`, so the last line says true.' },
      ],
    },
    sum: {
      ask: 'In your own words: what is a Weak link, why does it not make a cycle, and what does upgrade give you?',
      ref: 'A Weak link is made with Rc::downgrade. It points at a value but does not own it: it raises the weak count, not the strong count, and a value is freed when the strong count reaches 0 whatever the weak count is. So a Weak link cannot keep a value alive or make a cycle that leaks. In a tree the parent owns the children with Rc and [[a child points up with Weak]]. upgrade gives an Option: Some(Rc) while the value is alive and None once it has been freed.',
      points: ['Weak does not own: it does not raise the strong count', 'only the strong count decides when a value is freed, so no leaking cycle', 'upgrade gives an Option: Some while alive, None after'],
    },
  },
];
