// Chapter 8 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Compiled questions are checked by their expect in build.js;
// `text: true` questions are MCQs with no program.
const r = String.raw;

module.exports = [
  { id: 'e1', text: true, code: '',
    ask: 'Where does the data of a `Vec` live, and what does the `Vec` itself hold?',
    options: ['All the items sit on the stack, and the `Vec` holds a copy of each one', 'The items sit on the heap, and the `Vec` holds a pointer, a length and a capacity', 'The items sit in a fixed block the size of 10, so the `Vec` never grows', 'The items sit in the `main` function, and the `Vec` holds only the number of items'], answer: 1,
    say: 'A `Vec` keeps its items on the heap. The `Vec` value itself holds a pointer to them, the current length and the capacity, so it can grow when you `push`.' },
  { id: 'e2', expect: { stdout: 'no item\n' },
    code: r`fn main() {
    let v = vec![1, 2, 3];
    match v.get(100) {
        Some(x) => println!("{}", x),
        None => println!("no item"),
    }
}
`,
    ask: 'What does this program print? `v.get(100)` gives an `Option`, and the `match` picks an arm.',
    options: ['It prints 0, because a missing item counts as zero', 'It panics, because index 100 is out of bounds', 'It does not compile: get cannot take an index bigger than the length', 'It prints no item'], answer: 3,
    say: '`v.get(100)` returns `None` when there is no item at that place, so the `None` arm runs. `v[100]` would panic instead, because it has no `Option` to return.' },
  { id: 'e3', expect: 'E0502',
    code: r`fn main() {
    let mut v = vec![1, 2, 3];
    let first = &v[0];
    v.push(4);
    println!("{}", first);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints 1', 'It prints 4', 'It does not compile: `v` is borrowed by `first` while `push` needs to change it', 'It panics at run time, because the reference is out of date'], answer: 2,
    say: '`first` is a reference into `v`, and it is used after `push`. The `push` may move the items to a bigger block, so Rust stops it with `E0502`. Use the value before the `push`, or move the `push` above `first`.' },
  { id: 'e4', expect: { stdout: '11\n12\n13\n' },
    code: r`fn main() {
    let mut v = vec![10, 11, 12];
    for x in &mut v {
        *x += 1;
    }
    for x in &v {
        println!("{}", x);
    }
}
`,
    ask: 'What does this program print?',
    options: ['10, 11 and 12', '11, 12 and 13', '1, 1 and 1', 'It does not compile: `x` cannot be changed in a loop'], answer: 1,
    say: '`for x in &mut v` gives a `&mut` to each item, and `*x += 1` adds 1 to the item itself. So the items become 11, 12 and 13.' },
  { id: 'e5', expect: { stdout: '1 hi 2.5\n' },
    code: r`enum Value {
    Num(i32),
    Half(f64),
    Text(String),
}

fn main() {
    let v = vec![Value::Num(1), Value::Text(String::from("hi")), Value::Half(2.5)];
    let mut parts = Vec::new();
    for c in &v {
        match c {
            Value::Num(n) => parts.push(n.to_string()),
            Value::Text(s) => parts.push(s.clone()),
            Value::Half(h) => parts.push(h.to_string()),
        }
    }
    println!("{}", parts.join(" "));
}
`,
    ask: 'What does this program print?',
    options: ['1 hi 2.5', 'Num(1) Text("hi") Half(2.5)', '1 2.5 hi', 'It does not compile: a Vec cannot hold three different kinds of value'], answer: 0,
    say: 'The enum `Value` lets one `Vec` hold three kinds of value. A `match` reads each kind, and the `Vec` is joined with a space.' },
  { id: 'e6', expect: { stdout: '24 12\n' },
    code: r`fn main() {
    let s = "Здравствуйте";
    let mut n = 0;
    for _c in s.chars() {
        n += 1;
    }
    println!("{} {}", s.len(), n);
}
`,
    ask: 'What does this program print? The first number is the length in bytes, and the second is the count of characters.',
    options: ['12 12', '24 24', '12 24', '24 12'], answer: 3,
    say: 'A `String` and a `&str` hold UTF-8 bytes. Each Cyrillic letter takes 2 bytes, so `.len()` is 24. The `chars()` loop counts the 12 characters.' },
  { id: 'e7', text: true, code: '',
    ask: 'Which sentence about `String` and `&str` is true?',
    options: ['A `String` is a borrowed piece of text, and `&str` owns its bytes', 'A `String` owns its text and can grow, and `&str` is a borrowed view of text', 'A `&str` can be changed with `push_str`, but a `String` cannot', 'A `&str` and a `String` are the same type with two names'], answer: 1,
    say: 'A `String` owns its bytes and can grow with `push_str` or `push`. A `&str` only borrows text that lives somewhere else, such as a string literal.' },
  { id: 'e8', expect: { stdout: 'abcd\n' },
    code: r`fn main() {
    let a = String::from("ab");
    let b = String::from("cd");
    let c = a + &b;
    println!("{}", c);
}
`,
    ask: 'What does this program print?',
    options: ['abcd', 'ab', 'It does not compile: `a + &b` needs a `String` on the right', 'It does not compile: `a` cannot be used after `+`'], answer: 0,
    say: '`+` takes the left `String` by value and adds a `&str` on the right. `&b` gives a `&String`, and Rust accepts it there. The result is `abcd`.' },
  { id: 'e9', expect: { stdout: 'x y xy\n' },
    code: r`fn main() {
    let a = String::from("x");
    let b = String::from("y");
    let c = format!("{}{}", a, b);
    println!("{} {} {}", a, b, c);
}
`,
    ask: 'What does this program print?',
    options: ['xy', 'x y', 'x y xy', 'It does not compile: `a` is moved by `format!`'], answer: 2,
    say: '`format!` only borrows its values, so `a` and `b` still work after it. The output is `x y xy`.' },
  { id: 'e10', expect: 'E0277',
    code: r`fn main() {
    let s = String::from("hello");
    let h = s[0];
    println!("{}", h);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints h', 'It prints 104, the byte of h', 'It does not compile: a String cannot be indexed by a number', 'It panics at run time, because place 0 is empty'], answer: 2,
    say: 'A `String` cannot be indexed with a number, because the bytes of a letter can be more than one. The build stops with `E0277`. Use `chars()` to walk the characters.' },
  { id: 'e11', text: true, code: '',
    ask: 'The word `नमस्ते` has 18 bytes and 6 scalar values. Which sentence about graphemes is true?',
    options: ['A grapheme is always one byte, so the word has 18 graphemes', 'A grapheme is one thing a reader sees as one letter, and it can be made of several scalar values', 'A grapheme is the same as a scalar value, so the word has 6 graphemes', 'A grapheme is the number of bytes in a letter, so the word has 18 graphemes'], answer: 1,
    say: 'Bytes, scalar values and graphemes are three different counts. A grapheme is what a reader sees as one unit, and it can be several scalar values.' },
  { id: 'e12', expect: { panic: 'char boundary' },
    code: r`fn main() {
    let s = "Здравствуйте";
    println!("start");
    println!("{}", &s[0..1]);
}
`,
    ask: 'What does this program do?',
    options: ['It prints the first letter, which is З', 'It prints nothing, because the slice is empty', 'It prints start, then stops with a panic, because byte 1 is not a character boundary', 'It does not compile: a slice of a String is not allowed'], answer: 2,
    say: 'Each Cyrillic letter takes 2 bytes, so byte 1 is in the middle of the letter `З`. The slice panics at run time with "not a char boundary". The line `start` is printed first.' },
  { id: 'e13', expect: 'E0382',
    code: r`use std::collections::HashMap;

fn main() {
    let mut m = HashMap::new();
    let key = String::from("blue");
    m.insert(key, 5);
    println!("{}", key);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints blue', 'It prints 5', 'It does not compile: `key` was moved into the map by `insert`', 'It panics at run time, because the key is gone'], answer: 2,
    say: '`insert` takes the `String` key by value, so it moves into the map. Using `key` after that gives `E0382`. Pass `key.clone()` or use a `&str` key instead.' },
  { id: 'e14', expect: { stdout: 'Some(5)\n' },
    code: r`use std::collections::HashMap;

fn main() {
    let mut m: HashMap<String, i32> = HashMap::new();
    m.insert(String::from("a"), 1);
    m.insert(String::from("a"), 5);
    m.entry(String::from("a")).or_insert(9);
    println!("{:?}", m.get("a"));
}
`,
    ask: 'What does this program print?',
    options: ['Some(1)', 'Some(9)', 'Some(5)', 'It does not compile: a key cannot be inserted twice'], answer: 2,
    say: 'The second `insert` overwrites the old value 1 with 5. Then `entry(...).or_insert(9)` finds the key already there, so it keeps 5.' },
  { id: 'e15', text: true, code: '',
    ask: 'You loop over `for (name, score) in &scores` on a `HashMap`, and you run the program twice. What can you say about the order of the pairs?',
    options: ['It is always the order of the insert calls', 'It is sorted by the key, from A to Z', 'It can be different on each run, so a program must not depend on it', 'It is the same on every run, because the keys are the same'], answer: 2,
    say: 'A `HashMap` does not keep the order of its keys. Each run can visit the pairs in a different order, so a program that prints the whole map can print different lines each time.' },
];
