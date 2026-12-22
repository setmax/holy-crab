// p1 (17.1): async fn, .await, trpl::sleep. The fixed frame trpl::run(async { ... }) is used from here with one early note (map: future-runtime, early_ok). Not yet: race, spawn_task, channel, join!.
const r = String.raw;
module.exports = {
  id: 'p1', brown: '17.1', title: 'async and .await: work that waits its turn',
  focus: 'An async fn does not run when you call it: it gives back a future. The future does nothing until you .await it. Waiting with trpl::sleep gives other work a chance to run.',
  hook: {
    id: 'h1', expect: { stdout: 'first done\nsecond done\nboth done\n' },
    code: r`use std::thread;
use std::time::Duration;

fn say_after(word: &str, ms: u64) {
    thread::sleep(Duration::from_millis(ms));
    println!("{} done", word);
}

fn main() {
    say_after("first", 200);
    say_after("second", 200);

    println!("both done");
}
`,
    ask: 'Each call waits 200 milliseconds. About how long does the whole program take? The two waits do not need each other, so could they overlap and take only 200 ms?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'hello\n5 letters\n' },
      code: r`use std::time::Duration;

async fn say_later(word: &str) -> usize {
    trpl::sleep(Duration::from_millis(100)).await;
    println!("{}", word);
    word.len()
}

fn main() {
    trpl::run(async {
        let n = say_later("hello").await;
        println!("{} letters", n);
    });
}
`,
      read: [
        'Writing `async` before `fn` makes `say_later` an [[async function]]. Calling it does not run the body: it gives back a [[future]], a value that stands for work not done yet. {{early:future-runtime}}',
        '`.await` starts the future and waits for its result. Here the result is the `usize` that the body returns, so `n` is 5. `trpl::sleep` is a wait that also needs `.await`.',
        '`.await` may only be written inside async code: an `async fn` or an `async { ... }` block. The block after `trpl::run` is such a block, so `main` itself stays a normal `fn`.',
      ],
      words: [
        ['async function', 'A function written with `async fn`. It returns a future at once and runs its body only when someone awaits that future.'],
        ['future', 'A value that stands for [[b:work that has not finished yet]]. Creating one does nothing; it runs when it is awaited.'],
        ['.await', 'Written after a future. It starts the future, waits for the result, and hands the result back. Other work can run while this code waits.'],
      ] },
    { id: 'w2', text: true,
      code: `step  the async block                       the future from say_later
1     calls say_later("hello")              made, nothing has run yet
2     .await: the block waits here          starts, begins the 100 ms wait
3     (waits)                               still waiting
4     (waits)                               prints "hello", returns 5
5     gets 5, so n is 5                     done
6     prints "5 letters"

fixed:      "hello" comes before "5 letters"  (the block waits at step 2)
not fixed:  nothing: this program has only one thing to do
`,
      read: [
        'Read the left column to follow the block, the right column to follow the future. At step 1 the future exists but has not started: calling an async function only creates it.',
        'At step 2 `.await` starts the future and pauses the block. The block continues at step 5, after the future has given its result.',
        'The `fixed` row says what is the same on every run. In this chapter a question only asks about the fixed part.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'done\n' },
      code: r`async fn greet() {
    println!("hello");
}

fn main() {
    trpl::run(async {
        greet();
        println!("done");
    });
}
`,
      ask: 'What does this program print? {{early:future-runtime}}',
      options: ['done', 'hello, then done', 'hello', 'It does not compile: greet() needs .await'], answer: 0,
      say: 'Calling `greet()` only creates a future. Nobody awaits it, so its body never runs and `hello` is never printed. The compiler only gives a warning here, not an error. A future does nothing until it is awaited.',
      twin: {
        id: 'q1t', expect: { stdout: 'ready\n' },
        code: r`async fn shout() -> String {
    println!("loud");
    String::from("HEY")
}

fn main() {
    trpl::run(async {
        let s = shout();
        println!("ready");
    });
}
`,
        ask: 'What does this program print? {{early:future-runtime}}',
        options: ['ready', 'loud, then ready', 'loud', 'It does not compile: s is never used'], answer: 0,
        say: '`s` holds a future, not a `String`. The future was never awaited, so `loud` is never printed. Only `ready` appears.' } },
    { id: 'q2', expect: { stdout: 'slow\nfast\n' },
      code: r`use std::time::Duration;

async fn say_after(word: &str, ms: u64) {
    trpl::sleep(Duration::from_millis(ms)).await;
    println!("{}", word);
}

fn main() {
    trpl::run(async {
        say_after("slow", 200).await;
        say_after("fast", 10).await;
    });
}
`,
      ask: 'What does this program print? {{early:future-runtime}}',
      options: ['slow, then fast', 'fast, then slow: the short wait ends first', 'Either order, it changes from run to run', 'Nothing: .await needs a thread'], answer: 0,
      say: 'The block awaits `say_after("slow", 200)` completely before it reaches the next line. Each `.await` finishes before the next statement starts, so the order is the order of the code. Two awaits one after the other do not overlap.' },
  ],
  rules: [
    'An `async fn` gives back a [[future]] at once. Its body has not run yet.',
    'A future does nothing until it is awaited. A future that is never awaited never runs.',
    '`.await` starts the future, waits for the result and gives it back. The next line runs after that.',
    '`.await` is only allowed inside an `async fn` or an `async { ... }` block. `E0728` = `.await` used in code that is not async.',
    '`trpl::sleep(duration).await` is a wait that other work can use. It does nothing without `.await`.',
  ],
  codes: [
    '`E0728` = `.await` was used in a function or block that is not async. Only async code can use `.await` to wait for a future.',
  ],
  bug: {
    id: 'b1', title: 'Waiting where nothing can wait', expect: 'E0728',
    brief: 'The program should print the total, but the compiler stops the build. Read the error first, then pick the fix. {{early:future-runtime}}',
    code: r`async fn double(n: i32) -> i32 {
    n * 2
}

fn total() -> i32 {
    let n = double(4).await;
    n + 1
}

fn main() {
    trpl::run(async {
        println!("{}", total());
    });
}
`,
    options: [
      { label: 'Write `async fn main` so that main can wait', patch: [['fn main()', 'async fn main()']],
        why: 'The wait is inside `total`, not inside `main`. Making `main` async would not change `total`, and a program entry point cannot be async anyway; the next part shows how it is done.' },
      { label: 'Make `total` an `async fn` and write `total().await` where it is called', patch: [['fn total() -> i32', 'async fn total() -> i32'], ['total());', 'total().await);']], expect: { stdout: '9\n' }, correct: true,
        why: '[[`.await` is only allowed in async code]]. Once `total` is an `async fn` it may await `double(4)`. Calling it now gives a future, so the block in `main` must await it too.' },
      { label: 'Remove `.await`: write `let n = double(4);`', patch: [['double(4).await', 'double(4)']],
        why: 'Without `.await`, `n` is a future and not a number, so `n + 1` does not type-check. The future would also never run.' },
      { label: 'Add `.await` where `total()` is called in `main`', patch: [['total());', 'total().await);']],
        why: 'The problem is the `.await` written inside `total`. Adding another one in `main` does nothing for it: `total` is still not an async function.' },
    ],
  },
  sum: {
    ask: 'In your own words: what happens when you call an async function, and what does .await do?',
    ref: 'Calling an async function does not run its body: it gives back a future, a value that stands for work not done yet. Nothing happens until the future is awaited. .await starts the future, waits for its result and hands it back, and the code after it runs once the result is there. .await can only be written inside async code, an async fn or an async block.',
    points: ['calling an async fn gives a future and the body has not run', 'a future does nothing until it is awaited', '.await starts it, waits for the result, and is only allowed in async code'],
  },
};
