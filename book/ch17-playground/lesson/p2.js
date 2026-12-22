// p2 (17.1): the runtime. trpl::run starts a runtime, runs one future to the end and gives back its result. E0752 (async fn main). Not yet: race, spawn_task, channel, join!, poll.
const r = String.raw;
module.exports = {
  id: 'p2', brown: '17.1', title: 'trpl::run: something has to run the futures',
  focus: 'A future cannot run itself. A runtime runs futures and decides when each one gets its turn. trpl::run starts a runtime, runs one future until it is finished and gives back its result. main cannot be async, so a normal main calls trpl::run.',
  hook: {
    id: 'h1', expect: { stdout: 'hello\n' },
    code: r`use std::time::Duration;

async fn say_later(word: &str) {
    trpl::sleep(Duration::from_millis(50)).await;
    println!("{}", word);
}

fn main() {
    trpl::run(async {
        say_later("hello").await;
    });
}
`,
    ask: 'Since part 1 every program sits inside `trpl::run(async { ... })`, and `main` stays a normal `fn`. A future cannot run itself. What do you think `trpl::run` does that lets the future run? What would happen if you just wrote `async fn main`?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '3 30\n' },
      code: r`async fn add(a: i32, b: i32) -> i32 {
    a + b
}

fn main() {
    let first = trpl::run(add(1, 2));
    let second = trpl::run(async { add(10, 20).await });

    println!("{} {}", first, second);
}
`,
      read: [
        '`trpl::run` takes one future, runs it until it is finished and gives back the value the future produces. The first call gets `add(1, 2)` itself, the second gets an async block. Both are futures.',
        'Inside `run` a [[runtime]] is started. It is the part that runs futures and decides which one gets its turn. Without a runtime a future only sits there.',
        '`run` does not return until the future is done, so after the two calls both values exist and `main` can print them. `run` itself is a normal function call, and that is why `main` can stay a normal `fn`.',
      ],
      words: [
        ['runtime', 'The part of a program that [[b:runs futures]]. It starts them, and when one is waiting it can give another one a turn.'],
        ['trpl::run', 'Starts a runtime, runs one future until it is finished, and gives back its result. It is a normal function, so it can be called from a normal `main`.'],
      ] },
    { id: 'w2', text: true,
      code: `step  main (a normal fn)             run            the future (add(1, 2))
1     calls run(add(1, 2))                 starts a runtime
2     (waiting for run to return)          hands the future to it   starts
3     (waiting)                            (runtime busy)           returns 3
4     run returns 3, first = 3
5     calls run again with the next future: a new runtime starts, runs the next future, returns 30
6     prints "3 30"

fixed:      both values exist before the print  (run only returns when its future is finished)
not fixed:  nothing: there is one future at a time
`,
      read: [
        'Read the first column to follow `main`. It stops at step 2 and does not go on until `run` has returned.',
        'The runtime lives only inside `run`. When `run` returns, the runtime is gone, and the next call starts a new one.',
        'The `fixed` row says what is fixed: the print is always last, and both values are there.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '10\n' },
      code: r`fn main() {
    let n = trpl::run(async { 2 + 3 });

    println!("{}", n * 2);
}
`,
      ask: 'What does this program print?',
      options: ['10', '5', 'A future, not a number', 'It does not compile: an async block cannot give a value'], answer: 0,
      say: 'The async block is a future that produces 2 + 3 = 5. `trpl::run` runs it to the end and gives back that 5, so `n` is a plain number and `n * 2` prints 10.',
      twin: {
        id: 'q1t', expect: { stdout: '17\n' },
        code: r`fn main() {
    let n = trpl::run(async { 4 * 4 });

    println!("{}", n + 1);
}
`,
        ask: 'What does this program print?',
        options: ['17', '16', 'A future, not a number', 'It does not compile: run needs a thread'], answer: 0,
        say: '`run` gives back what the future produces: 4 * 4 = 16. Then `n + 1` is 17.' } },
    { id: 'q2', expect: { stdout: 'one\nbetween\ntwo\n' },
      code: r`fn main() {
    trpl::run(async {
        println!("one");
    });

    println!("between");

    trpl::run(async {
        println!("two");
    });
}
`,
      ask: 'What does this program print?',
      options: ['one, between, two', 'between, one, two', 'one, two, between', 'Only between: a runtime needs async fn main'], answer: 0,
      say: '`run` does not return until its future is finished. So `one` is printed inside the first call, then `main` goes on to `between`, then the second call prints `two`. The order is the order of the code.' },
  ],
  rules: [
    'A future does not run itself. A [[runtime]] runs futures and decides which one gets a turn.',
    '`trpl::run(future)` starts a runtime, runs the future until it is finished and gives back its result.',
    '`run` is a normal function and it does not return until the future is done.',
    'So `main` stays a normal `fn` and calls `trpl::run(async { ... })`. `E0752` = `main` was written as an `async fn`.',
  ],
  codes: [
    '`E0752` = `main` is not allowed to be `async`. Something has to start the runtime first, and `main` is where the program starts.',
  ],
  bug: {
    id: 'b1', title: 'An async main', expect: 'E0752',
    brief: 'The program should print hello, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`async fn greet() {
    println!("hello");
}

async fn main() {
    greet().await;
}
`,
    options: [
      { label: 'Remove `async` from `main` and keep the `.await`', patch: [['async fn main()', 'fn main()']],
        why: 'Then `.await` would stand in a function that is not async, and part 1 showed that this is an error. The future still needs a runtime to run it.' },
      { label: 'Keep `main` as a normal `fn`, call `trpl::run(async { ... })` and await inside the block', patch: [['async fn main() {\n    greet().await;\n}', 'fn main() {\n    trpl::run(async {\n        greet().await;\n    });\n}']], expect: { stdout: 'hello\n' }, correct: true,
        why: 'A normal `main` can call `trpl::run`, which starts the [[runtime]] and runs the async block. `.await` now stands inside async code, and `greet` gets run.' },
      { label: 'Write `#[async]` above `main`', patch: [['async fn main()', '#[async]\nfn main()']],
        why: 'There is no such attribute here. Something still has to start a runtime, and `trpl::run` is the tool this chapter uses for that.' },
      { label: 'Rename `main` to `start` and call `start().await` from another function', patch: [['async fn main()', 'async fn start()']],
        why: 'The program would no longer have a `main` at all. And the call from the other function has the same problem: it also needs async code around it and a runtime to run it.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does a runtime do, and why is `main` not written as an async function?',
    ref: 'A runtime is the part of a program that runs futures: it starts them and decides which one gets a turn. A future cannot run itself, so something has to give it to a runtime. trpl::run starts a runtime, runs one future until it is finished and returns its result. main is where the program starts and it cannot be async, so it stays a normal function and calls trpl::run with an async block.',
    points: ['a runtime runs futures and decides which gets a turn, a future cannot run itself', 'trpl::run starts a runtime, runs one future to the end and gives back its result', 'main cannot be async, so a normal main calls trpl::run'],
  },
};
