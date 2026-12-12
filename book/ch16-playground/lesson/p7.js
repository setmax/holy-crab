// p7 (16.3 Arc): Arc is the Rc that threads may share. New id: arc. Not yet: Send, Sync (p9). No Mutex-with-threads yet (p8).
const r = String.raw;
module.exports = {
  id: 'p7', brown: '16.3', title: 'Arc: many owners across threads',
  focus: 'Several threads that only read one value need to own it together. Rc cannot do that. Arc is the same idea with a count that is safe to change from many threads at once.',
  hook: {
    id: 'h1', expect: { stdout: '3 2\n' },
    code: r`use std::rc::Rc;

fn main() {
    let a = Rc::new(vec![1, 2, 3]);
    let b = Rc::clone(&a);

    println!("{} {}", a.len(), Rc::strong_count(&b));
}
`,
    ask: 'Two owners share one `Vec`. The `Rc` keeps a count of owners and changes it without any lock, because one thread never races with itself. Now give `b` to another thread. If two threads changed that count at the same moment, what could go wrong? What would the count need?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '[10, 20, 30] count 1\n' },
      code: r`use std::sync::Arc;
use std::thread;

fn main() {
    let data = Arc::new(vec![1, 2, 3]);
    let mut handles = Vec::new();

    for i in 0..3 {
        let data = Arc::clone(&data);
        handles.push(thread::spawn(move || data[i] * 10));
    }

    let mut results = Vec::new();
    for h in handles {
        results.push(h.join().unwrap());
    }

    println!("{:?} count {}", results, Arc::strong_count(&data));
}
`,
      read: [
        '`Arc::new` wraps the `Vec` like `Rc::new`. Each round `Arc::clone(&data)` makes another owner and adds 1 to the count. It does [[b:not copy the Vec]].',
        'Each thread gets its own `Arc` with `move`, so every thread is an owner and the `Vec` lives as long as any of them. All three threads read the same `Vec`.',
        'When a thread ends, its `Arc` is dropped and the count goes down. After all `join` calls only main\'s own `Arc` is left, so the count is 1.',
      ],
      words: [
        ['Arc', 'Like `Rc`, but made for threads: its count is changed in a way that stays correct when many threads do it at once. The name means [[b:atomic]] reference counted: each change of the count is one step that cannot be cut in half.'],
      ] },
    { id: 'w2', text: true,
      code: `step                                   count   who owns the Vec

Arc::new(vec)                          1       main
Arc::clone for t1, t2, t3              4       main, t1, t2, t3
t1, t2, t3 run and read the Vec        4
t1 ends (its Arc is dropped)           3
t2, t3 end                             1       main
join returns each time, count is 1     1       main

the Vec is freed when the count reaches 0
`,
      read: [
        'The count is the number of owners. Every clone adds one, and every dropped `Arc` removes one.',
        'The `Vec` is never copied. All of them look at the one `Vec`, and it is freed when the last owner is gone.',
        'It is the same table as with `Rc` in chapter 15. The only change is that the count is safe to change from many threads.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '3\n' },
      code: r`use std::sync::Arc;

fn main() {
    let a = Arc::new(5);
    let b = Arc::clone(&a);
    let c = Arc::clone(&a);

    println!("{}", Arc::strong_count(&a));
}
`,
      ask: 'What does this program print?',
      options: ['1', '2', '3', '5'], answer: 2,
      say: '`Arc::new` makes the first owner and each `Arc::clone` adds one: a, b and c are three owners, so the count is 3. The number 5 is not copied.',
      twin: {
        id: 'q1t', expect: { stdout: '1\n' },
        code: r`use std::sync::Arc;

fn main() {
    let a = Arc::new(String::from("hi"));
    let b = Arc::clone(&a);

    drop(b);

    println!("{}", Arc::strong_count(&a));
}
`,
        ask: 'What does this program print?',
        options: ['1', '2', '0', '"hi"'], answer: 0,
        say: 'The clone made two owners, and `drop(b)` removed one of them. Only `a` is left, so the count is 1.' } },
    { id: 'q2', expect: { stdout: 'hi\n1\n' },
      code: r`use std::sync::Arc;
use std::thread;

fn main() {
    let a = Arc::new(String::from("hi"));
    let b = Arc::clone(&a);

    let h = thread::spawn(move || {
        println!("{}", b);
    });

    h.join().unwrap();
    println!("{}", Arc::strong_count(&a));
}
`,
      ask: 'What does this program print?',
      options: ['hi, then 2', 'hi, then 1', 'hi, then 0', 'It does not compile: an Arc cannot be moved into a thread'], answer: 1,
      say: 'The thread owns `b` and prints "hi". When the thread ends, `b` is dropped, and after `join` only `a` is left, so the count is 1. An `Arc` may be moved into a thread: that is what it is for.' },
  ],
  rules: [
    '`Arc<T>` is [[`Rc` for threads]]: many owners of one value, with a count that is safe from many threads.',
    '`Arc::clone(&a)` adds an owner. It does not copy the value inside.',
    'Give each thread its own `Arc` with `move`. The value lives until the last owner is dropped.',
    '`Arc::strong_count(&a)` is the number of owners. After the threads are joined it is back to 1.',
    'An `Arc` alone only reads. Changing the value comes in the next part.',
  ],
  codes: [
    '`E0382` = a value was used after it moved. Two closures cannot both take the same `Vec`; each needs its own `Arc`.',
  ],
  bug: {
    id: 'b1', title: 'One Vec, two threads', expect: 'E0382',
    brief: 'Both threads should read the same `Vec`, and main should print the two results. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::thread;

fn main() {
    let data = vec![1, 2, 3];

    let h1 = thread::spawn(move || data.len());
    let h2 = thread::spawn(move || data.len() * 2);

    println!("{} {}", h1.join().unwrap(), h2.join().unwrap());
}
`,
    options: [
      { label: 'Write `let mut data`', patch: [['let data', 'let mut data']],
        why: '`mut` lets `data` change. The first closure still takes the whole `Vec`, so the second one has nothing left.' },
      { label: 'Wrap the `Vec` in an `Arc` and give each thread its own `Arc::clone`', patch: [['use std::thread;', 'use std::sync::Arc;\nuse std::thread;'], ['let data = vec![1, 2, 3];', 'let data = Arc::new(vec![1, 2, 3]);\n    let data2 = Arc::clone(&data);'], ['move || data.len() * 2', 'move || data2.len() * 2']], expect: { stdout: '3 6\n' }, correct: true,
        why: 'An `Arc` has [[many owners]]: the `Vec` stays alive until both threads are done. Each closure takes its own `Arc` and the `Vec` is read, not copied.' },
      { label: 'Use `Rc` instead of `Arc`', patch: [['use std::thread;', 'use std::rc::Rc;\nuse std::thread;'], ['let data = vec![1, 2, 3];', 'let data = Rc::new(vec![1, 2, 3]);\n    let data2 = Rc::clone(&data);'], ['move || data.len() * 2', 'move || data2.len() * 2']],
        why: '`Rc` is made for one thread: it changes its count without any lock. Rust does not let an `Rc` go into a thread, so this does not build either.' },
      { label: 'Remove `move` from the second closure', patch: [['spawn(move || data.len() * 2)', 'spawn(|| data.len() * 2)']],
        why: 'Without `move` the closure only borrows `data`. But the first closure already took the `Vec`, so the second one uses a value that has moved.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does Arc give you that a plain move does not, and what does Arc::clone copy?',
    ref: 'A plain move gives a value to one thread only. Arc gives many owners of one value, so several threads can each hold an Arc and read the same data; the data lives until the last Arc is dropped. Arc::clone copies nothing of the data: it only adds an owner to the count, and the count is safe to change from many threads. Arc is the Rc that threads may use.',
    points: ['Arc gives many threads shared ownership of one value, the value lives until the last owner is gone', 'Arc::clone adds an owner and does not copy the data', 'Arc is the Rc for threads: its count is safe across threads'],
  },
};
