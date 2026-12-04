// p8 (17.3): building timeout from race and sleep. `impl Future<Output = T>` as an argument. Not yet: streams, Pin.
const r = String.raw;
module.exports = {
  id: 'p8', brown: '17.3', title: 'timeout: stop waiting after a while',
  focus: 'timeout is a small async function you write yourself: race the future against a sleep. If the future wins you have Ok(value). If the sleep wins you have Err, and the slow future is dropped.',
  hook: {
    id: 'h1', expect: { stdout: 'got 20\ntoo slow\n' },
    code: r`use std::time::Duration;
use trpl::Either;

async fn fetch(ms: u64) -> u64 {
    trpl::sleep(Duration::from_millis(ms)).await;
    ms
}

fn main() {
    trpl::run(async {
        match trpl::race(fetch(20), trpl::sleep(Duration::from_millis(200))).await {
            Either::Left(ms) => println!("got {}", ms),
            Either::Right(()) => println!("too slow"),
        }

        match trpl::race(fetch(400), trpl::sleep(Duration::from_millis(200))).await {
            Either::Left(ms) => println!("got {}", ms),
            Either::Right(()) => println!("too slow"),
        }
    });
}
`,
    ask: '`fetch` is a pretend download. Each `race` pits it against a 200 ms sleep: if the sleep ends first, we give up. The same six lines are written twice. What would you pull out into a function, so that the call reads like "run this future, but give up after 200 ms"?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'Ok(20)\nErr(())\n' },
      code: r`use std::future::Future;
use std::time::Duration;
use trpl::Either;

async fn timeout<T>(future: impl Future<Output = T>, ms: u64) -> Result<T, ()> {
    match trpl::race(future, trpl::sleep(Duration::from_millis(ms))).await {
        Either::Left(value) => Ok(value),
        Either::Right(()) => Err(()),
    }
}

async fn fetch(ms: u64) -> u64 {
    trpl::sleep(Duration::from_millis(ms)).await;
    ms
}

fn main() {
    trpl::run(async {
        let quick = timeout(fetch(20), 200).await;
        let slow = timeout(fetch(400), 200).await;

        println!("{:?}", quick);
        println!("{:?}", slow);
    });
}
`,
      read: [
        '`impl Future<Output = T>` as a parameter type means "any future that produces a `T`". It is like `impl Trait` in chapter 10, with `Future` as the trait. [[timeout]] gives back a `Result<T, ()>`.',
        'The body is the race from the hook: the future against a sleep of `ms` milliseconds. `Left` means the future finished in time, so the answer is `Ok(value)`. `Right` means the sleep finished first, so the answer is `Err(())`.',
        'Calling `timeout(fetch(400), 200)` still creates and awaits a future, so you write `.await`. The 400 ms future is dropped when the sleep wins: it never finishes.',
      ],
      words: [
        ['timeout', 'An async function you can write yourself: it races a future against a sleep and gives back `Ok(value)` if the future was in time, or `Err` if the time ran out.'],
      ] },
    { id: 'w2', text: true,
      code: `timeout(fetch(20), 200)             timeout(fetch(400), 200)

0 ms    fetch starts, sleep starts   0 ms    fetch starts, sleep starts
20 ms   fetch done, returns 20       200 ms  sleep done: the time is up
        race: Left(20) -> Ok(20)             race: Right(()) -> Err(())
        the sleep is dropped                 fetch is dropped (it needed 400)

fixed:      Ok(20) and Err(())  (the two waits are 180 and 200 ms away from the limit)
not fixed:  nothing, as long as the wait and the limit differ by 100 ms or more
`,
      read: [
        'Read each side from the top. In both calls two futures start together: the real work and the sleep that serves as the clock.',
        'On the left the work wins and the clock is dropped. On the right the clock wins and the work is dropped.',
        'The last row says when this is safe to predict: when the work and the limit are far apart. 190 ms against a 200 ms limit could go either way.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'Ok(30)\nErr(())\n' },
      code: r`use std::future::Future;
use std::time::Duration;
use trpl::Either;

async fn timeout<T>(future: impl Future<Output = T>, ms: u64) -> Result<T, ()> {
    match trpl::race(future, trpl::sleep(Duration::from_millis(ms))).await {
        Either::Left(value) => Ok(value),
        Either::Right(()) => Err(()),
    }
}

async fn fetch(ms: u64) -> u64 {
    trpl::sleep(Duration::from_millis(ms)).await;
    ms
}

fn main() {
    trpl::run(async {
        println!("{:?}", timeout(fetch(30), 250).await);
        println!("{:?}", timeout(fetch(600), 250).await);
    });
}
`,
      ask: 'What does this program print?',
      options: ['Ok(30), then Err(())', 'Ok(30), then Ok(600)', 'Err(()), then Err(())', 'Ok(30), then Err(()) after waiting 600 ms'], answer: 0,
      say: '30 ms is far below the limit of 250 ms, so the first call gives `Ok(30)`. 600 ms is above it, so the sleep wins and the second call gives `Err(())`. The program does not wait for the 600 ms: the future is dropped at 250 ms.',
      twin: {
        id: 'q1t', expect: { stdout: 'Err(())\nOk(10)\n' },
        code: r`use std::future::Future;
use std::time::Duration;
use trpl::Either;

async fn timeout<T>(future: impl Future<Output = T>, ms: u64) -> Result<T, ()> {
    match trpl::race(future, trpl::sleep(Duration::from_millis(ms))).await {
        Either::Left(value) => Ok(value),
        Either::Right(()) => Err(()),
    }
}

async fn fetch(ms: u64) -> u64 {
    trpl::sleep(Duration::from_millis(ms)).await;
    ms
}

fn main() {
    trpl::run(async {
        println!("{:?}", timeout(fetch(500), 100).await);
        println!("{:?}", timeout(fetch(10), 300).await);
    });
}
`,
        ask: 'What does this program print?',
        options: ['Err(()), then Ok(10)', 'Ok(500), then Ok(10)', 'Ok(10), then Err(())', 'Err(()), then Err(())'], answer: 0,
        say: 'A 500 ms fetch with a limit of 100 ms runs out of time: `Err(())`. A 10 ms fetch with a limit of 300 ms is in time: `Ok(10)`.' } },
    { id: 'q2', expect: { stdout: 'Err(())\n' },
      code: r`use std::future::Future;
use std::time::Duration;
use trpl::Either;

async fn timeout<T>(future: impl Future<Output = T>, ms: u64) -> Result<T, ()> {
    match trpl::race(future, trpl::sleep(Duration::from_millis(ms))).await {
        Either::Left(value) => Ok(value),
        Either::Right(()) => Err(()),
    }
}

fn main() {
    trpl::run(async {
        let slow = async {
            trpl::sleep(Duration::from_millis(400)).await;
            println!("slow finished");
            1
        };

        let result = timeout(slow, 200).await;
        println!("{:?}", result);
    });
}
`,
      ask: 'What does this program print?',
      options: ['Err(()) only', 'slow finished, then Err(())', 'slow finished, then Ok(1)', 'Ok(1) only'], answer: 0,
      say: 'The sleep of 200 ms ends first, so `timeout` gives `Err(())`. The slow future was dropped at that moment, so its `println!` never runs and `slow finished` is never printed. `timeout` does not wait for the slow future to finish.' },
  ],
  rules: [
    '[[timeout]] = a race between your future and a `trpl::sleep`. The future wins: `Ok(value)`. The sleep wins: `Err(())`.',
    '`impl Future<Output = T>` as a parameter means any future that produces a `T`.',
    'A call like `timeout(fetch(400), 200)` makes a future, so it needs `.await`.',
    'When the sleep wins, the slow future is dropped. It does not finish and its code never runs on.',
    '`E0308` = the arms of a `match` (or a value and its type) do not have the same type. A result must be wrapped in `Ok(..)`.',
  ],
  codes: [
    '`E0308` = a value has a different type than the one asked for. Here one arm gives a plain value and the other gives a `Result`.',
  ],
  bug: {
    id: 'b1', title: 'A match with two kinds of answer', expect: 'E0308',
    brief: 'The timeout function should give back a `Result`, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::future::Future;
use std::time::Duration;
use trpl::Either;

async fn timeout<T>(future: impl Future<Output = T>, ms: u64) -> Result<T, ()> {
    match trpl::race(future, trpl::sleep(Duration::from_millis(ms))).await {
        Either::Left(value) => value,
        Either::Right(()) => Err(()),
    }
}

async fn quick() -> i32 {
    7
}

fn main() {
    trpl::run(async {
        println!("{:?}", timeout(quick(), 200).await);
    });
}
`,
    options: [
      { label: 'Change the result type to `T`', patch: [['-> Result<T, ()>', '-> T']],
        why: 'Then the `Right` arm, which gives `Err(())`, would have the wrong type instead. The function has to say "no answer in time" somehow, and `Result` is how it does that.' },
      { label: 'Write `Either::Left(value) => Ok(value)`', patch: [['Either::Left(value) => value,', 'Either::Left(value) => Ok(value),']], expect: { stdout: 'Ok(7)\n' }, correct: true,
        why: 'Both arms of a `match` must have the same type, and the function promises a `Result<T, ()>`. [[`Ok(value)` wraps the answer]] so it matches `Err(())`.' },
      { label: 'Write `Either::Right(()) => value`', patch: [['Either::Right(()) => Err(()),', 'Either::Right(()) => value,']],
        why: 'There is no `value` in the `Right` arm: the future lost the race and has no result. That arm has to say that time ran out.' },
      { label: 'Add `.await` after `value`', patch: [['Either::Left(value) => value,', 'Either::Left(value) => value.await,']],
        why: '`value` is the finished result, not a future, so there is nothing left to await. And its type would still not match the `Result` of the other arm.' },
    ],
  },
  sum: {
    ask: 'In your own words: how does timeout work, what does it give back, and what happens to the slow future when time runs out?',
    ref: 'timeout races your future against a sleep of the given length. If the future finishes first, timeout gives back Ok with its value. If the sleep finishes first, the time is up and timeout gives back Err. In that case the slow future is dropped: it does not finish and the rest of its code never runs. The function takes any future with impl Future<Output = T> and returns a Result<T, ()>.',
    points: ['timeout races the future against a sleep', 'future first gives Ok(value), sleep first gives Err', 'the slow future is dropped and never finishes'],
  },
};
