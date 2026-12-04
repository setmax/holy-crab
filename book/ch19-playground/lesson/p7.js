// p7 (19.3): ignoring parts of a pattern: `_`, `_name`, `..`; slice patterns `[first, .., last]`; E0027, E0023, E0382.
const r = String.raw;
module.exports = {
  id: 'p7', brown: '19.3', title: 'Ignore what you do not need: _ and ..',
  focus: 'Some patterns name parts you do not need. `_` and `..` let you skip them. A pattern can also match a list of any length, such as a slice, by its shape.',
  hook: {
    id: 'h1', expect: { stdout: '7 apple\n' },
    code: r`fn main() {
    let record = (7, "apple", 1.5, true);
    let (id, name, price, in_stock) = record;
    println!("{} {}", id, name);
}
`,
    ask: 'Only `id` and `name` are printed. The other two names are never used. Must the pattern name all four parts of the tuple? What could you write instead for the parts you do not need?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '7 7 true\n1 4\ntoo short\n' },
      code: r`fn ends(v: &[i32]) {
    match v {
        [first, .., last] => println!("{} {}", first, last),
        _ => println!("too short"),
    }
}

fn main() {
    let record = (7, "apple", 1.5, true);
    let (id, _, _, _) = record;
    let (first, .., last) = record;
    println!("{} {} {}", id, first, last);
    ends(&[1, 2, 3, 4]);
    ends(&[5]);
}
`,
      read: [
        '`_` is a [[wildcard]]: it fits any value and names nothing. In `(id, _, _, _)` the three underscores skip the last three parts of the tuple.',
        '`..` is a [[rest pattern]]: it stands for the parts you skip. In `(first, .., last)` it skips the middle two parts, so `first` is 7 and `last` is true.',
        'A [[slice pattern]] such as `[first, .., last]` fits a list of two or more numbers. A list with one number does not fit it, so the `_` arm runs.',
      ],
      words: [
        ['_', 'A pattern that fits any value and gives it no name. Nothing is bound, so nothing is moved.'],
        ['_name', 'A name that starts with `_` is a real name: it binds the value, and moves it if it is not `Copy`. Only a bare `_` binds nothing.'],
        ['..', 'A pattern that stands for any number of parts you skip. Use it once in a tuple or a slice pattern.'],
        ['slice pattern', 'A pattern for a list of items of any length, such as `[first, .., last]`. It fits a list only when the list has the right shape.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0027',
      code: r`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 3, y: 8 };
    let Point { x } = p;
    println!("{}", x);
}
`,
      ask: 'Does this program compile? If not, why?',
      options: ['It prints 3', 'It does not compile: the pattern must name every field, or use `..` for the rest', 'It does not compile: `x` needs `mut`', 'It compiles, and prints 8, because the last field is the one that counts'], answer: 1,
      say: 'A struct pattern must say something about every field. `Point { x }` leaves out `y`, so the compiler stops with E0027. Add `y`, or write `Point { x, .. }` to skip the rest.',
      twin: {
        id: 'q1t', expect: 'E0023',
        code: r`fn main() {
    let v = Some(5);
    if let Some(a, b) = v {
        println!("{} {}", a, b);
    }
}
`,
        ask: 'Does this program compile? If not, why?',
        options: ['It compiles, and prints 5', 'It does not compile: `Some` holds one value, and this pattern names two', 'It does not compile: `if let` cannot take an `Option`', 'It compiles, and prints 5 with an empty second value'], answer: 1,
        say: '`Some` holds one value, so its pattern takes one name. `Some(a, b)` names two, and the compiler stops with E0023. Count the names in the pattern against the parts of the value.' } },
  ],
  rules: [
    '`_` fits any value and binds nothing, so nothing moves. `_name` is a real name: it binds, and it moves a value that is not `Copy`.',
    '`..` stands for the parts you skip. Use it once in a tuple or a slice pattern: `(first, .., last)`, `[first, .., last]`.',
    '`E0027` = a struct pattern does not name every field. Add the missing fields, or write `..` for the rest.',
    '`E0023` = a pattern has the wrong number of fields for its variant, such as `Some(a, b)`.',
    '`E0382` = a value was moved and is then used again. Here `_name` moved part of `order`.',
  ],
  codes: [
    '`E0382` = a value was moved earlier and is used again. Here: `_name` took the `String` out of `order`.',
  ],
  bug: {
    id: 'b1', title: 'A name in a pattern that moves the value', expect: 'E0382',
    brief: 'The program should print "apple 3". The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let order = (String::from("apple"), 3);
    let (_name, count) = order;
    println!("{} {}", order.0, count);
}
`,
    options: [
      { label: 'Write `mut _name` instead of `_name`', patch: [['let (_name, count)', 'let (mut _name, count)']],
        why: '`mut` lets the name change later. It does not stop `_name` from taking the `String` out of `order`.' },
      { label: 'Change `order.0` to `order.1`', patch: [['println!("{} {}", order.0, count);', 'println!("{} {}", order.1, count);']],
        why: 'The program would use the count twice and never print the name. The job was to print the name and the count.' },
      { label: 'Write `_` instead of `_name`', patch: [['let (_name, count)', 'let (_, count)']], expect: { stdout: 'apple 3\n' }, correct: true,
        why: '[[`_` binds nothing]], so `order` is not moved. `order.0` is still there to print, and `count` is a copy of the number.' },
      { label: 'Write the pattern in square brackets: `let [_name, count]`', patch: [['let (_name, count)', 'let [_name, count]']],
        why: 'Square brackets are for a list, not for a tuple. The shape of the pattern does not fit the value.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does `_` do that `_name` does not, and what does `..` do?',
    ref: '`_` fits any value and binds nothing, so the value is not moved. `_name` is a real name: it binds the value and moves a value that is not Copy. `..` stands for the parts you skip in a tuple, a struct or a slice pattern.',
    points: ['`_` binds nothing and does not move the value', '`_name` binds and moves like any other name', '`..` stands for the parts you skip'],
  },
};
