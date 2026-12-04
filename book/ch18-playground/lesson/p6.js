// p6 (18.2): dyn compatibility. A method that returns Self or has a generic type parameter cannot be called through a vtable.
const r = String.raw;
module.exports = {
  id: 'p6', brown: '18.2', title: 'Not every trait can be a dyn',
  focus: 'A trait can only be used as `dyn Trait` when every method has a shape that is the same for all types: for example, no method may return `Self`, and no method may have its own generic type parameter. Such a trait is dyn compatible.',
  hook: {
    id: 'h1', expect: { stdout: 'coin 5, coin 5\n' },
    code: r`trait Dup {
    fn duplicate(&self) -> Self;
    fn label(&self) -> String;
}

struct Coin {
    value: u32,
}

impl Dup for Coin {
    fn duplicate(&self) -> Coin {
        Coin { value: self.value }
    }

    fn label(&self) -> String {
        format!("coin {}", self.value)
    }
}

fn main() {
    let a = Coin { value: 5 };
    let b = a.duplicate();
    println!("{}, {}", a.label(), b.label());
}
`,
    ask: '`duplicate` returns `Self`: the same type as the value it is called on. Now imagine a list of boxes where one holds a `Coin` and the next holds a `Note`, both with the trait `Dup`. Call `duplicate` on one item of that list. What type comes back? Could the compiler know it?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'coin 5\nnote 20\n' },
      code: r`trait Dup {
    fn duplicate(&self) -> Box<dyn Dup>;
    fn label(&self) -> String;
}

struct Coin {
    value: u32,
}

struct Note {
    value: u32,
}

impl Dup for Coin {
    fn duplicate(&self) -> Box<dyn Dup> {
        Box::new(Coin { value: self.value })
    }

    fn label(&self) -> String {
        format!("coin {}", self.value)
    }
}

impl Dup for Note {
    fn duplicate(&self) -> Box<dyn Dup> {
        Box::new(Note { value: self.value })
    }

    fn label(&self) -> String {
        format!("note {}", self.value)
    }
}

fn main() {
    let purse: Vec<Box<dyn Dup>> = vec![Box::new(Coin { value: 5 }), Box::new(Note { value: 20 })];
    for item in purse.iter() {
        let copy = item.duplicate();
        println!("{}", copy.label());
    }
}
`,
      read: [
        'The only change from the hook is the return type: `Box<dyn Dup>` instead of `Self`. Now every type returns the same kind of value, a box, so a `dyn Dup` can be used.',
        'A trait that can be used as `dyn Trait` is [[dyn compatible]]. The compiler needs every method to have one shape that fits all types behind the pointer, because the vtable has one slot per method.',
        'Some things break that, for example: a method that returns `Self` (the type differs for each value), and a method with its own generic type parameter (it would need one slot per type). A method with no `self` receiver, or one that takes `Self` as an argument, breaks it too.',
      ],
      words: [
        ['dyn compatible', 'A trait is dyn compatible when it can be used as `dyn Trait`. For example, no method may return `Self` or have its own generic type parameter.'],
      ] },
    { id: 'w2', text: true,
      code: `method                                  one shape for all types?   dyn compatible

  fn label(&self) -> String               yes: always a String       yes
  fn duplicate(&self) -> Box<dyn Dup>     yes: always a box          yes
  fn duplicate(&self) -> Self             no: Coin or Note          no
  fn show<T>(&self, x: T) -> String       no: one slot per T         no

fixed:      one method = one vtable slot with one shape
not fixed:  nothing in this card
`,
      read: [
        'Read the middle column. A vtable slot is made once per method, so its shape cannot depend on the type behind the pointer.',
        '`-> Self` is a different type for each value, and `<T>` asks for a different copy for each `T`. Neither fits one slot.',
        'The last row says what is fixed: one method, one slot, one shape.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: 'E0038',
      code: r`trait Dup {
    fn duplicate(&self) -> Self;
    fn label(&self) -> String;
}

struct Coin {
    value: u32,
}

impl Dup for Coin {
    fn duplicate(&self) -> Coin {
        Coin { value: self.value }
    }

    fn label(&self) -> String {
        format!("coin {}", self.value)
    }
}

fn main() {
    let purse: Vec<Box<dyn Dup>> = vec![Box::new(Coin { value: 5 })];
    for item in purse.iter() {
        println!("{}", item.label());
    }
}
`,
      ask: 'Does this program compile?',
      options: ['No: `Dup` has a method that returns `Self`, so it cannot be used as `dyn Dup`', 'Yes: it prints coin 5, because `duplicate` is never called', 'No: `Coin` does not implement `Dup`', 'Yes, but `duplicate` can never be called on the list'], answer: 0,
      say: 'It does not matter that `duplicate` is never called. The trait itself is not dyn compatible, so `dyn Dup` is refused anywhere it is written. The error is `E0038`.',
      twin: {
        id: 'q1t', expect: 'E0038',
        code: r`trait Make {
    fn fresh(&self) -> Self;
    fn id(&self) -> u32;
}

struct Tag {
    n: u32,
}

impl Make for Tag {
    fn fresh(&self) -> Tag {
        Tag { n: self.n + 1 }
    }

    fn id(&self) -> u32 {
        self.n
    }
}

fn main() {
    let t: Box<dyn Make> = Box::new(Tag { n: 1 });
    println!("{}", t.id());
}
`,
        ask: 'Does this program compile?',
        options: ['No: `fresh` returns `Self`, so `Make` is not dyn compatible', 'Yes: it prints 1', 'No: `Tag` does not implement `Make`', 'Yes: `fresh` is never called, so it does not matter'], answer: 0,
        say: 'The same rule as before in new code: one method returning `Self` is enough to make the whole trait unusable as `dyn Make`.' } },
    { id: 'q2', text: true,
      code: `fn show<T>(&self, x: T) -> String`,
      ask: 'Why can a trait with a method like this one, with its own type parameter `T`, not be used as `dyn Trait`?',
      options: ['The vtable has one slot per method, and this method would need a different copy for every `T`', 'Because a method with a type parameter must take `self` by value, and a `dyn` value cannot be moved', 'Because `T` could be a type that does not implement the trait itself', 'Because `T` must be a type the trait does not know about'], answer: 0,
      say: 'The compiler makes a copy of a generic method for each type it is called with. A vtable is made before the program runs and has a fixed list of slots, so it cannot hold "one slot for every possible `T`".' },
  ],
  rules: [
    'A trait is dyn compatible when it can be used as `dyn Trait`.',
    'A method that returns `Self`, takes `Self` as an argument, has its own generic type parameter, or has no `self` receiver makes the trait not dyn compatible.',
    'To fix it, change the method: return a `Box<dyn Trait>`, take `&dyn Trait`, or remove the method.',
    '`E0038` = this trait cannot be made into a `dyn` object (a method returns `Self` or has a generic type parameter).',
  ],
  codes: [
    '`E0038` = the trait is not dyn compatible, so `dyn Trait` is not allowed. Look for `Self` as a return type or a generic method.',
  ],
  bug: {
    id: 'b1', title: 'A generic method in a trait object', expect: 'E0038',
    brief: 'The window should draw a button and a select box from one list. The compiler says the trait cannot be made into an object. Read the error first, then pick the fix. Both types must stay in the list.',
    code: r`trait Draw {
    fn draw(&self) -> String;

    fn next_to<T: Draw>(&self, other: &T) -> String {
        format!("{} next to {}", self.draw(), other.draw())
    }
}

struct Button {
    label: String,
}

struct SelectBox {
    width: u32,
}

impl Draw for Button {
    fn draw(&self) -> String {
        format!("button {}", self.label)
    }
}

impl Draw for SelectBox {
    fn draw(&self) -> String {
        format!("select box {} wide", self.width)
    }
}

fn main() {
    let screen: Vec<Box<dyn Draw>> = vec![
        Box::new(Button { label: String::from("OK") }),
        Box::new(SelectBox { width: 10 }),
    ];
    for item in screen.iter() {
        println!("{}", item.draw());
    }
}
`,
    options: [
      { label: 'Write `pub trait Draw`', patch: [['trait Draw {', 'pub trait Draw {']],
        why: 'Visibility has nothing to do with it. The method `next_to` still has its own type parameter `T`, so the trait is still not dyn compatible.' },
      { label: 'Rename `next_to` to `beside`', patch: [['next_to', 'beside']],
        why: 'A new name does not change the shape of the method. It still has a type parameter `T`.' },
      { label: 'Change `next_to` to take `other: &dyn Draw`', patch: [['fn next_to<T: Draw>(&self, other: &T)', 'fn next_to(&self, other: &dyn Draw)']], expect: { stdout: 'button OK\nselect box 10 wide\n' }, correct: true,
        why: '[[The method has no type parameter any more]]: `&dyn Draw` is one fixed shape for all types. The trait is dyn compatible and both types stay in the list.' },
      { label: 'Change the list to `Vec<Box<Button>>`', patch: [['Vec<Box<dyn Draw>>', 'Vec<Box<Button>>']],
        why: 'The list would no longer use `dyn`, but the select box would not fit in a list of buttons. The job was one list for both.' },
    ],
  },
  sum: {
    ask: 'In your own words: when is a trait not dyn compatible, and why?',
    ref: 'A trait is not dyn compatible when one of its methods returns Self or has its own generic type parameter. The vtable has one slot per method with one fixed shape, and Self is a different type for every value while a generic method would need a different copy for every type, so neither fits one slot. Changing the method, for example to return a Box<dyn Trait> or to take &dyn Trait, fixes it.',
    points: ['a method returning Self or with its own generic parameter breaks it', 'the vtable has one slot with one fixed shape per method', 'fix by changing the method, for example to a Box<dyn Trait> or a &dyn Trait'],
  },
};
