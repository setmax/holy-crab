// Chapter 16 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Code questions are compiled (and thread programs run 5 times) by build.js;
// `text: true` questions show a description that is not compiled and make no claim rustc would check.
const r = String.raw;

module.exports = [
  { id: 'e1', text: true,
    code: `job A: add up a long list
job B: print a report
the two jobs do not need each other,
and the computer runs them at the same moment on two cores`,
    ask: 'What is the best word for this?',
    options: ['Parallel (and so also concurrent)', 'Concurrent only: parallel needs one core', 'A data race', 'A deadlock'], answer: 0,
    say: 'Two independent jobs that run at the same moment on different cores are parallel. Parallel work is always concurrent too. A data race needs two parts on one value.' },
  { id: 'e2', text: true,
    code: `two parts of a program, at the same moment:
  part 1 writes the value x
  part 2 reads the value x
nothing makes one of them wait`,
    ask: 'What is this called, and what does safe Rust do about it?',
    options: ['A data race: safe Rust does not compile it', 'A data race: safe Rust makes it run slower', 'A deadlock: safe Rust stops it at run time', 'Not a problem: a read cannot change anything'], answer: 0,
    say: 'One part writes and another uses the same value with no order: that is a data race, which is undefined behavior. Safe Rust refuses to build code that can do it.' },
  { id: 'e3', expect: { stdout: '5\n' },
    code: r`use std::thread;

fn main() {
    let handle = thread::spawn(|| 2 + 3);

    println!("{}", handle.join().unwrap());
}
`,
    ask: 'What does this program print?',
    options: ['5', 'Nothing: spawn gives a JoinHandle, not a number', 'A JoinHandle value', 'It does not compile: a closure must print something'], answer: 0,
    say: '`spawn` gives a `JoinHandle`. Calling `join` on it waits for the thread and returns a `Result` with what the closure returned, so `unwrap` gives the 5.' },
  { id: 'e4', expect: { stdout: 'work\ndone\n' },
    code: r`use std::thread;

fn main() {
    let h = thread::spawn(|| {
        println!("work");
    });

    h.join().unwrap();
    println!("done");
}
`,
    ask: 'What does this program print?',
    options: ['work, then done, on every run', 'done may come first', 'Only done: main ends first', 'work and done in an order that changes from run to run'], answer: 0,
    say: '`join` waits until the thread is finished, so the thread\'s line is always before `done`. What comes after `join` has a fixed order.' },
  { id: 'e5', expect: 'E0373',
    code: r`use std::thread;

fn main() {
    let words = vec![String::from("a"), String::from("b")];

    let h = thread::spawn(|| {
        println!("{}", words.len());
    });

    h.join().unwrap();
}
`,
    ask: 'What happens when this program is built?',
    options: ['It prints 2', 'It does not compile: the closure borrows words but a thread may outlive main', 'It does not compile: println! cannot run in a thread', 'It prints 2, but only if main is slow enough'], answer: 1,
    say: 'A thread may run longer than the function that started it, so its closure cannot borrow a local value. `move` gives it ownership (E0373).' },
  { id: 'e6', expect: { stdout: 'B A\n' },
    code: r`use std::thread;

fn main() {
    let first = thread::spawn(|| "A");
    let second = thread::spawn(|| "B");

    let b = second.join().unwrap();
    let a = first.join().unwrap();

    println!("{} {}", b, a);
}
`,
    ask: 'What does this program print?',
    options: ['B A, on every run', 'A B, because the first thread started first', 'A B or B A, it changes from run to run', 'It does not compile: first is used after second'], answer: 0,
    say: 'The results come back in the order of the `join` calls, not the order the threads started or finished. Main joins `second` first, so it gets "B" first.' },
  { id: 'e7', expect: 'E0382',
    code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let text = String::from("hi");
        tx.send(text).unwrap();
        println!("{}", text);
    });

    println!("{}", rx.recv().unwrap());
}
`,
    ask: 'What happens when this program is built?',
    options: ['It prints hi twice', 'It does not compile: send moved the String, so it cannot be printed after', 'It does not compile: a String cannot be sent', 'It prints hi once, and the thread\'s println! prints nothing'], answer: 1,
    say: '`send` moves the value into the channel. Using `text` afterwards is a use after move (E0382).' },
  { id: 'e8', expect: { stdout: '10\n20\n30\n' },
    code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        for n in 1..=3 {
            tx.send(n * 10).unwrap();
        }
    });

    for got in rx {
        println!("{}", got);
    }
}
`,
    ask: 'What does this program print, and why does the loop stop?',
    options: ['10, 20, 30 in this order; the loop stops when the only sender is gone', '10, 20, 30 in any order; the loop stops after three values', '10, 20, 30; the loop never stops', 'Nothing: main reads before the thread sends'], answer: 0,
    say: 'One sender keeps its order. `for got in rx` waits for each value and ends when every sender is gone: the only `tx` moved into the thread and is dropped when it ends.' },
  { id: 'e9', expect: { stdout: '6\n' },
    code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    for id in 0..3 {
        let tx = tx.clone();
        thread::spawn(move || {
            tx.send(id).unwrap();
            tx.send(id + 10).unwrap();
        });
    }

    drop(tx);

    let mut count = 0;
    for got in rx {
        count += 1;
    }

    println!("{}", count);
}
`,
    ask: 'What does this program print?',
    options: ['6', '3', '2', 'Nothing: the loop never ends'], answer: 0,
    say: 'Three cloned senders send two values each: 6 values. The original `tx` is dropped in main, so the loop ends when the three threads finish.' },
  { id: 'e10', expect: { stdout: '[1, 2]\n' },
    code: r`use std::sync::Mutex;

