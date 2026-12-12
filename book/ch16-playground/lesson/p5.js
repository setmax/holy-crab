// p5 (16.2 many): for x in rx, tx.clone(), when the receive loop ends. No new concept id.
const r = String.raw;
module.exports = {
  id: 'p5', brown: '16.2', title: 'Many values, many senders',
  focus: 'for x in rx takes values until every sender is gone. tx.clone() gives another sender. One sender that stays alive in main makes the loop wait forever.',
  hook: {
    id: 'h1', expect: { stdout: '1\n2\n3\n' },
    code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        for n in 1..=3 {
            tx.send(n).unwrap();
        }
    });

    println!("{}", rx.recv().unwrap());
    println!("{}", rx.recv().unwrap());
    println!("{}", rx.recv().unwrap());
}
`,
    ask: 'Main calls `recv` exactly three times because it knows the thread sends three values. What if main does not know how many will come? When should it stop asking?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'got 10\ngot 20\ngot 30\n' },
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
        println!("got {}", got);
    }
}
`,
      read: [
        '`for got in rx` treats the receiver like a list: each round takes the next value, waiting if none is there yet.',
        'The loop ends when [[b:every sender is gone]]. The only `tx` moved into the thread, and when the thread ends its closure is dropped, and the `tx` with it.',
        'So the loop stops by itself after 30. Main did not have to know the count.',
      ],
      words: [] },
    { id: 'w2', expect: { stdout: '[1, 2, 3, 11, 12, 13]\n' },
      code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    let tx2 = tx.clone();

    thread::spawn(move || {
        for n in 1..=3 {
            tx.send(n).unwrap();
        }
    });

    thread::spawn(move || {
        for n in 11..=13 {
            tx2.send(n).unwrap();
        }
    });

    let mut all = Vec::new();
    for got in rx {
        all.push(got);
    }

    all.sort();
    println!("{:?}", all);
}
`,
      read: [
        '`tx.clone()` makes a second sender into the [[b:same]] channel. Each thread gets its own sender, and `rx` receives from both.',
        'Both senders were moved into threads, so main holds none. When both threads end, every sender is gone and the loop stops.',
        'The two threads send at the same time, so the values can arrive mixed. Main sorts the list, and then the output is the same on every run.',
      ],
      words: [] },
    { id: 'w3', text: true,
      code: `senders alive            what for got in rx does

main has tx, t1 has tx2   waits (a sender exists)
t1 ends                   main's tx is still alive: waits
main drops tx             no sender left: the loop ends

main moved tx into t1
t1 ends                   no sender left: the loop ends

rule: the loop ends only when EVERY sender is gone, clones included
`,
      read: [
        'The receiver cannot tell "no more values will come" from "a value may still come". It only knows whether a sender still exists.',
        'A sender kept in main counts too, even if main never sends. That is the usual way for the loop to wait forever.',
        'Fix it by moving the sender into a thread, or by calling `drop(tx)` in main before the loop (`drop` is from chapter 15).',
      ],
      words: [] },
    { id: 'w4', text: true,
      code: `let (tx, rx) = mpsc::sync_channel(2);   // room for 2 waiting values

tx.send(1).unwrap();                     // fits
tx.send(2).unwrap();                     // fits: the channel is full now
tx.send(3).unwrap();                     // waits for a recv

tx.try_send(3)                           // never waits: Err when full

