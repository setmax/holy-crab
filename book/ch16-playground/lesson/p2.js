// p2 (16.1 move): why a thread needs `move`. No new concept id (move is ch13); E0373 and E0382 are the codes.
const r = String.raw;
module.exports = {
  id: 'p2', brown: '16.1', title: 'move: the thread owns what it uses',
  focus: 'A thread can run longer than the function that started it, so its closure cannot borrow local values. move gives the closure ownership, and then main cannot use the value any more.',
  hook: {
    id: 'h1', expect: { stdout: '[1, 2, 3]\n' },
    code: r`fn main() {
    let v = vec![1, 2, 3];

    let show = move || println!("{:?}", v);

    show();
}
`,
    ask: 'The closure `show` has `move` in front, so it takes `v` for itself. Now picture this closure running on another thread, which may still be busy after `main` has ended and `v` is gone. Should that closure borrow `v` or own it? Why?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '[1, 2, 3] has 3 items\n' },
      code: r`use std::thread;

fn main() {
    let v = vec![1, 2, 3];

    let handle = thread::spawn(move || {
        println!("{:?} has {} items", v, v.len());
    });

    handle.join().unwrap();
}
`,
      read: [
        '`move` makes the closure take `v` instead of borrowing it. From that line on the thread owns the `Vec`, and main may not use `v`.',
        'Rust cannot know how long a thread runs. If the closure only borrowed `v`, main could end first and the borrow would point at nothing. So `spawn` asks for a closure that owns what it uses.',
        'When the thread ends, the closure is dropped, and `v` is dropped with it.',
      ],
      words: [] },
    { id: 'w2', text: true,
      code: `step  main                          t1
1     owns v = [1, 2, 3]
2     spawn(move || closure)          the closure now owns v
3     v is gone from main           running, uses v
4     join() waits                  ends; closure dropped, v freed
5     main goes on, v still gone

without move:  at step 3 main still owns v, t1 only holds a borrow.
               main could end at step 4 and free v while t1 still reads it.
               Rust refuses this when it builds the program (E0373).
`,
      read: [
        'Follow `v` down the table. It is main\'s at step 1, and the closure\'s from step 2.',
        'With `move` the thread is the only owner, so nobody can free `v` under it. The data lives exactly as long as the thread needs it.',
        'The last block shows the danger that `move` removes: a borrow that may outlive the owner.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: 'E0382',
      code: r`use std::thread;

fn main() {
    let v = vec![1, 2, 3];

    let handle = thread::spawn(move || {
        println!("thread has {}", v.len());
    });

    handle.join().unwrap();
    println!("main has {}", v.len());
}
`,
      ask: 'What happens when this program is built?',
      options: ['It prints "thread has 3" and then "main has 3"', 'It does not compile: v was moved into the closure, so main cannot use it', 'It does not compile: the thread borrows v and may outlive main', 'It prints "thread has 3" and then panics'], answer: 1,
      say: '`move` gave `v` to the closure, so after `spawn` the value belongs to the thread. Using `v.len()` in main is a use after move (E0382), even after `join`.',
      twin: {
        id: 'q1t', expect: 'E0382',
        code: r`use std::thread;

fn main() {
    let name = String::from("hi");

    let handle = thread::spawn(move || {
        println!("{}", name);
    });

    handle.join().unwrap();
    println!("{}", name);
}
`,
        ask: 'What happens when this program is built?',
        options: ['It prints "hi" twice', 'It does not compile: name was moved into the thread', 'It does not compile: println! cannot print a String', 'It prints "hi" once, and the second println! prints nothing'], answer: 1,
        say: 'The closure took `name` with `move`. A `String` is not copied, so main has nothing left to print (E0382).' } },
    { id: 'q2', expect: { stdout: '3\n' },
      code: r`use std::thread;

fn main() {
    let words = vec![String::from("a"), String::from("bb")];

    let handle = thread::spawn(move || {
        let mut total = 0;
        for w in &words {
            total += w.len();
        }
        total
    });

    println!("{}", handle.join().unwrap());
}
`,
      ask: 'What does this program print?',
      options: ['2', '3', '"a bb"', 'It does not compile: words is used in the thread without a borrow'], answer: 1,
      say: 'The thread owns `words` after `move`, loops over it by reference and adds the lengths 1 + 2 = 3. It returns the total, and main prints what `join` gives back.' },
  ],
  rules: [
    'A thread may run longer than the function that started it, so its closure [[cannot borrow]] local values.',
    '`move` gives the closure [[ownership]] of every value it uses. The thread owns them until it ends.',
    'After a `move`, main cannot use the value any more, not even after `join`.',
    '`E0373` = the closure may outlive the function but it borrows a local value. Add `move`.',
    '`E0382` = a value was used after it moved. Here the thread took it.',
  ],
  codes: [
    '`E0373` = the closure may outlive the current function, but it borrows a value that the function owns. Add `move`.',
    '`E0382` = a value was used after it moved. Here `move` gave it to the thread.',
  ],
  bug: {
    id: 'b1', title: 'The closure that may outlive main', expect: 'E0373',
    brief: 'The program should print the vector from the thread, but the compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::thread;

fn main() {
    let v = vec![1, 2, 3];

    let handle = thread::spawn(|| {
        println!("here is v: {:?}", v);
    });

    handle.join().unwrap();
}
`,
    options: [
      { label: 'Write `let mut v`', patch: [['let v', 'let mut v']],
        why: '`mut` lets a variable change. It says nothing about who owns `v` or how long the closure lives. The error is about the borrow, not about changing.' },
      { label: 'Write `move ||` in front of the closure', patch: [['spawn(||', 'spawn(move ||']], expect: { stdout: 'here is v: [1, 2, 3]\n' }, correct: true,
        why: '`move` gives the closure ownership of `v`, so [[nothing can free `v` while the thread runs]]. The closure no longer depends on main.' },
      { label: 'Write `&v` inside the `println!`', patch: [['{:?}", v)', '{:?}", &v)']],
        why: '`&v` is still a borrow of `v`, and the closure still only borrows it. The thread may outlive main, so the borrow can still point at nothing.' },
      { label: 'Call `drop(v)` before `spawn`', patch: [['let handle', 'drop(v);\n    let handle']],
        why: '`drop(v)` frees the vector, so the thread would have nothing left to print. It also moves `v`, so the closure could not use it at all.' },
    ],
  },
  sum: {
    ask: 'In your own words: why does a closure given to spawn usually need move, and what can main not do afterwards?',
    ref: 'A thread can run longer than the function that started it, so the closure cannot just borrow local values: a borrow could point at something already freed. The move keyword gives the closure ownership of what it uses, and the thread keeps it until it ends. After that main no longer owns the value and cannot use it, even after join.',
    points: ['a thread may outlive the function, so a borrow could dangle (E0373)', 'move gives the closure ownership of the values it uses', 'after move main cannot use the value any more (E0382)'],
  },
};
