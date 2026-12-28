// p3 (16.1 many): many threads, handles in a Vec, joined in order. No new concept id.
const r = String.raw;
module.exports = {
  id: 'p3', brown: '16.1', title: 'Many threads, results in order',
  focus: 'Keep every JoinHandle in a Vec and join them in that order. The results come back in the order of the handles, whichever thread finished first.',
  hook: {
    id: 'h1', expect: { stdout: '[1, 4, 9, 16, 25]\n' },
    code: r`fn square(n: i32) -> i32 {
    n * n
}

fn main() {
    let mut results = Vec::new();

    for n in 1..=5 {
        results.push(square(n));
    }

    println!("{:?}", results);
}
`,
    ask: 'Five jobs run one after the other, and each result goes into `results`. Now give every job its own thread, so all five run at once. Where would the five results go, and in which order would they land in the list?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '[1, 4, 9, 16, 25]\n' },
      code: r`use std::thread;

fn main() {
    let mut handles = Vec::new();

    for n in 1..=5 {
        let handle = thread::spawn(move || n * n);
        handles.push(handle);
    }

    let mut results = Vec::new();

    for handle in handles {
        results.push(handle.join().unwrap());
    }

    println!("{:?}", results);
}
`,
      read: [
        'The first loop starts five threads and keeps each `JoinHandle` in a `Vec`. All five can run at the same time, and none is waited for yet.',
        'The second loop takes the handles in the order they were pushed and calls `join` on each one. A `join` waits only for its own thread.',
        'So `results` is in the order of the handles, 1, 4, 9, 16, 25, even if the thread for 5 finished first. Join order, not finish order, decides the list.',
      ],
      words: [] },
    { id: 'w2', text: true,
      code: `step  main                     t1 (n=1)    t2 (n=2)    t3 (n=3)
1     spawn t1, t2, t3         starts      starts      starts
2     join(h1): waits          returns 1   .           .
3     join(h2): waits for t2   .           returns 4   .
4     join(h3): waits for t3   .           .           returns 9
5     results = [1, 4, 9]

finish order of t1, t2, t3:   can change from run to run
order of results:             always [1, 4, 9]  (the order of the handles)
`,
      read: [
        'The three threads may end in any order. The last two lines of the table say what changes and what does not.',
        'Main never asks "who finished first?". It asks each handle in turn, so it gets the answers in a fixed order.',
        'This is how to get ordered results from threads that run at the same time: join in the order you want.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '[0, 10, 20, 30]\n' },
      code: r`use std::thread;

fn main() {
    let mut handles = Vec::new();

    for n in 0..4 {
        handles.push(thread::spawn(move || n * 10));
    }

    let mut results = Vec::new();
    for h in handles {
        results.push(h.join().unwrap());
    }

    println!("{:?}", results);
}
`,
      ask: 'What does this program print?',
      options: ['[0, 10, 20, 30]', '[30, 20, 10, 0]', 'The four numbers, in an order that changes from run to run', 'It does not compile: handles is moved by the second loop'], answer: 0,
      say: 'The handles are joined in the order they were pushed, so the results are in that order: 0, 10, 20, 30. The finish order of the threads does not matter. `for h in handles` moves the `Vec`, which is fine because it is not used again.',
      twin: {
        id: 'q1t', expect: { stdout: '[2, 4, 6]\n' },
        code: r`use std::thread;

fn main() {
    let mut handles = Vec::new();

    for n in 1..=3 {
        handles.push(thread::spawn(move || n + n));
    }

    let mut results = Vec::new();
    for h in handles {
        results.push(h.join().unwrap());
    }

    println!("{:?}", results);
}
`,
        ask: 'What does this program print?',
        options: ['[2, 4, 6]', '[6, 4, 2]', 'The three numbers, in any order', 'It does not compile: n is borrowed by the thread'], answer: 0,
        say: 'Thread 1 returns 2, thread 2 returns 4, thread 3 returns 6, and the handles are joined in that order. `move` copies the number `n`, so each thread has its own.' } },
    { id: 'q2', expect: { stdout: '3\n' },
      code: r`use std::thread;

fn main() {
    let mut handles = Vec::new();

    for n in 1..=9 {
        handles.push(thread::spawn(move || n % 3));
    }

    let mut zeros = 0;
    for h in handles {
        if h.join().unwrap() == 0 {
            zeros += 1;
        }
    }

    println!("{}", zeros);
}
`,
      ask: 'What does this program print?',
      options: ['3', '9', '0', 'A number that changes from run to run, because the threads race'], answer: 0,
      say: 'The numbers 3, 6 and 9 leave no rest when divided by 3, so three threads return 0. Main joins all nine handles and counts, so the count is the same on every run. The threads never touch one shared value, so there is no race.' },
  ],
  rules: [
    'Keep every [[JoinHandle]] in a `Vec` and join them in order: the results come back in the order of the handles.',
    'The finish order of the threads can change. The join order is yours, so the result order is fixed.',
    'A `move` closure takes its own copy of a number like `n`. A `Vec` or `String` is moved, not copied.',
    'A value moved into a closure inside a loop is gone for the next round (`E0382`). Give each thread its own value.',
    '`join` takes `self`: it uses up the handle. So `handles[0].join()` does not compile (`E0507`). Take the handle out of the `Vec` first.',
  ],
  codes: [
    '`E0382` = a value was used after it moved. In a loop, a `move` closure takes the value in the first round, so the second round has nothing.',
    '`E0507` = you tried to take a value out of a `Vec` by indexing, but it is not Copy. A `JoinHandle` is not Copy, and `join` has to own it.',
  ],
  bug: {
    id: 'b1', title: 'One Vec, three threads', expect: 'E0382',
    brief: 'The program should print the doubled numbers, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::thread;

fn main() {
    let v = vec![1, 2, 3];
    let mut handles = Vec::new();

    for i in 0..3 {
        handles.push(thread::spawn(move || v[i] * 2));
    }

    for h in handles {
        println!("{}", h.join().unwrap());
    }
}
`,
    options: [
      { label: 'Write `let mut v`', patch: [['let v', 'let mut v']],
        why: '`mut` allows a change to `v`. The problem is that the first thread takes the whole `Vec`, and `mut` does not give it back.' },
      { label: 'Loop with `for n in v` and give each thread one number: `move || n * 2`', patch: [['for i in 0..3', 'for n in v'], ['v[i] * 2', 'n * 2']], expect: { stdout: '2\n4\n6\n' }, correct: true,
        why: '`for n in v` hands out the numbers one at a time, and [[each thread owns its own number]]. Nothing is shared and nothing is used twice.' },
      { label: 'Remove `move` from the closure', patch: [['spawn(move ||', 'spawn(||']],
        why: 'Without `move` the closure only borrows `v`, and a thread may outlive main. That swaps this problem for the one from the last part.' },
      { label: 'Write `move || v.clone()[i] * 2`', patch: [['v[i] * 2', 'v.clone()[i] * 2']],
        why: 'The closure still takes `v` itself in order to clone it, so the first thread still moves `v` and the next round has nothing.' },
    ],
  },
  sum: {
    ask: 'In your own words: how do you start several threads and get their results back in a fixed order?',
    ref: 'Start each thread in a loop and push its JoinHandle into a Vec. Then loop over the Vec and call join on each handle in turn. Each join waits for its own thread, so the results come back in the order of the handles, however the threads finished. Each thread should get its own value, because a Vec moved into the first closure is gone for the next one.',
    points: ['keep the JoinHandles in a Vec', 'join them in order, so the results are in the order of the handles, not the finish order', 'give each thread its own value, a moved Vec is gone for the next round'],
  },
};
