// p4 (18.2): dyn Trait behind a Box lets one Vec hold different types.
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
`;
const SCREEN = `struct Screen {
    components: Vec<Box<dyn Draw>>,
}

impl Screen {
    fn run(&self) {
        for item in self.components.iter() {
            println!("{}", item.draw());
        }
    }
}
`;
module.exports = {
  id: 'p4', brown: '18.2', title: 'dyn Trait: one Vec, many types',
  focus: 'Write `Box<dyn Draw>` and the list holds "any value that implements Draw", of any type. Different types now fit in one `Vec`.',
  hook: {
    id: 'h1', expect: { stdout: 'button OK\nselect box 10 wide\n' },
    code: PRE + r`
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

fn main() {
    let buttons = Screen {
        components: vec![Button { label: String::from("OK") }],
    };
    let boxes = Screen {
        components: vec![SelectBox { width: 10 }],
    };
    buttons.run();
    boxes.run();
}
`,
    ask: 'This is the fix from the last part: two `Screen` values, one type each. Now think of a window with fifty items of five kinds, in the order the designer wants. Two lists do not give that order. What would the type of one list have to be, so that a `Button` and a `SelectBox` both fit?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'button OK\nselect box 10 wide\nbutton Cancel\n' },
      code: PRE + SCREEN + r`
fn main() {
    let screen = Screen {
        components: vec![
            Box::new(Button { label: String::from("OK") }),
            Box::new(SelectBox { width: 10 }),
            Box::new(Button { label: String::from("Cancel") }),
        ],
    };
    screen.run();
}
`,
      read: [
        '`Screen` is no longer generic. Its list is `Vec<Box<dyn Draw>>`: a list of boxes, each holding some value that implements `Draw`. `dyn Draw` is a [[trait object]]: "some value of any type that implements `Draw`".',
        'Different types have different sizes, but every `Box<dyn Draw>` has the same size, whatever type is inside: it is a pointer to the value. That is why the `Vec` holds boxes: every item in a `Vec` must have the same size.',
        'The loop calls `item.draw()` on each box and gets the version of `draw` that belongs to the real type inside. The order of the output is the order of the list.',
      ],
      words: [
        ['dyn', 'Short for "dynamic". `dyn Draw` stands for any value whose type implements `Draw`, whichever type it is.'],
        ['trait object', 'A `dyn Trait` value. It is only used behind a pointer such as `Box`, as in `Box<dyn Draw>`.'],
      ] },
    { id: 'w2', text: true,
      code: `index   the Vec holds       what is inside the box     type of the Vec item

  0       a Box               Button "OK"                Box<dyn Draw>
  1       a Box               SelectBox 10               Box<dyn Draw>
  2       a Box               Button "Cancel"            Box<dyn Draw>

fixed:      one item type (Box<dyn Draw>), so one Vec; the order is the order written
not fixed:  nothing: this program has one answer
`,
      read: [
        'The last column is the same on every row. That is how different kinds fit: the list does not care what is inside the box, only that it implements `Draw`.',
        'The "what is inside" column differs on each row. The box hides the real type but remembers which `draw` belongs to it.',
        'The bottom rows say what is fixed: one item type for the whole list.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'select box 5 wide\nbutton Go\nselect box 6 wide\n' },
      code: PRE + SCREEN + r`
fn main() {
    let screen = Screen {
        components: vec![
            Box::new(SelectBox { width: 5 }),
            Box::new(Button { label: String::from("Go") }),
            Box::new(SelectBox { width: 6 }),
        ],
    };
    screen.run();
}
`,
      ask: 'What does this program print?',
      options: ['select box 5 wide, button Go, select box 6 wide', 'button Go, select box 5 wide, select box 6 wide', 'It does not compile: the list holds three values of two types', 'select box 5 wide, select box 6 wide, button Go'], answer: 0,
      say: 'Every item is a `Box<dyn Draw>`, so one `Vec` holds all three. The loop draws them in list order, and each box calls the `draw` of the type inside it.',
      twin: {
        id: 'q1t', expect: { stdout: 'woof\nmoo\nwoof\n' },
        code: r`trait Speak {
    fn sound(&self) -> String;
}

struct Dog;
struct Cow;

impl Speak for Dog {
    fn sound(&self) -> String {
        String::from("woof")
    }
}

impl Speak for Cow {
    fn sound(&self) -> String {
        String::from("moo")
    }
}

