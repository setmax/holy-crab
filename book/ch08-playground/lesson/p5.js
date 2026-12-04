// p5 (8.3): HashMap: insert, get in a match, a sum over the values (order-free), a String key moved by insert (E0382).
const r = String.raw;
const W1 = r`use std::collections::HashMap;

fn main() {
    let mut scores: HashMap<String, u32> = HashMap::new();
    scores.insert(String::from("Blue"), 50);
    scores.insert(String::from("Red"), 30);
    match scores.get("Blue") {
        Some(s) => println!("Blue: {}", s),
        None => println!("no Blue score"),
    }
    match scores.get("Green") {
        Some(s) => println!("Green: {}", s),
        None => println!("no Green score"),
    }
    let mut total = 0;
    for pair in &scores {
        total += *pair.1;
    }
    println!("total: {}", total);
    println!("players: {}", scores.len());
}
`;
module.exports = {
  id: 'p5', brown: '8.3', title: 'A hash map: find a value by its key',
  focus: 'A [[hash map]] stores pairs. You put in a key and a value, and later you ask for the value with the key. Use it when you want a value by its name, not by its place number.',
  hook: {
    id: 'h1', expect: { stdout: 'Blue 50\nRed 30\n' },
    code: r`fn main() {
    let names = vec![String::from("Blue"), String::from("Red")];
    let scores = vec![50, 30];
    for i in 0..names.len() {
        println!("{} {}", names[i], scores[i]);
    }
}
`,
    ask: 'What does the program print? The two lists are linked only by the place number `i`. Is there a way to store each score under its name, so you can ask for Red\'s score directly?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'Blue: 50\nno Green score\ntotal: 80\nplayers: 2\n' },
      code: W1,
      read: [
        '`HashMap::new()` makes an empty [[hash map]]. `insert(key, value)` adds one pair: a [[key]] such as `"Blue"` and a [[value]] such as `50`. The `use` line at the top brings the type in, as in chapter 7, and the map is `mut` because it changes.',
        '`scores.get("Blue")` gives `Some(&50)` when the key is there and `None` when it is not, like `Vec::get` in part 1. `get` takes a reference to the key, so the key `"Blue"` works for a `String` key.',
        '`for pair in &scores` visits each pair. `pair.1` is the value, the second part of the pair, the same way a tuple works in chapter 3. The total is 80 in any order, because the order of a map is random and this code never prints the whole map.',
      ],
      words: [
        ['hash map', 'A collection of pairs. Each pair has a key you look up by and a value you get back. Its type is `HashMap`.'],
        ['key', 'The name you look a value up by. A map keeps one value for each key.'],
        ['value', 'The thing stored under a key.'],
      ] },
    { id: 'w2', text: true,
      code: r`let mut ages: HashMap<&str, u32> = HashMap::new();
ages.insert("Ann", 31);
ages.insert("Bob", 27);

ages.len()          2
ages.get("Ann")     Some(&31)
ages.get("Cy")      None
`,
      read: [
        '`len()` counts the pairs, so two different keys give 2.',
        '`get` gives `Some(&31)` when the key is there and `None` when it is not, so you still read it with a `match`.',
        'A `&str` key is copied into the map, so it can still be used after `insert`. A `String` key is moved, as the bug card shows.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'no Blue score\nno Green score\ntotal: 80\nplayers: 2\n' },
      code: W1.replace('scores.get("Blue")', 'scores.get("blue")'),
      ask: 'This is the worked example with one change: the first `get` now asks for `"blue"` in lower case. What does the program print?',
      options: ['It prints `Blue: 50`, then `no Green score`, `total: 80` and `players: 2`', 'It does not compile: `get` needs a `String` key, not a `&str`', 'It prints `no Blue score`, then `no Green score`, `total: 80` and `players: 2`', 'It panics, because `blue` is not a key in the map'], answer: 2,
      say: 'Keys are compared exactly, so `"blue"` is not `"Blue"`. The first `match` takes its `None` arm. The total is still 80, and there are still 2 players.',
      twin: {
        id: 'q1t', expect: { stdout: 'cup: 9\nsum: 15\n' },
        code: r`use std::collections::HashMap;

fn main() {
    let mut stock: HashMap<String, u32> = HashMap::new();
    stock.insert(String::from("pen"), 4);
    stock.insert(String::from("cup"), 9);
    stock.insert(String::from("ink"), 2);
    match stock.get("cup") {
        Some(n) => println!("cup: {}", n),
        None => println!("no cup"),
    }
    let mut sum = 0;
    for pair in &stock {
        sum += *pair.1;
    }
    println!("sum: {}", sum);
}
`,
        ask: 'Different map, same idea: one lookup and a sum over the values. What does the program print?',
        options: ['`cup: 4`, then `sum: 15`', '`cup: 9`, then `sum: 9`', 'It does not compile: `ink` and `pen` need `&str` keys', '`cup: 9`, then `sum: 15`'], answer: 3,
        say: 'The lookup for `"cup"` finds 9. The loop adds all three values, 4 + 9 + 2 = 15, and the order of the loop does not change the sum.' } },
    { id: 'q2', text: true,
      code: r`let mut ages: HashMap<String, u32> = HashMap::new();
ages.insert(String::from("Ann"), 31);
ages.insert(String::from("Ann"), 32);
`,
      ask: 'After these lines, what does `ages.get("Ann")` give?',
      options: ['`None`, because the second insert clashes with the first', '`Some(&31)`, because the first value stays', '`Some(&32)`, because the second insert replaces the value', 'It does not compile: a key can only be inserted once'], answer: 2,
      say: 'A second `insert` with the same key replaces the old value. The map keeps one value for each key, so the answer is `Some(&32)`.' },
  ],
  rules: [
    '`use std::collections::HashMap;` brings the type in. `HashMap::new()` makes an empty map, and the map must be `mut` to insert.',
    '`m.insert(key, value)` adds a pair. Inserting the same key again replaces the old value.',
    '`m.get(key)` gives `Some(&value)` or `None`, and it never adds anything.',
    'The order of a map is random, so print one lookup or a sum, never the whole map.',
  ],
  codes: [
    '`E0382` = a value was moved and then used again. Here a `String` key went into the map with `insert`, so the old name cannot be used.',
  ],
  bug: {
    id: 'b1', title: 'A String key is moved by insert', expect: 'E0382',
    brief: 'The program should print `Blue has 50`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::collections::HashMap;

fn main() {
    let mut scores: HashMap<String, u32> = HashMap::new();
    let name = String::from("Blue");
    scores.insert(name, 50);
    match scores.get("Blue") {
        Some(p) => println!("{} has {}", name, p),
        None => println!("no score"),
    }
}
`,
    options: [
      { label: 'Remove `mut` from `let mut scores`', patch: [['let mut scores', 'let scores']],
        why: 'The map must be `mut` to take an insert, so this does not stop `name` from being moved into the map.' },
      { label: 'Insert `&name` instead of `name`', patch: [['scores.insert(name, 50);', 'scores.insert(&name, 50);']],
        why: 'A reference is not a `String`, and this map stores `String` keys, so `insert` still cannot take it.' },
      { label: 'Insert `name.clone()` instead of `name`', patch: [['scores.insert(name, 50);', 'scores.insert(name.clone(), 50);']], expect: { stdout: 'Blue has 50\n' }, correct: true,
        why: '`clone` [[makes a second copy of the key]], so the map takes the copy and `name` is still yours for the `println!`.' },
      { label: 'Insert `name.as_str()` instead of `name`', patch: [['scores.insert(name, 50);', 'scores.insert(name.as_str(), 50);']],
        why: '`as_str` gives a `&str`, but this map stores `String` keys, so the key type does not match.' },
    ],
  },
  sum: {
    ask: 'In your own words: how do you look up a value in a `HashMap`, and what does `insert` do to a `String` key?',
    ref: 'A `HashMap` stores pairs. `get(key)` gives `Some(&value)` or `None`, and a `match` reads it. `insert` moves a `String` key into the map, so the old name cannot be used afterward; `clone` gives the map its own copy when you still need the name.',
    points: ['get(key) gives Some(&value) or None; read it with match', 'insert moves a String key into the map', 'clone gives the map its own copy'],
  },
};
