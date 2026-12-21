// p6 (9.3): a constructor that checks its input once. E0616 (a private field read outside its mod). Caller bug = panic.
const r = String.raw;
const GUESS = r`mod game {
    pub struct Guess {
        value: i32,
    }

    impl Guess {
        pub fn new(value: i32) -> Guess {
            if !(value >= 1 && value <= 100) {
                panic!("guess must be 1 to 100, got {}", value);
            }
            Guess { value: value }
        }

        pub fn value(&self) -> i32 {
            self.value
        }
    }
}
`;
module.exports = {
  id: 'p6', brown: '9.3', title: 'A constructor that checks its input once',
  focus: 'A number can have a rule: a guess must be from 1 to 100. Where should that rule be checked: at every use, or once when the value is made?',
  hook: {
    id: 'h1', expect: { stdout: 'score: 50\nbad score: 0\nbad score: 101\n' },
    code: r`fn show(score: i32) {
    if !(score >= 1 && score <= 100) {
        println!("bad score: {}", score);
    } else {
        println!("score: {}", score);
    }
}

fn main() {
    show(50);
    show(0);
    show(101);
}
`,
    ask: 'The check is written once, in `show`. Now suppose the rule changes to 1 to 50, and the score is also used in ten other functions. How many places would you have to change, and what could go wrong if you missed one?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'guess: 42\nguess: 100\n' },
      code: GUESS + r`
fn main() {
    let good = game::Guess::new(42);
    println!("guess: {}", good.value());
    let edge = game::Guess::new(100);
    println!("guess: {}", edge.value());
}
`,
      read: [
        'The field `value` has no `pub`, so only code inside `mod game` can read it directly. Code outside uses the method `value()`.',
        '`Guess::new` checks the number once, when the value is made. A number outside 1 to 100 makes `panic!` stop the program with a message.',
        'Every later use can trust the value, so no other function needs the check. This is called [[validation]].',
      ],
      words: [
        ['constructor', 'The function that makes a value, such as `new`.'],
        ['validation', 'Checking a value once, when it is made, so that the rest of the code can trust it.'],
      ] },
    { id: 'w2', text: true,
      code: r`main calls game::Guess::new(42)
  new checks 42: inside 1 to 100, so it makes the Guess
  good.value() reads the field: 42

main calls game::Guess::new(0)
  new checks 0: outside 1 to 100, so panic!
  unwinding, then the exit status is 101
  nothing after this line runs
`,
      read: [
        'Read it as two calls. The first passes the check and gives back a `Guess`. The second fails the check.',
        'A method inside the same `mod` may read the private field. `main` is outside `mod game`, so it must call the method.',
        'A bad value passed into `new` is a bug in the code that calls it. A panic stops the program at the place where the value was made.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0616',
      code: GUESS + r`
fn main() {
    let good = game::Guess::new(42);
    println!("guess: {}", good.value);
}
`,
      ask: 'What happens when this program is built and run? Check who is allowed to read the field `value`.',
      options: ['It prints `guess: 42`, because a struct field can always be read', 'It does not compile: the field `value` is private to `mod game`', 'It compiles, then panics, because the field is not checked', 'It does not compile: a struct cannot have a field called `value`'], answer: 1,
      say: 'The field has no `pub`, so only code inside `mod game` can read it. `main` is outside the `mod`, so the compiler stops the build with E0616.',
      twin: {
        id: 'q1t', expect: { panic: 'guess must be 1 to 100, got 0' },
        code: GUESS + r`
fn main() {
    let ok = game::Guess::new(70);
    println!("ok: {}", ok.value());
    let bad = game::Guess::new(0);
    println!("bad: {}", bad.value());
}
`,
        ask: 'What happens at `game::Guess::new(0)`?',
        options: ['The value 0 is accepted, and the program ends with status 0', 'It panics with the message "guess must be 1 to 100, got 0" and exits with status 101', 'It does not compile: 0 is not allowed in a Guess', 'It returns a Guess that holds 0, and the next line uses it without a problem'], answer: 1,
        say: 'The check runs once, inside `new`. 0 is outside 1 to 100, so `panic!` runs with the message and the program stops with status 101. The rule is checked when the value is made, not at each use.' } },
    { id: 'q2', text: true,
      code: r`// a score must be from 1 to 100
// many functions will read it
`,
      ask: 'Where should the 1-to-100 check go?',
      options: ['In every function that reads the score', 'Once, in the constructor, so every later use can trust the value', 'Nowhere: the code that calls should be trusted', 'In `main` only, before the program starts'], answer: 1,
      say: 'One check in one place is easy to keep right. If the check lives in every use, one use can forget it, and then a bad value gets through.' },
  ],
  rules: [
    'A field without `pub` can be read only inside its own `mod`.',
    '`new` checks the value once, when the value is made.',
    'A bad value passed to `new` is a bug in the caller: `panic!` stops the program.',
    'After the check, every later use can trust the value.',
  ],
  codes: [
    '`E0616` = a field is private, and the code reads it from outside the `mod` that owns it.',
  ],
  bug: {
    id: 'b1', title: 'A constructor that lets 0 through', expect: { panic: 'attempt to divide by zero' },
    brief: 'The program should stop where the bad value is made. It builds, but it panics when it runs, far from the place where 0 was made. Read the message first, then pick the fix.',
    code: r`mod game {
    pub struct Guess {
        value: i32,
    }

    impl Guess {
        pub fn new(value: i32) -> Guess {
            Guess { value: value }
        }

        pub fn value(&self) -> i32 {
            self.value
        }
    }
}

fn steps_per_point(g: &game::Guess) -> i32 {
    100 / g.value()
}

fn main() {
    let g = game::Guess::new(0);
    println!("steps: {}", steps_per_point(&g));
}
`,
    options: [
      { label: 'Change `100 / g.value()` to `100 / (g.value() + 1)`', patch: [['100 / g.value()', '100 / (g.value() + 1)']],
        why: 'The division no longer hits zero, but 0 is still inside the `Guess`. Any other use of it can fail in a new way.' },
      { label: 'Add the 1-to-100 check with `panic!` inside `Guess::new`', patch: [['            Guess { value: value }', '            if !(value >= 1 && value <= 100) {\n                panic!("guess must be 1 to 100, got {}", value);\n            }\n            Guess { value: value }']], expect: { panic: 'guess must be 1 to 100, got 0' }, correct: true,
        why: 'Check the value once, in `new`. A 0 stops the program [[where the value is made]], and the message names the bad value.' },
      { label: 'Change `game::Guess::new(0)` in `main` to `game::Guess::new(1)`', patch: [['game::Guess::new(0)', 'game::Guess::new(1)']],
        why: 'This changes the value in `main` only. The next caller that passes 0 still gets a bad `Guess`.' },
      { label: 'Remove `pub` from `pub fn value`', patch: [['        pub fn value', '        fn value']],
        why: 'This only hides the method from `main`. It adds no check, so a 0 still gets through `new`.' },
    ],
  },
  sum: {
    ask: 'In your own words: a struct `Guess` has a `new` function that checks its number is from 1 to 100. Why check the value once in `new`, and why does a bad value passed to `new` panic?',
    ref: '`new` checks the number once, when the value is made, so the rest of the code can trust it. A bad value passed in is a bug in the caller, so `panic!` stops the program at the place where the value was made.',
    points: ['check once in new, so every later use can trust the value', 'a bad value passed to new is a caller bug, so it panics'],
  },
};
