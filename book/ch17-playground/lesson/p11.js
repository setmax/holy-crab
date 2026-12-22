// p11 (17.5): Pin and Unpin, Box::pin. dyn appears only inside Pin<Box<dyn Future<..>>>, with the early notes of the map (dyn-trait-object, vec-box-dyn). Ladder: easy + medium + hard.
const r = String.raw;
module.exports = {
  id: 'p11', brown: '17.5', title: 'Pin and Unpin: a future must not move', ladder: ['easy', 'medium', 'hard'],
  focus: 'join_all needs futures of one type, so different futures go in boxes of the same shape. A future that is polled must stay where it is: Pin says it will not move, and Box::pin does that. Unpin marks types that may move anyway.',
  hook: {
    id: 'h1', expect: { stdout: '[1, 4, 9]\n' },
    code: r`async fn square(n: i32) -> i32 {
    n * n
}

fn main() {
    trpl::run(async {
        let futures = vec![square(1), square(2), square(3)];
        let all = trpl::join_all(futures).await;

        println!("{:?}", all);
    });
}
`,
    ask: 'Part 6 said that all the futures in a `join_all` list must have the same type. Here they do: three calls of one `async fn`. Now think of two different `async { ... }` blocks, one that waits and one that does not, and a list whose length you only know when the program runs. Can they go in one `Vec`?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '[1, 2]\n' },
      code: r`use std::future::Future;
use std::pin::Pin;
use std::time::Duration;

fn main() {
    trpl::run(async {
        let a = async { 1 };
        let b = async {
            trpl::sleep(Duration::from_millis(10)).await;
            2
        };

        let futures: Vec<Pin<Box<dyn Future<Output = i32>>>> = vec![Box::pin(a), Box::pin(b)];
        let all = trpl::join_all(futures).await;

        println!("{:?}", all);
    });
}
`,
      read: [
        'Every `async { ... }` block is its own type, so `a` and `b` cannot be in one `Vec` as they are. `Box::pin(a)` puts the future in a box. The type `Pin<Box<dyn Future<Output = i32>>>` means "any future that produces an i32". {{early:dyn-trait-object}} {{early:vec-box-dyn}}',
        '[[Pin]] is a promise that a value will [[b:stay at the same place]] in memory. A future may keep pointers into itself while it is polled. Moving it would leave those pointers wrong, so the runtime needs the promise before it polls.',
        '[[Unpin]] is the label for types that may be moved even when pinned. Most simple types have it, an async block does not. A `Box<F>` is a future only when `F` is Unpin, so a `Box<dyn Future>` is not one. `Pin<Box<..>>` is a future, because it is pinned and can be polled in place.',
      ],
      words: [
        ['Pin', 'A wrapper that says the value inside [[b:will not move]]. `Box::pin(future)` puts a future in a box on the heap and pins it there.'],
        ['Unpin', 'A label for types that are safe to move even when pinned. Numbers have it; an async block does not.'],
      ] },
    { id: 'w2', text: true,
      code: `three futures                       what fits where

square(1), square(2), square(3)     one async fn, one type
                                    -> a Vec of them works

async { 1 }, async { sleep; 2 }     two blocks, two different types
                                    -> a Vec does not work as it is

Box::pin(a), Box::pin(b)            both become Pin<Box<..>> of futures that give an i32
                                    -> one type, so a Vec works, and join_all
                                       can poll each one where it is pinned

fixed:      [1, 2]  (join_all gives the results in the order of the list)
not fixed:  nothing: this card only shows which types fit
`,
      read: [
        'The first row is the hook: one function, so one type. The second row is the problem: each async block has a type of its own.',
        'Boxing gives them one shared type. Pinning is added at the same time, because `join_all` has to poll them and a polled future must not move.',
        'The `fixed` row says what is fixed: the order of the results is the order of the list, whichever future finishes first.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: 'E0308',
      code: r`fn main() {
    trpl::run(async {
        let a = async { 1 };
        let b = async { 2 };

        let futures = vec![a, b];
        let all = trpl::join_all(futures).await;

        println!("{:?}", all);
    });
}
`,
      ask: 'Both blocks give a number. Does this program compile?',
      options: ['No: the two async blocks are different types, and a Vec holds one type', 'Yes, and it prints [1, 2]', 'No: join_all cannot take a Vec', 'Yes, but it prints [2, 1]'], answer: 0,
      say: 'Even two blocks with the same text are two different types. A `Vec` can only hold one type, so the second element does not fit the first (`E0308`). Putting them in pinned boxes with `Box::pin` gives them one shared type.',
      twin: {
        id: 'q1t', expect: 'E0308',
        code: r`fn main() {
    trpl::run(async {
        let first = async { "one" };
        let second = async { "two" };

        let futures = vec![first, second];
        let all = trpl::join_all(futures).await;

        println!("{:?}", all);
    });
}
`,
        ask: 'Both blocks give a piece of text. Does this program compile?',
        options: ['No: the two async blocks are different types', 'Yes, and it prints ["one", "two"]', 'No: join_all cannot take text', 'Yes, but it prints ["two", "one"]'], answer: 0,
        say: 'Each `async { ... }` has a type of its own, even when the code looks alike. The `vec!` needs one type, so it does not compile.' } },
    { id: 'q2', text: true,
      code: `a future has started to run (it was polled once)
it keeps a pointer to one of its own fields

someone now moves the future to a new place in memory`,
      ask: 'What is the problem, and what does Pin do about it?',
      options: ['The pointer still points to the old place, so it is wrong; Pin promises the future will not be moved', 'The future runs twice; Pin stops the second run', 'The pointer is too long; Pin makes it shorter', 'Nothing is wrong: pointers follow a value when it moves'], answer: 0,
      say: 'A pointer into the future itself is not updated when the future moves. Moving it would leave a pointer to a place that is no longer valid. A pinned future is promised to stay where it is, so the pointer stays right.' },
  ],
  rules: [
    'Every async block is a type of its own. Futures of different types do not fit in one `Vec` as they are.',
    '`Box::pin(future)` boxes and [[pins]] a future. The list type then holds any future that gives a `T`.',
    '[[Pin]] = the value will not move. A polled future must not move, because it may point into itself.',
    '[[Unpin]] = safe to move even when pinned. An async block is not Unpin; a `Pin<Box<..>>` is. `E0277` = a trait is not implemented: here `Unpin`.',
  ],
  codes: [
    '`E0277` = a required trait is not implemented. Here a boxed future cannot be unpinned, because the future inside might not allow being moved.',
  ],
  bug: {
    id: 'b1', title: 'A boxed future that can be moved', expect: 'E0277',
    brief: 'The program should add up the numbers of two different futures, but the compiler stops the build. Read the error first, then pick the fix. {{early:dyn-trait-object}} {{early:vec-box-dyn}}',
    code: r`use std::future::Future;

fn main() {
    trpl::run(async {
        let a = async { 1 };
        let b = async { 2 };

        let futures: Vec<Box<dyn Future<Output = i32>>> = vec![Box::new(a), Box::new(b)];
        let all = trpl::join_all(futures).await;

        println!("{:?}", all);
    });
}
`,
    options: [
      { label: 'Add `+ Unpin` to the type: `Box<dyn Future<Output = i32> + Unpin>`', patch: [['Vec<Box<dyn Future<Output = i32>>>', 'Vec<Box<dyn Future<Output = i32> + Unpin>>']],
        why: 'An async block is not `Unpin`, so `Box::new(a)` would no longer fit that type. The futures have to be pinned instead of claimed to be movable.' },
      { label: 'Write `a.await` and `b.await` inside the boxes', patch: [['Box::new(a), Box::new(b)', 'Box::new(a.await), Box::new(b.await)']],
        why: 'That runs the futures right here, one after the other, and boxes the numbers, not the futures. The list would not hold futures any more, so `join_all` has nothing to join.' },
      { label: 'Use `Pin<Box<..>>` and `Box::pin` for the two futures', patch: [['use std::future::Future;', 'use std::future::Future;\nuse std::pin::Pin;'], ['Vec<Box<dyn Future<Output = i32>>> = vec![Box::new(a), Box::new(b)]', 'Vec<Pin<Box<dyn Future<Output = i32>>>> = vec![Box::pin(a), Box::pin(b)]']], expect: { stdout: '[1, 2]\n' }, correct: true,
        why: 'A `Box<dyn Future>` is not a future you can poll: a box is a future only when the value inside is [[Unpin]], and `dyn Future` is not. `Box::pin` pins the future in its box, and a `Pin<Box<..>>` is a future that `join_all` can poll.' },
      { label: 'Keep references instead of boxes: `vec![&a, &b]`', patch: [['Box::new(a), Box::new(b)', '&a, &b']],
        why: 'Polling a future needs exclusive access to a pinned future. A shared reference gives neither, so a `Vec` of `&` references cannot be polled.' },
    ],
  },
  sum: {
    ask: 'In your own words: why do different futures need to be boxed to go in one Vec, and what do Pin and Unpin mean?',
    ref: 'Every async block is a type of its own, so futures of different kinds cannot be in one Vec as they are. Putting them in pinned boxes with Box::pin gives them one shared type. Pin is a promise that a value will not move; a future that has been polled may point into itself, so moving it would leave a wrong pointer. Unpin is the label for types that are safe to move even when pinned; A plain Box is a future only when the value inside is Unpin, and an async block is not; Box::pin gives a Pin<Box<..>>, which is a future that join_all can poll.',
    points: ['each async block is its own type, so boxing gives one shared type for a Vec', 'Pin means the value will not move, because a polled future may point into itself', 'Unpin means safe to move even when pinned, Box::pin gives something join_all accepts'],
  },
};
