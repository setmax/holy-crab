// p0 (16.0): words only. No thread, channel, lock or Arc word here (build.js word guard).
const r = String.raw;
module.exports = {
  id: 'p0', brown: '16.0', words: true, title: 'Two jobs at once: concurrent, parallel, data race',
  focus: 'Concurrent means parts of a program run independently. Parallel means they run at the same moment. A data race is the big danger when two parts touch the same value.',
  hook: {
    id: 'h1', expect: { stdout: '500500 2001000\n' },
    code: r`fn add_up(n: u32) -> u32 {
    let mut total = 0;
    for i in 1..=n {
        total += i;
    }
    total
}

fn main() {
    let a = add_up(1000);
    let b = add_up(2000);

    println!("{} {}", a, b);
}
`,
    ask: 'Two jobs, run one after the other: `a` first, then `b`. Neither job needs the result of the other. Does `b` have to wait for `a`? Could a computer do both at the same moment? And what could go wrong if both jobs changed one shared variable?',
  },
  worked: [
    { id: 'w1', text: true,
      code: `one helper (takes turns)          two helpers (same moment)

time  helper                       time  helper 1      helper 2
1     job A, first half            1     job A         job B
2     job B, first half            2     job A         job B
3     job A, second half           3     done          done
4     job B, second half
5     done                         3 steps instead of 5
`,
      read: [
        'On the left one helper switches between two jobs. Both jobs make progress, but only one runs at any moment. That is [[concurrent]].',
        'On the right two helpers each take one job, and both run at the same moment. That is [[parallel]]. It needs a computer with more than one core.',
        'A program can be concurrent on one core and parallel on many, with the same code. The program only says what is independent; the computer decides how to run it.',
      ],
      words: [
        ['concurrent', 'Parts of a program that are [[b:independent]], so each can make progress without waiting for the other. They may take turns or run together.'],
        ['parallel', 'Parts that really run at the [[b:same moment]], on different cores. Parallel work is always concurrent; concurrent work is not always parallel.'],
        ['data race', 'Two parts touch the same value at the same moment, at least one of them writes, and nothing makes one wait for the other. The result is [[b:undefined behavior]] (chapter 4).'],
      ] },
  ],
  predict: [
    { id: 'q1', text: true,
      code: `Cook A has one stove and two pots. She stirs
pot 1, then pot 2, then pot 1 again.

Cook B and cook C have a stove each. Both stir
a pot, at the same moment.`,
      ask: 'Which sentence is right?',
      options: ['A is concurrent, B and C are parallel', 'A is parallel, B and C are concurrent', 'All three are only concurrent', 'None of them is concurrent: each cook only does one job'], answer: 0,
      say: 'Cook A switches between two jobs, so she is concurrent. Cooks B and C work at the same moment, so they are parallel (and concurrent too). One helper taking turns is never parallel.',
      twin: {
        id: 'q1t', text: true,
        code: `Shop 1: one clerk serves customer A for a minute,
then customer B for a minute, then goes back to A.

Shop 2: two clerks, each serving one customer,
both at the same moment.`,
        ask: 'Which sentence is right?',
        options: ['Shop 1 is concurrent, shop 2 is parallel', 'Shop 1 is parallel, shop 2 is only concurrent', 'Both shops are parallel', 'Neither shop is concurrent'], answer: 0,
        say: 'One clerk who switches between customers makes progress on both, but never serves two at the same moment: concurrent, not parallel. Two clerks at the same moment are parallel.' } },
    { id: 'q2', text: true,
      code: `counter = 5

helper 1 reads counter (5), adds 1, writes 6
helper 2 reads counter (5), adds 1, writes 6
        both at the same moment, nothing orders them`,
      ask: 'What is this, and what is the problem?',
      options: ['A data race: the counter ends at 6, so one add is lost', 'Parallel work: the counter correctly ends at 7', 'Not a problem: both helpers wrote the same number', 'A crash: the program stops because both helpers wrote'], answer: 0,
      say: 'Two helpers touched one value at the same moment and both wrote. Each read 5, so both wrote 6: one add is lost. Safe Rust refuses to compile this shape, which is the point of the chapter.' },
    { id: 'q3', text: true,
      code: `job A:  read a list and print its length
job B:  read the same list and print its first item
two helpers, same moment`,
      ask: 'Is there a data race?',
      options: ['No: both only read, and a race needs at least one writer', 'Yes: two helpers use one list at the same moment', 'Yes, but only if the list is long', 'No, but only because each job is short'], answer: 0,
      say: 'A data race needs two things at once: two parts on one value and at least one writer. Many readers are fine. The danger is two writers, or a writer and a reader, at the same moment.' },
  ],
  rules: [
    '[[Concurrent]]: parts of a program run independently and can make progress without each other. [[Parallel]]: parts run at the same moment on different cores.',
    'Parallel work is always concurrent. Concurrent work on one core only takes turns.',
    'A [[data race]] is two parts on one value at the same moment, with at least one writer and nothing to order them.',
    'A data race is undefined behavior (chapter 4). Safe Rust does not compile it.',
  ],
  codes: [],
  sum: {
    ask: 'In your own words: what is the difference between concurrent and parallel, and what is a data race?',
    ref: 'Concurrent means parts of a program are independent and can make progress without waiting for each other; they may just take turns. Parallel means they really run at the same moment on different cores. A data race happens when two parts use the same value at the same moment, at least one writes, and nothing orders them; the result is undefined behavior, so safe Rust refuses such code.',
    points: ['concurrent = independent parts that can take turns, parallel = at the same moment on different cores', 'a data race = two parts on one value at the same moment with at least one writer and no order', 'a data race is undefined behavior and safe Rust does not allow it'],
  },
};
