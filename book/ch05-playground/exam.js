// Chapter 5 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Compiled questions are checked by their expect in build.js;
// `text: true` questions are MCQs with no program.
const r = String.raw;

module.exports = [
  { id: 'e1', text: true, code: '',
    ask: 'What does a struct add to a tuple?',
    options: ['It makes the values faster to read', 'It gives each value a field name, so the code says what it holds', 'It lets the values change type while the program runs', 'It stores every value as text'], answer: 1,
    say: 'A tuple only has numbered slots. A struct gives each value a field name, such as `name` or `email`.' },
  { id: 'e2', expect: { stdout: '3 -4\n' },
    code: r`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 3, y: -4 };
    println!("{} {}", p.x, p.y);
}
`,
    ask: 'What does this program print?',
    options: ['3 -4', '-4 3', 'x: 3 y: -4', 'It does not compile: fields cannot be printed'], answer: 0,
    say: 'Each field is read with a dot: `p.x` is 3 and `p.y` is -4. The program prints `3 -4`.' },
  { id: 'e3', expect: 'E0594',
    code: r`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 3, y: -4 };
    p.x = 5;
    println!("{}", p.x);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints 5', 'It prints 3', 'It does not compile: x is a private field', 'It does not compile: p is not mut, so its field cannot change'], answer: 3,
    say: 'Mutability belongs to the whole instance, not to one field. `p` is not `mut`, so `p.x = 5` is refused. Write `let mut p` to allow it.' },
  { id: 'e4', expect: { stdout: 'ana 30\n' },
    code: r`struct User {
    name: String,
    age: u32,
}

fn make(name: String) -> User {
    let age = 30;
    User { name, age }
}

fn main() {
    let u = make(String::from("ana"));
    println!("{} {}", u.name, u.age);
}
`,
    ask: 'What does this program print?',
    options: ['ana age', '30 ana', 'It does not compile: name: name must be written in full', 'ana 30'], answer: 3,
    say: '`User { name, age }` is the shorthand for `User { name: name, age: age }`. The values are `ana` and `30`, so the program prints `ana 30`.' },
  { id: 'e5', expect: 'E0382',
    code: r`struct User {
    name: String,
    active: bool,
}

fn main() {
    let u1 = User { name: String::from("ana"), active: true };
    let u2 = User { active: false, ..u1 };
    println!("{} {}", u2.name, u1.name);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It does not compile: u1.name was moved into u2 by the update syntax', 'It prints nothing, because u1 is empty', 'It prints ana ana', 'It panics at run time'], answer: 0,
    say: '`..u1` moves each field that is not `Copy` and that the new instance does not set. `name` is a `String`, so it moved to `u2`. `active` is a `bool`, so it was only copied.' },
  { id: 'e6', text: true, code: '',
    ask: 'A tuple struct is `struct Color(u8, u8, u8);`. Which code reads its first value?',
    options: ['`c.red`', '`c[0]`', '`c.0`', '`c.first()`'], answer: 2,
    say: 'A tuple struct has no field names, so its values are read by number: `c.0`, `c.1`, `c.2`.' },
  { id: 'e7', text: true, code: '',
    ask: 'What is a unit-like struct for?',
    options: ['It holds two values with no names', 'It holds no data, and can mark a type or act as a simple placeholder', 'It holds one value and a field name', 'It stores its data on the heap'], answer: 1,
    say: 'A unit-like struct is written `struct Marker;`. It has no fields. It only names a type.' },
  { id: 'e8', text: true, code: '',
    ask: 'A struct needs to keep a name. Which field type is right for a struct that owns its data?',
    options: ['&str, because it uses less memory', 'str, because it has a fixed size', '&String, because the text is copied in', 'String, because the struct owns its text'], answer: 3,
    say: 'A `&str` field only borrows text from somewhere else, and chapter 10 covers that way. Until then, store the text as `String`: the struct owns its data.' },
  { id: 'e9', text: true, code: '',
    ask: 'What does `#[derive(Debug)]` do above a struct?',
    options: ['It writes the Debug code for the struct, so `{:?}` can print it', 'It makes every field public', 'It makes the struct print with `{}` too', 'It runs the struct when the program starts'], answer: 0,
    say: '`derive(Debug)` writes the code that `{:?}` needs. It does not make `{}` work: `{}` needs a different piece of code, which chapter 10 covers.' },
  { id: 'e10', expect: { stdout: 'Point {\n    x: 1,\n    y: 2,\n}\n' },
    code: r`#[derive(Debug)]
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 1, y: 2 };
    println!("{:#?}", p);
}
`,
    ask: 'The program uses `{:#?}`, not `{:?}`. What does it print?',
    options: ['`Point { x: 1, y: 2 }` on one line', '`1 2`', 'Four lines: `Point {`, then `x: 1,` and `y: 2,` indented on their own lines, then `}`', 'It does not compile: a struct cannot be printed with `{:#?}`'], answer: 2,
    say: '`{:#?}` prints the same text as `{:?}`, but with one field on each line, 4 spaces in, and a comma after each. `{:?}` would give the one-line form.' },
  { id: 'e11', expect: 'E0277',
    code: r`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 1, y: 2 };
    println!("{}", p);
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints 1 2', 'It does not compile: {} cannot show a Point, because Point has no text form for it', 'It prints Point { x: 1, y: 2 }', 'It prints nothing'], answer: 1,
    say: '`{}` needs a text form for the type, and `Point` has none. For a quick look, `{:?}` with `derive(Debug)` works.' },
  { id: 'e12', text: true, code: '',
    ask: 'Which sentence about the first parameter of a method is right?',
    options: ['`&self` changes the value, `&mut self` only reads it, and `self` borrows it', '`&self` reads the value, `&mut self` can change it, and `self` takes the value, so the caller loses it', '`&self` takes the value, `&mut self` reads it, and `self` changes it', '`&self` and `self` are the same thing; only `&mut self` is different'], answer: 1,
    say: '`&self` reads, and the caller keeps the value. `&mut self` can change the fields, and the instance must be `mut` when the method is called. `self` takes the whole value, so the caller cannot use it after the call.' },
  { id: 'e13', expect: 'E0507',
    code: r`struct User {
    name: String,
}

impl User {
    fn take_name(&self) -> String {
        self.name
    }
}

fn main() {
    let u = User { name: String::from("ana") };
    println!("{}", u.take_name());
}
`,
    ask: 'What happens when this program is compiled?',
    options: ['It prints ana', 'It prints an empty line', 'It does not compile: take_name needs self by value', 'It does not compile: a String field cannot be moved out of a &self method'], answer: 3,
    say: 'A `&self` method only borrows the struct, so it cannot give away the `String` field. Return `self.name.clone()` instead, which makes a new `String`.' },
  { id: 'e14', text: true, code: '',
    ask: 'What is an associated function?',
    options: ['A function inside an impl block that takes no self, called as `Type::name(..)`', 'A field that holds a function', 'A method that takes self by value', 'A function that can only be called inside main'], answer: 0,
    say: 'An associated function has no `self`, so it is not called on a value. `Item::new(..)` builds a new `Item`, and `Self` can name the type inside the block.' },
  { id: 'e15', text: true, code: '',
    ask: 'A method takes `&self`. What does the call `r.area()` do to `r`?',
    options: ['It copies `r` into a new value first, then calls the method', 'It moves `r` into the method, so `r` is gone after it', 'It borrows `r` for the call, so `r` is still usable after it', 'It cannot be written with a dot: a method must be called with `Rect::`'], answer: 2,
    say: 'A `&self` method only borrows the value. The dot call is the same borrow, and `r` stays whole after it.' },
];
