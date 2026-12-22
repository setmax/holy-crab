// p5 (17.2): trpl::channel, tx.send, rx.recv().await in a loop + match. The loop ends when every sender is dropped. Not yet: join!, yield_now, timeout.
const r = String.raw;
module.exports = {
  id: 'p5', brown: '17.2', title: 'An async channel: recv().await',
  focus: 'trpl::channel works like the channel of chapter 16, but receiving is a future: rx.recv().await waits without blocking the thread. It gives Some(value), and None only when every sender is gone.',
  hook: {
    id: 'h1', expect: { stdout: 'got 1\ngot 2\ngot 3\n' },
    code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        for n in 1..=3 {
            tx.send(n).unwrap();
        }
    });

    for got in rx {
        println!("got {}", got);
    }
}
`,
    ask: 'This is the thread channel of chapter 16. While `rx` waits for the next value, the whole main thread is stuck: nothing else can run. In async code a waiting receiver should only pause its own future. What do you think has to change in the receiving line?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'got 1\ngot 2\ngot 3\n' },
      code: r`fn main() {
    trpl::run(async {
        let (tx, mut rx) = trpl::channel();

        trpl::spawn_task(async move {
            for n in 1..=3 {
                tx.send(n).unwrap();
            }
        });

        loop {
            match rx.recv().await {
                Some(n) => println!("got {}", n),
                None => break,
            }
        }
    });
}
`,
      read: [
        '`trpl::channel()` gives a sender and a receiver, like `mpsc::channel`. `tx.send(n)` is a normal call: it does not wait, it just puts the value in. The receiver must be `mut` because receiving changes it.',
        '`rx.recv().await` is a future. It waits for the next value without blocking the thread, and gives `Some(value)`, or `None` when nothing more can ever arrive.',
        'The task owns `tx` (`async move`). When the task ends, `tx` is dropped, `recv` gives `None`, and the loop ends. [[b:The loop only ends when every sender is gone.]]',
      ],
      words: [
        ['trpl::channel', 'A channel for async code. `send` is a plain call and `recv().await` waits for the next value, giving `Some(value)` or `None`.'],
      ] },
    { id: 'w2', text: true,
      code: `step  the task (owns tx)       the receiver block (rx)
1     starts, sends 1, 2, 3    recv().await: waits, nothing there yet
2     ends: tx is dropped      gets Some(1), prints "got 1"
3                              gets Some(2), prints "got 2"
4                              gets Some(3), prints "got 3"
5                              recv().await: no value, no sender left
6                              gets None, the loop breaks

fixed:      got 1, got 2, got 3 in this order, then the loop ends  (one sender, values keep their order)
not fixed:  when the task runs its sends compared with the first recv
`,
      read: [
        'Read the left column for the sender and the right column for the receiver. The sends go in the order 1, 2, 3, and the receiver sees that same order.',
        'At step 5 the receiver asks again. Since `tx` is gone and the queue is empty, no value will ever come, so the answer is `None`.',
        'The `fixed` row says what is the same on every run: the order of the values, and that the loop ends. The step where the two columns meet can change.',
      ],
      words: [] },
    { id: 'w3', text: true, unchecked: true,
      code: `fn main() {
    trpl::run(async {
        let (tx, mut rx) = trpl::channel();

        tx.send(1).unwrap();
        tx.send(2).unwrap();
        tx.send(3).unwrap();

        loop {
            match rx.recv().await {
                Some(n) => println!("got {}", n),
                None => break,
            }
        }
        println!("done");
    });
}

output:  got 1
         got 2
         got 3
         (nothing more: the program was still running after 3 seconds and was stopped)
(real run on this Mac, 2026-11-18)
`,
      read: [
        'Here `tx` is not moved into a task. It stays alive in the same block as the receiver, so a sender still exists while the loop waits.',
        'After the third value `recv().await` waits for a fourth one. The only sender could send it, so the channel is not finished and `None` never comes. `done` is never printed.',
        'This is the usual async hang: a receive loop only ends when [[b:every sender has been dropped]], including the one you kept yourself.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'got 10\ngot 20\ntotal 30\n' },
      code: r`fn main() {
    trpl::run(async {
        let (tx, mut rx) = trpl::channel();

        trpl::spawn_task(async move {
            tx.send(10).unwrap();
            tx.send(20).unwrap();
        });

        let mut total = 0;
        loop {
            match rx.recv().await {
                Some(n) => {
                    println!("got {}", n);
                    total += n;
                }
                None => break,
            }
        }
        println!("total {}", total);
    });
}
`,
      ask: 'What does this program print?',
      options: ['got 10, got 20, total 30', 'total 0 only: the loop ends before the task sends', 'The program never finishes: the receiver waits for a third value', 'It does not compile: the receiver must not be mut'], answer: 0,
      say: 'The task owns the only sender. It sends 10 and 20 and then ends, which drops `tx`. The receiver gets 10, then 20, then `None`, so the loop ends and `total 30` is printed.',
      twin: {
        id: 'q1t', expect: { stdout: 'word hi\nword there\ncount 2\n' },
        code: r`fn main() {
    trpl::run(async {
        let (tx, mut rx) = trpl::channel();

        trpl::spawn_task(async move {
            tx.send("hi").unwrap();
            tx.send("there").unwrap();
        });

        let mut count = 0;
        loop {
            match rx.recv().await {
                Some(word) => {
                    println!("word {}", word);
                    count += 1;
                }
                None => break,
            }
        }
        println!("count {}", count);
    });
}
`,
        ask: 'What does this program print?',
        options: ['word hi, word there, count 2', 'count 0 only', 'The program never finishes: the receiver waits for a third word', 'It does not compile: a channel cannot carry text'], answer: 0,
        say: 'The task owns the only sender, sends two words and ends, so `tx` is dropped. The receiver gets both words in order, then `None`, and prints `count 2`.' } },
    { id: 'q2', text: true,
      code: `let (tx, mut rx) = trpl::channel();
