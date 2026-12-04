// Exercise ladder per part (easy / medium / hard). Tests FAIL on the starter and PASS on the solution (build.js checks both).
const r = String.raw;

module.exports = {
  // ------------------------------------------------------------------ p1 Box and recursive types
  p1: {
    easy: {
      name: 'box_list', want: '2 passed',
      goal: 'The list type holds itself and does not compile. Change it so the 2 tests pass.',
      hint: 'Which part of `Cons` makes the size never end? What could sit there instead that has a known size?',
      starter: r`enum List {
    Cons(i32, List),
    Nil,
}

use List::{Cons, Nil};

fn first(list: &List) -> Option<i32> {
    match list {
        Cons(n, rest) => Some(*n),
        Nil => None,
    }
}

fn main() {
    println!("{:?}", first(&Nil));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds() {
        let list = Cons(1, Box::new(Nil));
        assert_eq!(first(&list), Some(1));
    }

    #[test]
    fn empty() {
        assert_eq!(first(&Nil), None);
    }
}
`,
      patch: [['Cons(i32, List)', 'Cons(i32, Box<List>)']],
    },
    medium: {
      name: 'sum_list', want: '2 passed',
      goal: 'Write `sum`: the total of all numbers in the list. The end of the list adds 0.',
      hint: 'What does `*rest` give you when `rest` is a `Box<List>`? What should the end of the list add?',
      starter: r`enum List {
    Cons(i32, Box<List>),
    Nil,
}

use List::{Cons, Nil};

// 1, 2, 3 -> 6
fn sum(list: List) -> i32 {
    todo!()
}

fn main() {
    println!("{}", sum(Nil));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_all() {
        let list = Cons(1, Box::new(Cons(2, Box::new(Cons(3, Box::new(Nil))))));
        assert_eq!(sum(list), 6);
    }

    #[test]
    fn empty_is_zero() {
        assert_eq!(sum(Nil), 0);
    }
}
`,
      patch: [[r`fn sum(list: List) -> i32 {
    todo!()
}`, r`fn sum(list: List) -> i32 {
    match list {
        Cons(n, rest) => n + sum(*rest),
        Nil => 0,
    }
}`]],
    },
    hard: {
      name: 'from_slice', want: '3 passed',
      goal: 'Write `from_slice`: build a `List` with the numbers in the same order as the slice. `first` and `sum` are given.',
      hint: 'If you start from `Nil`, which number must you add first to end up with the first number at the front? Can you walk the slice from the back?',
      starter: r`enum List {
    Cons(i32, Box<List>),
    Nil,
}

use List::{Cons, Nil};

fn first(list: &List) -> Option<i32> {
    match list {
        Cons(n, rest) => Some(*n),
        Nil => None,
    }
}

fn sum(list: List) -> i32 {
    match list {
        Cons(n, rest) => n + sum(*rest),
        Nil => 0,
    }
}

// [4, 5, 6] -> Cons(4, Cons(5, Cons(6, Nil)))
fn from_slice(items: &[i32]) -> List {
    todo!()
}

fn main() {
    println!("{}", sum(from_slice(&[1, 2, 3])));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_order() {
        assert_eq!(first(&from_slice(&[9, 8])), Some(9));
    }

    #[test]
    fn sums() {
        assert_eq!(sum(from_slice(&[4, 5, 6])), 15);
    }

    #[test]
    fn empty() {
        assert_eq!(sum(from_slice(&[])), 0);
    }
}
`,
      patch: [[r`fn from_slice(items: &[i32]) -> List {
    todo!()
}`, r`fn from_slice(items: &[i32]) -> List {
    let mut list = Nil;
    for &n in items.iter().rev() {
        list = Cons(n, Box::new(list));
    }
    list
}`]],
    },
  },

  // ------------------------------------------------------------------ p2 Deref
  p2: {
    easy: {
      name: 'follow_ref', want: '1 passed',
      goal: 'The test compares a number with a reference and does not compile. Fix the one line.',
      hint: 'What type is `y`? What type is `5`? What operator turns a reference into the value?',
      starter: r`fn main() {
    let x = 5;
    let y = &x;
    println!("{}", x == *y);
}

#[cfg(test)]
mod tests {
    #[test]
    fn follows_the_reference() {
        let x = 5;
        let y = &x;

        assert_eq!(5, y);
    }
}
`,
      patch: [['assert_eq!(5, y);', 'assert_eq!(5, *y);']],
    },
    medium: {
      name: 'my_box', want: '2 passed',
      goal: 'Write `impl Deref for MyBox<T>` so that `*b` gives the value inside. The tests use `*b`.',
      hint: 'What is `Target` here? What must `deref` return: the value or a reference to it?',
      starter: r`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}

// write the Deref impl here

fn main() {
    let b = MyBox::new(5);
    println!("{}", *b);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn follows_a_number() {
        let b = MyBox::new(5);
        assert_eq!(5, *b);
    }

    #[test]
    fn follows_a_text() {
        let b = MyBox::new(String::from("hi"));
        assert_eq!(*b, "hi");
    }
}
`,
      patch: [['// write the Deref impl here', r`impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}`]],
    },
    hard: {
      name: 'name_deref', want: '2 passed',
      goal: 'Write `Deref` for `Name`, a struct that is not generic: `*n` must give the `String` inside. Choose `Target` yourself.',
      hint: 'Which type does `*n` have to give? What does `deref` return for that type?',
      starter: r`use std::ops::Deref;

struct Name(String);

// write the Deref impl here

fn main() {
    let n = Name(String::from("ann"));
    println!("{}", *n);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_the_text() {
        let n = Name(String::from("ann"));
        assert_eq!(*n, "ann");
    }

    #[test]
    fn gives_a_string_you_can_measure() {
        let n = Name(String::from("anna"));
        assert_eq!((*n).len(), 4);
    }
}
`,
      patch: [['// write the Deref impl here', r`impl Deref for Name {
    type Target = String;

    fn deref(&self) -> &String {
        &self.0
    }
}`]],
    },
  },

  // ------------------------------------------------------------------ p3 Deref coercion
  p3: {
    easy: {
      name: 'greet_box', want: '1 passed',
      goal: 'The test passes a `MyBox<String>` to `greeting`, which wants a `&str`. It does not compile. Fix the one call in the test.',
      hint: 'What does `greeting` want: a value or a reference? What does Rust do with a reference to a type that has `Deref`?',
      starter: r`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}

fn greeting(name: &str) -> String {
    format!("Hello, {}!", name)
}

fn main() {
    let b = MyBox::new(String::from("Rust"));
    println!("{}", greeting(&b));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greets_through_the_box() {
        let b = MyBox::new(String::from("Rust"));

        assert_eq!(greeting(b), "Hello, Rust!");
    }
}
`,
      patch: [['greeting(b)', 'greeting(&b)']],
    },
    medium: {
      name: 'shout', want: '2 passed',
      goal: 'Write `shout(name: &str) -> String` so that it gives the name followed by `!`. The tests call it with a `&MyBox<String>` and with plain text.',
      hint: 'What does the parameter type say about the values the function accepts? Which macro builds a new String from pieces?',
      starter: r`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}

// write shout here

fn main() {
    let b = MyBox::new(String::from("hey"));
    println!("{}", shout(&b));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shouts_a_boxed_string() {
        let b = MyBox::new(String::from("hey"));

        assert_eq!(shout(&b), "hey!");
    }

    #[test]
    fn shouts_plain_text() {
        assert_eq!(shout("hi"), "hi!");
    }
}
`,
      patch: [['// write shout here', r`fn shout(name: &str) -> String {
    format!("{}!", name)
}`]],
    },
    hard: {
      name: 'two_layers', want: '2 passed',
      goal: 'Each item in `boxes` is a `MyBox` inside another `MyBox`. Write the body of `total_len` so it gives the sum of the lengths of all the texts. Loop over `boxes`. For each item, put it in a `let` with type `&str`, then call `length` on that text. An empty slice gives 0.',
      hint: 'How many steps does Rust need to get from `&MyBox<MyBox<String>>` to `&str`? What should the total be when the slice has no items?',
      starter: r`use std::ops::Deref;

struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}

fn length(text: &str) -> usize {
    text.len()
}

fn total_len(boxes: &[MyBox<MyBox<String>>]) -> usize {
    todo!()
}

fn main() {
    let boxes = [MyBox::new(MyBox::new(String::from("abc")))];
    println!("{}", total_len(&boxes));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_lengths() {
        let boxes = [
            MyBox::new(MyBox::new(String::from("abc"))),
            MyBox::new(MyBox::new(String::from("de"))),
        ];

        assert_eq!(total_len(&boxes), 5);
    }

    #[test]
    fn empty_slice_gives_zero() {
        assert_eq!(total_len(&[]), 0);
    }
}
`,
      patch: [['    todo!()', `    let mut total = 0;
    for b in boxes {
        let text: &str = b;
        total += length(text);
    }
    total`]],
    },
  },

  // ------------------------------------------------------------------ p4 Drop
  p4: {
    easy: {
      name: 'guard_drop', want: '1 passed',
      goal: 'The guard should write its name into the log when it is dropped, but `drop` is empty. Fill it in so the test passes.',
      hint: 'What does the guard hold that points to the log? How do you add a text to a Vec? Does `drop` own `self.name`, or only borrow it?',
      starter: r`struct Guard<'a> {
    name: String,
    log: &'a mut Vec<String>,
}

impl<'a> Drop for Guard<'a> {
    fn drop(&mut self) {
        // write the name into the log here
    }
}

fn main() {
    let mut log = Vec::new();

    {
        let guard = Guard { name: String::from("g"), log: &mut log };
    }

    println!("{:?}", log);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn logs_the_name() {
        let mut log = Vec::new();

        {
            let guard = Guard { name: String::from("g"), log: &mut log };
        }

        assert_eq!(log, vec!["g"]);
    }
}
`,
      patch: [['// write the name into the log here', 'self.log.push(self.name.clone());']],
    },
    medium: {
      name: 'scoped_log', want: '1 passed',
      goal: 'Write the body of `scoped` so the log it returns is `["g"]`. Make a guard named "g" and let it leave its scope before you return the log.',
      hint: 'The guard holds `&mut log`. When can you give `log` back? What makes the guard leave its scope sooner than the end of the function?',
      starter: r`struct Guard<'a> {
    name: String,
    log: &'a mut Vec<String>,
}

impl<'a> Drop for Guard<'a> {
    fn drop(&mut self) {
        self.log.push(self.name.clone());
    }
}

fn scoped() -> Vec<String> {
    let mut log = Vec::new();

    // make a guard named "g" here

    log
}

fn main() {
    println!("{:?}", scoped());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_guard_wrote_before_we_returned() {
        assert_eq!(scoped(), vec!["g"]);
    }
}
`,
      patch: [['    // make a guard named "g" here', r`    {
        let guard = Guard { name: String::from("g"), log: &mut log };
    }`]],
    },
    hard: {
      name: 'early_drop', want: '1 passed',
      goal: 'Write the body so the returned log is `["guard", "after"]`. Clean up the guard first, then push "after" into the log yourself.',
      hint: 'The guard holds `&mut log`, so you cannot touch `log` while it is alive. Which call ends the guard at once, without a new block?',
      starter: r`struct Guard<'a> {
    name: String,
    log: &'a mut Vec<String>,
}

impl<'a> Drop for Guard<'a> {
    fn drop(&mut self) {
        self.log.push(self.name.clone());
    }
}

fn early() -> Vec<String> {
    let mut log = Vec::new();
    let guard = Guard { name: String::from("guard"), log: &mut log };

    // end the guard here, then add "after" to the log

    log
}

fn main() {
    println!("{:?}", early());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn guard_first_then_after() {
        assert_eq!(early(), vec!["guard", "after"]);
    }
}
`,
      patch: [['    // end the guard here, then add "after" to the log', r`    drop(guard);
    log.push(String::from("after"));`]],
    },
  },

  // ------------------------------------------------------------------ p5 Rc
  p5: {
    easy: {
      name: 'one_clone', want: '1 passed',
      goal: 'The test expects 2 owners, but the function makes none. Add one owner of `a`.',
      hint: 'Which call adds an owner without copying the number? What does it take as its argument?',
      starter: r`use std::rc::Rc;

fn count_after_clone() -> usize {
    let a = Rc::new(5);

    // add one more owner here

    Rc::strong_count(&a)
}

fn main() {
    println!("{}", count_after_clone());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_owners() {
        assert_eq!(count_after_clone(), 2);
    }
}
`,
      patch: [['    // add one more owner here', '    let b = Rc::clone(&a);']],
    },
    medium: {
      name: 'shared_tail', want: '1 passed',
      goal: 'Build the lists `b = Cons(3, ..)` and `c = Cons(4, ..)` so that both end in the tail `a`, as in the book. The test counts the owners of `a`.',
      hint: 'What goes in the second spot of `Cons`? Should `b` and `c` take `a` away, or add an owner?',
      starter: r`use std::rc::Rc;

enum List {
    Cons(i32, Rc<List>),
    Nil,
}

use List::{Cons, Nil};

fn owners_of_tail() -> usize {
    let a = Rc::new(Cons(5, Rc::new(Cons(10, Rc::new(Nil)))));

    // build b and c here

    Rc::strong_count(&a)
}

fn main() {
    println!("{}", owners_of_tail());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn three_owners() {
        assert_eq!(owners_of_tail(), 3);
    }
}
`,
      patch: [['    // build b and c here', r`    let b = Cons(3, Rc::clone(&a));
    let c = Cons(4, Rc::clone(&a));`]],
    },
    hard: {
      name: 'count_owners', want: '1 passed',
      goal: 'Write the body so `counts` holds three numbers: the count when only `a` exists, the count while `a`, `b` and `c` all exist, and the count after `c` has left its own block.',
      hint: 'Which owners are alive at each of the three lines? What makes `c` leave without leaving the whole function?',
      starter: r`use std::rc::Rc;

fn count_owners() -> Vec<usize> {
    let a = Rc::new(String::from("shared"));
    let mut counts = Vec::new();

    // push the three counts here

    counts
}

fn main() {
    println!("{:?}", count_owners());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_at_three_lines() {
        assert_eq!(count_owners(), vec![1, 3, 2]);
    }
}
`,
      patch: [['    // push the three counts here', r`    counts.push(Rc::strong_count(&a));

    let b = Rc::clone(&a);

    {
        let c = Rc::clone(&a);
        counts.push(Rc::strong_count(&a));
    }

    counts.push(Rc::strong_count(&a));`]],
    },
  },

  // ------------------------------------------------------------------ p6 RefCell
  p6: {
    easy: {
      name: 'bump_cell', want: '1 passed',
      goal: 'The test expects 11, but the number in the `RefCell` is never changed. Add 10 to it.',
      hint: 'Which call gives write access? What do you put in front of it to reach the number itself?',
      starter: r`use std::cell::RefCell;

fn bump() -> i32 {
    let c = RefCell::new(1);

    // add 10 to the number here

    let n = *c.borrow();
    n
}

fn main() {
    println!("{}", bump());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_ten() {
        assert_eq!(bump(), 11);
    }
}
`,
      patch: [['    // add 10 to the number here', '    *c.borrow_mut() += 10;']],
    },
    medium: {
      name: 'counter', want: '2 passed',
      goal: 'Write `hit(&self)` and `hits(&self) -> u32` for `Counter`. The tests hold the counter in a name without `mut`.',
      hint: 'The method takes `&self`. Where must the number live so it can still change? Which call gives write access?',
      starter: r`use std::cell::RefCell;

struct Counter {
    count: RefCell<u32>,
}

impl Counter {
    fn new() -> Counter {
        Counter { count: RefCell::new(0) }
    }

    // write hit and hits here
}

fn main() {
    let c = Counter::new();
    c.hit();
    println!("{}", c.hits());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn starts_at_zero() {
        let c = Counter::new();

        assert_eq!(c.hits(), 0);
    }

    #[test]
    fn counts_two_hits() {
        let c = Counter::new();

        c.hit();
        c.hit();

        assert_eq!(c.hits(), 2);
    }
}
`,
      patch: [['    // write hit and hits here', r`    fn hit(&self) {
        *self.count.borrow_mut() += 1;
    }

    fn hits(&self) -> u32 {
        *self.count.borrow()
    }`]],
    },
    hard: {
      name: 'log_lines', want: '2 passed',
      goal: 'Write `add(&self, text: &str)` and `lines(&self) -> usize` for `Log`. `add` pushes the text into the vec inside the `RefCell`, and `lines` gives how many lines there are.',
      hint: 'What does `borrow_mut()` give you when the cell holds a Vec? How do you turn a `&str` into a `String` to push?',
      starter: r`use std::cell::RefCell;

struct Log {
    entries: RefCell<Vec<String>>,
}

impl Log {
    fn new() -> Log {
        Log { entries: RefCell::new(Vec::new()) }
    }

    // write add and lines here
}

fn main() {
    let log = Log::new();
    log.add("first");
    println!("{}", log.lines());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_new_log_is_empty() {
        let log = Log::new();

        assert_eq!(log.lines(), 0);
    }

    #[test]
    fn counts_added_lines() {
        let log = Log::new();

        log.add("first");
        log.add("second");

        assert_eq!(log.lines(), 2);
    }
}
`,
      patch: [['    // write add and lines here', r`    fn add(&self, text: &str) {
        self.entries.borrow_mut().push(String::from(text));
    }

    fn lines(&self) -> usize {
        self.entries.borrow().len()
    }`]],
    },
  },

  // ------------------------------------------------------------------ p7 Mock object
  p7: {
    easy: {
      name: 'record_send', want: '1 passed',
      goal: 'The mock should write every message into its `RefCell` list, but `send` does nothing. Fill it in.',
      hint: 'Which call gives write access to a `RefCell`? What do you turn the `&str` into before pushing?',
      starter: r`use std::cell::RefCell;

trait Messenger {
    fn send(&self, msg: &str);
}

struct MockMessenger {
    sent: RefCell<Vec<String>>,
}

impl Messenger for MockMessenger {
    fn send(&self, msg: &str) {
        // record the message here
    }
}

fn main() {
    let mock = MockMessenger { sent: RefCell::new(Vec::new()) };
    mock.send("hello");
    println!("{}", mock.sent.borrow().len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn records_one_message() {
        let mock = MockMessenger { sent: RefCell::new(Vec::new()) };

        mock.send("hello");

        assert_eq!(mock.sent.borrow().len(), 1);
    }
}
`,
      patch: [['        // record the message here', '        self.sent.borrow_mut().push(String::from(msg));']],
    },
    medium: {
      name: 'write_mock', want: '2 passed',
      goal: 'Write `MockMessenger` yourself: a `new()` and an impl of `Messenger` whose `send(&self, ..)` records into a `RefCell<Vec<String>>` field named `sent`.',
      hint: 'The trait says `&self`. Which type can you push into through `&self`? What must `new` put in the field?',
      starter: r`use std::cell::RefCell;

trait Messenger {
    fn send(&self, msg: &str);
}

fn check<T: Messenger>(messenger: &T, percent: usize) {
    if percent >= 90 {
        messenger.send("over 90%");
    }
}

// write MockMessenger here

fn main() {
    let mock = MockMessenger::new();
    check(&mock, 95);
    println!("{}", mock.sent.borrow().len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sends_at_ninety_five() {
        let mock = MockMessenger::new();

        check(&mock, 95);

        assert_eq!(mock.sent.borrow().len(), 1);
        assert_eq!(mock.sent.borrow()[0], "over 90%");
    }

    #[test]
    fn sends_nothing_at_fifty() {
        let mock = MockMessenger::new();

        check(&mock, 50);

        assert_eq!(mock.sent.borrow().len(), 0);
    }
}
`,
      patch: [['// write MockMessenger here', r`struct MockMessenger {
    sent: RefCell<Vec<String>>,
}

impl MockMessenger {
    fn new() -> MockMessenger {
        MockMessenger { sent: RefCell::new(Vec::new()) }
    }
}

impl Messenger for MockMessenger {
    fn send(&self, msg: &str) {
        self.sent.borrow_mut().push(String::from(msg));
    }
}`]],
    },
    hard: {
      name: 'limit_tracker', want: '3 passed',
      goal: 'Finish `set_value`: it keeps the value, works out the percent of `max`, and sends one message: "Error: over quota" at 100 or more, "Urgent: over 90%" at 90 or more, "Warning: over 75%" at 75 or more, and nothing below. The tests use a mock.',
      hint: 'How do you get a percent from `value` and `max` with whole numbers? Which branch must come first so that 95 is not a Warning?',
      starter: r`pub trait Messenger {
    fn send(&self, msg: &str);
}

pub struct LimitTracker<'a, T: Messenger> {
    messenger: &'a T,
    value: usize,
    max: usize,
}

impl<'a, T: Messenger> LimitTracker<'a, T> {
    pub fn new(messenger: &'a T, max: usize) -> LimitTracker<'a, T> {
        LimitTracker { messenger: messenger, value: 0, max: max }
    }

    pub fn set_value(&mut self, value: usize) {
        self.value = value;

        // send the right message here
    }
}

struct Printer;

impl Messenger for Printer {
    fn send(&self, msg: &str) {
        println!("{}", msg);
    }
}

fn main() {
    let printer = Printer;
    let mut tracker = LimitTracker::new(&printer, 100);

    tracker.set_value(95);
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    struct MockMessenger {
        sent: RefCell<Vec<String>>,
    }

    impl MockMessenger {
        fn new() -> MockMessenger {
            MockMessenger { sent: RefCell::new(Vec::new()) }
        }
    }

    impl Messenger for MockMessenger {
        fn send(&self, msg: &str) {
            self.sent.borrow_mut().push(String::from(msg));
        }
    }

    #[test]
    fn warns_at_eighty() {
        let mock = MockMessenger::new();
        let mut tracker = LimitTracker::new(&mock, 100);

        tracker.set_value(80);

        assert_eq!(mock.sent.borrow().len(), 1);
        assert_eq!(mock.sent.borrow()[0], "Warning: over 75%");
    }

    #[test]
    fn urgent_at_ninety_five() {
        let mock = MockMessenger::new();
        let mut tracker = LimitTracker::new(&mock, 100);

        tracker.set_value(95);

        assert_eq!(mock.sent.borrow()[0], "Urgent: over 90%");
    }

    #[test]
    fn error_at_a_hundred_and_quiet_at_ten() {
        let mock = MockMessenger::new();
        let mut tracker = LimitTracker::new(&mock, 100);

        tracker.set_value(10);
        assert_eq!(mock.sent.borrow().len(), 0);

        tracker.set_value(100);
        assert_eq!(mock.sent.borrow()[0], "Error: over quota");
    }
}
`,
      patch: [['        // send the right message here', r`        let percent = self.value * 100 / self.max;

        if percent >= 100 {
            self.messenger.send("Error: over quota");
        } else if percent >= 90 {
            self.messenger.send("Urgent: over 90%");
        } else if percent >= 75 {
            self.messenger.send("Warning: over 75%");
        }`]],
    },
  },

  // ------------------------------------------------------------------ p8 Rc<RefCell<T>>
  p8: {
    easy: {
      name: 'two_pushers', want: '1 passed',
      goal: 'Two owners share one vec. Push 1 through `a` and 2 through `b`, so the shared vec has 2 numbers.',
      hint: 'Which call gives write access to the vec inside the cell? Does each owner need its own vec?',
      starter: r`use std::cell::RefCell;
use std::rc::Rc;

fn two_pushes() -> usize {
    let shared = Rc::new(RefCell::new(Vec::new()));
    let a = Rc::clone(&shared);
    let b = Rc::clone(&shared);

    // push 1 through a and 2 through b

    let n = shared.borrow().len();
    n
}

fn main() {
    println!("{}", two_pushes());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn both_pushes_land_in_one_vec() {
        assert_eq!(two_pushes(), 2);
    }
}
`,
      patch: [['    // push 1 through a and 2 through b', r`    a.borrow_mut().push(1);
    b.borrow_mut().push(2);`]],
    },
    medium: {
      name: 'shared_total', want: '2 passed',
      goal: 'Write `handle`, `bump` and `total` for `Shared`. `handle` gives a second `Shared` that points to the same number. `bump` adds 1 to it. `total` reads it.',
      hint: 'What must `handle` copy: the number or the owner? Why can `bump` take `&self`?',
      starter: r`use std::cell::RefCell;
use std::rc::Rc;

struct Shared {
    total: Rc<RefCell<i32>>,
}

impl Shared {
    fn new() -> Shared {
        Shared { total: Rc::new(RefCell::new(0)) }
    }

    // write handle, bump and total here
}

fn main() {
    let a = Shared::new();
    let b = a.handle();

    a.bump();
    b.bump();

    println!("{}", a.total());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn both_handles_bump_one_total() {
        let a = Shared::new();
        let b = a.handle();

        a.bump();
        b.bump();

        assert_eq!(a.total(), 2);
    }

    #[test]
    fn both_handles_read_the_same_total() {
        let a = Shared::new();
        let b = a.handle();

        b.bump();

        assert_eq!(a.total(), 1);
        assert_eq!(b.total(), 1);
    }
}
`,
      patch: [['    // write handle, bump and total here', r`    fn handle(&self) -> Shared {
        Shared { total: Rc::clone(&self.total) }
    }

    fn bump(&self) {
        *self.total.borrow_mut() += 1;
    }

    fn total(&self) -> i32 {
        *self.total.borrow()
    }`]],
    },
    hard: {
      name: 'shared_account', want: '2 passed',
      goal: 'Write `open_shared(start)`. It makes one `Account` with the balance `start` and gives back two handles to it, so a deposit through one handle shows in the other.',
      hint: 'What type holds one `Account` with many owners that can all change it? How many `Rc::new` calls do you need?',
      starter: r`use std::cell::RefCell;
use std::rc::Rc;

struct Account {
    balance: i32,
}

impl Account {
    fn deposit(&mut self, amount: i32) {
        self.balance += amount;
    }

    fn balance(&self) -> i32 {
        self.balance
    }
}

fn open_shared(start: i32) -> (Rc<RefCell<Account>>, Rc<RefCell<Account>>) {
    todo!()
}

fn main() {
    let (teller, app) = open_shared(50);

    teller.borrow_mut().deposit(25);

    println!("{}", app.borrow().balance());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deposit_through_the_teller_shows_in_the_app() {
        let (teller, app) = open_shared(50);

        teller.borrow_mut().deposit(25);

        assert_eq!(app.borrow().balance(), 75);
    }

    #[test]
    fn deposit_through_the_app_shows_at_the_teller() {
        let (teller, app) = open_shared(10);

        app.borrow_mut().deposit(5);

        assert_eq!(teller.borrow().balance(), 15);
    }
}
`,
      patch: [['    todo!()', r`    let account = Rc::new(RefCell::new(Account { balance: start }));
    let second = Rc::clone(&account);

    (account, second)`]],
    },
  },

  // ------------------------------------------------------------------ p9 Reference cycles
  p9: {
    easy: {
      name: 'count_of_a', want: '1 passed',
      goal: '`b` holds a clone of `a`. Return the strong count of `a`.',
      hint: 'Which function reads the number of owners? What does it take as its argument?',
      starter: r`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    next: RefCell<Option<Rc<Node>>>,
}

fn count_of_a() -> usize {
    let a = Rc::new(Node { next: RefCell::new(None) });
    let b = Rc::new(Node { next: RefCell::new(Some(Rc::clone(&a))) });

    // return the number of owners of a here
    0
}

fn main() {
    println!("{}", count_of_a());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_has_two_owners() {
        assert_eq!(count_of_a(), 2);
    }
}
`,
      patch: [['    // return the number of owners of a here\n    0', '    Rc::strong_count(&a)']],
    },
    medium: {
      name: 'two_node_cycle', want: '1 passed',
      goal: 'Make `a` point to `b`, so the two nodes hold each other, and return the strong counts of `a` and `b`.',
      hint: '`a.next` sits in a `RefCell`. Which call gives write access, and what do you put in the link so `b` gets one more owner?',
      starter: r`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    next: RefCell<Option<Rc<Node>>>,
}

fn counts_after_cycle() -> (usize, usize) {
    let a = Rc::new(Node { next: RefCell::new(None) });
    let b = Rc::new(Node { next: RefCell::new(Some(Rc::clone(&a))) });

    // make a point to b here

    (0, 0)
}

fn main() {
    println!("{:?}", counts_after_cycle());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn both_counts_are_two() {
        assert_eq!(counts_after_cycle(), (2, 2));
    }
}
`,
      patch: [['    // make a point to b here\n\n    (0, 0)', '    *a.next.borrow_mut() = Some(Rc::clone(&b));\n\n    (Rc::strong_count(&a), Rc::strong_count(&b))']],
    },
    hard: {
      name: 'ring_of_three', want: '1 passed',
      goal: 'Build a ring of three nodes: `b` holds `a`, `c` holds `b`, and then `a` holds `c`. Return the strong counts of `a`, `b` and `c`.',
      hint: 'Which node can you create with `None` first? Which link must be written last, after the node it points to exists?',
      starter: r`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    next: RefCell<Option<Rc<Node>>>,
}

fn ring() -> (usize, usize, usize) {
    todo!()
}

fn main() {
    println!("{:?}", ring());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_node_has_two_owners() {
        assert_eq!(ring(), (2, 2, 2));
    }
}
`,
      patch: [['    todo!()', r`    let a = Rc::new(Node { next: RefCell::new(None) });
    let b = Rc::new(Node { next: RefCell::new(Some(Rc::clone(&a))) });
    let c = Rc::new(Node { next: RefCell::new(Some(Rc::clone(&b))) });

    *a.next.borrow_mut() = Some(Rc::clone(&c));

    (Rc::strong_count(&a), Rc::strong_count(&b), Rc::strong_count(&c))`]],
    },
  },

  // ------------------------------------------------------------------ p10 Weak
  p10: {
    easy: {
      name: 'weak_alive', want: '1 passed',
      goal: 'Make a `Weak` link to `a` and return whether the value is still alive through it.',
      hint: 'Which function makes a Weak link? Which method asks if the value is still there, and what does it give back?',
      starter: r`use std::rc::Rc;

fn still_alive() -> bool {
    let a = Rc::new(5);

    // make a weak link and ask if the value is alive
    false
}

fn main() {
    println!("{}", still_alive());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_value_is_alive() {
        assert_eq!(still_alive(), true);
    }
}
`,
      patch: [['    // make a weak link and ask if the value is alive\n    false', '    let w = Rc::downgrade(&a);\n    w.upgrade().is_some()']],
    },
    medium: {
      name: 'strong_and_weak', want: '1 passed',
      goal: 'Make one `Weak` link to `a` and return the strong count and the weak count of `a`, in that order.',
      hint: 'Which call makes the weak link without adding a strong owner? Which function reads the weak count?',
      starter: r`use std::rc::Rc;

fn counts() -> (usize, usize) {
    let a = Rc::new(String::from("x"));

    // make one weak link here

    (0, 0)
}

fn main() {
    println!("{:?}", counts());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_strong_one_weak() {
        assert_eq!(counts(), (1, 1));
    }
}
`,
      patch: [['    // make one weak link here\n\n    (0, 0)', '    let w = Rc::downgrade(&a);\n\n    (Rc::strong_count(&a), Rc::weak_count(&a))']],
    },
    hard: {
      name: 'weak_parent', want: '3 passed',
      goal: 'Write `set_parent(child, parent)`, which makes the child point up to the parent with a `Weak` link, and `parent_value(&self)`, which gives the parent value as an `Option`.',
      hint: 'The parent field is a `RefCell<Weak<Node>>`. Which call gives write access, and which call turns an `Rc` into a Weak? What does `upgrade` give back?',
      starter: r`use std::cell::RefCell;
use std::rc::{Rc, Weak};

struct Node {
    value: i32,
    parent: RefCell<Weak<Node>>,
}

impl Node {
    fn new(value: i32) -> Rc<Node> {
        Rc::new(Node { value: value, parent: RefCell::new(Weak::new()) })
    }

    // write parent_value here
}

// write set_parent here

fn main() {
    let leaf = Node::new(3);
    let branch = Node::new(5);

    set_parent(&leaf, &branch);

    println!("{:?}", leaf.parent_value());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_new_node_has_no_parent() {
        let leaf = Node::new(3);

        assert_eq!(leaf.parent_value(), None);
    }

    #[test]
    fn the_leaf_finds_its_parent() {
        let leaf = Node::new(3);
        let branch = Node::new(5);

        set_parent(&leaf, &branch);

        assert_eq!(leaf.parent_value(), Some(5));
    }

    #[test]
    fn the_parent_is_gone_after_its_scope() {
        let leaf = Node::new(3);

        {
            let branch = Node::new(5);
            set_parent(&leaf, &branch);
        }

        assert_eq!(leaf.parent_value(), None);
    }
}
`,
      patch: [['    // write parent_value here', r`    fn parent_value(&self) -> Option<i32> {
        match self.parent.borrow().upgrade() {
            Some(p) => Some(p.value),
            None => None,
        }
    }`], ['// write set_parent here', r`fn set_parent(child: &Rc<Node>, parent: &Rc<Node>) {
    *child.parent.borrow_mut() = Rc::downgrade(parent);
}`]],
    },
  },
};
