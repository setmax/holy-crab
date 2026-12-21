// p3 (18.2): generics hold one type. Static dispatch: the compiler picks the method for each type.
const r = String.raw;
const PRE = `trait Draw {
    fn draw(&self) -> String;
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

struct Screen<T: Draw> {
    components: Vec<T>,
}

impl<T: Draw> Screen<T> {
    fn run(&self) {
        for item in self.components.iter() {
            println!("{}", item.draw());
        }
    }
}
`;
module.exports = {
  id: 'p3', brown: '18.2', title: 'Generics hold one type',
  focus: 'A generic `Screen<T>` works for any one type with the trait `Draw`. But inside one `Screen` every item has the same type `T`. A list of two different kinds of item needs another tool.',
  hook: {
    id: 'h1', expect: { stdout: 'button OK\nbutton Cancel\n' },
    code: PRE + r`
fn main() {
    let screen = Screen {
        components: vec![
            Button { label: String::from("OK") },
            Button { label: String::from("Cancel") },
        ],
    };
    screen.run();
}
`,
    ask: 'A `Screen` draws every item in its list. A real window has a button and a select box side by side. This `Screen` works for a list of buttons. Can the same `Screen` hold one `Button` and one `SelectBox`? What do you expect the compiler to say?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'button OK\nselect box 10 wide\nselect box 20 wide\n' },
      code: PRE + r`
fn show<S: Draw>(item: &S) -> String {
    item.draw()
}

fn main() {
    println!("{}", show(&Button { label: String::from("OK") }));

    let boxes = Screen {
        components: vec![SelectBox { width: 10 }, SelectBox { width: 20 }],
    };
    boxes.run();
}
`,
      read: [
        '`show<S: Draw>` is one function written once. The compiler makes a copy of it for every type it is used with: one for `Button`, one for `SelectBox`. This is the [[monomorphization]] from chapter 10.',
        'Because the compiler makes a separate copy per type, it knows at compile time which `draw` each copy calls. This is called [[static dispatch]]: the method is picked before the program runs.',
        '`Screen<T>` is the same: `boxes` is a `Screen<SelectBox>`, so its `Vec` holds `SelectBox` values and nothing else. A `Screen<Button>` would be a different type.',
      ],
      words: [
        ['monomorphization', 'The compiler turns a generic into one real copy for each type it is used with.'],
        ['static dispatch', 'The method to call is chosen when the program is compiled, because every copy of the generic code knows its own type.'],
      ] },
    { id: 'w2', text: true,
      code: `what you write              what the compiler makes

  show<S: Draw>               show for Button      calls Button's draw
                              show for SelectBox   calls SelectBox's draw
  Screen<T: Draw>             Screen<SelectBox>    Vec<SelectBox>: one type inside
                              Screen<Button>       Vec<Button>: one type inside

fixed:      every Vec<T> holds exactly one type, chosen when the code is compiled
not fixed:  nothing: no card here asks about speed
`,
      read: [
        'The left column is code you write once. The right column is what the compiler builds from it.',
        'Each copy on the right is a plain, ordinary function or type with no generics left: this is why the call is known at compile time.',
        'Read the last rows: inside one `Screen` all items are of one type. This is what the next card tests.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'button Save\nselect box 8 wide\n' },
      code: PRE + r`
fn show<S: Draw>(item: &S) -> String {
    item.draw()
}

fn main() {
    println!("{}", show(&Button { label: String::from("Save") }));
    println!("{}", show(&SelectBox { width: 8 }));
}
`,
      ask: 'What does this program print?',
      options: ['button Save, then select box 8 wide', 'It does not compile: `show` is called with two different types', 'button Save, then button Save', 'select box 8 wide, then button Save'], answer: 0,
      say: '`show` is generic, so each call gets its own copy for its own type. The first call uses the copy for `Button`, the second the copy for `SelectBox`. Two calls, two types, no problem: the types differ between calls, not inside one `Vec`.',
      twin: {
        id: 'q1t', expect: { stdout: 'select box 3 wide\nbutton Go\n' },
        code: PRE + r`
fn first_line<S: Draw>(item: &S) -> String {
    format!("{}", item.draw())
}

fn main() {
    let a = SelectBox { width: 3 };
    let b = Button { label: String::from("Go") };
    println!("{}", first_line(&a));
    println!("{}", first_line(&b));
}
`,
        ask: 'What does this program print?',
        options: ['select box 3 wide, then button Go', 'button Go, then select box 3 wide', 'It does not compile: `a` and `b` have different types', 'select box 3 wide, then select box 3 wide'], answer: 0,
        say: 'The function is generic over the type of its argument. The two calls use two copies, one for each type, and the output follows the order of the calls.' } },
    { id: 'q2', text: true,
      code: `struct Screen<T: Draw> {
    components: Vec<T>,
}`,
      ask: 'Why can one `Screen<T>` not hold a `Button` and a `SelectBox`?',
      options: ['`T` is one type, chosen when the code is compiled: every item in `Vec<T>` must be that type', 'Because a `Vec` would need a different `draw` for each item, and a trait has only one', 'Because `Button` and `SelectBox` may not share a trait in one program', 'Because `Draw` has only one method'], answer: 0,
      say: 'When you write `Screen { components: vec![...] }`, the compiler fixes `T` to one type, for example `Button`. Then `Vec<T>` is `Vec<Button>`, and a `SelectBox` is not a `Button`. Both types do implement `Draw`; that does not change what `T` is.' },
  ],
  rules: [
    'A generic `Vec<T>` holds values of one type `T`. Both types having the trait is not enough.',
    'The compiler makes one copy of generic code per type: the method is chosen when the program is compiled. This is static dispatch.',
    'Two different types in one `Vec` need another tool.',
    '`E0308` = mismatched types: a value has a different type than the one expected.',
  ],
  codes: [
    '`E0308` = the types do not match. Here: the `Vec` was fixed to one type by its first item, and a later item has another type.',
  ],
  bug: {
    id: 'b1', title: 'Two types in one Vec', expect: 'E0308',
    brief: 'The window should draw an OK button and a select box. Keep `Screen<T>` and the two types as they are. Read the error first, then pick the fix.',
    code: PRE + r`
fn main() {
    let screen = Screen {
        components: vec![
            Button { label: String::from("OK") },
            SelectBox { width: 10 },
        ],
    };
    screen.run();
}
`,
    options: [
      { label: 'Write `Screen<Button, SelectBox>` so that it has two type parameters', patch: [['let screen = Screen {', 'let screen = Screen<Button, SelectBox> {']],
        why: '`Screen` is declared with one type parameter, and a `Vec<T>` still has one `T`. Naming two types does not make the list hold both.' },
      { label: 'Write `as SelectBox` after the button, to turn it into a select box', patch: [['Button { label: String::from("OK") },', 'Button { label: String::from("OK") } as SelectBox,']],
        why: '`as` only converts between simple types such as numbers. A struct cannot be cast into another struct.' },
      { label: 'Use one `Screen` per type and run both', patch: [['let screen = Screen {\n        components: vec![\n            Button { label: String::from("OK") },\n            SelectBox { width: 10 },\n        ],\n    };\n    screen.run();', 'let buttons = Screen {\n        components: vec![Button { label: String::from("OK") }],\n    };\n    let boxes = Screen {\n        components: vec![SelectBox { width: 10 }],\n    };\n    buttons.run();\n    boxes.run();'], ], expect: { stdout: 'button OK\nselect box 10 wide\n' }, correct: true,
        why: '[[Each `Screen` keeps one type]]: `Screen<Button>` and `Screen<SelectBox>`. The program compiles and draws both. The cost: the two kinds are in two lists and cannot be mixed in one order.' },
      { label: 'Put the two items in a tuple and give the tuple to one `Screen`', patch: [['Button { label: String::from("OK") },\n            SelectBox { width: 10 },', '(Button { label: String::from("OK") }, SelectBox { width: 10 }),']],
        why: 'A tuple is one type, but it does not implement `Draw`, so it is not allowed as `T`. The compiler would reject it with a different error.' },
    ],
  },
  sum: {
    ask: 'In your own words: A generic `Screen<T>` holds a `Vec<T>`, and `T` is one type you pick, such as `Button`. Why can one `Screen` not hold a `Button` and a `SelectBox` together? What does the compiler do with generic code?',
    ref: 'In Screen<T> the type T is fixed to one type when the code is compiled, so the Vec<T> holds only that type, even if other types also implement the trait. The compiler makes one copy of the generic code for each type it is used with, so it knows which method to call at compile time: this is static dispatch.',
    points: ['T is one type, so the Vec holds only that type', 'the compiler makes a copy of the generic code per type', 'the method is chosen at compile time (static dispatch)'],
  },
};
