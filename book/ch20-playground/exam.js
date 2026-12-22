// Chapter 20 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Compiled questions are checked by their expect in build.js;
// `text: true` questions are MCQs with no code (a claim rustc would not check).
const r = String.raw;

module.exports = [
  { id: 'e1', text: true, code: '',
    ask: 'Which of these is NOT one of the extra powers an `unsafe` block gives?',
    options: ['Following a raw pointer', 'Reading or writing a `static mut`', 'Turning off the borrow checker for the whole block', 'Calling an `unsafe fn`'], answer: 2,
    say: 'The five powers of `unsafe`: follow a raw pointer, call an `unsafe fn` or a C function, use a `static mut`, implement an unsafe trait, read a field of a `union`. The borrow checker and the type checker stay on inside the block.' },
  { id: 'e2', expect: 'E0499',
    code: r`fn main() {
    let mut x = 5;
    unsafe {
        let a = &mut x;
        let b = &mut x;
        *a += 1;
        *b += 1;
    }
    println!("{}", x);
}
`,
    ask: 'Why does this program not compile?',
    options: ['Only the second `&mut x` needs an unsafe block, and the code has none before it', 'Two mutable borrows of `x` are alive at once: unsafe does not turn the borrow check off', 'Unsafe blocks cannot hold a `let` statement, so both borrows must be made outside', 'Writing through `*a` needs a raw pointer, and `a` is not one'], answer: 1,
    say: '`unsafe` allows five powers, and the borrow check is not one of them. `a` is still used after `b` is made, so two `&mut` borrows overlap and the compiler stops with E0499.' },
  { id: 'e3', expect: 'E0133',
    code: r`fn main() {
    let mut n = 1;
    let p = &mut n as *mut i32;
    let q = p;
    *q = 2;
    println!("{}", n);
}
`,
    ask: 'Why does this program not compile?',
    options: ['Raw pointers cannot be copied, so `let q = p;` fails', 'Two pointers to one value are never allowed', '`*q = 2` writes through a raw pointer outside an unsafe block (E0133)', '`n` must be declared `const` to have a pointer'], answer: 2,
    say: 'Copying a raw pointer is safe, and so is making two of them. Writing through `*q` is one of the five powers, so it needs an `unsafe` block. Without one the compiler stops with E0133.' },
  { id: 'e4', expect: { panic: 'index out of range' },
    code: r`fn get(s: &[i32], i: usize) -> i32 {
    assert!(i < s.len(), "index out of range");
    unsafe { *s.as_ptr().add(i) }
}

fn main() {
    let v = [10, 20, 30];
    println!("{}", get(&v, 1));
    println!("{}", get(&v, 5));
}
`,
    ask: 'What does this program do?',
    options: ['It prints 20, then 30', 'It prints 20, then panics with "index out of range"', 'It prints 20, then prints a wrong number, because the unsafe line reads past the end', 'It does not compile: `unsafe` cannot be used in a function that takes a slice'], answer: 1,
    say: 'The safe function checks the promise first: `assert!` stops the call before the unsafe line when `i` is past the end. The first call prints 20; the second panics. This is the rule of a safe wrapper.' },
  { id: 'e5', expect: 'E0133',
    code: r`unsafe extern "C" {
    fn abs(x: i32) -> i32;
}

fn main() {
    println!("{}", abs(-3));
}
`,
    ask: 'Why does this program not compile?',
    options: ['`abs` is in the standard library, so it needs no declaration', 'Calling a C function needs an unsafe block, because the compiler cannot check the C code', 'The C function must return a u32', 'An extern block may not appear in main.rs'], answer: 1,
    say: 'A call into C is an `unsafe` call. The compiler cannot check the C code, so you write the `unsafe` block and make the promise yourself. Without it the compiler stops with E0133.' },
  { id: 'e6', expect: 'E0133',
    code: r`static mut COUNTER: i32 = 0;

fn main() {
    COUNTER += 1;
    println!("done");
}
`,
    ask: 'Why does this program not compile?',
    options: ['A static can never hold a number', 'Reading or writing a static mut needs an unsafe block', '`COUNTER` must be written in lower case', 'A static cannot change, so `+=` is not allowed on it at all'], answer: 1,
    say: 'A `static mut` can change, so `+=` is allowed, but only inside an `unsafe` block. A plain `static` has one fixed address and cannot change. Here the compiler stops with E0133.' },
  { id: 'e7', text: true, code: '',
    ask: 'A trait needs one answer type, and each type gives it once. Which design fits best?',
    options: ['A generic parameter, `trait Make<T>`, for every trait, because it is always more flexible', 'An associated type, `type Item;`, when the impl decides the one answer type, as `Iterator` does', 'A macro, because a trait cannot name a type inside itself', 'A static, so every impl shares one answer type'], answer: 1,
    say: 'Use an associated type when each type has one answer that its impl decides. A generic parameter fits when one type may have many impls with different types, such as `Add<Meters>` next to `Add<Feet>`.' },
  { id: 'e8', expect: { stdout: 'Point { x: 11, y: 22 }\n' },
    code: r`use std::ops::Add;

#[derive(Debug, Clone, Copy)]
struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = Point;
    fn add(self, other: Point) -> Point {
        Point { x: self.x + other.x, y: self.y + other.y }
    }
}

fn main() {
    let p = Point { x: 1, y: 2 } + Point { x: 10, y: 20 };
    println!("{:?}", p);
}
`,
    ask: 'What does this program print?',
    options: ['Point { x: 1, y: 2 }', 'It does not compile: the right side of `+` must be an i32', 'Point { x: 11, y: 22 }', '11'], answer: 2,
    say: 'Without a type name, `Add` means `Add<Self>`: the right side is a Point too. `add` sums the fields, so the result is Point { x: 11, y: 22 }.' },
  { id: 'e9', expect: 'E0034',
    code: r`trait Pilot {
    fn fly(&self) -> String;
}

trait Wizard {
    fn fly(&self) -> String;
}

struct Human;

impl Pilot for Human {
    fn fly(&self) -> String { String::from("pilot") }
}

impl Wizard for Human {
    fn fly(&self) -> String { String::from("wizard") }
}

fn main() {
    let h = Human;
    println!("{}", h.fly());
}
`,
    ask: 'Why does this program not compile?',
    options: ['`h` must be declared `mut` to call a method', 'Both traits give Human a method called fly, so `h.fly()` does not say which one: name the trait, as in `<Human as Pilot>::fly(&h)`', '`fly` must return an i32', 'A type cannot implement two traits'], answer: 1,
    say: 'When two traits give one type a method with the same name, a plain method call is ambiguous (E0034). Name the trait in the call with `<Human as Pilot>::fly(&h)`.' },
  { id: 'e10', expect: 'E0277',
    code: r`use std::fmt::Display;

trait Shout: Display {
    fn shout(&self) -> String {
        self.to_string().to_uppercase()
    }
}

struct Dog;

impl Shout for Dog {}

fn main() {
    println!("ok");
}
`,
    ask: 'Why does this program not compile?',
    options: ['`shout` needs a body in `impl Shout for Dog`', '`to_uppercase` cannot be used on a String', 'Dog needs a Display impl first, because Shout has Display as its supertrait', 'Shout must be a struct, not a trait'], answer: 2,
    say: 'A supertrait is a trait that every implementor must also have. `Shout: Display` means Dog must implement Display before it can implement Shout. Without it the compiler stops with E0277.' },
  { id: 'e11', expect: 'E0117',
    code: r`use std::fmt;

impl fmt::Display for Vec<i32> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "list")
    }
}

fn main() {}
`,
    ask: 'Why does this program not compile?',
    options: ['Display has no `fmt` method for a Vec, so the impl must be written as a free function', 'The orphan rule: Display and Vec both come from std, so only a newtype around the Vec can take this impl', 'The impl needs `#[derive(Display)]` above it, because Display cannot be written by hand', 'The `fmt` method must take `self` by value, not by reference'], answer: 1,
    say: 'The orphan rule lets you write an impl only when the trait or the type is yours. Both Display and Vec come from std, so the compiler stops with E0117. A newtype around the Vec fixes it.' },
  { id: 'e12', expect: { stdout: '6\n' },
    code: r`fn main() {
    let items = [4u32, 0, 8];
    let mut total = 0;
    for n in items {
        let half: u32 = match n {
            0 => continue,
            _ => n / 2,
        };
        total += half;
    }
    println!("{}", total);
}
`,
    ask: 'What does this program print?',
    options: ['10', 'It does not compile: continue cannot be used in a match arm', '6', '2, then it stops'], answer: 2,
    say: '`continue` has the never type `!`, so it fits the `u32` arm of the match. 4 gives 2 and 8 gives 4. The 0 hits `continue`, so it is skipped. The total is 6.' },
  { id: 'e13', expect: 'E0277',
    code: r`use std::fmt::Display;

fn show<T: Display>(t: &T) -> String {
    format!("<{}>", t)
}

fn main() {
    println!("{}", show("hi"));
}
`,
    ask: 'Why does this program not compile?',
    options: ['str has no Display impl, so show cannot take it', 'T has an implicit Sized bound, so T cannot be str; write T: ?Sized + Display', '"hi" must be passed as a String', 'format! cannot take a reference'], answer: 1,
    say: 'Every generic T is assumed to have a known size. A `str` has none, so `T = str` fails with E0277. Writing `T: ?Sized + Display` lifts that assumption, and the call compiles.' },
  { id: 'e14', text: true, code: '',
    ask: 'You want one Vec that holds two closures of different types, and both may use outside values. Which element type fits?',
    options: ['impl Fn(i32) -> i32, because impl Fn names every closure type', 'Box<dyn Fn(i32) -> i32>, because each closure is boxed behind one shared trait object type', 'Box<fn(i32) -> i32>, because a box of a function pointer takes any closure', '&dyn Fn(i32) -> i32, because a reference is always one single type'], answer: 1,
    say: 'Each closure has its own type, so one generic type does not fit two of them. A `fn(i32) -> i32` takes only closures that use nothing from outside. `Box<dyn Fn(i32) -> i32>` holds any of them, because the box hides the type.' },
  { id: 'e15', expect: { stdout: '6\n' },
    code: r`macro_rules! sum {
    ($($x:expr),*) => {
        0 $(+ $x)*
    };
}

fn main() {
    println!("{}", sum!(1, 2, 3));
}
`,
    ask: 'What does this program print?',
    options: ['1', 'It does not compile: a macro can take only one argument', '6', 'The output is 0, because the repetition runs zero times'], answer: 2,
    say: '`$($x:expr),*` repeats once for each argument, so `sum!(1, 2, 3)` writes `0 + 1 + 2 + 3`. The procedural macros (derive, attribute-like, function-like) are a different kind: they are separate Rust programs.' },
];
