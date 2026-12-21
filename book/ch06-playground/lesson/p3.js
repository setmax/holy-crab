// p3 (6.2): match: arms, a pattern that binds a value out of a variant, every arm gives the same type. E0308 (arms of different types).
const r = String.raw;
const COIN = r`#[derive(Debug)]
enum UsState {
    Alabama,
    Alaska,
}

enum Coin {
    Penny,
    Nickel,
    Dime,
    Quarter(UsState),
}

`;
const VALUE = r`fn value_in_cents(coin: Coin) -> u8 {
    match coin {
        Coin::Penny => 1,
        Coin::Nickel => 5,
        Coin::Dime => 10,
        Coin::Quarter(state) => {
            println!("State quarter from {:?}!", state);
            25
        }
    }
}

`;
module.exports = {
  id: 'p3', brown: '6.2', title: 'match: one arm for each case',
  focus: 'An `if` chain checks one case after another. A [[match]] looks at the value once and runs the one [[arm]] that fits it.',
  hook: {
    id: 'h1', expect: { stdout: 'two\nother\n' },
    code: r`fn name_of(code: u8) -> String {
    if code == 1 {
        String::from("one")
    } else if code == 2 {
        String::from("two")
    } else {
        String::from("other")
    }
}

fn main() {
    println!("{}", name_of(2));
    println!("{}", name_of(7));
}
`,
    ask: 'The function checks the code one case at a time. What does the program print? The chain gets longer with every new code: is there a way to say "for this value, do that" without a long list of `if` lines?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '1\nState quarter from Alaska!\n25\n' },
      code: COIN + VALUE + r`fn main() {
    println!("{}", value_in_cents(Coin::Penny));
    println!("{}", value_in_cents(Coin::Quarter(UsState::Alaska)));
}
`,
      read: [
        'The `match coin` checks the value against each [[arm]] from top to bottom. Each arm is a [[pattern]], then `=>`, then the result. The first arm that fits runs, and the rest are skipped.',
        'The arm `Coin::Quarter(state)` is a [[pattern]] that also binds a value: `state` gets the `UsState` inside the `Quarter`, so the arm can use it. The `Penny` arm holds no data, so it binds nothing.',
        'Every arm gives a `u8`, and the whole `match` is that `u8`. The function returns it with no `return` and no semicolon after the `match`.',
      ],
      words: [
        ['match', 'Checks a value against a list of arms and runs the first arm that fits. The `match` is itself a value.'],
        ['arm', 'One line of a `match`: a pattern, then `=>`, then the result for that pattern.'],
        ['pattern', 'The part of an arm that says which values fit, such as `Coin::Dime`. A pattern can also bind a value: `Coin::Quarter(state)` gives the data inside the variant the name `state`.'],
      ] },
    { id: 'w2', text: true,
      code: r`match coin {
    Coin::Penny => 1,                  no data, gives 1
    Coin::Quarter(state) => {          binds the UsState inside Quarter to "state"
        println!("{:?}", state);
        25
    }
}

the arms are tried top to bottom
the first arm that fits runs; the others are skipped
every arm gives the same type (here u8)
`,
      read: [
        'The left side of each arm is the pattern, the right side is the result. A `=>` joins them.',
        'The name `state` exists only inside its own arm. Outside that arm there is no `state`.',
        'Compare with the hook: there each `if` tested a number. Here the arms test the variant, and the data inside it is given a name.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '10\nState quarter from Alaska!\n25\n' },
      code: COIN + VALUE + r`fn main() {
    println!("{}", value_in_cents(Coin::Dime));
    println!("{}", value_in_cents(Coin::Quarter(UsState::Alaska)));
}
`,
      ask: 'The first call passes `Coin::Dime`. What does the first line print?',
      options: ['`1`', '`State quarter from Alaska!`', '`10`', '`25`'], answer: 2,
      say: '`Coin::Dime` fits the `Dime` arm, which gives 10. That line is printed first. The `Quarter` call comes second, so its text is the second line.',
      twin: {
        id: 'q1t', expect: { stdout: 'Some(6)\nNone\n' },
        code: r`fn double_some(v: Option<u8>) -> Option<u8> {
    match v {
        Some(n) => Some(n * 2),
        None => None,
    }
}

fn main() {
    println!("{:?}", double_some(Some(3)));
    println!("{:?}", double_some(None));
}
`,
        ask: 'The arm binds a value and gives a result. What does the first line print?',
        options: ['`Some(6)`', '`Some(3)`', '`6`', 'It does not compile: `n * 2` gives a number, not an `Option`'], answer: 0,
        say: 'The `Some(n)` arm binds `n` to 3, and the arm gives `Some(n * 2)`, which is `Some(6)`. `None` fits the other arm and gives `None`.' } },
    { id: 'q2', text: true,
      code: r`match coin {
    Coin::Quarter(state) => {
        println!("{:?}", state);
        25
    }
    Coin::Penny => 1,
}
`,
      ask: 'In the arm `Coin::Quarter(state)`, what is `state`?',
      options: ['The whole `Coin` value that was passed in', 'The name of the variant, `Quarter`', 'A function that gives back a `UsState`', 'A new name that holds the `UsState` inside the `Quarter` variant'], answer: 3,
      say: 'When this arm fits, `state` holds the data that was inside `Quarter`, here a `UsState`. The name is new in that arm only. The whole value is not passed in again.' },
  ],
  rules: [
    '`match value { pattern => result, ... }` checks the arms from top to bottom and runs the first one that fits.',
    'A pattern such as `Coin::Quarter(state)` binds the data inside the variant to a new name.',
    'Every arm of one `match` must give the same type, because the whole `match` is one value.',
    '`E0308` = the arms give values of different types.',
  ],
  codes: [
    '`E0308` = two arms of one `match` give values of different types, such as a number and a `&str`.',
  ],
  bug: {
    id: 'b1', title: 'Arms that give different types', expect: 'E0308',
    brief: 'The program should print `5`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`enum Coin {
    Penny,
    Nickel,
}

fn value_in_cents(coin: Coin) -> u8 {
    match coin {
        Coin::Penny => 1,
        Coin::Nickel => "five",
    }
}

fn main() {
    println!("{}", value_in_cents(Coin::Nickel));
}
`,
    options: [
      { label: 'Change `{}` to `{:?}` in `main`', patch: [['println!("{}", value_in_cents', 'println!("{:?}", value_in_cents']],
        why: 'The error is in the arms of the `match`, not in how the number is printed. The arms still give different types.' },
      { label: 'Change the return type `u8` to `&str`', patch: [['-> u8 {', '-> &str {']],
        why: 'The `Penny` arm still gives the number `1`, so the arms still do not agree on one type.' },
      { label: 'Change `"five"` to `5`', patch: [['"five"', '5']], expect: { stdout: '5\n' }, correct: true,
        why: 'Both arms now give a number, so every arm gives the same [[type]], `u8`.' },
      { label: 'Change `1` to `"one"`', patch: [['=> 1,', '=> "one",']],
        why: 'Now both arms give text, but the function returns a `u8`, so the arms still do not match the return type.' },
    ],
  },
  sum: {
    ask: 'In your own words: a `match` checks an `enum` value, such as a `Coin` (Penny, Nickel, Dime or Quarter), against each arm. How does it pick an arm? The `Quarter` variant holds a value (a US state). What does the pattern `Coin::Quarter(state)` do with it?',
    ref: 'A `match` checks the arms from top to bottom and runs the first arm whose pattern fits the value. A pattern like `Coin::Quarter(state)` takes the data inside the variant and gives it the name `state` in that arm. All arms must give the same type.',
    points: ['the arms are checked top to bottom; the first one that fits runs', 'a pattern can bind the data inside a variant to a new name', 'all arms of one match give the same type (E0308 if not)'],
  },
};
