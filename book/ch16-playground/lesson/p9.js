// p9 (16.4 Send / Sync): jargon part, one plain line each. New id: send-sync. `unsafe impl` is not named.
const r = String.raw;
module.exports = {
  id: 'p9', brown: '16.4', title: 'Send and Sync: which types may go to a thread',
  focus: 'Rust checks every value that goes into a thread. A type that may be moved to another thread is Send. A type that may be shared between threads by reference is Sync. Rc is neither, so rustc refuses it.',
  hook: {
    id: 'h1', expect: { stdout: '[1, 2]\n' },
    code: r`use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let list = Rc::new(RefCell::new(Vec::new()));
    let other = Rc::clone(&list);

    other.borrow_mut().push(1);
    list.borrow_mut().push(2);

    println!("{:?}", list.borrow());
}
`,
    ask: 'Two owners of one `Vec`, as in chapter 15. Hand `other` to a thread. `Rc` counts its owners without a lock, and `RefCell` checks its borrows without a lock. Will rustc let a value like that go to a thread? How could the compiler know which types are safe?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '[1, 2]\n' },
      code: r`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let list = Arc::new(Mutex::new(Vec::new()));
    let other = Arc::clone(&list);

    let h = thread::spawn(move || {
        other.lock().unwrap().push(1);
    });

    list.lock().unwrap().push(2);
    h.join().unwrap();

    let mut got = list.lock().unwrap();
    got.sort();
    println!("{:?}", *got);
}
`,
      read: [
        'This is the chapter 15 program with threads: two owners of one list, one thread and main both push. `Arc<Mutex<..>>` is allowed in `spawn`.',
        'The compiler knows it is allowed because `Arc` and `Mutex` are marked as safe for threads. Types carry that mark, and `spawn` asks for it.',
        'The pushes come in any order, so main sorts the list before it prints.',
      ],
      words: [
        ['Send', 'A type marked [[b:Send]] may be [[b:moved]] to another thread. Most types are: numbers, `String`, `Vec`, `Mutex`. `Arc` is Send only if what it holds is Send and Sync. `Rc` is not.'],
        ['Sync', 'A type marked [[b:Sync]] may be [[b:shared by reference]] between threads, so `&T` may go to another thread. `Mutex` is Sync, `RefCell` is not.'],
      ] },
    { id: 'w2', text: true,
      code: `type                 Send   Sync   why

i32, String, Vec     yes    yes    plain data
Rc<i32>              no     no     its count has no lock
RefCell<i32>         yes    no     its borrow check has no lock
Mutex<i32>           yes    yes    the lock makes sharing safe
Arc<Mutex<i32>>      yes    yes    count and value are both safe
Arc<RefCell<i32>>    no     no     Arc is only safe for a Sync value

spawn(closure)   asks:  is everything the closure takes Send?
`,
      read: [
        'Each row says whether a type may move to a thread (Send) and be shared by reference (Sync).',
        '`Rc` says no to both: it is neither Send nor Sync, because its count has no lock. `RefCell` says no only to Sync: it may move to a thread, but its borrow check has no lock.',
        'The last row shows the rule `spawn` uses. If one thing the closure owns is not Send, the program does not compile (E0277).',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: 'E0277',
      code: r`use std::rc::Rc;
use std::thread;

fn main() {
    let a = Rc::new(5);

    let h = thread::spawn(move || {
        println!("{}", a);
    });

    h.join().unwrap();
}
`,
      ask: 'What happens when this program is built?',
      options: ['It prints 5', 'It does not compile: Rc is not Send, so it cannot go to another thread', 'It does not compile: a number cannot be put in an Rc', 'It prints 5, but only on some runs'], answer: 1,
      say: '`Rc` changes its count without a lock, so it is not `Send`. `spawn` only takes closures whose values are all `Send`, so rustc stops the build (E0277). The fix is `Arc`.',
      twin: {
        id: 'q1t', expect: 'E0277',
        code: r`use std::cell::RefCell;
use std::rc::Rc;
use std::thread;

fn main() {
    let list = Rc::new(RefCell::new(Vec::new()));

    let h = thread::spawn(move || {
        list.borrow_mut().push(1);
    });

    h.join().unwrap();
}
`,
        ask: 'What happens when this program is built?',
        options: ['It builds and the thread pushes 1', 'It does not compile: Rc<RefCell<..>> is not Send', 'It does not compile: a Vec cannot be pushed from a thread', 'It builds, but borrow_mut panics at run time'], answer: 1,
        say: 'The `Rc` makes the whole value not `Send`, no matter what is inside. The check happens when the program is built, before anything runs (E0277).' } },
    { id: 'q2', expect: { stdout: '6\n' },
      code: r`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let a = Arc::new(Mutex::new(5));
    let b = Arc::clone(&a);

    let h = thread::spawn(move || {
        *b.lock().unwrap() += 1;
    });

    h.join().unwrap();
    println!("{}", *a.lock().unwrap());
}
`,
      ask: 'What does this program print?',
      options: ['6', '5', 'It does not compile: Mutex is not Send', 'A number that changes from run to run'], answer: 0,
      say: '`Arc<Mutex<i32>>` is `Send`, so it may go to a thread. The thread adds 1 under the lock, `join` waits, and main reads 6.' },
  ],
  rules: [
    '[[Send]] = a type that may be moved to another thread. [[Sync]] = a type that may be shared by reference between threads.',
    'Numbers, `String`, `Vec` and `Mutex` are Send. `Arc<T>` is Send only when `T` is both Send and Sync, as with `Arc<Mutex<..>>`. `Mutex` and `Arc<Mutex<..>>` are also Sync.',
    '`Rc` and `RefCell` are not Sync, and `Rc` is not Send: they change something without a lock.',
    '`spawn` takes only closures whose values are all Send. The check happens when the program is built.',
    '`E0277` = a type does not have a trait that is required. Here `Rc` is not `Send`.',
  ],
  codes: [
    '`E0277` = the trait bound is not met. Here `spawn` needs the closure to be `Send`, and `Rc` is not.',
  ],
  bug: {
    id: 'b1', title: 'An Rc in a thread', expect: 'E0277',
    brief: 'The thread should print the number and main should print it after, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::rc::Rc;
use std::thread;

fn main() {
    let count = Rc::new(5);
    let other = Rc::clone(&count);

    let h = thread::spawn(move || {
        println!("other {}", other);
    });

    h.join().unwrap();
    println!("count {}", count);
}
`,
    options: [
      { label: 'Wrap it as `Rc<Mutex<i32>>`', patch: [['use std::rc::Rc;', 'use std::rc::Rc;\nuse std::sync::Mutex;'], ['Rc::new(5)', 'Rc::new(Mutex::new(5))']],
        why: 'A `Mutex` makes the number safe, but the `Rc` around it still counts its owners without a lock. The `Rc` is the part that cannot go to a thread.' },
      { label: 'Use `Arc` instead of `Rc`', patch: [['use std::rc::Rc;', 'use std::sync::Arc;'], ['Rc::new(5)', 'Arc::new(5)'], ['Rc::clone(&count)', 'Arc::clone(&count)']], expect: { stdout: 'other 5\ncount 5\n' }, correct: true,
        why: '`Arc` is the `Rc` whose count is safe to change from many threads, so it is [[Send]]. The rest of the program stays the same.' },
      { label: 'Clone the `Rc` inside the closure', patch: [['    let other = Rc::clone(&count);\n', ''], ['        println!("other {}", other);', '        let other = Rc::clone(&count);\n        println!("other {}", other);']],
        why: 'Then `count` itself moves into the closure, and it is still an `Rc`. A thread may not own an `Rc`, wherever it is cloned.' },
      { label: 'Remove `move` from the closure', patch: [['spawn(move ||', 'spawn(||']],
        why: 'Without `move` the closure only borrows `other`, and a thread may outlive main. The `Rc` is still the wrong kind of value for a thread.' },
    ],
  },
  sum: {
    ask: 'In your own words: what do Send and Sync mean, and why can an Rc not go to a thread?',
    ref: 'Send means a value of the type may be moved to another thread. Sync means a reference to it may be shared between threads. Rust marks each type, and thread::spawn only accepts a closure whose values are all Send; the check happens when the program is built. Rc is not Send because it changes its owner count without any lock, so two threads could corrupt it. Arc is the same idea with a count that is safe; Arc<T> is Send when T is Send and Sync.',
    points: ['Send = may be moved to another thread, Sync = may be shared by reference between threads', 'spawn only takes values that are Send, checked when the program is built', 'Rc is not Send because its count has no lock; Arc is the safe version'],
  },
};