rule: a plain channel never fills up; a sync_channel can
`,
      read: [
        'A [[sync_channel]] has a limit: it holds at most 2 waiting values here. The third `send` has no room, so it waits until a `recv` takes one. With only main running, that `recv` never comes, and the program waits forever, like the loop above.',
        '[[try_send]] is the version that never waits. When the channel is full it gives back `Err` at once and the value is not sent.',
        'A size of 0 means no room at all: each `send` waits until a `recv` takes it. The limit keeps a fast sender from running far ahead of a slow receiver.',
      ],
      words: [
        ['sync_channel', 'Like `channel()`, but with a limit. The number is how many values may wait in the channel at once.'],
        ['try_send', 'A send that never waits. If the channel is full, it gives back `Err` at once.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '8\n' },
      code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    for id in 0..2 {
        let tx = tx.clone();
        thread::spawn(move || {
            for n in 0..4 {
                tx.send(id * 100 + n).unwrap();
            }
        });
    }

    drop(tx);

    let mut count = 0;
    for _got in rx {
        count += 1;
    }

    println!("{}", count);
}
`,
      ask: 'What does this program print?',
      options: ['8', '4', '2', 'Nothing: the loop never ends'], answer: 0,
      say: 'Two threads send four values each, so 8 values arrive. `drop(tx)` removes the last sender in main, so when both threads end the loop stops. The count is 8 on every run.',
      twin: {
        id: 'q1t', expect: { stdout: '6\n' },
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
    for _got in rx {
        count += 1;
    }

    println!("{}", count);
}
`,
        ask: 'What does this program print?',
        options: ['3', '6', '30', 'Nothing: the loop never ends'], answer: 1,
        say: 'Three threads send two values each, so 6 values arrive. The last sender in main is dropped, so the loop ends after the threads finish.' } },
    { id: 'q2', expect: { stdout: '[1, 2, 3]\n' },
      code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    let tx2 = tx.clone();

    thread::spawn(move || {
        tx.send(3).unwrap();
        tx.send(1).unwrap();
    });

    thread::spawn(move || {
        tx2.send(2).unwrap();
    });

    let mut got = Vec::new();
    for n in rx {
        got.push(n);
    }

    got.sort();
    println!("{:?}", got);
}
`,
      ask: 'What does this program print?',
      options: ['[1, 2, 3]', '[3, 1, 2]', 'The three numbers in an order that changes from run to run', 'Nothing: the loop never ends'], answer: 0,
      say: 'All three values arrive, in an order that can change, and `sort` puts them in order, so the output is always [1, 2, 3]. Both senders moved into threads, so the loop ends when they finish.' },
  ],
  rules: [
    '`for x in rx` takes values one by one and waits for the next. It ends when [[every sender is gone]].',
    '`tx.clone()` makes another sender into the same channel: many threads can send, one `rx` receives.',
    'Values from two senders arrive in any order. Sort them, or count them, before you print.',
    'A sender kept alive in main makes the loop wait forever. Move it into a thread or `drop(tx)`.',
  ],
  codes: [],
  bug: {
    id: 'b1', title: 'The loop that never ends', expect: { hang: true },
    brief: 'The program should print the sum of the values from two threads. It builds, but then it never prints anything. Read what the program does first, then pick the fix.',
    code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    for id in 1..=2 {
        let tx = tx.clone();
        thread::spawn(move || {
            tx.send(id).unwrap();
        });
    }

    let mut total = 0;
    for got in rx {
        total += got;
    }

    println!("{}", total);
}
`,
    options: [
      { label: 'Call `rx.recv()` only once', patch: [['    let mut total = 0;\n    for got in rx {\n        total += got;\n    }', '    let total = rx.recv().unwrap();']],
        why: 'The program would finish, but it only reads one value, and which one is not fixed. The sum would be 1 or 2, not 3.' },
      { label: 'Write `drop(tx)` before the loop', patch: [['    let mut total = 0;', '    drop(tx);\n\n    let mut total = 0;']], expect: { stdout: '3\n' }, correct: true,
        why: 'The original `tx` is still alive in main, so the receiver thinks a sender may still send. [[`drop(tx)` removes the last sender]], so the loop ends once both threads are done.' },
      { label: 'Join each thread right after starting it', patch: [['        thread::spawn(move || {\n            tx.send(id).unwrap();\n        });', '        let handle = thread::spawn(move || {\n            tx.send(id).unwrap();\n        });\n        handle.join().unwrap();']],
        why: 'Waiting for the threads does not remove the sender that main holds. The loop would still wait for it.' },
      { label: 'Use one `rx.try_recv()` instead of the loop', patch: [['    let mut total = 0;\n    for got in rx {\n        total += got;\n    }', '    let total = rx.try_recv().unwrap_or(0);']],
        why: '`try_recv` does not wait for a value; it looks once and gives up. The threads may not have sent anything yet, so the total may be 0, 1 or 2, never reliably 3.' },
    ],
  },
  sum: {
    ask: 'In your own words: when does `for x in rx` stop, and what makes it wait forever?',
    ref: 'The loop takes values from the receiver one by one, waiting when there is none, and it ends only when every sender is gone. That includes clones made with tx.clone(). If main keeps a sender alive, even without using it, the receiver cannot know that no more values will come, so the loop waits forever. Moving the sender into a thread or calling drop(tx) fixes it.',
    points: ['for x in rx ends when every sender is gone', 'tx.clone() gives each thread its own sender; clones count too', 'a sender kept in main makes the loop wait forever: move it or drop it'],
  },
};
