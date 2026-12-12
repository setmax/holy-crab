// p4 (17.2): trpl::spawn_task, awaiting its JoinHandle, async move (E0597). Not yet: channel, join!, yield_now.
const r = String.raw;
module.exports = {
  id: 'p4', brown: '17.2', title: 'spawn_task: hand a future to the runtime',
  focus: 'trpl::spawn_task gives a future to the runtime as a task and gives back a JoinHandle. Awaiting the handle gives the result. A task may not borrow a local value: async move gives it ownership.',
  hook: {
    id: 'h1', expect: { stdout: '30\n' },
    code: r`use std::thread;

fn main() {
    let mut handles = Vec::new();
    for n in 1..=4 {
        handles.push(thread::spawn(move || n * n));
    }

    let mut total = 0;
    for handle in handles {
        total += handle.join().unwrap();
    }
    println!("{}", total);
}
`,
    ask: 'Four small jobs, four threads. Now think of 10 000 small jobs that mostly wait. Does every job really need its own thread? What if the runtime had a few threads and handed each job to one of them?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'hello Ferris\nname has 6 letters\n' },
      code: r`fn main() {
    trpl::run(async {
        let name = String::from("Ferris");

        let handle = trpl::spawn_task(async move {
            println!("hello {}", name);
            name.len()
        });

        let letters = handle.await.unwrap();
        println!("name has {} letters", letters);
    });
}
`,
      read: [
        '`trpl::spawn_task` hands a future to the runtime. The runtime runs it as a [[task]], on its own schedule, and `spawn_task` gives back a `JoinHandle` at once, like `thread::spawn` did.',
        'Awaiting the handle waits for the task and gives a `Result` with what the task produced, so `unwrap` gives the 6. It works like `join` in chapter 16, but you write `.await`.',
        '`async move` works like `move` on a closure: the block takes ownership of `name`. A task may be run by another thread and may outlive the code around it, so it cannot just borrow a local value.',
      ],
      words: [
        ['task', 'A future that was handed to the runtime with `spawn_task`. The runtime runs it, and a task is [[b:not the same as a thread]]: a few threads can run many tasks.'],
        ['async move', 'An async block that [[b:takes ownership]] of the values it uses, like a `move` closure. A task needs it for every local value it touches.'],
      ] },
    { id: 'w2', text: true,
      code: `step  main (the async block)               the task
1     creates name, calls spawn_task       created, handed to the runtime
2     keeps going, calls handle.await      starts: prints "hello Ferris"
3     (paused at the await)                returns 6
4     letters = 6
5     prints "name has 6 letters"

fixed:      "hello Ferris" comes before "name has 6 letters"  (main waited for the handle)
not fixed:  when the task starts between step 1 and step 2, and which thread runs it
`,
      read: [
        'Read down one column to follow one piece of work. The task starts on its own after `spawn_task`, while main goes on to the await.',
        'At step 2 main stops at `handle.await`. It goes on at step 4, after the task has produced its result.',
        'The last row is the rule for tasks: print or use a value only after the handle has been awaited. Before that the order is not fixed.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '30\n' },
      code: r`fn main() {
    trpl::run(async {
        let mut handles = Vec::new();
        for n in 1..=4 {
            handles.push(trpl::spawn_task(async move { n * n }));
        }

        let mut total = 0;
        for handle in handles {
            total += handle.await.unwrap();
        }
        println!("{}", total);
    });
}
`,
      ask: 'What does this program print?',
      options: ['30', '10', 'Nothing: tasks never finish without thread::spawn', 'It does not compile: four tasks need four threads'], answer: 0,
      say: 'Each task gives back `n * n`: 1, 4, 9 and 16. The handles are awaited one by one and added up: 1 + 4 + 9 + 16 = 30. Four tasks do not need four threads.',
      twin: {
        id: 'q1t', expect: { stdout: '36\n' },
        code: r`fn main() {
    trpl::run(async {
        let mut handles = Vec::new();
        for n in 1..=3 {
            handles.push(trpl::spawn_task(async move { n * n * n }));
        }

        let mut total = 0;
        for handle in handles {
            total += handle.await.unwrap();
        }
        println!("{}", total);
    });
}
`,
        ask: 'What does this program print?',
        options: ['36', '14', '6', 'It does not compile: three tasks need three threads'], answer: 0,
        say: 'The tasks give back 1, 8 and 27 (the cubes of 1, 2 and 3). Added up that is 36.' } },
    { id: 'q2', expect: 'E0382',
      code: r`fn main() {
    trpl::run(async {
        let name = String::from("Ferris");

        let handle = trpl::spawn_task(async move {
            println!("{}", name);
        });

        println!("{}", name);
        handle.await.unwrap();
    });
}
`,
      ask: 'Does this program compile?',
      options: ['No: `name` was moved into the task and is used again', 'Yes, and it prints Ferris twice', 'No: a task cannot print', 'Yes, but it prints Ferris only once'], answer: 0,
      say: '`async move` gave the task ownership of `name`. After that the `String` belongs to the task, so `println!("{}", name)` in the outer block uses a moved value. This is the same rule as `move` closures in chapter 16 (E0382).' },
  ],
  rules: [
    '`trpl::spawn_task(future)` hands a future to the runtime as a task and gives back a `JoinHandle` at once.',
    '`handle.await.unwrap()` waits for the task and gives its result. Use a value from a task only after that.',
    'A task is not a thread: the runtime runs many tasks on a few threads.',
    'A task may not borrow a local value. Write `async move` so the block owns what it uses. `E0373` = the block may outlive the value it borrows.',
    'After `async move`, the old name is gone from the outside code (`E0382`).',
  ],
  codes: [
    '`E0373` = an async block (or closure) borrows a local value, but it may outlive the function that owns the value. Like the closure error of chapter 16, the fix is `move`.',
    '`E0382` = a value was moved and then used again.',
  ],
  bug: {
    id: 'b1', title: 'A task that borrows', expect: 'E0373',
    brief: 'The program should print the greeting from a task, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    trpl::run(async {
        let name = String::from("Ferris");

        let handle = trpl::spawn_task(async {
            println!("hello {}", name);
        });

        handle.await.unwrap();
    });
}
`,
    options: [
      { label: 'Add `.await` after the `async { ... }` block', patch: [['println!("hello {}", name);\n        });', 'println!("hello {}", name);\n        }.await);']],
        why: 'That would run the block on the spot and hand `spawn_task` the result, not a future. And the borrow problem is about how long the block lives, so it would not go away.' },
      { label: 'Write `async move` before the block', patch: [['trpl::spawn_task(async {', 'trpl::spawn_task(async move {']], expect: { stdout: 'hello Ferris\n' }, correct: true,
        why: 'A task may outlive the code that created it, so it cannot borrow `name`. [[`async move` gives the block ownership]] of the `String`, and nothing is borrowed any more.' },
      { label: 'Wrap everything in a second `trpl::run`', patch: [['let handle = trpl::spawn_task(async {', 'let handle = trpl::run(trpl::spawn_task(async {'], ['println!("hello {}", name);\n        });', 'println!("hello {}", name);\n        }));']],
        why: 'A second runtime changes nothing about how long `name` lives. The block still borrows it and the task may still outlive it.' },
      { label: 'Move the line `let name = ...` below `handle.await`', patch: [['let name = String::from("Ferris");\n\n', '']],
        why: 'The task needs `name` when it runs, so the value must exist before the task is created. Moving the line does not remove the borrow either.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does spawn_task do, how do you get the result of the task, and why do you need async move?',
    ref: 'spawn_task hands a future to the runtime, which runs it as a task, and it gives back a JoinHandle at once. Awaiting the handle waits for the task and gives its result inside a Result, so you unwrap it. A task may live longer than the code that created it and may run on another thread, so it cannot borrow a local value; async move makes the block own the values it uses.',
    points: ['spawn_task gives a future to the runtime as a task and returns a JoinHandle at once', 'awaiting the handle gives the result (a Result, so unwrap)', 'a task cannot borrow local values, async move gives it ownership'],
  },
};
