// Chapter 18 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Code questions are compiled (and checked by their expect) by build.js;
// `text: true` questions show a description that is not compiled and make no claim rustc would check.
const r = String.raw;

module.exports = [
  { id: 'e1', expect: 'E0616',
    code: r`mod bank {
    pub struct Account {
        balance: i32,
    }

    impl Account {
        pub fn new() -> Account {
            Account { balance: 0 }
        }
    }
}

fn main() {
    let a = bank::Account::new();
    println!("{}", a.balance);
}
`,
    ask: 'Why does this program not compile?',
    options: ['`balance` is private, so code outside `mod bank` cannot read it', 'Account has no way to be created from outside its module', 'Reading a field needs `&` in front of it: `&acct.balance`', 'The field `balance` needs `mut` before it can be read'], answer: 0,
    say: 'The field `balance` has no `pub`, so only code inside `mod bank` may use it. The compiler stops with E0616. A `pub` method is the way for outside code to ask for the balance.' },
  { id: 'e2', text: true,
    code: `Two types, Dog and Cat, both need the same method describe.
In some languages Cat would inherit describe from a parent class Animal.`,
    ask: 'What does Rust offer instead of inheritance to share describe?',
    options: ['A trait with a default method that Dog and Cat both implement', 'A field in Dog that points to a Cat', 'A macro that copies describe into each type by hand', 'Nothing: each type must write its own describe'], answer: 0,
    say: 'Rust has no inheritance. A trait can hold a default method. Each type that implements the trait gets it for free, and it can override it.' },
  { id: 'e3', expect: { stdout: 'hi, Milo\n' },
    code: r`trait Greet {
    fn label(&self) -> String;

    fn greet(&self) -> String {
        format!("hi, {}", self.label())
    }
}

struct Pet {
    name: String,
}

impl Greet for Pet {
    fn label(&self) -> String {
        self.name.clone()
    }
}

fn main() {
    let p = Pet { name: String::from("Milo") };
    println!("{}", p.greet());
}
`,
    ask: 'What does this program print?',
    options: ['hi, Milo', 'Milo', 'hi, Pet', 'It does not compile: Pet has no greet'], answer: 0,
    say: 'Pet does not write `greet`, so it uses the default body from the trait. The default calls `label`, which Pet does write, so the output is "hi, Milo".' },
  { id: 'e4', expect: { stdout: 'moo x2\nquack x1\n' },
    code: r`trait Speak {
    fn speak(&self) -> String;
}

struct Cow {
    times: u32,
}

struct Duck {
    times: u32,
}

impl Speak for Cow {
    fn speak(&self) -> String {
        format!("moo x{}", self.times)
    }
}

impl Speak for Duck {
    fn speak(&self) -> String {
        format!("quack x{}", self.times)
    }
}

fn talk<T: Speak>(animal: &T) -> String {
    animal.speak()
}

fn main() {
    println!("{}", talk(&Cow { times: 2 }));
    println!("{}", talk(&Duck { times: 1 }));
}
`,
    ask: 'This program prints two lines. Which feature lets one `talk` function take both a Cow and a Duck?',
    options: ['A generic with the trait bound `T: Speak`', 'Inheritance from a shared Animal class', 'A Vec that holds both types', 'A `match` inside `talk` that checks the type of `animal`'], answer: 0,
    say: 'The generic `T: Speak` works for any type that implements `Speak`. That is polymorphism in Rust: one function, many types, all sharing the trait. No parent class is needed.' },
  { id: 'e5', expect: 'E0308',
    code: r`fn main() {
    let mut nums: Vec<i32> = Vec::new();
    nums.push(1);
    nums.push("two");
    println!("{:?}", nums);
}
`,
    ask: 'Why does this program not compile?',
    options: ['"two" is a &str, but the Vec holds only i32 values', 'The first push made the Vec an i64 Vec, and "two" is too long for it', 'push needs the new item wrapped in `Some(...)`', 'A Vec can hold a mix of types as long as the text is pushed last'], answer: 0,
    say: 'A `Vec<T>` holds values of one type. Here that type is i32, so pushing a &str is a mismatched type (E0308). A Box<dyn Trait> is how one Vec can hold more kinds, as the next question shows.' },
  { id: 'e6', expect: { stdout: '17\n' },
    code: r`trait Shape {
    fn area(&self) -> u32;
}

struct Square {
    side: u32,
}

struct Strip {
    length: u32,
    width: u32,
}

impl Shape for Square {
    fn area(&self) -> u32 {
        self.side * self.side
    }
}

impl Shape for Strip {
    fn area(&self) -> u32 {
        self.length * self.width
    }
}

fn main() {
    let shapes: Vec<Box<dyn Shape>> = vec![
        Box::new(Square { side: 3 }),
        Box::new(Strip { length: 4, width: 2 }),
    ];

    let mut total = 0;
    for s in shapes.iter() {
        total += s.area();
    }
    println!("{}", total);
}
`,
    ask: 'What does this program print?',
    options: ['17', '9', '8', 'It does not compile: a Vec cannot hold two types'], answer: 0,
    say: 'The Vec holds Box<dyn Shape>, so a Square and a Strip fit in one list. The areas are 9 and 8, and 9 + 8 is 17.' },
  { id: 'e7', expect: 'E0277',
    code: r`trait Shape {
    fn area(&self) -> u32;
}

struct Square {
    side: u32,
}

impl Shape for Square {
    fn area(&self) -> u32 {
        self.side * self.side
    }
}

fn show(s: dyn Shape) -> u32 {
    s.area()
}

fn main() {
    println!("{}", show(Square { side: 2 }));
}
`,
    ask: 'Why does this program not compile?',
    options: ['dyn Shape has no known size, so it must sit behind a pointer such as & or Box', 'The trait must be written `Box<Shape>` without the word `dyn`', 'A function cannot take a trait object as a parameter at all', '`show` must be generic, because `dyn` values cannot go to functions that return values'], answer: 0,
    say: 'A `dyn Shape` has no size the compiler knows, so it cannot be a parameter by value (rustc reports E0277 for the parameter, and E0308 at the call). Write `&dyn Shape` or `Box<dyn Shape>` instead.' },
  { id: 'e8', text: true,
    code: `A generic function like fn talk<T: Speak> is written once in the source.
The program uses it with a Cow and with a Duck.`,
    ask: 'How many compiled copies of talk does the program get, and when are they made?',
    options: ['One copy per type it is used with, made when the program is compiled', 'One copy for all types, looked up while the program runs', 'One copy only, made the first time talk runs', 'No copies: generic code is run as it is written'], answer: 0,
    say: 'Generics use static dispatch. The compiler makes one copy of the function for each type, so the method is chosen when the program is compiled.' },
  { id: 'e9', expect: { stdout: 'beep 3\nding 2\n' },
    code: r`trait Ring {
    fn sound(&self) -> String;
}

struct Alarm {
    times: u32,
}

struct Chime {
    notes: u32,
}

impl Ring for Alarm {
    fn sound(&self) -> String {
        format!("beep {}", self.times)
    }
}

impl Ring for Chime {
    fn sound(&self) -> String {
        format!("ding {}", self.notes)
    }
}

fn ring(item: &dyn Ring) -> String {
    item.sound()
}

fn main() {
    let a = Alarm { times: 3 };
    let c = Chime { notes: 2 };
    println!("{}", ring(&a));
    println!("{}", ring(&c));
}
`,
    ask: 'What does this program print?',
    options: ['beep 3, then ding 2', 'ding 2, then beep 3', 'beep 3, then beep 3', 'It does not compile: ring cannot take a reference to a trait'], answer: 0,
    say: '`ring` takes `&dyn Ring`. Each call looks up `sound` in the vtable of the value it got while the program runs, so Alarm gives "beep 3" and Chime gives "ding 2".' },
  { id: 'e10', expect: { stdout: 'hi, Milo\nbye, Milo\n' },
    code: r`struct Slot {
    name: Option<String>,
}

fn main() {
    let s = Slot { name: Some(String::from("Milo")) };
    match s.name.as_ref() {
        Some(n) => println!("hi, {}", n),
        None => println!("nobody"),
    }
    match s.name {
        Some(n) => println!("bye, {}", n),
        None => println!("nobody"),
    }
}
`,
    ask: 'What does this program print?',
    options: ['hi, Milo, then bye, Milo', 'It does not compile: the first match moves s.name out of the struct', 'bye, Milo, then hi, Milo', 'hi, Milo, then nobody'], answer: 0,
    say: '`as_ref()` gives a reference to the text inside the Option, so the first match only borrows it. The second match takes the value out, which is fine because nothing used it before.' },
  { id: 'e11', expect: 'E0038',
    code: r`trait Twin {
    fn twin(&self) -> Self;
    fn label(&self) -> String;
}

struct Coin {
    value: u32,
}

impl Twin for Coin {
    fn twin(&self) -> Coin {
        Coin { value: self.value }
    }

    fn label(&self) -> String {
        format!("coin {}", self.value)
    }
}

fn main() {
    let items: Vec<Box<dyn Twin>> = vec![Box::new(Coin { value: 5 })];
    for item in items.iter() {
        println!("{}", item.label());
    }
}
`,
    ask: 'Why does this program not compile?',
    options: ['Twin has a method that returns Self, so Twin is not dyn compatible', '`label` takes `&self`, and trait objects need `self` by value', 'Coin and Twin share a method name, and one Vec cannot hold two types that do', 'iter() gives values, and a Box cannot be borrowed by a loop'], answer: 0,
    say: 'A method that returns `Self` names the concrete type, and behind `dyn Twin` that type is not known, so the trait cannot be made into `dyn Twin`. The compiler says E0038. Return a Box<dyn Twin> instead, or leave that method out of the trait.' },
  { id: 'e12', expect: { stdout: 'closed 7\nopen 7\n' },
    code: r`trait Door {
    fn open(self: Box<Self>) -> Box<dyn Door>;
    fn name(&self) -> String;
}

struct Closed {
    id: u32,
}

struct Opened {
    id: u32,
}

impl Door for Closed {
    fn open(self: Box<Self>) -> Box<dyn Door> {
        Box::new(Opened { id: self.id })
    }

    fn name(&self) -> String {
        format!("closed {}", self.id)
    }
}

impl Door for Opened {
    fn open(self: Box<Self>) -> Box<dyn Door> {
        self
    }

    fn name(&self) -> String {
        format!("open {}", self.id)
    }
}

fn main() {
    let d: Box<dyn Door> = Box::new(Closed { id: 7 });
    println!("{}", d.name());
    let d = d.open();
    println!("{}", d.name());
}
`,
    ask: 'What does this program print?',
    options: ['closed 7, then open 7', 'open 7, then closed 7', 'open 7, then open 7', 'It does not compile: open cannot take a Box by value'], answer: 0,
    say: '`open` takes `self: Box<Self>`, so the box is moved into the call and the method returns the next box. The Closed box becomes an Opened box, and the name changes from closed to open.' },
  { id: 'e13', expect: { stdout: 'coin\nnothing\nempty\n' },
    code: r`struct Slot {
    item: Option<String>,
}

impl Slot {
    fn take_item(&mut self) -> String {
        match self.item.take() {
            Some(text) => text,
            None => String::from("nothing"),
        }
    }
}

fn main() {
    let mut s = Slot { item: Some(String::from("coin")) };
    println!("{}", s.take_item());
    println!("{}", s.take_item());
    match s.item {
        Some(text) => println!("full {}", text),
        None => println!("empty"),
    }
}
`,
    ask: 'What does this program print?',
    options: ['coin, nothing, empty', 'coin, coin, full coin', 'coin, nothing, full coin', 'It does not compile: a field behind &mut self cannot be read'], answer: 0,
    say: '`take()` moves the String out of the Option and leaves None. The first call gives "coin", so the second call finds None and gives "nothing". The field is None at the end, so the match prints "empty".' },
  { id: 'e14', expect: { stdout: 'draft\npublished\n' },
    code: r`trait State {
    fn name(&self) -> String;
}

struct Draft {}

struct Published {}

impl State for Draft {
    fn name(&self) -> String {
        String::from("draft")
    }
}

impl State for Published {
    fn name(&self) -> String {
        String::from("published")
    }
}

struct Post {
    state: Box<dyn State>,
}

impl Post {
    fn new() -> Post {
        Post { state: Box::new(Draft {}) }
    }

    fn publish(&mut self) {
        self.state = Box::new(Published {});
    }

    fn status(&self) -> String {
        self.state.name()
    }
}

fn main() {
    let mut p = Post::new();
    println!("{}", p.status());
    p.publish();
    println!("{}", p.status());
}
`,
    ask: 'What does this program print? The Post never names its state type. It only knows the state as Box<dyn State>.',
    options: ['draft, then published', 'published, then draft', 'draft, then draft', 'It does not compile: Post cannot hold a Box of a trait'], answer: 0,
    say: 'The Post holds `Box<dyn State>` and asks the state for its name. Publishing replaces the box with a Published state, so the second line is "published".' },
  { id: 'e15', expect: 'E0599',
    code: r`struct DraftPost {
    text: String,
}

struct PublishedPost {
    text: String,
}

impl DraftPost {
    fn new() -> DraftPost {
        DraftPost { text: String::new() }
    }

    fn publish(self) -> PublishedPost {
        PublishedPost { text: self.text }
    }
}

impl PublishedPost {
    fn content(&self) -> String {
        self.text.clone()
    }
}

fn main() {
    let post = DraftPost::new();
    println!("{}", post.content());
}
`,
    ask: 'Why does this program not compile?',
    options: ['content exists only on PublishedPost, and a DraftPost has no such method', '`publish` must take `&self` so that the draft stays usable', '`DraftPost` needs its own `content` method that gives an empty string', 'The `String` field cannot be moved into the next type'], answer: 0,
    say: 'Each state is its own type, so each has only its own methods. A DraftPost has no `content`, and the compiler stops with E0599. A wrong call cannot compile at all.' },
];