fn main() {
    let m = Mutex::new(vec![1]);

    let mut v = m.lock().unwrap();
    v.push(2);
    drop(v);

    println!("{:?}", *m.lock().unwrap());
}
`,
    ask: 'What does this program print?',
    options: ['[1, 2]', '[1]', 'Nothing: the second lock waits forever', 'It does not compile: a guard cannot push to a Vec'], answer: 0,
    say: '`drop(v)` drops the guard, so the lock opens again. The second `lock` then works, and the Vec holds [1, 2].' },
  { id: 'e11', expect: 'E0596',
    code: r`use std::sync::Mutex;

fn main() {
    let m = Mutex::new(1);

    {
        let g = m.lock().unwrap();
        *g += 1;
    }

    println!("{}", *m.lock().unwrap());
}
`,
    ask: 'What happens when this program is built?',
    options: ['It prints 2', 'It does not compile: the guard must be mut to change the value', 'It does not compile: a Mutex needs an unlock call', 'It builds, but the second lock waits forever'], answer: 1,
    say: 'The guard works like a `&mut`, so it has to be `let mut g` to change the value (E0596). The lock opens when the block ends, so the second `lock` works.' },
  { id: 'e12', expect: { stdout: '2 2\n1\n' },
    code: r`use std::sync::Arc;

fn main() {
    let a = Arc::new(vec![4, 5]);

    {
        let b = Arc::clone(&a);
        println!("{} {}", b.len(), Arc::strong_count(&a));
    }

    println!("{}", Arc::strong_count(&a));
}
`,
    ask: 'What does this program print?',
    options: ['2 2, then 1', '2 1, then 1', '2 2, then 2', '2 2, then 0'], answer: 0,
    say: 'Inside the block `b` is a second owner, so the count is 2 and `b.len()` is 2. When the block ends `b` is dropped, and the count goes back to 1.' },
  { id: 'e13', expect: { stdout: '5\n' },
    code: r`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let counter = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();

    for i in 0..5 {
        let counter = Arc::clone(&counter);
        handles.push(thread::spawn(move || {
            *counter.lock().unwrap() += 1;
        }));
    }

    for h in handles {
        h.join().unwrap();
    }

    println!("{}", *counter.lock().unwrap());
}
`,
    ask: 'What does this program print?',
    options: ['5', '1', 'A number from 1 to 5, changing from run to run', 'It does not compile: the Mutex is moved into the first thread'], answer: 0,
    say: 'Each thread owns a clone of the `Arc` and adds 1 under the lock, one at a time, so no add is lost: 5 on every run. The `Arc` is what lets every thread own the `Mutex`.' },
  { id: 'e14', expect: { stdout: '[1, 2, 3]\n' },
    code: r`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let list = Arc::new(Mutex::new(Vec::new()));
    let mut handles = Vec::new();

    for n in 1..=3 {
        let list = Arc::clone(&list);
        handles.push(thread::spawn(move || {
            list.lock().unwrap().push(n);
        }));
    }

    for h in handles {
        h.join().unwrap();
    }

    let mut got = list.lock().unwrap();
    got.sort();
    println!("{:?}", *got);
}
`,
    ask: 'What does this program print?',
    options: ['[1, 2, 3], on every run', '[1, 2, 3] only when the threads happen to push in order', '[3, 2, 1], because the last thread pushes first', 'It does not compile: the Vec is shared'], answer: 0,
    say: 'The threads push in any order, but all three numbers end up in the shared list, and `sort` makes the output the same every time.' },
  { id: 'e15', expect: 'E0277',
    code: r`use std::cell::RefCell;
use std::sync::Arc;
use std::thread;

fn main() {
    let a = Arc::new(RefCell::new(1));
    let b = Arc::clone(&a);

    let h = thread::spawn(move || {
        *b.borrow_mut() += 1;
    });

    h.join().unwrap();
}
`,
    ask: 'What happens when this program is built, and why?',
    options: ['It does not compile: Arc<RefCell<i32>> is not Send, because RefCell is not Sync', 'It does not compile: RefCell cannot be used with Arc', 'It builds, and the thread adds 1 with no error', 'It builds, but borrow_mut panics at run time'], answer: 0,
    say: 'An `Arc<T>` may go to a thread only when `T` is both Send and Sync. `RefCell` is not Sync, so `spawn` refuses the whole value (E0277). `Arc<Mutex<..>>` is the version that builds.' },
];
