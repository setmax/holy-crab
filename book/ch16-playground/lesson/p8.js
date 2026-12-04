// p8 (16.3 Arc<Mutex>): many owners that can change one value. No new concept id. Not yet: Send, Sync (p9).
const r = String.raw;
module.exports = {
  id: 'p8', brown: '16.3', title: 'Arc<Mutex<T>>: many owners, one value they change',
  focus: 'Arc gives every thread a share in the value. Mutex lets one thread at a time change it. Together, ten threads that each add 1 always make 10: no add is lost.',
  hook: {
    id: 'h1', expect: { stdout: '10\n' },
    code: r`fn main() {
    let mut counter = 0;

    for i in 0..10 {
        counter += 1;
    }

    println!("{}", counter);
}
`,
    ask: 'Ten rounds add 1 to one counter. Now give every round its own thread. A thread must own what it uses (part 2), and a value moved into the first thread is gone for the next (part 3). What do the ten threads need, so that all of them own the counter and all of them can change it?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'total 10\n' },
      code: r`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let counter = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();

    for i in 0..10 {
        let counter = Arc::clone(&counter);
        let handle = thread::spawn(move || {
            let mut num = counter.lock().unwrap();
            *num += 1;
        });
        handles.push(handle);
    }

    for handle in handles {
        handle.join().unwrap();
    }

    println!("total {}", *counter.lock().unwrap());
}
`,
      read: [
        '`Arc::new(Mutex::new(0))` is two layers: the `Mutex` guards the number, and the `Arc` lets many threads own the `Mutex`. Each round makes a new `Arc` with `Arc::clone` and moves it into its thread.',
        'Each thread locks, adds 1 through the guard, and the guard is dropped at the end of the closure, so the next thread can lock. Only one thread changes the number at a time.',
        'No add is lost, so after all the `join` calls the total is always 10. The order in which the threads ran does not matter.',
      ],
      words: [] },
    { id: 'w2', text: true,
      code: `chapter 15 (one thread)          chapter 16 (many threads)

Rc<RefCell<T>>                   Arc<Mutex<T>>
Rc::clone(&x)                    Arc::clone(&x)
x.borrow_mut()                   x.lock().unwrap()
panics if another borrow_mut     waits if another thread holds the lock
  is alive
the guard is RefMut              the guard is MutexGuard
(both are dropped to release)    (both are dropped to release)

three threads add 1 to a counter that is 0:
t1 lock -> 1, guard dropped    t2 waits, then lock -> 2    t3 lock -> 3
total: 3, whatever the order of t1, t2, t3
`,
      read: [
        'The left column is what you know from chapter 15. The right column is the same shape for threads.',
        'The one real difference: `borrow_mut` panics when another borrow is alive, while `lock` waits its turn.',
        'The last lines show why no add is lost. Each thread reads and writes while it holds the lock, so two threads never read the same old number.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '10\n' },
      code: r`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let total = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();

    for n in 1..=4 {
        let total = Arc::clone(&total);
        handles.push(thread::spawn(move || {
            *total.lock().unwrap() += n;
        }));
    }

    for h in handles {
        h.join().unwrap();
    }

    println!("{}", *total.lock().unwrap());
}
`,
      ask: 'What does this program print?',
      options: ['10', '4', 'A number that changes from run to run: the threads race', 'It does not compile: a Mutex cannot be shared'], answer: 0,
      say: 'Four threads add 1, 2, 3 and 4, one at a time under the lock, so the total is 1 + 2 + 3 + 4 = 10 on every run. The `Mutex` makes each add complete before the next one starts.',
      twin: {
        id: 'q1t', expect: { stdout: '30\n' },
        code: r`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let total = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();

    for i in 0..3 {
        let total = Arc::clone(&total);
        handles.push(thread::spawn(move || {
            *total.lock().unwrap() += 10;
        }));
    }

    for h in handles {
        h.join().unwrap();
    }

    println!("{}", *total.lock().unwrap());
}
`,
        ask: 'What does this program print?',
        options: ['10', '30', 'A number between 10 and 30, changing from run to run', 'It does not compile: i is never used'], answer: 1,
        say: 'Three threads add 10 each, one at a time, so the total is 30. An unused `i` is only a warning, not an error.' } },
    { id: 'q2', expect: { stdout: '[0, 1, 2, 3]\n' },
      code: r`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let list = Arc::new(Mutex::new(Vec::new()));
    let mut handles = Vec::new();

    for id in 0..4 {
        let list = Arc::clone(&list);
        handles.push(thread::spawn(move || {
            list.lock().unwrap().push(id);
        }));
    }

    for h in handles {
        h.join().unwrap();
    }

    let mut ids = list.lock().unwrap();
    ids.sort();
    println!("{:?}", *ids);
}
`,
      ask: 'What does this program print?',
      options: ['[0, 1, 2, 3]', '[3, 2, 1, 0]', 'The four numbers in the order the threads ran, which changes from run to run', 'It does not compile: the Vec is moved into the first thread'], answer: 0,
      say: 'The threads push their ids in any order, but all four ids end up in the list, and `sort` puts them in order. The list is shared through the `Arc`, so nothing is moved away from the next thread.' },
  ],
  rules: [
    '[[`Arc<Mutex<T>>`]] = many owners of one value that any of them can change, one at a time.',
    '`Arc::clone(&x)` for each thread, then `x.lock().unwrap()` to change the value inside.',
    'No update is lost: a thread changes the value while it holds the lock, and the lock opens when its guard is dropped.',
    'The order the threads run in is not fixed. Print totals, counts or sorted lists, never the order.',
    '`E0382` = a value was used after it moved. A `Mutex` moved into a loop closure is gone for the next round; wrap it in an `Arc`.',
  ],
  codes: [
    '`E0382` = a value was used after it moved. The first thread took the whole `Mutex`, so the next round has nothing.',
  ],
  bug: {
    id: 'b1', title: 'A Mutex moved into every thread', expect: 'E0382',
    brief: 'Three threads should each add 1 to one counter. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::sync::Mutex;
use std::thread;

fn main() {
    let counter = Mutex::new(0);
    let mut handles = Vec::new();

    for i in 0..3 {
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
    options: [
      { label: 'Write `let mut counter`', patch: [['let counter', 'let mut counter']],
        why: '`mut` is not the problem: `lock` does not need it. The first thread takes the whole `Mutex`, and `mut` does not give it back.' },
      { label: 'Wrap it in an `Arc` and give each thread its own `Arc::clone`', patch: [['use std::sync::Mutex;', 'use std::sync::{Arc, Mutex};'], ['let counter = Mutex::new(0);', 'let counter = Arc::new(Mutex::new(0));'], ['        handles.push(thread::spawn(move || {\n            *counter.lock().unwrap() += 1;\n        }));', '        let counter = Arc::clone(&counter);\n        handles.push(thread::spawn(move || {\n            *counter.lock().unwrap() += 1;\n        }));']], expect: { stdout: '3\n' }, correct: true,
        why: 'Every thread needs to [[own the counter]], and a `Mutex` can have only one owner. `Arc` gives many owners, so each round clones the `Arc` and the one `Mutex` inside stays shared.' },
      { label: 'Use `Rc::new(Mutex::new(0))`', patch: [['use std::sync::Mutex;', 'use std::rc::Rc;\nuse std::sync::Mutex;'], ['let counter = Mutex::new(0);', 'let counter = Rc::new(Mutex::new(0));']],
        why: '`Rc` is for one thread only. It changes its owner count without a lock, so Rust does not let an `Rc` go to a thread, and it still has the same loop problem.' },
      { label: 'Create the `Mutex` inside the loop', patch: [['let counter = Mutex::new(0);\n', ''], ['    for i in 0..3 {\n', '    for i in 0..3 {\n        let counter = Mutex::new(0);\n']],
        why: 'Each thread would get its own separate counter, so nothing is shared and the counts are never added up. Main would have no counter left to print.' },
    ],
  },
  sum: {
    ask: 'In your own words: why do you need both Arc and Mutex to let several threads change one value?',
    ref: 'Each thread has to own the value, because a thread may outlive the function, and a Mutex alone has only one owner: the first thread would take it and the others would have nothing. Arc gives many owners, so every thread holds a clone of the Arc. But Arc alone only lets them read. The Mutex lets one thread at a time change the value, and the lock opens when its guard is dropped. Together no update is lost.',
    points: ['Arc gives every thread an owner (Mutex alone has one owner)', 'Mutex lets one thread at a time change the value, Arc alone only reads', 'with both, no update is lost and the total is the same every run'],
  },
};
