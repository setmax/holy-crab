// Chapter 17 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Code questions are compiled (and trpl programs run 5 times) by build.js;
// `text: true` questions show a description that is not compiled and make no claim rustc would check.
const r = String.raw;

module.exports = [
  { id: 'e1', text: true,
    code: `job 1: wait for a web server to answer
job 2: add up a billion numbers
job 3: wait for a timer to ring`,
    ask: 'Which jobs leave a gap where other work could run?',
    options: ['Jobs 1 and 3: both wait for something outside the program', 'Only job 2: it takes the longest', 'All three: every job leaves a gap', 'None: a gap needs a second core'], answer: 0,
    say: 'Waiting for the network and for a timer are I/O-bound: the program has nothing to do until the answer comes, so other work can use that time. Job 2 is CPU-bound and has no gap.' },
  { id: 'e2', expect: { stdout: 'before\nhello\nafter\n' },
    code: r`async fn hello() {
    println!("hello");
}

fn main() {
    trpl::run(async {
        let f = hello();
        println!("before");
        f.await;
        println!("after");
    });
}
`,
    ask: 'What does this program print?',
    options: ['before, hello, after', 'hello, before, after', 'before, after, hello', 'Nothing: f is never used'], answer: 0,
    say: 'Calling `hello()` only creates a future. The body runs when `f.await` is reached, so `before` comes first, then `hello`, then `after`.' },
  { id: 'e3', expect: { stdout: '1 2\n' },
    code: r`use std::time::Duration;

fn main() {
    trpl::run(async {
        let (a, b) = trpl::join!(
            async { 1 },
            async {
                trpl::sleep(Duration::from_millis(10)).await;
                2
            }
        );
        println!("{} {}", a, b);
    });
}
`,
    ask: 'What does this program print?',
    options: ['1 2', '2 1', '1', 'It does not compile: join! needs futures of one type'], answer: 0,
    say: '`join!` gives back a tuple with one result per future, in the order they were written. The first block gives 1 and the second gives 2, so the line is `1 2`, even though the second block waits longer.' },
  { id: 'e4', expect: 'E0728',
    code: r`async fn five() -> i32 {
    5
}

fn plus_one() -> i32 {
    five().await + 1
}

fn main() {
    println!("{}", trpl::run(async { plus_one() }));
}
`,
    ask: 'Why does this program not compile?',
    options: ['`.await` is used in a function that is not async', 'five() returns a number, not a future', 'trpl::run cannot take an async block', 'plus_one needs a thread'], answer: 0,
    say: '`.await` may only be written inside an `async fn` or an `async` block. `plus_one` is a plain `fn`, so the compiler stops with E0728.' },
  { id: 'e5', expect: 'E0752',
    code: r`async fn main() {
    println!("hello");
}
`,
    ask: 'Why does this program not compile?',
    options: ['`main` is not allowed to be async', 'println! cannot run in async code', 'an async function needs a return type', 'there is no trpl::run'], answer: 0,
    say: 'The program starts in `main`, and nothing has started a runtime yet, so `main` cannot be async (E0752). A normal `main` calls `trpl::run(async { ... })`.' },
  { id: 'e6', expect: { stdout: '13\n' },
    code: r`async fn add(a: i32, b: i32) -> i32 {
    a + b
}

fn main() {
    let total = trpl::run(async {
        let x = add(1, 2).await;
        let y = add(x, 10).await;
        y
    });

    println!("{}", total);
}
`,
    ask: 'What does this program print?',
    options: ['13', '3', '10', 'A future, not a number'], answer: 0,
    say: '`trpl::run` starts a runtime, runs the async block to its end and gives back what the block produces. `x` is 3, `y` is 13, so `total` is a plain 13.' },
  { id: 'e7', expect: { stdout: 'fast\n' },
    code: r`use std::time::Duration;
use trpl::Either;

fn main() {
    trpl::run(async {
        let slow = async {
            trpl::sleep(Duration::from_millis(300)).await;
            println!("slow done");
            "slow"
        };
        let fast = async {
            trpl::sleep(Duration::from_millis(30)).await;
            "fast"
        };

        match trpl::race(slow, fast).await {
            Either::Left(text) => println!("{}", text),
            Either::Right(text) => println!("{}", text),
        }
    });
}
`,
    ask: 'What does this program print?',
    options: ['fast', 'slow done, then fast', 'slow', 'fast, then slow done'], answer: 0,
    say: 'The 30 ms future wins and `race` gives back its result. The slow future is dropped, so it never reaches its `println!` and `slow done` is never printed.' },
  { id: 'e8', expect: { stdout: 'time is up\n' },
    code: r`use std::time::Duration;
use trpl::Either;

fn main() {
    trpl::run(async {
        let work = async {
            trpl::sleep(Duration::from_millis(300)).await;
            "done"
        };

        match trpl::race(work, trpl::sleep(Duration::from_millis(100))).await {
            Either::Left(text) => println!("in time: {}", text),
            Either::Right(()) => println!("time is up"),
        }
    });
}
`,
    ask: 'What does this program print?',
    options: ['time is up', 'in time: done', 'in time: done, then time is up', 'It does not compile: race needs two futures of one type'], answer: 0,
    say: 'The 100 ms sleep ends long before the 300 ms work, so `race` gives back `Right`. This is how a timeout works: the work is dropped, and it never prints `in time`.' },
  { id: 'e9', expect: { stdout: '6\n' },
    code: r`fn main() {
    trpl::run(async {
        let mut handles = Vec::new();
        for word in ["a", "bb", "ccc"] {
            handles.push(trpl::spawn_task(async move { word.len() }));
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
    options: ['6', '3', 'The handles themselves, not numbers', 'Nothing: tasks need thread::spawn'], answer: 0,
    say: 'Each task gives back the length of its word: 1, 2 and 3. Awaiting every handle gives the results, and they add up to 6.' },
  { id: 'e10', text: true,
    code: `a program starts 1000 tasks with trpl::spawn_task,
and each task mostly waits for a timer`,
    ask: 'Which sentence is right?',
    options: ['The runtime runs the 1000 tasks on a few threads: a task is not a thread', 'The program now has 1000 operating system threads', 'Only one task can exist at a time', 'The tasks run one after the other, never together'], answer: 0,
    say: 'A task is a future that the runtime runs. While a task waits, the thread can run another one, so a few threads can run a thousand waiting tasks. A thread of the operating system is much heavier.' },
  { id: 'e11', expect: { stdout: 'total 30\n' },
    code: r`fn main() {
    trpl::run(async {
        let (tx, mut rx) = trpl::channel();
        let tx2 = tx.clone();

        trpl::spawn_task(async move {
            tx.send(10).unwrap();
        });
        trpl::spawn_task(async move {
            tx2.send(20).unwrap();
        });

        let mut total = 0;
        loop {
            match rx.recv().await {
                Some(n) => total += n,
                None => break,
            }
        }
        println!("total {}", total);
    });
}
`,
    ask: 'What does this program print, and why does the loop end?',
    options: ['total 30: the loop ends when both tasks are done and both senders are dropped', 'total 30: the loop ends after exactly two values', 'Nothing: the loop waits forever for a third value', 'total 10: the loop ends after the first value'], answer: 0,
    say: 'Each task owns one sender and drops it when it ends. When both are gone and the queue is empty, `recv` gives `None` and the loop ends. A sender that stayed alive would keep it waiting forever.' },
  { id: 'e12', text: true,
    code: `the runtime asks a future: "are you done?"
the future is not finished yet`,
    ask: 'What does the future answer when `poll` is called?',
    options: ['Poll::Pending: not done yet, so the runtime asks again later', 'Poll::Ready with the value so far, and the runtime stops asking', 'None: the future has no value yet', 'An error, because a future cannot be asked twice'], answer: 0,
    say: 'When the future is not done, `poll` answers `Poll::Pending` and the runtime asks again later. Only `Poll::Ready(value)` means done, and it carries the value.' },
  { id: 'e13', expect: { stdout: 'x1\ny1\nx2\ny2\nx3\ny3\n' },
    code: r`fn main() {
    trpl::run(async {
        let x = async {
            for i in 1..=3 {
                println!("x{}", i);
                trpl::yield_now().await;
            }
        };
        let y = async {
            for i in 1..=3 {
                println!("y{}", i);
                trpl::yield_now().await;
            }
        };

        trpl::join!(x, y);
    });
}
`,
    ask: 'What does this program print, and what would change without the two `yield_now` lines?',
    options: ['x1, y1, x2, y2, x3, y3; without them: x1, x2, x3, y1, y2, y3', 'x1, x2, x3, y1, y2, y3; without them: x1, y1, x2, y2, x3, y3', 'x1, y1, x2, y2, x3, y3; nothing changes without them', 'The order changes from run to run in both cases'], answer: 0,
    say: 'Each `yield_now().await` is an await point, so the blocks take turns. Without them neither block ever pauses: `x` runs to its end before `y` gets a turn, so the lines come in two blocks.' },
  { id: 'e14', expect: 'E0599',
    code: r`fn main() {
    trpl::run(async {
        let mut stream = trpl::stream_from_iter(vec!["a", "b"]);

        loop {
            match stream.next().await {
                Some(word) => println!("{}", word),
                None => break,
            }
        }
    });
}
`,
    ask: 'Why does this program not compile?',
    options: ['`next` comes from the trait `StreamExt`, which is not imported', 'a stream cannot hold text', 'a stream must be read with a `for` loop', '`next` is not async'], answer: 0,
    say: '`next` is a method of the trait `StreamExt`, and a trait method can only be called when the trait is in scope. `use trpl::StreamExt;` fixes it (E0599).' },
  { id: 'e15', expect: { stdout: '3\n' },
    code: r`use std::future::Future;
use std::pin::Pin;

fn main() {
    trpl::run(async {
        let first = async { 4 };
        let second = async { 5 };
        let third = async { 6 };

        let futures: Vec<Pin<Box<dyn Future<Output = i32>>>> = vec![Box::pin(first), Box::pin(second), Box::pin(third)];
        let all = trpl::join_all(futures).await;

        println!("{}", all.len());
    });
}
`,
    ask: 'What does this program print? {{early:dyn-trait-object}} {{early:vec-box-dyn}}',
    options: ['3', '[4, 5, 6]', '6', 'It does not compile: a Vec cannot hold futures'], answer: 0,
    say: '`join_all` gives back one result for each future, so three futures give a `Vec` of three numbers and `len` is 3. `Box::pin` makes the three blocks one shared type, so they fit in one `Vec`.' },
];
