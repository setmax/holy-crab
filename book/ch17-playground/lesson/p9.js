// p9 (17.4): streams. trpl::stream_from_iter, StreamExt, next().await in loop + match (no for loop, no while let). Not yet: Pin, poll.
const r = String.raw;
module.exports = {
  id: 'p9', brown: '17.4', title: 'A stream: an iterator you await',
  focus: 'A stream is like an iterator whose next item may take time to arrive. You ask for the next item with stream.next().await, and the method comes from the StreamExt trait, which you must import.',
  hook: {
    id: 'h1', expect: { stdout: 'got 1\ngot 2\ngot 3\n' },
    code: r`fn main() {
    let values = vec![1, 2, 3];

    for n in values {
        println!("got {}", n);
    }
}
`,
    ask: 'A `for` loop asks an iterator for its next item again and again, and the item is there at once. Now think of items that arrive over time, like the values from a channel: the next one may need a wait. How would a loop ask for "the next item" if getting it can be a future?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'got 1\ngot 2\ngot 3\n' },
      code: r`use trpl::StreamExt;

fn main() {
    trpl::run(async {
        let values = [1, 2, 3];
        let mut stream = trpl::stream_from_iter(values);

        loop {
            match stream.next().await {
                Some(n) => println!("got {}", n),
                None => break,
            }
        }
    });
}
`,
      read: [
        '`trpl::stream_from_iter` turns a list into a [[stream]]. A stream is like an iterator, but asking for the next item is a future: you write `stream.next().await`.',
        'It gives `Some(item)` while items are left and `None` at the end, the same as an iterator. A stream is not an iterator, so `for n in stream` does not work. We read it with `loop` and `match`, like in the channel loop.',
        '`next` is not a method of the stream itself. It comes from the trait `StreamExt`, so the line `use trpl::StreamExt;` must be in scope. Without it the method is not found.',
      ],
      words: [
        ['stream', 'A series of items that arrive [[b:over time]]. It is like an iterator, but getting the next item is a future: `stream.next().await`.'],
        ['StreamExt', 'The trait that gives streams the method `next`. You have to bring it into scope with `use trpl::StreamExt;`.'],
      ] },
    { id: 'w2', text: true,
      code: `iterator                          stream
   next()                            next().await
   gives Some(item) or None          gives Some(item) or None
   the item is there at once         the item may take time
   a for loop can read it            read it with loop and match

  A stream is an iterator plus a future.
  trpl::channel receivers become streams with ReceiverStream.

fixed:      the same items in the same order, then None
not fixed:  nothing in this card: it only compares the two
`,
      read: [
        'The two columns have the same shape: both give `Some(item)` until the end, then `None`. The only difference is the wait.',
        '`ReceiverStream` wraps the receiver of a channel so you can read the messages as a stream. This chapter only names it.',
        'This is the whole idea: a stream is for things that arrive over time, like messages or the lines of a file read bit by bit.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'total 60\n' },
      code: r`use trpl::StreamExt;

fn main() {
    trpl::run(async {
        let mut stream = trpl::stream_from_iter(vec![10, 20, 30]);
        let mut total = 0;

        loop {
            match stream.next().await {
                Some(n) => total += n,
                None => break,
            }
        }
        println!("total {}", total);
    });
}
`,
      ask: 'What does this program print?',
      options: ['total 60', 'total 0', 'total 30', 'It does not compile: a stream cannot hold numbers'], answer: 0,
      say: 'The stream gives 10, 20 and 30 one after the other, and each one is added to `total`. After the third item `next().await` gives `None` and the loop ends, so the program prints `total 60`.',
      twin: {
        id: 'q1t', expect: { stdout: 'product 24\n' },
        code: r`use trpl::StreamExt;

fn main() {
    trpl::run(async {
        let mut stream = trpl::stream_from_iter(vec![2, 3, 4]);
        let mut product = 1;

        loop {
            match stream.next().await {
                Some(n) => product *= n,
                None => break,
            }
        }
        println!("product {}", product);
    });
}
`,
        ask: 'What does this program print?',
        options: ['product 24', 'product 9', 'product 1', 'It does not compile: a stream cannot be multiplied'], answer: 0,
        say: 'The items 2, 3 and 4 are multiplied into `product`, starting from 1: 1 * 2 * 3 * 4 = 24.' } },
    { id: 'q2', expect: 'E0277',
      code: r`fn main() {
    trpl::run(async {
        let values = vec![1, 2, 3];
        let mut items = values.iter();

        let first = items.next().await;
        println!("{:?}", first);
    });
}
`,
      ask: 'Does this program compile?',
      options: ['No: an iterator\'s `next` gives an `Option`, which is not a future', 'Yes, and it prints Some(1)', 'No: `.await` is only allowed in `main`', 'Yes, but it prints None'], answer: 0,
      say: 'A plain iterator gives its next item at once, as an `Option`. There is nothing to wait for, so `.await` has no future to work on. Only a stream gives a future from `next`.' },
  ],
  rules: [
    'A [[stream]] is like an iterator, but the next item is a future: `stream.next().await` gives `Some(item)` or `None`.',
    'Make one from a list with `trpl::stream_from_iter(list)`.',
    '`next` comes from the trait `StreamExt`: write `use trpl::StreamExt;`. `E0599` = the method was not found.',
    'Read a stream with `loop { match stream.next().await { Some(x) => .., None => break } }`.',
    '`.await` needs a future. The `next` of a plain iterator gives an `Option`, not a future (`E0277`).',
  ],
  codes: [
    '`E0599` = a method was called that the type does not have in scope. Here `next` is missing because `StreamExt` was not imported.',
    '`E0277` = a trait is not implemented. Here an `Option` is not a future, so `.await` does not work on it.',
  ],
  bug: {
    id: 'b1', title: 'The next item is not found', expect: 'E0599',
    brief: 'The program should print every item of the stream, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    trpl::run(async {
        let mut stream = trpl::stream_from_iter(vec![1, 2, 3]);

        loop {
            match stream.next().await {
                Some(n) => println!("got {}", n),
                None => break,
            }
        }
    });
}
`,
    options: [
      { label: 'Write `stream.await` instead of `stream.next().await`', patch: [['stream.next().await', 'stream.await']],
        why: 'The stream is not a future. It is a series of items, and each single item is the future you await, through `next`.' },
      { label: 'Add `use trpl::StreamExt;` above `main`', patch: [['fn main() {', 'use trpl::StreamExt;\n\nfn main() {']], expect: { stdout: 'got 1\ngot 2\ngot 3\n' }, correct: true,
        why: '`next` is a method of the trait [[StreamExt]], not of the stream itself. A trait method can only be called when the trait is in scope, so the `use` line brings it in.' },
      { label: 'Read the stream with `for n in stream`', patch: [['loop {\n            match stream.next().await {\n                Some(n) => println!("got {}", n),\n                None => break,\n            }\n        }', 'for n in stream {\n            println!("got {}", n);\n        }']],
        why: 'A `for` loop works on iterators. A stream is not an iterator, so `for n in stream` does not compile. Each item must be asked for with `stream.next().await`.' },
      { label: 'Use the iterator method: `stream.iter().next()`', patch: [['stream.next().await', 'stream.iter().next()']],
        why: 'A stream has no `iter` method. The wait for the next item is the whole point of a stream, and `iter().next()` would drop it.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is a stream, how do you get its next item, and why must you import StreamExt?',
    ref: 'A stream is like an iterator whose items arrive over time, so getting the next item is a future. You write stream.next().await in a loop with a match, and it gives Some(item) until the end, then None. The method next belongs to the trait StreamExt, and a trait method can only be called when the trait is in scope, so you need use trpl::StreamExt.',
    points: ['a stream is like an iterator but the next item is a future', 'stream.next().await in a loop gives Some(item) then None', 'next comes from the StreamExt trait so it must be imported'],
  },
};
