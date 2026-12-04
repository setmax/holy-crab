// p1 (5.1): define a struct, build an instance, read and change a field, field init shorthand. E0594 (field of a non-mut instance).
const r = String.raw;
module.exports = {
  id: 'p1', brown: '5.1', title: 'struct: a tuple whose slots have names',
  focus: 'A tuple has slots, and you have to remember what each slot means. A [[struct]] gives every slot a name, so the code says what it holds.',
  hook: {
    id: 'h1', expect: { stdout: 'name: ana\nemail: ana@mail.com\n' },
    code: r`fn show(user: (String, String, bool, u64)) {
    println!("name: {}", user.0);
    println!("email: {}", user.1);
}

fn main() {
    let user = (String::from("ana"), String::from("ana@mail.com"), true, 1);
    show(user);
}
`,
    ask: 'The tuple holds a name, an email, a flag and a number. Slot 0 is the name and slot 1 is the email. What does the program print? If a caller swapped the name and the email in the tuple, would the compiler notice? Is there a way to give each slot a name?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'ana <ana@mail.com>\ntrue 2 ana\n' },
      code: r`struct User {
    name: String,
    email: String,
    active: bool,
    logins: u64,
}

fn make_user(name: String, email: String) -> User {
    User { name, email, active: true, logins: 1 }
}

fn main() {
    let mut u = make_user(String::from("ana"), String::from("ana@mail.com"));
    println!("{} <{}>", u.name, u.email);
    u.logins = 2;
    println!("{} {} {}", u.active, u.logins, u.name);
}
`,
      read: [
        '`struct User { ... }` makes a new type. Each line inside is a [[field]]: a name, a colon and a type. `User { name, email, active: true, logins: 1 }` builds one [[instance]] and gives every field a value.',
        'You read a field with a dot: `u.name`. In `make_user` the parameters are called `name` and `email`, like the fields, so the code writes `name` once instead of `name: name`. That is the [[shorthand]].',
        'The `mut` is on the whole variable: `let mut u`. That is why `u.logins = 2` is allowed. Without `mut` no field of `u` could change.',
      ],
      words: [
        ['struct', 'A type you define. It groups values and gives each one a name.'],
        ['field', 'One named value inside a struct, such as `name` or `logins`.'],
        ['instance', 'One value made from a struct: `User { ... }` with every field filled in.'],
        ['shorthand', 'When a variable has the same name as the field, write the name once: `User { name, email, ... }`.'],
      ] },
    { id: 'w2', text: true,
      code: r`tuple:    ("ana", "ana@mail.com", true, 1)
            slot 0 slot 1         slot 2 slot 3     (you remember the order)

struct:   User { name: "ana", email: "ana@mail.com", active: true, logins: 1 }
          u.email                                     (the name says what it is)

let u      = ...    no field can change
let mut u  = ...    any field can change   (mut is on the variable, never on one field)
`,
      read: [
        'The two lines hold the same four values. In the tuple you read `user.1` and must remember that slot 1 is the email. In the struct you read `u.email`.',
        'The order of the fields does not matter when you build a struct, because every value has its name.',
        'The last two lines are the rule for changing a field: the whole instance is `mut`, or none of it is.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'ana <ana@mail.com>\ntrue 1 bo\n' },
      code: r`struct User {
    name: String,
    email: String,
    active: bool,
    logins: u64,
}

fn make_user(name: String, email: String) -> User {
    User { name, email, active: true, logins: 1 }
}

fn main() {
    let mut u = make_user(String::from("ana"), String::from("ana@mail.com"));
    println!("{} <{}>", u.name, u.email);
    u.name = String::from("bo");
    println!("{} {} {}", u.active, u.logins, u.name);
}
`,
      ask: 'This is the worked example with one change: the program now changes the name, not the number of logins. What does it print?',
      options: ['`ana <ana@mail.com>` and then `true 2 ana`', '`ana <ana@mail.com>` and then `true 1 bo`', 'It does not compile: a `String` field cannot be changed', '`bo <ana@mail.com>` and then `true 1 bo`'], answer: 1,
      say: 'The first `println!` runs before the change, so it shows `ana`. Then `u.name` gets a new `String`. The second line shows `active` and `logins` as they were, and the new name `bo`. A `String` field can change because `u` is `mut`.',
      twin: {
        id: 'q1t', expect: { stdout: 'Rust has 320 pages\n' },
        code: r`struct Book {
    title: String,
    pages: u32,
}

fn main() {
    let title = String::from("Rust");
    let mut b = Book { title, pages: 300 };
    b.pages = b.pages + 20;
    println!("{} has {} pages", b.title, b.pages);
}
`,
        ask: 'Different struct, same idea. Follow the program line by line. What does it print?',
        options: ['`Rust has 300 pages`', 'It does not compile: `title` was moved into the book, so `b.title` cannot be read', '`Rust has 320 pages`', 'It does not compile: `pages` needs `mut` in the struct'], answer: 2,
        say: '`Book { title, pages: 300 }` moves the `String` into the field. Reading `b.title` is fine: the field now owns the `String`. `b` is `mut`, so `b.pages` can be set to 320. There is no `mut` on a single field.' } },
    { id: 'q2', text: true,
      code: r`let name = String::from("ana");
let email = String::from("ana@mail.com");
// User has the fields: name, email, active, logins
`,
      ask: 'You want a `User` that uses the variables above, with the shorthand, and sets `active` to `true` and `logins` to 1. Which line does it?',
      options: ['`User(name, email, true, 1)`', '`User { name, email }`', '`User { name: String, email: String, active: true, logins: 1 }`', '`User { name, email, active: true, logins: 1 }`'], answer: 3,
      say: 'A struct is built with braces and field names. The shorthand writes `name` once because the variable and the field have the same name. The other fields still need a value each: a struct needs every field.' },
  ],
  rules: [
    '`struct Name { field: Type, ... }` names every slot. Build it with `Name { field: value, ... }` and read a field with a dot.',
    'When a variable has the same name as the field, write the name once: `User { name, email, ... }`.',
    'The whole instance is `mut` or it is not. A field cannot be `mut` by itself.',
    'A struct owns its data: use `String`, not `&str`. Chapter 10 covers the other way.',
    '`E0594` = you assign to a field, but the instance is not `mut`.',
  ],
  codes: [
    '`E0594` = you assign to a field of a variable that is not `mut`.',
  ],
  bug: {
    id: 'b1', title: 'Change a field of a plain let', expect: 'E0594',
    brief: 'The program should print `10 2`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 1, y: 2 };
    p.x = 10;
    println!("{} {}", p.x, p.y);
}
`,
    options: [
      { label: 'Write `mut x: i32,` inside the struct', patch: [['    x: i32,', '    mut x: i32,']],
        why: 'Rust has no `mut` on a single field. The `mut` belongs to the variable that holds the whole instance.' },
      { label: 'Change the field type from `i32` to `u32`', patch: [['    x: i32,', '    x: u32,']],
        why: 'The number type has nothing to do with whether the assignment is allowed. The instance is still not `mut`.' },
      { label: 'Change `let p` to `let mut p`', patch: [['let p = Point', 'let mut p = Point']], expect: { stdout: '10 2\n' }, correct: true,
        why: 'You change a field through the variable, so the whole instance must be [[mut]]. Then every field of `p` can change.' },
      { label: 'Change `p.x = 10;` to `let x = 10;`', patch: [['    p.x = 10;', '    let x = 10;']],
        why: 'This makes a new variable called `x`. The field `p.x` keeps its old value, so the program does not do what it should.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does a struct give you that a tuple does not, and what decides whether a field can change?',
    ref: 'A struct names every slot, so you read `u.email` and do not have to remember a position, and the order of the fields does not matter when you build it. A field can change only when the whole instance is in a `mut` variable: there is no `mut` for one field.',
    points: ['a struct gives each slot a name (u.email instead of user.1)', 'you build it with every field named; shorthand when the variable has the same name', 'mut is on the whole instance, never on one field'],
  },
};