let tx2 = tx.clone();

spawn_task(async move { tx.send(1).unwrap(); });
spawn_task(async move { tx2.send(2).unwrap(); });

loop {
    match rx.recv().await {
        Some(n) => println!("got {}", n),
        None => break,
    }
}`,
      ask: 'Both tasks have sent their value and ended. When does the loop end?',
      options: ['When both senders are dropped: here, as soon as both tasks end', 'As soon as the first task has sent its value', 'Never: a cloned sender keeps the channel open forever', 'After exactly two values, whether or not a sender is left'], answer: 0,
      say: 'The channel is finished when [[b:every]] sender is gone. `tx` was moved into the first task and `tx2` into the second, so both drop when their task ends. Then `recv` gives `None` and the loop ends. One alive sender would keep it waiting.' },
  ],
  rules: [
    '`let (tx, mut rx) = trpl::channel();` gives a sender and a receiver. `tx.send(v).unwrap()` is a plain call; the receiver must be `mut`.',
    '`rx.recv().await` waits for the next value without blocking the thread. It gives `Some(v)`, or `None` when no value can ever come.',
    'Read with `loop { match rx.recv().await { Some(v) => .., None => break } }`.',
    'The loop ends only when [[every sender is dropped]]. A sender you keep in the same block keeps the loop waiting forever.',
    '`E0382` = a value was moved and then used again. `send(val)` moves `val` into the channel.',
  ],
  codes: [
    '`E0382` = a value was used after it was moved. `tx.send(val)` takes ownership of `val`, so it cannot be used after it was sent.',
  ],
  bug: {
    id: 'b1', title: 'Used after it was sent', expect: 'E0382',
    brief: 'The program should send a greeting and then print what it sent, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    trpl::run(async {
        let (tx, mut rx) = trpl::channel();

        let val = String::from("hi");
        tx.send(val).unwrap();
        println!("sent {}", val);

        drop(tx);
        match rx.recv().await {
            Some(got) => println!("got {}", got),
            None => println!("nothing"),
        }
    });
}
`,
    options: [
      { label: 'Write `tx.send(val).await.unwrap()`', patch: [['tx.send(val).unwrap();', 'tx.send(val).await.unwrap();']],
        why: '`send` is a plain call: it gives a `Result`, not a future, so there is nothing to await. And `val` would still be moved into the channel by the call.' },
      { label: 'Make `val` mutable: `let mut val`', patch: [['let val', 'let mut val']],
        why: '`mut` is about changing a value. The problem is ownership: after `send` the `String` belongs to the channel, whether `val` is mutable or not.' },
      { label: 'Send a copy: `tx.send(val.clone()).unwrap()`', patch: [['tx.send(val).unwrap();', 'tx.send(val.clone()).unwrap();']], expect: { stdout: 'sent hi\ngot hi\n' }, correct: true,
        why: '`send` takes ownership of what it is given. [[`clone` makes a second `String`]], the copy goes into the channel, and `val` is still ours to print.' },
      { label: 'Move the `println!` below `rx.recv().await`', patch: [['println!("sent {}", val);\n\n        drop(tx);', 'drop(tx);'], ['None => println!("nothing"),\n        }', 'None => println!("nothing"),\n        }\n        println!("sent {}", val);']],
        why: 'The line would still use `val` after it was moved into the channel. Where in the code the print stands does not change that the `String` is gone.' },
    ],
  },
  sum: {
    ask: 'In your own words: how do you receive from an async channel, what does recv give back, and when does the receiving loop end?',
    ref: 'You call rx.recv().await in a loop. It waits for the next value without blocking the thread, and gives Some(value) when there is one or None when no value can ever come. The loop ends when it gets None, which only happens when every sender has been dropped; a sender that is still alive, even one kept in the same block, keeps the loop waiting forever.',
    points: ['rx.recv().await waits for the next value without blocking the thread and gives Some(value)', 'it gives None when no value can ever come', 'the loop only ends when every sender is dropped, a sender you keep alive makes it hang'],
  },
};
