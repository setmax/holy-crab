// Chapter 15 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Code questions are compiled by build.js;
// `text: true` questions show code that is not compiled.
const r = String.raw;

const GUARD = r`struct Guard {
    name: String,
}

impl Drop for Guard {
    fn drop(&mut self) {
        println!("bye {}", self.name);
    }
}
`;
const MYBOX = r`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}
`;

module.exports = [
  { id: 'e1', expect: 'E0072',
    ask: 'What happens when this program is built?',
    code: r`enum List {
    Cons(i32, List),
    Nil,
}

fn main() {
    println!("hi");
}
`,
    options: ['It prints hi', 'It does not compile: List would have an infinite size', 'It does not compile: Nil needs a value', 'It builds, and stops when it runs'], answer: 1,
    say: '`Cons` holds a `List`, which holds a `Cons`, and so on: the size never ends (E0072). The fix is `Cons(i32, Box<List>)`.' },
  { id: 'e2', text: true,
    ask: 'The Box version of List compiles. Why can the compiler give it a size?',
    code: r`enum List {
    Cons(i32, Box<List>),
    Nil,
}
`,
    options: ['A Box is one pointer of a known size, whatever it points to', 'A Box copies the whole list onto the stack', 'The compiler asks the program how long the list is when it runs', 'Nil makes the list empty, so it has no size'], answer: 0,
    say: 'A `Box<T>` is one pointer. The data it points to sits on the heap, so the size of `Cons` is a number plus a pointer, and it is known.' },
  { id: 'e3', expect: { stdout: '8 8\n' },
    ask: 'What does this program print?',
    code: r`fn main() {
    let b = Box::new(7);
    let r = &7;

    println!("{} {}", *b + 1, *r + 1);
}
`,
    options: ['7 7', 'It does not compile: * works only on references', '8 8', '8 7'], answer: 2,
    say: '`*` follows a reference, and it follows a smart pointer such as `Box` the same way. Both give the number 7, and adding 1 gives 8.' },
  { id: 'e4', expect: 'E0614',
    ask: 'What happens when this program is built?',
    code: r`struct MyBox<T>(T);

fn main() {
    let y = MyBox(5);

    println!("{}", *y);
}
`,
    options: ['It prints 5', 'It prints the address of the MyBox', 'It does not compile: MyBox has no Deref impl, so * cannot follow it', 'It does not compile: MyBox needs a second type'], answer: 2,
    say: '`*y` needs `Deref`: Rust runs `*(y.deref())`. Without the impl the type cannot be followed (E0614).' },
  { id: 'e5', expect: { stdout: 'Hello, Rust!\n' },
    ask: 'hello wants a &str, and m is a MyBox<String>. Why does `hello(&m)` compile?',
    code: MYBOX + r`
fn hello(name: &str) {
    println!("Hello, {}!", name);
}

fn main() {
    let m = MyBox(String::from("Rust"));

    hello(&m);
}
`,
    options: ['&m is secretly a &str already', 'hello accepts a reference to any type', 'Rust copies the text out of m', 'Deref coercion: Rust calls deref to turn &MyBox<String> into &String and then into &str'], answer: 3,
    say: 'The types differ, so Rust calls `deref` for you as often as needed: `&MyBox<String>` to `&String`, then `&String` to `&str`.' },
  { id: 'e6', expect: { stdout: 'in\nbye g\nafter\n' },
    ask: 'When does "bye g" print?',
    code: GUARD + r`
fn main() {
    {
        let g = Guard { name: String::from("g") };

        println!("in");
    }

    println!("after");
}
`,
    options: ['Before "in"', 'At the end of the program', 'When the block ends and g leaves its scope', 'Never: Drop is only a name'], answer: 2,
    say: '`drop` runs when a value leaves its scope. `g` lives in the inner block, so "bye g" prints at its closing brace, before "after".' },
  { id: 'e7', expect: { stdout: 'end\nbye c\nbye b\nbye a\n' },
    ask: 'a, b and c are made in this order. What does this program print?',
    code: GUARD + r`
fn main() {
    let a = Guard { name: String::from("a") };
    let b = Guard { name: String::from("b") };
    let c = Guard { name: String::from("c") };

    println!("end");
}
`,
    options: ['end, bye a, bye b, bye c', 'bye a, bye b, bye c, end', 'end, bye b, bye a, bye c', 'end, bye c, bye b, bye a'], answer: 3,
    say: 'Values are dropped in the reverse order of creation. `c` was made last, so it goes first.' },
  { id: 'e8', expect: 'E0040',
    ask: 'What happens when this program is built?',
    code: GUARD + r`
fn main() {
    let g = Guard { name: String::from("a") };

    g.drop();
}
`,
    options: ['It prints bye a once', 'It prints bye a twice', 'It does not compile: you may not call drop yourself; use drop(g)', 'It does not compile: Guard has no drop method'], answer: 2,
    say: 'Rust refuses `g.drop()` (E0040), because it would run again at the end of the scope. To clean up early, write the function call `drop(g)`.' },
  { id: 'e9', expect: { stdout: '3\n' },
    ask: 'What does this program print?',
    code: r`use std::rc::Rc;

fn main() {
    let a = Rc::new(5);
    let b = Rc::clone(&a);
    let c = Rc::clone(&a);

    println!("{}", Rc::strong_count(&a));
}
`,
    options: ['1', '2', '5', '3'], answer: 3,
    say: '`Rc::clone` adds an owner and raises the count. It does not copy the number. Three names own one value, so the count is 3.' },
  { id: 'e10', expect: 'E0596',
    ask: 'What happens when this program is built?',
    code: r`use std::rc::Rc;

fn main() {
    let s = Rc::new(String::from("ann"));

    s.push_str("!");

    println!("{}", s);
}
`,
    options: ['It prints ann!', 'It does not compile: an Rc gives only read access', 'It prints ann', 'It panics when it runs'], answer: 1,
    say: 'An `Rc` has many owners, so it hands out only shared references. Changing the value needs a `RefCell` inside (E0596 without it).' },
  { id: 'e11', expect: { stdout: '2\n' },
    ask: 'c is not mut, and the number still changes. Why does this build?',
    code: r`use std::cell::RefCell;

fn main() {
    let c = RefCell::new(1);

    *c.borrow_mut() += 1;

    println!("{}", c.borrow());
}
`,
    options: ['The compiler allows every program that has a RefCell', 'RefCell checks the borrow rules while the program runs, so borrow_mut works through a plain name', 'borrow_mut copies the number first', 'Numbers are never checked'], answer: 1,
    say: '`RefCell` moves the borrow check from build time to run time. As long as the rules hold when the line runs, `borrow_mut()` may change the value through `&` or a name without `mut`.' },
  { id: 'e12', expect: { panic: 'already borrowed' },
    ask: 'What happens when this program is built and run?',
    code: r`use std::cell::RefCell;

fn main() {
    let c = RefCell::new(vec![1]);

    let first = c.borrow_mut();
    let second = c.borrow_mut();

    println!("{} {}", first.len(), second.len());
}
`,
    options: ['It prints 1 1', 'It does not compile: two borrows of c', 'It prints 1 and then panics', 'It panics: a second writer while the first is alive'], answer: 3,
    say: 'It compiles, because `RefCell` does not check at build time. At the second `borrow_mut()` a writer is already alive, so the program panics (`already borrowed`).' },
  { id: 'e13', expect: { stdout: '["a", "b"]\n' },
    ask: 'Why is the record in a RefCell, and what does this program print?',
    code: r`use std::cell::RefCell;

trait Messenger {
    fn send(&self, msg: &str);
}

struct Mock {
    sent: RefCell<Vec<String>>,
}

impl Messenger for Mock {
    fn send(&self, msg: &str) {
        self.sent.borrow_mut().push(String::from(msg));
    }
}

fn main() {
    let mock = Mock { sent: RefCell::new(Vec::new()) };

    mock.send("a");
    mock.send("b");

    println!("{:?}", mock.sent.borrow());
}
`,
    options: ['["b"], because the second call replaces the first', 'It does not compile: send takes &self and pushes', 'It prints [] because the mock does nothing', '["a", "b"]: the trait says &self, so the record needs a RefCell to be changed'], answer: 3,
    say: 'The trait method takes `&self`, so a plain `Vec` could not be pushed to. The `RefCell` lets `send` record each call, and the test reads both messages.' },
  { id: 'e14', expect: { stdout: '30\n' },
    ask: 'What does this program print?',
    code: r`use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let total = Rc::new(RefCell::new(0));
    let a = Rc::clone(&total);
    let b = Rc::clone(&total);

    *a.borrow_mut() += 10;
    *b.borrow_mut() += 20;

    println!("{}", total.borrow());
}
`,
    options: ['30', '10', '20', '0'], answer: 0,
    say: '`Rc<RefCell<i32>>` is many owners of one value that all of them can change. `a` and `b` both add to the same number: 10 + 20 = 30.' },
  { id: 'e15', expect: { stdout: 'None\n' },
    ask: 'The Weak link w still exists. What does this program print?',
    code: r`use std::rc::Rc;

fn main() {
    let a = Rc::new(5);
    let w = Rc::downgrade(&a);

    drop(a);

    println!("{:?}", w.upgrade());
}
`,
    options: ['Some(5), because w keeps the value alive', 'None, because only the strong count keeps a value alive', 'It does not compile: a was moved', 'Some(0)'], answer: 1,
    say: 'A `Weak` link does not own. When the last strong owner `a` is dropped, the value is freed, and `upgrade` gives `None`.' },
];
