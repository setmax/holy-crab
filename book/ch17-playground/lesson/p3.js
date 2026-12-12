// p3 (17.1): trpl::race and Either. Not yet: spawn_task, channel, join!, yield_now, timeout.
const r = String.raw;
module.exports = {
  id: 'p3', brown: '17.1', title: 'trpl::race: the first one to finish wins',
  focus: 'trpl::race takes two futures, runs them together and gives back the result of whichever finishes first, inside an Either. The slower future is thrown away.',
  hook: {
    id: 'h1', expect: { stdout: 'slow answer\nfast answer\n' },
    code: r`use std::time::Duration;

async fn answer(name: &str, ms: u64) -> String {
    trpl::sleep(Duration::from_millis(ms)).await;
    format!("{} answer", name)
}

fn main() {
    trpl::run(async {
        let a = answer("slow", 300).await;
        let b = answer("fast", 30).await;

        println!("{}", a);
        println!("{}", b);
    });
}
`,
    ask: 'Two services answer after 300 ms and after 30 ms. This program waits for both, one after the other. Suppose you only want the first answer that arrives, and you do not care about the other. Which answer would that be? Could the program stop waiting as soon as it has it?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'right fast\n' },
      code: r`use std::time::Duration;
use trpl::Either;

fn main() {
    trpl::run(async {
        let slow = async {
            trpl::sleep(Duration::from_millis(300)).await;
            "left slow"
        };
        let fast = async {
            trpl::sleep(Duration::from_millis(30)).await;
            "right fast"
        };

        match trpl::race(slow, fast).await {
            Either::Left(text) => println!("{}", text),
            Either::Right(text) => println!("{}", text),
        }
    });
}
`,
      read: [
        'An `async { ... }` block is a future too, so `slow` and `fast` are two futures. Nothing has run yet. `trpl::race(slow, fast)` takes both, runs them together and gives back a future; `.await` waits for it.',
        'The answer is an [[Either]]. `Left` holds the result of the first future you passed, `Right` holds the result of the second. Only the one that finished first is there, so you `match` on it.',
        'The 30 ms wait ends first, so the answer is `Right("right fast")`. The 300 ms future is [[b:dropped]]: it is thrown away and its body never gets to the end.',
      ],
      words: [
        ['race', '`trpl::race(a, b)` runs two futures together and gives back the result of [[b:whichever finishes first]]. The other one is dropped.'],
        ['Either', 'An enum with two cases, `Left(x)` and `Right(x)`. Here it says which of the two futures won, and holds its result.'],
      ] },
    { id: 'w2', text: true,
      code: `time      slow (left)            fast (right)
0 ms      starts, waits 300 ms   starts, waits 30 ms
30 ms     still waiting          done, gives "right fast"
          race stops here: it gives Right("right fast")
300 ms    never reached: slow was dropped

fixed:      "right fast" is printed, "left slow" never is  (the gap is 270 ms)
not fixed:  nothing, as long as the two waits differ by 100 ms or more
`,
      read: [
        'Read each column from the top. Both futures start at the same moment: that is the difference to two awaits one after the other.',
        'At 30 ms the fast future is done, so `race` is done. It does not wait for the slow one.',
        'The last row says when this order is safe: when the waits differ by a lot. With waits of 30 ms and 31 ms the winner could change.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'left fast\n' },
      code: r`use std::time::Duration;
use trpl::Either;

fn main() {
    trpl::run(async {
        let a = async {
            trpl::sleep(Duration::from_millis(30)).await;
            "left fast"
        };
        let b = async {
            trpl::sleep(Duration::from_millis(300)).await;
            "right slow"
        };

        match trpl::race(a, b).await {
            Either::Left(text) => println!("{}", text),
            Either::Right(text) => println!("{}", text),
        }
    });
}
`,
      ask: 'What does this program print?',
      options: ['left fast', 'right slow', 'left fast, then right slow', 'It does not compile: the two futures have different types'], answer: 0,
      say: 'The future that waits 30 ms is the first one, so its result comes back as `Left`. The 300 ms future is dropped, so `right slow` is never printed. `race` can take two different futures.',
      twin: {
        id: 'q1t', expect: { stdout: 'second\n' },
        code: r`use std::time::Duration;
use trpl::Either;

fn main() {
    trpl::run(async {
        let first = async {
            trpl::sleep(Duration::from_millis(250)).await;
            "first"
        };
        let second = async {
            trpl::sleep(Duration::from_millis(20)).await;
            "second"
        };

        match trpl::race(first, second).await {
            Either::Left(text) => println!("{}", text),
            Either::Right(text) => println!("{}", text),
        }
    });
}
`,
        ask: 'What does this program print?',
        options: ['second', 'first', 'first, then second', 'Nothing: race waits for both and gives no answer'], answer: 0,
        say: 'The second future is ready after 20 ms and the first one after 250 ms, so the second wins. Only its text is printed.' } },
    { id: 'q2', expect: { stdout: '20\n' },
      code: r`use std::time::Duration;
use trpl::Either;

fn main() {
    trpl::run(async {
        let left = async {
            trpl::sleep(Duration::from_millis(200)).await;
            1
        };
        let right = async {
            trpl::sleep(Duration::from_millis(20)).await;
            2
        };

        let score = match trpl::race(left, right).await {
            Either::Left(n) => n * 100,
            Either::Right(n) => n * 10,
        };
        println!("{}", score);
    });
}
`,
      ask: 'What does this program print?',
      options: ['20', '100', '120', '200'], answer: 0,
      say: 'The right future wins after 20 ms with the value 2. The `Right` arm turns it into 2 * 10 = 20. The left future was dropped, so its arm never runs and 100 is never produced.' },
  ],
  rules: [
    '`trpl::race(a, b).await` runs both futures together and gives back the result of the one that finishes first.',
    'The answer is an `Either`: `Left(x)` if the first future won, `Right(x)` if the second one did. `match` on it.',
    'The loser is dropped: it is thrown away and does not run to its end.',
    'A race is only safe to predict when the waits differ by a clear margin (this book uses 100 ms or more).',
    '`E0308` = a type does not match. `race` gives an `Either`, not the value inside it.',
  ],
  codes: [
    '`E0308` = a value has a different type than the one asked for. Here `race(...).await` is an `Either`, not a number.',
  ],
  bug: {
    id: 'b1', title: 'An Either is not a number', expect: 'E0308',
    brief: 'The program should print the number of the winner, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::time::Duration;
use trpl::Either;

fn main() {
    trpl::run(async {
        let a = async {
            trpl::sleep(Duration::from_millis(200)).await;
            1
        };
        let b = async {
            trpl::sleep(Duration::from_millis(20)).await;
            2
        };

        let n: i32 = trpl::race(a, b).await;
        println!("{}", n);
    });
}
`,
    options: [
      { label: 'Write `.await.unwrap()` after `race(a, b)`', patch: [['trpl::race(a, b).await;', 'trpl::race(a, b).await.unwrap();']],
        why: 'An `Either` is not a `Result`, so it has no `unwrap`. It holds either a `Left` or a `Right`, and you take the value out with `match`.' },
      { label: 'Write `.await.await`', patch: [['trpl::race(a, b).await;', 'trpl::race(a, b).await.await;']],
        why: 'After the first `.await` there is no future left to wait for. What came back is an `Either`, which is not a future.' },
      { label: '`match` on the `Either` and take the number out of `Left` or `Right`', patch: [['let n: i32 = trpl::race(a, b).await;', 'let n = match trpl::race(a, b).await {\n            Either::Left(n) => n,\n            Either::Right(n) => n,\n        };']], expect: { stdout: '2\n' }, correct: true,
        why: 'The result of `race` is an [[Either]], so the type `i32` is wrong. A `match` with an arm for `Left` and one for `Right` takes the number out of whichever one is there.' },
      { label: 'Change the type to `let n: Either` and print `n`', patch: [['let n: i32', 'let n: Either']],
        why: 'An `Either` holds two types, so it cannot be written without them. And even with them, a plain `println!("{}", n)` cannot show an `Either`. The number inside is what you want.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does trpl::race do, what comes back, and what happens to the future that did not finish first?',
    ref: 'trpl::race takes two futures, runs them together and gives back the result of whichever finishes first. The answer is an Either: Left holds the result of the first future, Right the result of the second one, so you match on it. The future that was slower is dropped, which means it is thrown away and never runs to its end.',
    points: ['race runs two futures together and returns the result of the first one to finish', 'the answer is an Either, Left for the first future and Right for the second, matched with match', 'the slower future is dropped and does not finish'],
  },
};
