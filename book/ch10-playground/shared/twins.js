// Twin cards for the SHARED ch10 build (2026-11-12). One per part the owner has passed (or almost passed): p1-p14, p16.
// Each twin is a COPY of the first spare predict card of its part (`from`), with new names and new values, so review asks the same rule on code he has not seen.
// The twin is compiled and checked by build-shared.js like any other card. Parts he has not reached (p17, p19, p20, p21, p23) get theirs in a later task.
// Shape: { from: '<card ref>', id, code, expect, ask, options, answer, say, autoOptions? }   (a will-it-compile card has autoOptions: true; the build checks `answer` against rustc)
const r = String.raw;
const COMPILES = ['It compiles', 'It does not compile'];

module.exports = {
  p1: { from: 'p1.a2', id: 't1', autoOptions: true, ask: 'Will this compile?', options: COMPILES, answer: 0,
    expect: { stdout: '9\ny\n' },
    code: r`fn last<U>(items: &[U]) -> &U {
    &items[items.len() - 1]
}

fn main() {
    println!("{}", last(&[7, 8, 9]));
    println!("{}", last(&['x', 'y']));
}
`,
    say: 'One generic function serves every element type: `U` is filled in again at each call. The body only hands back a reference, so it needs no bound.' },

  p3: { from: 'p3.c2', id: 't1', autoOptions: true, ask: 'Will this compile?', options: COMPILES, answer: 1,
    expect: 'E0308',
    code: r`struct Duo<T> {
    left: T,
    right: T,
}

fn sum(d: Duo<u8>) -> u8 {
    d.left + d.right
}

fn main() {
    let d = Duo { left: 2.5, right: 4.5 };
    println!("{}", sum(d));
}
`,
    say: '`sum` asks for exactly `Duo<u8>`. A `Duo` of floats is another type, because the parameter is part of the type. The compiler reports mismatched types (E0308).' },

  p5: { from: 'c3', id: 't1', autoOptions: true, ask: 'Will this compile?', options: COMPILES, answer: 1,
    expect: 'E0599',
    code: r`use std::fmt::Display;

struct Label<T> {
    inner: T,
}

impl<T: Display> Label<T> {
    fn render(&self) -> String {
        format!("[{}]", self.inner)
    }
}

fn main() {
    let l = Label { inner: Some(3) };
    println!("{}", l.render());
}
`,
    say: 'The bound on the `impl` block switches `render` on only for types that have `Display`. `Option<i32>` has no `Display`, so the method does not exist for it (E0599).' },

  p6: { from: 'c3', id: 't1', ask: 'The method `dump` is called on four values that use three different types (u8, char, bool). How many copies of it does the compiler make?',
    expect: 'ok',
    options: ['1, shared by all of them', '3, one for each type', '4, one for each value', '0, it is always inlined away'], answer: 1,
    code: r`struct Holder<T> {
    item: T,
}

impl<T: std::fmt::Debug> Holder<T> {
    fn dump(&self) -> String {
        format!("{:?}", self.item)
    }
}

fn main() {
    let a = Holder { item: 1u8 };
    let b = Holder { item: 'k' };
    let c = Holder { item: true };
    let d = Holder { item: 2u8 };
    println!("{} {} {} {}", a.dump(), b.dump(), c.dump(), d.dump());
}
`,
    say: 'One copy per type, not per value: `Holder<u8>`, `Holder<char>` and `Holder<bool>` give three copies. The two `u8` values share one.' },

  p7: { from: 'a1', id: 't1', autoOptions: true, ask: 'Will this compile?', options: COMPILES, answer: 1,
    expect: 'E0046',
    code: r`trait Greet {
    fn hello(&self) -> String;
}

struct Dog {
    name: String,
}

impl Greet for Dog {}

fn main() {
    let d = Dog { name: String::from("rex") };
    println!("{}", d.name);
}
`,
    say: 'An `impl` of a trait must write every method that has no body in the trait. `hello` is missing (E0046), even though `main` never calls it.' },

  p8: { from: 'a1', id: 't1', autoOptions: true, ask: 'Will this compile?', options: COMPILES, answer: 1,
    expect: 'E0117',
    code: r`use std::fmt;

impl fmt::Display for Option<u8> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "maybe")
    }
}

fn main() {
    println!("{}", Some(1u8));
}
`,
    say: '`Display` and `Option` both belong to std, so neither side of this impl is yours. The orphan rule rejects it (E0117). A newtype around `Option<u8>` would be allowed.' },

  p9: { from: 'c2', id: 't1', ask: 'What does it print?', expect: { stdout: '... | Polly wants a cracker\n' },
    options: ['... | Polly wants a cracker', '... | ...', 'Polly wants a cracker | Polly wants a cracker', 'It does not compile: Mouse did not write speak'], answer: 0,
    code: r`trait Speaker {
    fn speak(&self) -> String {
        String::from("...")
    }
}

struct Mouse;
struct Parrot;

impl Speaker for Mouse {}

impl Speaker for Parrot {
    fn speak(&self) -> String {
        String::from("Polly wants a cracker")
    }
}

fn main() {
    println!("{} | {}", Mouse.speak(), Parrot.speak());
}
`,
    say: '`Mouse` keeps the default body. `Parrot` writes its own `speak`, and that replaces the default completely.' },

  p10: { from: 'a2', id: 't1', autoOptions: true, ask: 'Will this compile?', options: COMPILES, answer: 1,
    expect: 'E0277',
    code: r`trait Describe {
    fn describe(&self) -> String;
}

fn announce(item: &impl Describe) {
    println!("Now: {}", item.describe());
}

fn main() {
    announce(&42);
}
`,
    say: '`impl Describe` accepts only a type that has the trait. `i32` does not, so the call is rejected (E0277: the trait bound is not satisfied).' },

  p11: { from: 'a1', id: 't1', autoOptions: true, ask: 'Will this compile?', options: COMPILES, answer: 1,
    expect: 'E0277',
    code: r`use std::fmt::Display;

fn echo_twice<T: Display + Clone>(x: &T) -> String {
    format!("{} {}", x, x.clone())
}

fn main() {
    println!("{}", echo_twice(&Some(3)));
}
`,
    say: '`+` asks for both bounds. `Option<i32>` is `Clone` but has no `Display`, so it fails the bound (E0277).' },

  p12: { from: 'c2', id: 't1', autoOptions: true, ask: 'Will this compile?', options: COMPILES, answer: 1,
    expect: 'E0609',
    code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Note {
    title: String,
    body: String,
}

impl Summary for Note {
    fn summarize(&self) -> String {
        format!("{}: {}", self.title, self.body)
    }
}

fn newest() -> impl Summary {
    Note { title: String::from("todo"), body: String::from("buy milk") }
}

fn main() {
    let n = newest();
    println!("{}", n.title);
}
`,
    say: 'The real type is hidden behind `impl Summary`. `main` may call `summarize()`, but it may not read a field of the hidden type (E0609).' },

  p13: { from: 'a1', id: 't1', autoOptions: true, ask: 'Will this compile?', options: COMPILES, answer: 1,
    expect: 'E0599',
    code: r`use std::fmt::Display;

struct Duo<T> {
    a: T,
    b: T,
}

impl<T> Duo<T> {
    fn new(a: T, b: T) -> Self {
        Self { a, b }
    }
}

impl<T: Display + PartialOrd> Duo<T> {
    fn show_max(&self) {
        if self.a >= self.b {
            println!("max = {}", self.a);
        } else {
            println!("max = {}", self.b);
        }
    }
}

fn main() {
    let d = Duo::new(Some(1), Some(2));
    d.show_max();
}
`,
    say: '`new` exists for every `T`, but `show_max` exists only when `T` has `Display` and `PartialOrd`. `Option<i32>` can be compared but not printed with `{}`, so the method is missing (E0599).' },

  p14: { from: 'p14.a1', id: 't1', autoOptions: true, ask: 'Will this compile?', options: COMPILES, answer: 1,
    expect: 'E0597',
    code: r`fn main() {
    let found;
    {
        let text = String::from("hi");
        found = &text;
    }
    println!("found: {found}");
}
`,
    say: '`text` is dropped at the inner closing brace, but `found` is used after it. A borrow may not outlive the value it points to (E0597).' },

  p16: { from: 'a1', id: 't1', autoOptions: true, ask: 'Will this compile?', options: COMPILES, answer: 1,
    expect: 'E0106',
    code: r`fn shorter(a: &str, b: &str) -> &str {
    if a.len() < b.len() {
        a
    } else {
        b
    }
}

fn main() {
    println!("{}", shorter("hello", "hi"));
}
`,
    say: 'The result may come from `a` or from `b`, and the compiler cannot tell which. It asks you to say so with a lifetime name (E0106).' },
};
