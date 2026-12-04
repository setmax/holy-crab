// Chapter 4 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Compiled questions are checked by their expect in build.js;
// `text: true` questions are MCQs with no program.
const r = String.raw;

module.exports = [
  { id: 'e1', text: true, code: '',
    ask: 'Where does the text of a `String` live, and what does the `String` value itself hold?',
    options: ['The text sits inside the `String` value, and the value is as long as the text', 'The text sits on the heap, and the `String` holds a pointer, a length and a capacity', 'The text sits in the stack frame, and the `String` holds a copy of each letter', 'The text sits in a table that Rust builds at run time, and the `String` holds its number'], answer: 1,
    say: 'A `String` keeps its bytes on the heap. The `String` value holds a pointer to them, the length and the room left. A `Vec` works the same way, and a `Box` holds only the pointer.' },
  { id: 'e2', text: true, code: '',
    ask: 'A function has a local `String`. What happens to its local variables when the function returns?',
    options: ['They stay in memory until the whole program ends', 'They move to the caller by themselves, and they stay alive', 'Their frame is removed, so the local values are gone', 'They are copied into the return value, and the originals are kept'], answer: 2,
    say: 'Each call has its own frame. When the function returns, the frame is removed and the locals in it are gone. Only a value that is returned or moved out survives.' },
  { id: 'e3', expect: 'E0382',
    code: r`fn main() {
    let s = String::from("hi");
    let t = s;
    println!("{} {}", s, t);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints hi hi', 'It does not compile: `s` was moved into `t`, so `s` cannot be used', 'It panics at run time, because `s` is empty', 'It does not compile: a String cannot be given a second name'], answer: 1,
    say: '`let t = s` moves the `String` into `t`. After a move, `s` is no longer valid, so the use of `s` gives `E0382`. Use `s.clone()` if you need both.' },
  { id: 'e4', text: true, code: '',
    ask: 'Why must two owners never free the same heap data?',
    options: ['Freeing twice is harmless, so Rust allows two owners', 'Two owners make the program slower, but the result is still correct', 'A second owner is ignored, because the heap allows only one owner', 'The second free touches memory that is already freed, which is undefined behavior'], answer: 3,
    say: 'If two owners both free the same heap data, the second free works on memory that is already gone. That is undefined behavior. A move leaves only one owner, so this cannot happen in safe code.' },
  { id: 'e5', expect: { stdout: 'x xy\n' },
    code: r`fn main() {
    let a = String::from("x");
    let mut b = a.clone();
    b.push('y');
    println!("{} {}", a, b);
}
`,
    ask: 'What does this program print?',
    options: ['x xy', 'xy xy', 'x y', 'It does not compile: `a` is moved by `clone`'], answer: 0,
    say: '`clone` copies the heap text, so `b` gets its own bytes. The `push` changes only `b`, so `a` is still `x` and `b` is `xy`.' },
  { id: 'e6', expect: { stdout: '3 3 3\n' },
    code: r`fn main() {
    let x = 3;
    let r = &x;
    let r2 = r;
    println!("{} {} {}", x, r, r2);
}
`,
    ask: 'What does this program print?',
    options: ['It does not compile: `r` was moved into `r2`', '3 3', '3 3 3', 'It prints 3 3 3 and then panics'], answer: 2,
    say: 'An integer and a `&T` are copied, not moved. So `x`, `r` and `r2` can all be used after `let r2 = r`.' },
  { id: 'e7', expect: { stdout: '9\n' },
    code: r`fn main() {
    let x = 8;
    let r = &x;
    println!("{}", *r + 1);
}
`,
    ask: 'What does this program print?',
    options: ['8', '9', 'It prints the address of `x`', 'It does not compile: `r` cannot be added to a number'], answer: 1,
    say: '`r` borrows `x` without owning it. `*r` follows the reference to the value 8, and `+ 1` makes 9.' },
  { id: 'e8', expect: 'E0502',
    code: r`fn main() {
    let mut s = String::from("hi");
    let r = &s;
    s.push('!');
    println!("{}", r);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints hi!', 'It prints hi', 'It panics at run time, because `r` points to old data', 'It does not compile: `s` is borrowed by `r`, and `push` changes `s` while `r` is still used'], answer: 3,
    say: 'A shared borrow `r` and a change through `s` cannot be alive at the same time. `r` is used after `push`, so the build stops with `E0502`.' },
  { id: 'e9', expect: 'E0499',
    code: r`fn main() {
    let mut s = String::new();
    let a = &mut s;
    let b = &mut s;
    a.push('x');
    b.push('y');
    println!("{}", s);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints xy', 'It prints y', 'It panics at run time, because two `&mut` exist', 'It does not compile: two `&mut` to `s` are alive at the same time'], answer: 3,
    say: 'Only one `&mut` may be in use at a time. `a` is still used after `b` is made, so the second `&mut s` gives `E0499`.' },
  { id: 'e10', expect: { stdout: 'a\nab\n' },
    code: r`fn main() {
    let mut s = String::from("a");
    let r = &s;
    println!("{}", r);
    s.push('b');
    println!("{}", s);
}
`,
    ask: 'What does this program print?',
    options: ['a and then a', 'ab and then ab', 'It does not compile: `s` cannot change while `r` exists', 'a and then ab'], answer: 3,
    say: 'The borrow `r` ends at its last use, the `println!` before the `push`. After that the permission to change `s` is back, so the `push` is allowed.' },
  { id: 'e11', expect: 'E0596',
    code: r`fn main() {
    let s = String::new();
    let r = &mut s;
    r.push('a');
    println!("{}", r);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints a', 'It does not compile: `s` is not `mut`, so `&mut s` is not allowed', 'It panics at run time, because `s` is empty', 'It prints nothing, because `r` is empty'], answer: 1,
    say: 'A `&mut` needs a place that is declared `mut`. Here `s` is not `mut`, so `&mut s` does not compile. Write `let mut s` to fix it.' },
  { id: 'e12', expect: 'E0515',
    code: r`fn make_label(name: &str) -> &str {
    let label = format!("hi {}", name);
    &label
}

fn main() {
    println!("{}", make_label("ann"));
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints hi ann, because the reference keeps `label` alive until `main` ends', 'It does not compile: `make_label` returns a reference to `label`, which is dropped when the function returns', 'It does not compile: `label` must be declared with `mut` before `&label` is allowed', 'It panics at run time, because the reference points to memory that is already freed'], answer: 1,
    say: '`label` is a local of `make_label`. It is dropped when the function returns, so the reference would point to nothing. The build gives `E0515`. Return an owned `String` instead.' },
  { id: 'e13', expect: 'E0507',
    code: r`fn main() {
    let v = vec![String::from("a"), String::from("b")];
    let s = v[0];
    println!("{}", s);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints a', 'It prints b', 'It panics at run time, because index 0 is not allowed', 'It does not compile: `v[0]` would move a String out of the Vec, and that is not allowed'], answer: 3,
    say: 'Indexing a `Vec` gives a place, not a value you own. Taking a `String` out of it gives `E0507`. Use `v[0].clone()` to get a copy.' },
  { id: 'e14', expect: { stdout: 'hi ann\nhi bob\n6\n9\n' },
    code: r`fn greet(name: &str) -> String {
    format!("hi {}", name)
}

fn total(nums: &[i32]) -> i32 {
    let mut t = 0;
    for n in nums {
        t += *n;
    }
    t
}

fn main() {
    let owned = String::from("ann");
    println!("{}", greet(&owned));
    println!("{}", greet("bob"));
    let v = vec![1, 2, 3];
    println!("{}", total(&v));
    println!("{}", total(&[4, 5]));
}
`,
    ask: 'What does this program print?',
    options: ['It does not compile: `greet` cannot take a String', 'hi ann, hi bob, 6 and then a panic', 'hi ann, hi bob, 6 and 9, each on its own line', 'It prints 6 and 9 only'], answer: 2,
    say: 'A `&str` parameter takes a `&String` and a literal. A `&[i32]` parameter takes a `&Vec` and an array. So one function serves more callers.' },
  { id: 'e15', text: true, code: '',
    ask: 'Rust checks ownership when it compiles a program. What does that mean for memory while the program runs?',
    options: ['The program needs a garbage collector to clean up memory while it runs', 'The checks are done before the program runs, so no garbage collector is needed', 'Every heap value is checked again at each step while the program runs', 'Ownership is switched off while the program runs, so memory can leak'], answer: 1,
    say: 'Rust checks the ownership rules at compile time. So a program that compiles does not need a garbage collector at run time to decide when memory is freed.' },
];
