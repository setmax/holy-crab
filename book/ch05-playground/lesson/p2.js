// p2 (5.1): struct update syntax (..other moves non-Copy fields), tuple structs, unit-like structs. E0382 on a field.
const r = String.raw;
const USER = r`struct User {
    name: String,
    email: String,
    active: bool,
    logins: u64,
}
`;
module.exports = {
  id: 'p2', brown: '5.1', title: '..other: the rest stays the same',
  focus: 'Often a new value is the old one with one or two fields changed. [[struct update syntax]] says "take the rest from the old one". The trap: it moves the fields that are not `Copy`.',
  hook: {
    id: 'h1', expect: { stdout: 'bo true 1\n' },
    code: USER + r`
fn main() {
    let user1 = User {
        name: String::from("ana"),
        email: String::from("ana@mail.com"),
        active: true,
        logins: 1,
    };
    let user2 = User {
        name: String::from("bo"),
        email: String::from("bo@mail.com"),
        active: user1.active,
        logins: user1.logins,
    };
    println!("{} {} {}", user2.name, user2.active, user2.logins);
}
`,
    ask: 'Two users differ in the name and the email. The other two fields are copied by hand from `user1`. What does the program print? If the struct had twenty fields, is there a short way to say "the rest is the same"?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'ana bo@mail.com\ntrue 1\n' },
      code: USER + r`
fn main() {
    let user1 = User {
        name: String::from("ana"),
        email: String::from("ana@mail.com"),
        active: true,
        logins: 1,
    };
    let user2 = User {
        email: String::from("bo@mail.com"),
        ..user1
    };
    println!("{} {}", user2.name, user2.email);
    println!("{} {}", user1.active, user1.logins);
}
`,
      read: [
        '`..user1` goes last and means: take every field I did not write from `user1`. Here `user2` writes only the `email`, so `name`, `active` and `logins` come from `user1`.',
        'It works like `=`: a field that is a `String` is moved out of `user1`, and a field that is a `bool` or a number is copied. So `user1.name` is gone after this line.',
        '`user1.active` and `user1.logins` were only copied, so they still work. You may read the fields that were not moved, but you may not use `user1` as a whole any more.',
      ],
      words: [
        ['struct update syntax', 'Write `..other` at the end of a struct to take the fields you did not write from `other`. It moves the fields that are not `Copy`.'],
      ] },
    { id: 'w2', text: true,
      code: r`struct Color(i32, i32, i32);         a tuple struct: a name for the type, slots with no names
let c = Color(10, 20, 30);
c.1                                   reads 20: a dot and the place

struct Marker;                        a unit-like struct: no fields at all
let m = Marker;
`,
      read: [
        'A [[tuple struct]] is a tuple with a name. `Color(10, 20, 30)` and `Point(10, 20, 30)` are two different types, even with the same slots, so a function that wants a `Color` will not take a `Point`.',
        'You read its slots like a tuple, with a dot and the place: `c.0`, `c.1`, `c.2`. Use it when the slots are clear from the type name and field names would be too much.',
        'A [[unit-like struct]] has no fields. It is a name and nothing else. You build it with just its name, and it is the smallest type you can make.',
      ],
      words: [
        ['tuple struct', 'A struct whose slots have no names, only places: `struct Color(i32, i32, i32);`. You read a slot with `.0`, `.1`, `.2`.'],
        ['unit-like struct', 'A struct with no fields at all: `struct Marker;`.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'bo ana@mail.com\nana 1\n' },
      code: USER + r`
fn main() {
    let user1 = User {
        name: String::from("ana"),
        email: String::from("ana@mail.com"),
        active: true,
        logins: 1,
    };
    let user2 = User {
        name: String::from("bo"),
        ..user1
    };
    println!("{} {}", user2.name, user2.email);
    println!("{} {}", user1.name, user1.logins);
}
`,
      ask: '`user2` sets its own `name`, and `..user1` fills in the other fields. Follow each field. What happens?',
      options: ['It prints `bo bo@mail.com` and then `ana 1`', 'It does not compile: `..user1` moved `user1`, so reading `user1.name` fails', 'It prints `bo ana@mail.com` and then `ana 1`', 'It prints `bo ana@mail.com` and then `bo 1`'], answer: 2,
      say: '`user2` writes its own `name`, so `..user1` takes only `email`, `active` and `logins`. The `email` `String` is moved, but the program never reads `user1.email` again. `user1.name` was not moved, so it still prints `ana`.',
      twin: {
        id: 'q1t', expect: { stdout: 'pen 5\nink 5\n' },
        code: r`struct Item {
    label: String,
    count: u32,
}

fn main() {
    let a = Item { label: String::from("pen"), count: 5 };
    let b = Item { label: String::from("ink"), ..a };
    println!("{} {}", a.label, a.count);
    println!("{} {}", b.label, b.count);
}
`,
        ask: '`b` writes its own `label`. What does the program print?',
        options: ['`pen 5` and then `ink 5`', 'It does not compile: `a` was moved by `..a`', '`ink 5` and then `ink 5`', '`pen 0` and then `ink 5`'], answer: 0,
        say: '`b` writes its own `label`, so `..a` takes only `count`, and a `u32` is copied. Nothing was moved out of `a`, so `a.label` still works and prints `pen`.' } },
    { id: 'q2', text: true,
      code: r`struct Color(i32, i32, i32);
struct Marker;

let c = Color(10, 20, 30);
`,
      ask: 'How do you read the 20 out of `c`?',
      options: ['`c.green`', '`c.1`', '`c[1]`', '`Color.1`'], answer: 1,
      say: 'A tuple struct has places, not names. You read the second slot with a dot and its place, `c.1`, the same as with a tuple. Square brackets are for a `Vec` or an array.' },
  ],
  rules: [
    '`..other` goes last in a struct literal and takes every field you did not write from `other`.',
    'It moves like `=`: a `String` field is moved, a `bool` or a number is copied.',
    'After it you may read the fields of `other` that were not moved, but not `other` as a whole.',
    'A tuple struct has a name and places, `struct Color(i32, i32, i32);`, and you read a slot with `c.0`. A unit-like struct, `struct Marker;`, has no fields.',
    '`E0382` = you use a value after it was moved.',
  ],
  codes: [
    '`E0382` = you use a value after it was moved; here a `String` field that `..user1` took.',
  ],
  bug: {
    id: 'b1', title: 'A field that ..user1 took', expect: 'E0382',
    brief: 'The program should print `ana ana`. The compiler stops the build. Read the error first, then pick the fix.',
    code: USER + r`
fn main() {
    let user1 = User {
        name: String::from("ana"),
        email: String::from("ana@mail.com"),
        active: true,
        logins: 1,
    };
    let user2 = User {
        email: String::from("bo@mail.com"),
        ..user1
    };
    println!("{} {}", user2.name, user1.name);
}
`,
    options: [
      { label: 'Change `user1.name` to `user2.email` in the last line', patch: [['user2.name, user1.name', 'user2.name, user2.email']],
        why: 'This skips the field that was moved, but then the program prints a different line, not `ana ana`.' },
      { label: 'Write `..&user1` instead of `..user1`', patch: [['        ..user1', '        ..&user1']],
        why: 'The update syntax takes an instance, not a reference to one. Adding `&` does not turn it into a copy of the fields.' },
      { label: 'Add `name: user1.name.clone(),` before `..user1`', patch: [['        email: String::from("bo@mail.com"),\n', '        name: user1.name.clone(),\n        email: String::from("bo@mail.com"),\n']], expect: { stdout: 'ana ana\n' }, correct: true,
        why: 'Write the `String` field yourself with a `clone`. Then `..user1` takes only the fields that are copied, and `user1.name` is [[not moved]].' },
      { label: 'Change `let user1` to `let mut user1`', patch: [['let user1 = User', 'let mut user1 = User']],
        why: '`mut` lets you change a field. It does nothing about a move: the `String` still leaves `user1`.' },
    ],
  },
  sum: {
    ask: 'In your own words: a struct `User` has the fields `name` and `email` (both `String`s), plus `active` and `logins`. What does `..user1` do at the end of a new `User`? Why can `user1.name` stop working after it?',
    ref: '`..user1` fills every field you did not write from `user1`. It moves like `=`: a `String` field is moved out of `user1`, a number or a `bool` is copied. So `user1.name` is gone after it if `name` came from `user1`. You can fix that by writing the field yourself, with a `clone`.',
    points: ['..other takes the fields you did not write', 'a String field is moved, a number or bool is copied', 'write the field yourself with a clone, or read only the fields not moved'],
  },
};
