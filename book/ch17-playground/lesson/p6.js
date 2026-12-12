// p6 (17.2): trpl::join! and join_all. Not yet: yield_now, timeout, stream.
const r = String.raw;
module.exports = {
  id: 'p6', brown: '17.2', title: 'join!: run futures together',
  focus: 'trpl::join!(a, b) runs several futures together and waits for all of them; the result is a tuple. join_all does the same for a list of futures of one type. Both run in one place, in turn: join! is not parallel.',
  hook: {
    id: 'h1', expect: { stdout: 'sent 1\nsent 2\nsent 3\ngot 1\ngot 2\ngot 3\n' },
    code: r`use std::time::Duration;

fn main() {
    trpl::run(async {
        let (tx, mut rx) = trpl::channel();

        let sender = async move {
            for n in 1..=3 {
                tx.send(n).unwrap();
                println!("sent {}", n);
                trpl::sleep(Duration::from_millis(50)).await;
            }
        };

        let receiver = async {
            loop {
                match rx.recv().await {
                    Some(n) => println!("got {}", n),
                    None => break,
                }
            }
        };

        sender.await;
        receiver.await;
    });
}
`,
    ask: 'The sender waits 50 ms between its values. The receiver only starts after the sender is completely done, so all the `sent` lines come first. How could you run the two blocks together, so each `got` line appears while the sender is still working?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'sent 1\ngot 1\nsent 2\ngot 2\nsent 3\ngot 3\n' },
      code: r`use std::time::Duration;

fn main() {
    trpl::run(async {
        let (tx, mut rx) = trpl::channel();

        let sender = async move {
            for n in 1..=3 {
                tx.send(n).unwrap();
                println!("sent {}", n);
                trpl::sleep(Duration::from_millis(50)).await;
            }
        };

        let receiver = async {
            loop {
                match rx.recv().await {
                    Some(n) => println!("got {}", n),
                    None => break,
                }
            }
        };

        trpl::join!(sender, receiver);
    });
}
`,
      read: [
        '`trpl::join!(a, b)` takes the futures, runs them together and waits until [[b:all of them]] are finished. The sender and the receiver are now both under way at the same time.',
        'Each time the sender sleeps, the receiver gets its turn and prints. When the sender ends, `tx` is dropped, `recv` gives `None` and the receiver ends too. Then `join!` is done.',
        'The order is fixed here because `join!` always gives the futures their turn in the order you wrote them: sender first, then receiver.',
      ],
      words: [
        ['join!', '`trpl::join!(a, b)` runs the futures together and waits for [[b:all of them]]. The result is a tuple with one result per future, in the order you wrote them.'],
      ] },
    { id: 'w2', expect: { stdout: '[2, 4, 6]\n' },
      code: r`async fn double(n: i32) -> i32 {
    trpl::sleep(std::time::Duration::from_millis(10)).await;
    n * 2
}

fn main() {
    trpl::run(async {
        let futures = vec![double(1), double(2), double(3)];
        let results = trpl::join_all(futures).await;

        println!("{:?}", results);
    });
}
`,
      read: [
        '`trpl::join_all` takes a `Vec` of futures and waits for all of them. The answer is a `Vec` of their results, in the order of the list.',
        'All the futures in the list must have the [[b:same type]]. Three calls of the same `async fn` do: each call makes a future of the same kind. Different async blocks would not.',
        'Like `join!`, `join_all` runs the futures together in one place, in turn. It is not three threads, so it is not parallel.',
      ],
      words: [
        ['join_all', 'Waits for every future in a `Vec` and gives back a `Vec` of their results. The futures must all be of one type.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'a1\na2\nb1\nb2\n' },
      code: r`fn main() {
    trpl::run(async {
        let a = async {
            println!("a1");
            println!("a2");
        };
        let b = async {
            println!("b1");
            println!("b2");
        };

        trpl::join!(a, b);
    });
}
`,
      ask: 'What does this program print?',
      options: ['a1, a2, b1, b2', 'a1, b1, a2, b2', 'b1, b2, a1, a2', 'The order changes from run to run'], answer: 0,
      say: '`join!` gives `a` its turn first. `a` has no `.await`, so it never pauses: it runs to its end, and only then does `b` get its turn. Without any `.await` inside it, nothing switches, so the order is a1, a2, b1, b2 on every run.',
      twin: {
        id: 'q1t', expect: { stdout: 'x1\nx2\nx3\ny1\n' },
        code: r`fn main() {
    trpl::run(async {
        let x = async {
            println!("x1");
            println!("x2");
            println!("x3");
        };
        let y = async {
            println!("y1");
        };

        trpl::join!(x, y);
    });
}
`,
        ask: 'What does this program print?',
        options: ['x1, x2, x3, y1', 'x1, y1, x2, x3', 'y1, x1, x2, x3', 'The order changes from run to run'], answer: 0,
        say: '`x` is first in the `join!` and never pauses, so all three of its lines come before `y` gets a turn.' } },
    { id: 'q2', text: true,
      code: `let a = async { sleep 100 ms, then print "a" };
let b = async { sleep 100 ms, then print "b" };
trpl::join!(a, b);`,
      ask: 'About how long does this take, and why is `join!` not parallel?',
      options: ['About 100 ms: both waits overlap, but the futures only take turns in one place', 'About 200 ms: join! runs them one after the other', 'About 100 ms, because join! starts a thread for each future', 'About 50 ms: join! splits each wait in two'], answer: 0,
      say: 'While `a` waits, `b` gets its turn and starts its own wait, so the two waits overlap and the total is about 100 ms. No thread is started: both futures live in one place and take turns. The waiting overlaps; nothing computes at the same moment.' },
  ],
  rules: [
    '`trpl::join!(a, b)` runs the futures together and waits for all of them. The answer is a tuple, one result per future.',
    '`trpl::join_all(vec).await` does the same for a `Vec` of futures of one type and gives a `Vec` of results.',
    '`join!` gives the futures their turns in the order you wrote them. A future that never reaches an `.await` runs to its end before the next one starts.',
    '`join!` is not parallel: the waits overlap, but the futures take turns in one place.',
    '`E0308` = a type does not match. `join!(a, b)` gives a tuple, not a single value.',
  ],
  codes: [
    '`E0308` = a value has a different type than the one asked for. Here `join!(a, b)` is a tuple of two numbers, not one number.',
  ],
  bug: {
    id: 'b1', title: 'Two results, one number', expect: 'E0308',
    brief: 'The program should add the two results, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`async fn ten() -> i32 {
    10
}

async fn five() -> i32 {
    5
}

fn main() {
    trpl::run(async {
        let total: i32 = trpl::join!(ten(), five());

        println!("{}", total);
    });
}
`,
    options: [
      { label: 'Write `.await` after the `join!`', patch: [['trpl::join!(ten(), five());', 'trpl::join!(ten(), five()).await;']],
        why: '`join!` already waits for the futures, and what it gives back is a tuple, which is not a future. A second `.await` would be an error of its own.' },
      { label: 'Take the tuple apart: `let (a, b) = trpl::join!(ten(), five());` and add `a + b`', patch: [['let total: i32 = trpl::join!(ten(), five());', 'let (a, b) = trpl::join!(ten(), five());\n        let total = a + b;']], expect: { stdout: '15\n' }, correct: true,
        why: '[[`join!` gives a tuple]] with one result per future, here `(10, 5)`. Taking it apart into two numbers lets you add them, and the type of `total` is then a plain `i32`.' },
      { label: 'Change the type to `let total: u32`', patch: [['let total: i32', 'let total: u32']],
        why: 'The problem is not which number type it is. What comes back is a tuple of two numbers, and no number type can hold a tuple.' },
      { label: 'Use `trpl::join_all` with the two calls written one after the other', patch: [['trpl::join!(ten(), five())', 'trpl::join_all(ten(), five())']],
        why: '`join_all` takes one `Vec` of futures, not two separate futures. And its result would be a `Vec` of numbers, which is not one number either.' },
    ],
  },
  sum: {
    ask: 'In your own words: what do join! and join_all do, what do they give back, and why are they not parallel?',
    ref: 'join! runs several futures together and waits until all of them are finished; it gives back a tuple with one result per future, in the order written. join_all does the same for a Vec of futures of the same type and gives back a Vec of results. They are not parallel because the futures all live in one place and take turns: while one waits, another can run, so waits overlap, but nothing runs at the same moment.',
    points: ['join! runs futures together, waits for all, and returns a tuple of results', 'join_all does it for a Vec of futures of one type and returns a Vec', 'not parallel: futures take turns in one place, only the waits overlap'],
  },
};
