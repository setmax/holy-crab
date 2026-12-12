// p6 (16.3 Mutex): Mutex alone, no threads, so every card is deterministic. New id: mutex. Not yet: Arc, atomic, Send, Sync.
const r = String.raw;
module.exports = {
  id: 'p6', brown: '16.3', title: 'Mutex: one at a time, in a single thread first',
  focus: 'A Mutex holds a value behind a lock. lock() waits until the lock is free and gives a guard. The guard is the key: when it is dropped, the lock opens again. There is no unlock.',
  hook: {
    id: 'h1', expect: { stdout: 'RefCell { value: 6 }\n' },
    code: r`use std::cell::RefCell;

fn main() {
    let c = RefCell::new(5);

    {
        let mut n = c.borrow_mut();
        *n = 6;
    }

    println!("{:?}", c);
}
`,
    ask: 'A `RefCell` lets you change a value that sits behind a plain `&`. It checks while the program runs that only one `borrow_mut` is alive, and it panics if a second one comes. If two threads used one `RefCell`, a panic would be a poor answer. What should a type for many threads do instead, when another thread is busy with the value?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'm = 6\n' },
      code: r`use std::sync::Mutex;

fn main() {
    let m = Mutex::new(5);

    {
        let mut num = m.lock().unwrap();
        *num = 6;
    }

    println!("m = {}", *m.lock().unwrap());
}
`,
      read: [
        '`Mutex::new(5)` puts the number behind a lock. `m.lock()` waits until nobody holds the lock, closes it, and gives a `Result` with a [[b:guard]]. `unwrap` gives the guard.',
        'The guard works like a `&mut`: `*num = 6` changes the number inside. The guard must be `mut` to change it.',
        'The block ends, the guard is dropped (chapter 15), and the lock [[b:opens again by itself]]. That is why the second `lock()` works. There is no `unlock` call.',
      ],
      words: [
        ['Mutex', 'Short for [[b:mutual exclusion]]: only one thread at a time may use the value inside. Other threads wait their turn at `lock`.'],
        ['guard', 'What `lock()` gives you: a value that stands for the closed lock and lets you reach the data inside. When the guard is dropped, the lock opens.'],
      ] },
    { id: 'w2', text: true,
      code: `line                                   lock    what happens

let m = Mutex::new(5);                 open
let mut num = m.lock().unwrap();       closed  the guard exists
*num = 6;                              closed  changed through the guard
}   <- the block ends                  open    the guard is dropped
m.lock().unwrap()                      closed  a new guard, a new lock
(end of the statement)                 open    that guard is dropped too

while the lock is closed, another lock() waits
`,
      read: [
        'Read the middle column. The lock is closed exactly as long as a guard is alive.',
        'The guard is dropped at the end of its block, like any value in chapter 15. A guard in a temporary, as in `*m.lock().unwrap()`, is dropped at the end of that statement.',
        'So to open the lock early, end the block or call `drop(guard)`. No `unlock` call does it.',
      ],
      words: [] },
    { id: 'w3', text: true,
      code: `deadlock   a thread holds a lock and waits for something that only
           it could give: for example it calls lock() again on the same
           Mutex while its first guard is alive. The program may hang or panic.
           Rust does not say which.

poison     a thread panics while it holds a guard. The Mutex is marked
           "poisoned", and later lock() calls give Err instead of a guard,
           because the data inside may be half changed.

(not run here: a deadlock may hang or panic, a poison needs a panic)
`,
      read: [
        'These are the two ways a `Mutex` can go wrong. Neither is a compile error, and neither is run in this chapter.',
        'A deadlock is the same idea as the loop that waits forever in the last part: someone waits for something that never comes.',
        'That is why the `unwrap` after `lock()` exists: the `Result` is an `Err` when the lock is poisoned.',
      ],
      words: [] },
    { id: 'w4', text: true,
      code: `struct Scores { a: Vec<i32>, b: Vec<i32> }

let mut g = m.lock().unwrap();      // g is a guard, not a Scores
let a = &mut g.a;
let b = &mut g.b;                   // error[E0499]: cannot borrow g as mutable more than once

let s = &mut *g;                    // borrow the Scores inside once
let a = &mut s.a;
let b = &mut s.b;                   // two different fields: allowed

rule: through a guard, a field borrow borrows the WHOLE guard; go through *g first
`,
      read: [
        "The guard type has its own `deref` method. Each `g.a` or `g.b` goes through it, so the compiler sees two borrows of the same guard.",
        "`&mut *g` goes through the guard once and gives a plain `&mut Scores`. After that the compiler can see that `a` and `b` are different fields.",
        "The same two borrows on a plain struct, with no guard, are fine without this step.",
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '30\n' },
      code: r`use std::sync::Mutex;

fn main() {
    let m = Mutex::new(10);

    {
        let mut g = m.lock().unwrap();
        *g += 5;
    }

    let mut again = m.lock().unwrap();
    *again *= 2;

    println!("{}", *again);
}
`,
      ask: 'What does this program print?',
      options: ['30', '15', '20', 'Nothing: the second lock waits forever because the lock is still closed'], answer: 0,
      say: 'The first guard is dropped at the end of its block, so the lock is open again. The value is 10 + 5 = 15, then 15 * 2 = 30. Nothing waits.',
      twin: {
        id: 'q1t', expect: { stdout: 'abcd\n' },
        code: r`use std::sync::Mutex;

fn main() {
    let m = Mutex::new(String::from("ab"));

    {
        let mut s = m.lock().unwrap();
        s.push_str("cd");
    }

    println!("{}", m.lock().unwrap());
}
`,
        ask: 'What does this program print?',
        options: ['abcd', 'ab', 'cd', 'It does not compile: a Mutex cannot hold a String'], answer: 0,
        say: 'The guard gives access to the `String`, `push_str` adds "cd", and the block ends so the lock opens. The second `lock` reads "abcd".' } },
    { id: 'q2', expect: 'E0382',
      code: r`use std::sync::Mutex;

fn main() {
    let m = Mutex::new(1);

    let mut g = m.lock().unwrap();
    *g += 1;
    drop(g);

    println!("{}", *g);
}
`,
      ask: 'What happens when this program is built?',
      options: ['It prints 2', 'It does not compile: the guard was dropped, so it cannot be used', 'It prints 1', 'It builds, but the program waits forever at the println!'], answer: 1,
      say: '`drop(g)` opens the lock and also moves the guard away, so `*g` after it is a use after move (E0382). To keep working with the value, call `lock` again.' },
  ],
  rules: [
    '`Mutex::new(value)` puts a value behind a lock. `m.lock().unwrap()` waits for the lock and gives a [[guard]].',
    'The guard reaches the value like a `&mut`: write `let mut guard` to change it (`E0596`).',
    'There is [[no unlock]]. The lock opens when the guard is dropped: at the end of its block, or with `drop(guard)`.',
    'A deadlock can hang the program: a thread waits for a lock that is never freed. A poisoned lock gives `Err`, because a thread panicked while holding it.',
  ],
  codes: [
    '`E0596` = you changed something through a name that is not `mut`. Here the guard must be `let mut`.',
  ],
  bug: {
    id: 'b1', title: 'The guard that is not mut', expect: 'E0596',
    brief: 'The program should set the number to 6 and print it, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::sync::Mutex;

fn main() {
    let m = Mutex::new(5);

    {
        let num = m.lock().unwrap();
        *num = 6;
    }

    println!("m = {}", *m.lock().unwrap());
}
`,
    options: [
      { label: 'Write `let mut m`', patch: [['let m =', 'let mut m =']],
        why: '`lock` only needs `&m`, so `m` does not have to be `mut`. The value is changed through the guard, and the guard is the name that must be `mut`.' },
      { label: 'Write `let mut num`', patch: [['let num =', 'let mut num =']], expect: { stdout: 'm = 6\n' }, correct: true,
        why: 'Changing the value through the guard works like a `&mut`, so [[the guard itself must be `mut`]]. The lock still opens when the block ends.' },
      { label: 'Write `*m = 6` and drop the guard', patch: [['        let num = m.lock().unwrap();\n        *num = 6;', '        *m = 6;']],
        why: '`m` is the `Mutex`, not the number inside it. You cannot write through a `Mutex` without locking it first.' },
      { label: 'Call `m.unlock()` after the change', patch: [['        *num = 6;', '        *num = 6;\n        m.unlock();']],
        why: 'A `Mutex` has no `unlock`. The lock opens when the guard is dropped, so the method does not exist.' },
    ],
  },
  sum: {
    ask: 'In your own words: how does a Mutex let you change a value, and when does the lock open again?',
    ref: 'A Mutex holds a value behind a lock. lock() waits until the lock is free, closes it and gives a guard, and the guard lets you read or change the value like a mutable reference, so it must be declared mut to write. There is no unlock: the lock opens when the guard is dropped, at the end of its block or with drop(guard).',
    points: ['lock() waits for the lock and returns a guard that reaches the value', 'the guard must be mut to change the value', 'no unlock: the lock opens when the guard is dropped'],
  },
};
