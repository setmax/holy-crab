// p5 (18.2): static vs dynamic dispatch. Same output, different machinery. dyn needs a pointer.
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
module.exports = {
  id: 'p5', brown: '18.2', title: 'Two ways to call: static and dynamic dispatch',
  focus: 'A generic function and a function with `&dyn Draw` give the same output. What differs is when the method is chosen: when the program is compiled, or while it runs.',
  hook: {
    id: 'h1', expect: { stdout: 'button OK\nbutton OK\n' },
    code: PRE + r`
fn by_generic<T: Draw>(item: &T) -> String {
    item.draw()
}

fn by_dyn(item: &dyn Draw) -> String {
    item.draw()
}

fn main() {
    let b = Button { label: String::from("OK") };
    println!("{}", by_generic(&b));
    println!("{}", by_dyn(&b));
}
`,
    ask: 'The same button is drawn by two functions. One is generic, the other takes a reference to a trait object. Do you expect the two lines to differ? What might be different inside the program, even if the text is the same?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'button OK\nselect box 10 wide\nbutton OK\nselect box 10 wide\n' },
      code: PRE + r`
fn by_generic<T: Draw>(item: &T) -> String {
    item.draw()
}

fn by_dyn(item: &dyn Draw) -> String {
    item.draw()
}

fn main() {
    let b = Button { label: String::from("OK") };
    let s = SelectBox { width: 10 };
    println!("{}", by_generic(&b));
    println!("{}", by_generic(&s));
    println!("{}", by_dyn(&b));
    println!("{}", by_dyn(&s));
}
`,
      read: [
        '`by_generic` is [[static dispatch]]: the compiler makes one copy for `Button` and one for `SelectBox`, and each copy has its `draw` call fixed before the program runs.',
        '`by_dyn` is [[dynamic dispatch]]: there is only one copy of the function. The reference `&dyn Draw` carries a pointer to the value and a pointer to the [[vtable]], a small table that lists the `draw` of the real type. The program looks `draw` up in the table while it runs.',
        'The output is the same either way. The difference is when the method is chosen. A trait object has no known size, so it is always used behind a pointer: `&dyn Draw` or `Box<dyn Draw>`.',
      ],
      words: [
        ['dynamic dispatch', 'The method to call is looked up while the program runs, in the vtable that travels with the value.'],
        ['vtable', 'A small table of methods for one type. A `dyn` pointer carries a pointer to it.'],
      ] },
    { id: 'w2', text: true,
      code: `call              what the function receives                     how draw is found

  by_generic(&b)    &Button                                        fixed at compile time: Button's draw
  by_dyn(&b)        pointer to b + pointer to Button's vtable      looked up in the vtable at run time
  by_dyn(&s)        pointer to s + pointer to SelectBox's vtable   looked up in the vtable at run time

fixed:      the output of all four calls in the program: it does not change
not fixed:  nothing in this card asks about speed
`,
      read: [
        'In the generic call the type is known, so the compiler can write the call straight into the program.',
        'In the `dyn` calls the function does not know the type. The second pointer, the one to the vtable, tells it where to find `draw`.',
        'The `fixed` row says what is fixed: the output. Both ways give the same text.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'select box 7 wide\nselect box 7 wide\n' },
      code: PRE + r`
fn by_generic<T: Draw>(item: &T) -> String {
    item.draw()
}

fn by_dyn(item: &dyn Draw) -> String {
    item.draw()
}

fn main() {
    let s = SelectBox { width: 7 };
    println!("{}", by_dyn(&s));
    println!("{}", by_generic(&s));
}
`,
      ask: 'What does this program print?',
      options: ['select box 7 wide, twice', 'select box 7 wide, then a different text from the vtable', 'It does not compile: `&s` cannot be given to a `&dyn Draw` parameter', 'select box 7 wide, then the default text of the trait'], answer: 0,
      say: 'Both functions call the `draw` of `SelectBox`. Static or dynamic dispatch only changes how the method is found, never which method it is.',
      twin: {
        id: 'q1t', expect: { stdout: 'moo\nmoo\n' },
        code: r`trait Speak {
    fn sound(&self) -> String;
}

struct Cow;

impl Speak for Cow {
    fn sound(&self) -> String {
        String::from("moo")
    }
}

fn a(x: &dyn Speak) -> String {
    x.sound()
}

fn b<T: Speak>(x: &T) -> String {
    x.sound()
}

fn main() {
    println!("{}", b(&Cow));
    println!("{}", a(&Cow));
}
`,
        ask: 'What does this program print?',
        options: ['moo, then moo', 'moo, then (nothing)', 'It does not compile: `Cow` is not a `dyn Speak`', 'moo, then a different text'], answer: 0,
        say: 'Both calls end in the `sound` of `Cow`. The two functions find it in different ways, and the text is the same.' } },
    { id: 'q2', text: true,
      code: `fn by_generic<T: Draw>(item: &T) -> String
fn by_dyn(item: &dyn Draw) -> String`,
      ask: 'When is the `draw` method chosen in each function?',
      options: ['`by_generic`: when the program is compiled. `by_dyn`: while the program runs, from the vtable', 'Both are chosen when the program is compiled', '`by_generic`: while the program runs. `by_dyn`: when the program is compiled', 'Both are chosen while the program runs, from a vtable'], answer: 0,
      say: 'A generic function is copied once per type, so each copy knows its method before the program runs. A `dyn` function is one copy for all types, so it must look the method up in the vtable while it runs.' },
  ],
  rules: [
    'Static dispatch (generics): the method is chosen when the program is compiled. One copy of the code per type.',
    'Dynamic dispatch (`dyn`): the method is chosen while the program runs, from the vtable. One copy of the code for all types.',
    'The output is the same either way. Only the way the method is found differs.',
    'A `dyn Trait` has no known size, so it is always used behind a pointer: `&dyn Trait` or `Box<dyn Trait>`.',
    '`E0277` = a trait bound is not met. Here the missing bound is a known size: the size of this type is not known, so it cannot be a parameter or a local value.',
  ],
  codes: [
    '`E0277` = a value of type `dyn Draw` was used directly. Its size is not known, so it needs a pointer such as `&` or `Box`.',
  ],
  bug: {
    id: 'b1', title: 'A trait object without a pointer', expect: 'E0277',
    brief: '`show` should draw any `Draw` value, and `main` uses the button again afterwards. Read the errors first (E0277 is one of them), then pick the fix.',
    code: PRE + r`
fn show(item: dyn Draw) -> String {
    item.draw()
}

fn main() {
    let b = Button { label: String::from("OK") };
    println!("{}", show(b));
    println!("{}", b.draw());
}
`,
    options: [
      { label: 'Take a `Box<dyn Draw>` and call `show(Box::new(b))`', patch: [['item: dyn Draw', 'item: Box<dyn Draw>'], ['show(b)', 'show(Box::new(b))']],
        why: 'The box takes the button away from `main` (it moves in), so the next line `b.draw()` would fail: the value was moved. The box is the right idea, but `main` needs `b` again.' },
      { label: 'Keep `dyn Draw` as the parameter and only write `show(&b)`', patch: [['show(b)', 'show(&b)']],
        why: 'The parameter type is still `dyn Draw` with no pointer, so the size problem stays. Only the type of the parameter can fix it.' },
      { label: 'Take a reference: `item: &dyn Draw` and call `show(&b)`', patch: [['item: dyn Draw', 'item: &dyn Draw'], ['show(b)', 'show(&b)']], expect: { stdout: 'button OK\nbutton OK\n' }, correct: true,
        why: '[[A `dyn` value needs a pointer]]. A reference is a pointer, and it only borrows `b`, so `main` still owns the button and can use it on the next line.' },
      { label: 'Write `&Draw` without the word `dyn`', patch: [['item: dyn Draw', 'item: &Draw'], ['show(b)', 'show(&b)']],
        why: 'A trait name alone is not a type any more: the word `dyn` is required to name a trait object, so the compiler rejects the bare name.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is the difference between static and dynamic dispatch, and why does a dyn value need a pointer?',
    ref: 'With static dispatch (generics) the compiler makes a copy of the code for each type and picks the method when the program is compiled. With dynamic dispatch (dyn) there is one copy, and the method is looked up while the program runs, in a vtable that the pointer carries. The output is the same. A dyn value has no known size, so it can only be used behind a pointer such as & or Box.',
    points: ['static: method chosen at compile time, one copy per type', 'dynamic: method looked up at run time in a vtable', 'dyn has no known size, so it needs a pointer (& or Box)'],
  },
};
