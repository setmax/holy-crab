// p4 (16.2): mpsc::channel, send, recv. New ids: channel-mpsc. Not yet: for x in rx / tx.clone (p5), Mutex, Arc, Send.
const r = String.raw;
module.exports = {
  id: 'p4', brown: '16.2', title: 'A channel: sending values between threads',
  focus: 'A channel has two ends. One thread puts a value in with send, another takes it out with recv. send moves the value, so the sender cannot use it afterwards.',
  hook: {
    id: 'h1', expect: { stdout: '[10, 20, 30]\n' },
    code: r`use std::thread;

fn main() {
    let handle = thread::spawn(|| {
        let mut made = Vec::new();

        for n in 1..=3 {
            made.push(n * 10);
        }

        made
    });

    let made = handle.join().unwrap();
    println!("{:?}", made);
}
`,
    ask: 'The thread makes three values, but main only gets them at the very end, all at once, after `join`. What if main wants each value as soon as it is made, while the thread is still busy? What would the thread need, besides its return value?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'got hi\n' },
      code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        tx.send(String::from("hi")).unwrap();
    });

    let got = rx.recv().unwrap();
    println!("got {}", got);
}
`,
      read: [
        '`mpsc::channel()` makes a channel and gives back two ends: `tx` to send with and `rx` to receive with. `tx` moves into the thread, `rx` stays in main.',
        '`tx.send(value)` puts the value into the channel and [[b:moves it]]: the thread no longer owns the `String`. `rx.recv()` waits until a value arrives and hands it to main.',
        'Both calls give a `Result`, so both get an `unwrap`. Main prints only after `recv` returned, so the order of the output is fixed without a `join`.',
      ],
      words: [
        ['channel', 'A pipe between threads. One end puts values in, the other end takes them out, in the order they went in.'],
        ['mpsc', 'The name of the module. It stands for [[b:multiple producer, single consumer]]: many threads may send, but only one place receives. You see many senders in the next part.'],
      ] },
    { id: 'w2', text: true,
      code: `step  main                           t1
1     channel() -> tx, rx
2     spawn(move || closure)         t1 owns tx
3     rx.recv(): waits               send("hi"): the String leaves t1
4     recv gives Ok("hi")
5     prints "got hi"

fixed:  "got hi" is printed after the value arrived,
        so nothing but the order of steps 3-5 matters.
`,
      read: [
        'The channel is the only thing the two threads share. The `String` is not shared: it travels from `t1` to main.',
        'At step 3 main waits at `recv` until `t1` sends. That wait is what puts the print at the end.',
        'After step 3 `t1` has no `hi` any more. It was moved, like a value passed to a function.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '43\n' },
      code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let answer = 6 * 7;
        tx.send(answer).unwrap();
    });

    println!("{}", rx.recv().unwrap() + 1);
}
`,
      ask: 'What does this program print?',
      options: ['42', '43', 'Nothing: main does not wait for the thread', 'It does not compile: a channel can only send a String'], answer: 1,
      say: '`recv` waits until the thread has sent 42, so main prints 42 + 1 = 43. A channel can carry any type, here an `i32`.',
      twin: {
        id: 'q1t', expect: { stdout: 'ok!\n' },
        code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        tx.send(String::from("ok")).unwrap();
    });

    println!("{}!", rx.recv().unwrap());
}
`,
        ask: 'What does this program print?',
        options: ['ok', 'ok!', '!', 'It does not compile: tx was moved into the closure'], answer: 1,
        say: 'The thread sends "ok", main waits for it and prints it with an "!" after it. `tx` is meant to move into the closure: the thread is the sender.' } },
    { id: 'q2', expect: { stdout: '1\n2\n3\n' },
      code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        tx.send(1).unwrap();
        tx.send(2).unwrap();
        tx.send(3).unwrap();
    });

    println!("{}", rx.recv().unwrap());
    println!("{}", rx.recv().unwrap());
    println!("{}", rx.recv().unwrap());
}
`,
      ask: 'What does this program print, and is the order the same on every run?',
      options: ['1, 2, 3, in this order on every run', '3, 2, 1: the last value sent comes out first', 'The three numbers in an order that changes from run to run', 'Only 1: the first recv takes everything'], answer: 0,
      say: 'One sender keeps its order: values come out in the order they went in, so main prints 1, 2, 3 every time. Each `recv` takes one value.' },
  ],
  rules: [
    '`mpsc::channel()` gives two ends: [[`tx`]] sends and [[`rx`]] receives. `tx` usually moves into a thread.',
    '`tx.send(value)` [[moves]] the value into the channel. The sender cannot use it afterwards.',
    '`rx.recv()` waits for a value and gives a `Result`. `unwrap` it.',
    'Values from one sender come out in the order they went in.',
    '`E0382` = a value was used after it moved. `send` moves it.',
  ],
  codes: [
    '`E0382` = a value was used after it moved. Here `send` moved it into the channel.',
  ],
  bug: {
    id: 'b1', title: 'Using a value after sending it', expect: 'E0382',
    brief: 'The thread should print the value and main should print what it got, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let val = String::from("hi");
        tx.send(val).unwrap();
        println!("val is {}", val);
    });

    println!("got {}", rx.recv().unwrap());
}
`,
    options: [
      { label: 'Write `let mut val`', patch: [['let val', 'let mut val']],
        why: '`mut` lets `val` change. It does not stop `send` from taking `val` away. The `String` is still gone after the send.' },
      { label: 'Print `val` before the send', patch: [['        tx.send(val).unwrap();\n        println!("val is {}", val);', '        println!("val is {}", val);\n        tx.send(val).unwrap();']], expect: { stdout: 'val is hi\ngot hi\n' }, correct: true,
        why: '`send` [[moves the value]], so every use of `val` must come before it. Printing first uses `val` while the thread still owns it.' },
      { label: 'Give the channel a reference: `tx.send(&val)`', patch: [['tx.send(val)', 'tx.send(&val)']],
        why: 'A reference to `val` would travel to main, but `val` lives inside the thread and is dropped when the thread ends. The reference would point at nothing.' },
      { label: 'Move the `println!` into main', patch: [['        println!("val is {}", val);\n', ''], ['println!("got {}", rx.recv().unwrap());', 'println!("got {}", rx.recv().unwrap());\n    println!("val is {}", val);']],
        why: '`val` is a local variable of the thread. Main has no `val`, so it cannot print it.' },
    ],
  },
  sum: {
    ask: 'In your own words: how does a channel pass a value from a thread to main, and what happens to the value in the sending thread?',
    ref: 'mpsc::channel() gives two ends. The sending thread calls tx.send(value), and main calls rx.recv(), which waits until a value arrives. send moves the value into the channel, so the sender cannot use it afterwards; main receives it and now owns it. Values from one sender come out in the order they were sent.',
    points: ['a channel has a sending end (tx) and a receiving end (rx), recv waits for a value', 'send moves the value, so the sender cannot use it afterwards', 'one sender keeps its order'],
  },
};
