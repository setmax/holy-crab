// p1 (16.1): thread::spawn and join. Words allowed from here: thread, spawn, JoinHandle, join. Not yet: move (why), channel, Mutex, Arc, Send.
const r = String.raw;
module.exports = {
  id: 'p1', brown: '16.1', title: 'spawn and join: a second line of work',
  focus: 'thread::spawn starts a closure on a new thread and gives back a JoinHandle. join waits for the thread and hands back what it returned. Only what happens after join is in a fixed order.',
  hook: {
    id: 'h1', expect: { stdout: 'first done\nsecond done\ntotal 2\n' },
    code: r`use std::thread;
use std::time::Duration;

fn job(name: &str, secs: u64) -> u64 {
    thread::sleep(Duration::from_secs(secs));
    println!("{} done", name);
    secs
}

fn main() {
    let a = job("first", 1);
    let b = job("second", 1);

    println!("total {}", a + b);
}
`,
    ask: '`sleep` pauses the program for a time. `Duration::from_secs(secs)` makes that time: `secs` seconds. The two jobs do not need each other, and they run one after the other. About how many seconds does this program take? How could it take only one?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'in the new thread\nanswer 42\n' },
      code: r`use std::thread;

fn main() {
    let handle = thread::spawn(|| {
        println!("in the new thread");
        21 * 2
    });

    let answer = handle.join().unwrap();
    println!("answer {}", answer);
}
`,
      read: [
        '`thread::spawn` takes a closure and starts it on a new thread. It returns at once with a `JoinHandle`, and main keeps going. A `move` before the closure (`move ||`) gives it the values it uses; part 2 says why.',
        '`handle.join()` makes main wait until the new thread has finished. It returns a `Result` holding what the closure returned, so `unwrap` gives the 42.',
        'The line in the thread prints before `answer 42` because main only prints after `join` returned. That order is fixed. Without `join` it would not be.',
      ],
      words: [
        ['thread', 'One line of work inside a running program. Your program already has one, `main`. [[b:`spawn` starts another]], which runs at the same time as main.'],
        ['JoinHandle', 'The ticket you get from `spawn`. You keep it, and later you call `join` on it to wait for the thread and get its result.'],
      ] },
    { id: 'w2', text: true,
      code: `step  main                               t1 (the new thread)
1     calls spawn, keeps the handle      starts
2     calls handle.join(), now waits     prints "in the new thread"
3     (waiting)                          returns 42, ends
4     join gives Ok(42), unwrap -> 42
5     prints "answer 42"

fixed:      the t1 line is before "answer 42"  (main waited at step 2)
not fixed:  what main would print between step 1 and step 2, if it printed
`,
      read: [
        'Read down one column to follow one thread. Read across a row to see what both do at the same step.',
        'At step 2 main stops and waits. Until `join` returns, main cannot print the answer, so the answer line is last.',
        'The `fixed` row says what is [[b:the same on every run]]. In this chapter a question only ever asks about that part.',
      ],
      words: [] },
    { id: 'w3', text: true, unchecked: true,
      code: `use std::thread;

fn main() {
    thread::spawn(|| {
        println!("hello from the thread");
    });

    println!("main is done");
}

run 1:  main is done
run 2:  main is done
        hello from the thread
(two real runs on this Mac, 2026-11-18, same program, no join)
`,
      read: [
        'This program never calls `join`. Main ends right after its own print, and when main ends the whole program ends, even if the other thread is not finished.',
        'In run 1 the thread never got to print. In run 2 it did. The program is the same; the timing is not.',
        'So this chapter only asks about the order of lines after a `join`. Without `join`, the order can change from run to run.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '43\n' },
      code: r`use std::thread;

fn main() {
    let h = thread::spawn(|| 6 * 7);
    let n = h.join().unwrap();

    println!("{}", n + 1);
}
`,
      ask: 'What does this program print?',
      options: ['42', '43', 'Nothing: main ends before the thread finishes', 'It does not compile: a thread cannot give back a value'], answer: 1,
      say: 'The closure returns 6 * 7 = 42. `join` waits for it and `unwrap` gives the 42, so main prints 42 + 1 = 43. A thread can return a value, and `join` is how you get it.',
      twin: {
        id: 'q1t', expect: { stdout: '30\n' },
        code: r`use std::thread;

fn main() {
    let h = thread::spawn(|| 10 + 5);
    let n = h.join().unwrap();

    println!("{}", n * 2);
}
`,
        ask: 'What does this program print?',
        options: ['15', '30', 'Nothing: the value is lost when the thread ends', 'It does not compile: join must be called before spawn'], answer: 1,
        say: 'The thread returns 10 + 5 = 15. `join` gives it back and main prints 15 * 2 = 30.' } },
    { id: 'q2', expect: { stdout: 'a\nb\nc\n' },
      code: r`use std::thread;

fn main() {
    let h = thread::spawn(|| {
        println!("a");
        println!("b");
    });

    h.join().unwrap();
    println!("c");
}
`,
      ask: 'What does this program print, and is the order the same on every run?',
      options: ['a, b, c, in this order on every run', 'c may come first: main and the thread race', 'Only c: main ends before the thread prints', 'a and b in any order, then c'], answer: 0,
      say: '`join` makes main wait until the thread has finished, so both thread lines come before `c`. Inside one thread the lines keep their order. After `join` everything is fixed.' },
  ],
  rules: [
    '`thread::spawn(closure)` starts the closure on a new thread and returns a [[JoinHandle]] at once.',
    '`handle.join()` [[waits]] for the thread and returns a `Result` with what the closure returned. `unwrap` it.',
    'When main ends, the program ends, even if a thread is still running. Call `join` to wait.',
    'Only what happens after `join` has a fixed order. Without `join` the lines can come in any order, or not at all.',
    '`E0308` = the types do not match. `join()` gives a `Result`, not the value inside it.',
  ],
  codes: [
    '`E0308` = a value has a different type than the one asked for. Here `join()` gives a `Result`, not an `i32`.',
  ],
  bug: {
    id: 'b1', title: 'The handle is not the number', expect: 'E0308',
    brief: 'The program should print the answer of the thread, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::thread;

fn main() {
    let handle = thread::spawn(|| 21 * 2);
    let n: i32 = handle.join();

    println!("{}", n);
}
`,
    options: [
      { label: 'Change the type to `let n: u32`', patch: [['let n: i32', 'let n: u32']],
        why: 'The error is not about which number type. `join()` gives a `Result`, and a `Result` is not a number of any kind.' },
      { label: 'Write `handle.join().unwrap()`', patch: [['handle.join();', 'handle.join().unwrap();']], expect: { stdout: '42\n' }, correct: true,
        why: '`join()` gives a `Result` because the thread may have failed. [[`unwrap` takes the value out]], so `n` is an `i32` and the type matches.' },
      { label: 'Skip `join` and write `let n: i32 = handle`', patch: [['handle.join();', 'handle;']],
        why: 'A `JoinHandle` is only the ticket for the result. It is not a number, so the types still do not match, and nothing waits for the thread.' },
      { label: 'Write `handle.join()?`', patch: [['handle.join();', 'handle.join()?;']],
        why: '`?` can only be used in a function that returns a `Result` or an `Option`, and `main` here returns nothing. It would not compile either.' },
    ],
  },
  sum: {
    ask: 'In your own words: what do `thread::spawn`, which runs a closure on a new thread, and `join`, which waits for that thread, do? Which part of the output is in a fixed order?',
    ref: '`thread::spawn` starts a closure on a new thread and returns a JoinHandle at once, so main keeps going. `join` makes main wait until the thread has finished and gives back a Result with what the closure returned. Only what is printed or computed after `join` has a fixed order; before it, the lines of main and of the thread can come in any order, and if main ends first the thread may not finish at all.',
    points: ['spawn starts a thread and returns a JoinHandle at once, main keeps going', 'join waits for the thread and returns its result (a Result, so unwrap)', 'only what happens after join is in a fixed order'],
  },
};
