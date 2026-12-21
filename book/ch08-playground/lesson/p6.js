// p6 (8.3): entry().or_insert to count, update the value from its old one (*count += 1), E0368 on count += 1 (&mut u32).
const r = String.raw;
const W1 = r`use std::collections::HashMap;

fn main() {
    let words = vec!["a", "b", "a"];
    let mut counts: HashMap<String, u32> = HashMap::new();
    for word in &words {
        let count = counts.entry(word.to_string()).or_insert(0);
        *count += 1;
    }
    match counts.get("a") {
        Some(n) => println!("a: {}", n),
        None => println!("no a"),
    }
    match counts.get("b") {
        Some(n) => println!("b: {}", n),
        None => println!("no b"),
    }
}
`;
module.exports = {
  id: 'p6', brown: '8.3', title: 'Count with a map: entry and or_insert',
  focus: 'Counting by hand needs two lists and a search for each word. A [[hash map]] can find the count from the word itself, and it can start a new count at 0 when the word is new.',
  hook: {
    id: 'h1', expect: { stdout: '2\n' },
    code: r`fn main() {
    let names = vec![String::from("red")];
    let mut counts = vec![1];
    let word = "red";
    for i in 0..names.len() {
        if names[i] == word {
            counts[i] += 1;
        }
    }
    println!("{}", counts[0]);
}
`,
    ask: 'What does the program print? To count a word, the program has to find its place in two lists. Is there a way to get the count straight from the word, with no place number?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'a: 2\nb: 1\n' },
      code: W1,
      read: [
        '`counts.entry(word.to_string())` looks at one [[key]]. When the key is missing, `or_insert(0)` puts 0 in. When the key is there, it keeps the old value, so the second `a` finds the count that the first `a` made.',
        '`or_insert(0)` gives back a `&mut u32`: a reference to the number inside the map, not the number. So `*count += 1` adds one to that number in the map.',
        '`counts.get("a")` reads one count, as in part 5, and gives `Some(&2)`. The map is never printed whole, so the order of its keys does not matter.',
      ],
      words: [
        ['entry', 'A way to look at one key in a map. It gives a place for that key, whether the key is there or not.'],
        ['or_insert', 'Puts a value in when the key is missing, and gives back a `&mut` reference to the value now in the map.'],
      ] },
    { id: 'w2', text: true,
      code: r`let mut counts: HashMap<&str, u32> = HashMap::new();
counts.entry("red").or_insert(0);

counts.get("red")       Some(&0)
counts.get("blue")      None
`,
      read: [
        '`entry("red").or_insert(0)` adds the key `"red"` with the value 0, because it was missing.',
        '`get("red")` finds it and gives `Some(&0)`. The key `"blue"` was never added, so `get` gives `None`.',
        'So a count that starts at 0 is ready for a word the first time it is seen.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'a: 12\nb: 11\n' },
      code: W1.replace('or_insert(0)', 'or_insert(10)'),
      ask: 'What does the program print? Look at the start value that `or_insert` uses for a new key, then count each word.',
      options: ['It prints `a: 2` and `b: 1`, because the start value is not used', 'It prints `a: 12` and `b: 11`', 'It does not compile: `or_insert` needs 0, not 10', 'It prints `a: 11` and `b: 11`, because only the first insert uses the start value'], answer: 1,
      say: 'The first `a` starts at 10 and becomes 11. The second `a` finds the key, keeps 11, and adds one more, so it is 12. The first `b` starts at 10 and becomes 11.',
      twin: {
        id: 'q1t', expect: { stdout: 'fig: 3\nkiwi: 1\n' },
        code: r`use std::collections::HashMap;

fn main() {
    let fruit = vec!["fig", "kiwi", "fig", "fig"];
    let mut seen: HashMap<String, u32> = HashMap::new();
    for f in &fruit {
        let n = seen.entry(f.to_string()).or_insert(0);
        *n += 1;
    }
    match seen.get("fig") {
        Some(c) => println!("fig: {}", c),
        None => println!("no fig"),
    }
    match seen.get("kiwi") {
        Some(c) => println!("kiwi: {}", c),
        None => println!("no kiwi"),
    }
}
`,
        ask: 'What does the program print?',
        options: ['`fig: 2` and `kiwi: 1`, because the last `fig` is not counted', '`fig: 3` and `kiwi: 0`, because `kiwi` is never added', '`fig: 3` and `kiwi: 1`', 'It does not compile: `seen.entry` cannot take a `String`'], answer: 2,
        say: 'Each `fig` finds or makes the key and adds one, so `fig` gets 3. `kiwi` is added once, so it gets 1.' } },
    { id: 'q2', text: true,
      code: r`let mut stock: HashMap<String, u32> = HashMap::new();
stock.entry(String::from("pen")).or_insert(4);
stock.entry(String::from("pen")).or_insert(9);
`,
      ask: 'After these lines, what does `stock.get("pen")` give?',
      options: ['`Some(&9)`, because the second `or_insert` replaces the value', '`None`, because the key is used twice', '`Some(&4)`, because `or_insert` keeps the value that is already there', '`Some(&13)`, because the two values are added'], answer: 2,
      say: '`or_insert` only puts its value in when the key is missing. The second call finds `pen` already there, so the 4 stays and the answer is `Some(&4)`.' },
  ],
  rules: [
    '`m.entry(key).or_insert(v)` puts `v` in when the key is missing, and keeps the old value when the key is there.',
    '`or_insert` gives back a `&mut` reference to the value, so write `*count += 1` to change the number.',
    '`m.get(key)` gives `Some(&value)` or `None`, and it never adds a key.',
  ],
  codes: [
    '`E0368` = `+=` is used on a type that does not allow it: here `count` is a `&mut u32`, a reference, not the number.',
  ],
  bug: {
    id: 'b1', title: 'count += 1 on a reference', expect: 'E0368',
    brief: 'The program should print `a: 2`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::collections::HashMap;

fn main() {
    let words = vec!["a", "b", "a"];
    let mut counts: HashMap<String, u32> = HashMap::new();
    for word in &words {
        let count = counts.entry(word.to_string()).or_insert(0);
        count += 1;
    }
    match counts.get("a") {
        Some(n) => println!("a: {}", n),
        None => println!("no a"),
    }
}
`,
    options: [
      { label: 'Add `mut` to `count`: `let mut count`', patch: [['let count = counts', 'let mut count = counts']],
        why: '`mut` lets the variable point somewhere else, but it does not make `+=` work on the reference.' },
      { label: 'Write `count = count + 1;`', patch: [['        count += 1;', '        count = count + 1;']],
        why: '`count` is still the reference, so `count + 1` does not add to the number in the map either.' },
      { label: 'Write `*count += 1;` with a star', patch: [['        count += 1;', '        *count += 1;']], expect: { stdout: 'a: 2\n' }, correct: true,
        why: 'The star [[follows the reference to the number]], so `+=` changes the value that is stored in the map.' },
      { label: 'Start the count at `1` instead of `0`', patch: [['or_insert(0)', 'or_insert(1)']],
        why: 'The start value is a plain number, but `or_insert` still gives back a reference, so `+=` on it still fails.' },
    ],
  },
  sum: {
    ask: 'In your own words: `counts` is a `HashMap` that maps each word to its count. What does `counts.entry(word).or_insert(0)` give back, and why do you write `*count += 1` and not `count += 1`?',
    ref: '`entry(key).or_insert(0)` puts 0 in when the key is missing, and it keeps the old value when the key is there. It gives back a `&mut` reference to the value. You write `*count += 1` because `count` is that reference, and the star reaches the number inside the map.',
    points: ['or_insert puts the value in only when the key is missing', 'or_insert gives back a &mut reference to the value', '*count reaches the number, so += works'],
  },
};