fn main() {
    let farm: Vec<Box<dyn Speak>> = vec![Box::new(Dog), Box::new(Cow), Box::new(Dog)];
    for animal in farm.iter() {
        println!("{}", animal.sound());
    }
}
`,
        ask: 'What does this program print?',
        options: ['woof, moo, woof', 'woof, woof, moo', 'It does not compile: `Dog` and `Cow` are different types', 'moo, woof, moo'], answer: 0,
        say: 'The type `Vec<Box<dyn Speak>>` allows any type that implements `Speak`. Each box calls its own `sound`, in list order.' } },
    { id: 'q2', text: true,
      code: `struct Screen {
    components: Vec<Box<dyn Draw>>,
}`,
      ask: 'Why is the list `Vec<Box<dyn Draw>>` and not `Vec<dyn Draw>`?',
      options: ['Each item in a `Vec` needs one known size; every `Box<dyn Draw>` has the same size whatever type is inside', 'Because a `Vec` must own its items, and only a `Box` owns a value', 'Because `Box` makes sure the items are dropped in the right order', 'Because `dyn Draw` can only be used as a function parameter'], answer: 0,
      say: 'A `Button` and a `SelectBox` have different sizes, so a list cannot hold them one after the other. A `Box<dyn Draw>` is a pointer to the value: its size is the same whichever type is inside, and the real value lives somewhere else.' },
  ],
  rules: [
    '`Box<dyn Draw>` holds any value whose type implements `Draw`. `dyn Draw` is a trait object.',
    '`Vec<Box<dyn Draw>>` can hold values of different types in one list. Each item must have the trait.',
    'The `Box` is needed because items in a `Vec` need one known size.',
    '`E0277` = a trait bound is not satisfied: the type does not implement the trait that is required here.',
  ],
  codes: [
    '`E0277` = the trait is required but the type does not have it. Here: a value without `impl Draw` was put in the list.',
  ],
  bug: {
    id: 'b1', title: 'A type without the trait in the list', expect: 'E0277',
    brief: 'The slider should be drawn with the button. The compiler stops the build. Read the error first, then pick the fix.',
    code: PRE + SCREEN + r`
struct Slider {
    value: u32,
}

fn main() {
    let screen = Screen {
        components: vec![
            Box::new(Button { label: String::from("OK") }),
            Box::new(Slider { value: 3 }),
        ],
    };
    screen.run();
}
`,
    options: [
      { label: 'Remove the slider from the list', patch: [['            Box::new(Slider { value: 3 }),\n', '']],
        why: 'The program would compile, but the slider is no longer drawn. The job was to draw it.' },
      { label: 'Write `Box<dyn Slider>` as the type of the list', patch: [['Vec<Box<dyn Draw>>', 'Vec<Box<dyn Slider>>']],
        why: '`Slider` is a struct, not a trait, so `dyn Slider` means nothing. The list needs a trait that every item has.' },
      { label: 'Write `impl Draw for Slider`', patch: [['fn main() {', 'impl Draw for Slider {\n    fn draw(&self) -> String {\n        format!("slider at {}", self.value)\n    }\n}\n\nfn main() {']], expect: { stdout: 'button OK\nslider at 3\n' }, correct: true,
        why: '[[Only a type that implements `Draw` fits in the list]]. Once `Slider` has its own `impl Draw`, it can be boxed and drawn like the others.' },
      { label: 'Write `#[derive(Draw)]` above `struct Slider`', patch: [['struct Slider {', '#[derive(Draw)]\nstruct Slider {']],
        why: '`derive` only works for traits that offer it, such as `Debug`. `Draw` is the course\'s own trait: it has to be written with `impl`.' },
    ],
  },
  sum: {
    ask: 'In your own words: A `Vec<T>` holds one type only. A `Vec<Box<dyn Draw>>` holds many types, as long as each one implements the trait `Draw`. What does this list allow that `Vec<T>` could not, and why is each item wrapped in a `Box`?',
    ref: 'Vec<Box<dyn Draw>> can hold values of different types in one list, as long as each type implements Draw, because every item has the same type: a box holding some Draw value. The Box is there because items in a Vec need one fixed size, and a Box<dyn Draw> (a pointer) has the same size whatever type is inside.',
    points: ['one Vec can hold different types that all implement the trait', 'every item has the same type: a box holding a trait object', 'the Box gives every item the same size'],
  },
};
