// p1 (9.1): panic! and unwinding. A run-time index out of range is a panic. No Result yet.
const r = String.raw;
module.exports = {
  id: 'p1', brown: '9.1', title: 'panic!: the program stops',
  focus: 'Some mistakes show up only while the program runs. When Rust cannot go on, it [[panic]]s: it prints a message, tidies up, and stops the program.',
  hook: {
    id: 'h1', expect: { panic: 'index out of bounds' },
    code: r`fn main() {
    let names = vec!["Ana", "Bo", "Cy"];
    let pick = names.len();
    println!("start");
    println!("{}", names[pick]);
    println!("end");
}
`,
    ask: 'The vector has three names, and `pick` is its length. The index 3 is one past the last name. The program prints `start`. What happens on the next line, and does `end` ever print?',
  },
  worked: [
    { id: 'w1', expect: { panic: 'age 200 is not real' },
      code: r`fn check_age(age: u32) {
    if age > 150 {
        panic!("age {} is not real", age);
    }
    println!("age ok: {}", age);
}

fn main() {
    check_age(30);
    check_age(200);
    println!("done");
}
`,
      read: [
        '`panic!("...")` is a macro that stops the program on purpose. The text in the brackets is the message, and it goes to the error output.',
        'When it runs, Rust does [[unwinding]]: it walks back up through the functions that were running, cleans up each one, then ends the program. The program does not go on to the next line, so `done` never prints.',
        'A program that ends by a panic gives the exit status 101. A status of 0 means the program ended normally.',
      ],
      words: [
        ['panic', 'The program cannot go on, so it prints a message and stops. `panic!` does it on purpose; a bad index does it by itself.'],
        ['unwinding', 'After a panic, Rust walks back up through the running functions and cleans up what each one owns, then ends the program.'],
        ['as', 'Changes the type of a number: `v.len() as i32` turns the `usize` count into an `i32`. The value is kept when it fits the new type. When it does not fit, `as` gives a different number and no error.'],
      ] },
    { id: 'w2', text: true,
      code: r`main() calls check_age(200)
  check_age() runs panic!("age 200 is not real")

  error output:  thread 'main' panicked at src/main.rs
                 age 200 is not real
  unwinding:  check_age is cleaned up, then main is cleaned up
  exit status:  101        println!("done") never runs
`,
      read: [
        'Read it as a time line from top to bottom. The call goes down into `check_age`, and the panic happens there.',
        'The message goes to the error output, not to the normal output. The cleaning up goes back up the same way the calls went down.',
        'There is no line after the panic that runs. A panic is the end of the program, not a mistake you can skip over.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'age ok: 30\nage ok: 150\ndone\n' },
      code: r`fn check_age(age: u32) {
    if age > 150 {
        panic!("age {} is not real", age);
    }
    println!("age ok: {}", age);
}

fn main() {
    check_age(30);
    check_age(150);
    println!("done");
}
`,
      ask: 'What happens when this program runs? Check whether `age > 150` is true when age is 150.',
      options: ['It panics on the second call and exits with status 101', 'It prints `age ok: 30`, `age ok: 150` and `done`, and exits with status 0', 'It prints `age ok: 30`, then panics, and `done` never prints', 'It does not compile: 150 is too big for a `u32`'], answer: 1,
      say: 'The test is `age > 150`. 150 is not more than 150, so the `panic!` is skipped. Both calls print, `done` prints, and the program ends normally.',
      twin: {
        id: 'q1t', expect: { panic: 'index out of bounds: the len is 3 but the index is 3' },
        code: r`fn main() {
    let scores = vec![70, 85, 90];
    let last = scores.len();
    println!("first: {}", scores[0]);
    println!("last: {}", scores[last]);
}
`,
        ask: 'What happens when this program runs? Look at what `len()` returns, and which places `scores` really has.',
        options: ['It prints both lines, and the second one shows 90', 'It prints `first: 70`, then panics with an "index out of bounds" message', 'It does not compile: the compiler sees that the index is too big', 'It prints `first: 70`, then prints 0 for the missing score'], answer: 1,
        say: 'The first line is fine. `last` is 3, but the places are 0, 1 and 2, so `scores[last]` panics. The number comes from `len()` at run time, so the compiler cannot see the mistake before the program runs.' } },
    { id: 'q2', text: true,
      code: r`fn main() {
    println!("one");
    panic!("stop here");
    println!("two");
}
`,
      ask: 'After the `panic!` runs, what does the program do?',
      options: ['It goes on to print `two`, because the message is only a warning', 'It cleans up as it walks back up, then ends with the exit status 101', 'It asks the user whether to go on', 'It ends at once with the exit status 0'], answer: 1,
      say: 'A panic is not a warning. Rust unwinds (cleans up on the way back up) and then ends the program with the status 101. `two` never prints.' },
  ],
  rules: [
    '`panic!("message")` prints the message to the error output and stops the program.',
    'After a panic Rust unwinds: it cleans up as it walks back up, then ends with the exit status 101.',
    'Nothing after a panic runs, and the program ends with status 101.',
    'An index past the end of a `Vec` panics. Look at `len()` before you index.',
  ],
  codes: [],
  bug: {
    id: 'b1', title: 'A run-time panic from an index', expect: { panic: 'index out of bounds' },
    brief: 'The program should print 0 when the place does not exist. It compiles, but it panics when it runs. Read the message first, then pick the fix.',
    code: r`fn item_at(items: &[i32], pos: usize) -> i32 {
    items[pos]
}

fn main() {
    let items = vec![10, 20, 30];
    println!("{}", item_at(&items, 1));
    println!("{}", item_at(&items, 5));
}
`,
    options: [
      { label: 'Change `items[pos]` to `items[pos - 1]`', patch: [['    items[pos]', '    items[pos - 1]']],
        why: 'This reads a different place, but the function still indexes without looking at the length, so a place that is too big can still be asked for.' },
      { label: 'Add `if pos < items.len() { items[pos] } else { 0 }`', patch: [['    items[pos]', '    if pos < items.len() {\n        items[pos]\n    } else {\n        0\n    }']], expect: { stdout: '20\n0\n' }, correct: true,
        why: 'Look at `len()` before you index. If the place is past the end, the function gives 0 and the program [[never panics]].' },
      { label: 'Change `usize` to `i32`', patch: [['pos: usize', 'pos: i32']],
        why: 'A slice cannot be indexed by an `i32`, so this does not build. It also does nothing to check the length.' },
      { label: 'Put `panic!("bad place");` before the line', patch: [['    items[pos]', '    panic!("bad place");\n    items[pos]']],
        why: 'A `panic!` stops the program too. It makes the stop happen on purpose, but the program still stops instead of giving 0.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does a panic do to the program, and what is one way to stop a bad index from causing it?',
    ref: 'A panic prints a message, unwinds (cleans up while walking back up the running functions) and ends the program with the exit status 101. Nothing after it runs. A bad index panics at run time, so you look at `len()` first and handle the case where the place does not exist.',
    points: ['a panic prints a message, unwinds and ends the program', 'nothing after the panic runs (exit status 101)', 'check len() before indexing to avoid the panic'],
  },
};
