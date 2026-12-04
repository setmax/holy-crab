// p8 (20.3): newtype. A tuple struct with one field wraps a type you did not write, so you may give it a trait. E0117, E0308.
const r = String.raw;
module.exports = {
  id: 'p8', brown: '20.3', title: 'Newtype: a wrapper with its own impl',
  focus: 'A [[newtype]] is a tuple struct with one field. It wraps a type you did not write, such as `Vec<String>`, so you can give it the trait you need. The orphan rule (chapter 10) blocks the direct impl, because both the trait and the type come from the standard library. Two newtypes around one type are still two different types.',
  hook: {
    id: 'h1', expect: { stdout: '["Ana", "Ben"]\n' },
    code: r`fn main() {
    let names = vec![String::from("Ana"), String::from("Ben")];
    println!("{:?}", names);
}
`,
    ask: '`{:?}` prints a `Vec`. You would like `{}` to print the same list as `[Ana, Ben]`, so you plan `impl fmt::Display for Vec<String>`. Why do you think rustc might refuse that impl?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '[Ana, Ben]\n' },
      code: r`use std::fmt;

struct Wrapper(Vec<String>);

impl fmt::Display for Wrapper {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "[{}]", self.0.join(", "))
    }
}

fn main() {
    let w = Wrapper(vec![String::from("Ana"), String::from("Ben")]);
    println!("{}", w);
}
`,
      read: [
        '`struct Wrapper(Vec<String>);` is a [[newtype]]: one tuple struct with one field. `Wrapper` is a type you wrote, so you may write its `impl` here.',
        '`self.0` is the `Vec` inside the wrapper. `join` makes the text `Ana, Ben`, and `write!` puts the brackets around it.',
        'The impl is allowed because the type it is for is `Wrapper`, and you wrote `Wrapper`. The `Vec` inside is not the type the impl is for.',
      ],
      words: [
        ['newtype', 'A tuple struct with one field, like `struct Wrapper(Vec<String>);`. It holds a type you did not write, as a new type that you own, so you may write traits for it.'],
      ] },
    { id: 'w2', text: true,
      code: r`Wrapper(vec![...])              // the newtype: a new type that owns one Vec
impl fmt::Display for Wrapper   // allowed: Wrapper is my type
self.0.join(", ")               // self.0 is the Vec inside
`,
      read: [
        'Read the first line as the fix. `Wrapper` is a type you wrote, so the orphan rule (chapter 10) does not stop its impl.',
        'Inside the impl, `self` is the `Wrapper`. `self.0` reaches the `Vec` inside, which is what the text is built from.',
        'The `Vec` itself never gets the impl. The newtype is the only type that gets the new trait.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0308',
      code: r`struct Millimeters(u32);
struct Meters(u32);

fn show_mm(mm: Millimeters) -> u32 {
    mm.0
}

fn main() {
    let m = Meters(5);
    println!("{}", show_mm(m));
}
`,
      ask: 'Millimeters and Meters both hold one u32. `main` passes a `Meters` to `show_mm`, which wants a `Millimeters`. Does it compile?',
      options: ['It prints 5', 'It prints 5000', 'It does not compile: expected Millimeters, found Meters', 'It does not compile: Meters cannot be passed by value'], answer: 2,
      say: 'Two newtypes around the same u32 are still two different types. `show_mm` wants a `Millimeters`, so a `Meters` is a mismatch. That is E0308.',
      twin: {
        id: 'q1t', expect: 'E0308',
        code: r`struct Grams(u32);
struct Kilograms(u32);

fn weigh(g: Grams) -> u32 {
    g.0
}

fn main() {
    let k = Kilograms(2);
    println!("{}", weigh(k));
}
`,
        ask: 'Different newtypes, same question. Does it compile?',
        options: ['It prints 2', 'It prints 2000', 'It does not compile: expected Grams, found Kilograms', 'It does not compile: Kilograms has no field 0'], answer: 2,
        say: 'Kilograms and Grams are two types, even though each holds one u32. The compiler does not turn one into the other, so the call is E0308.' } },
    { id: 'q2', text: true,
      code: '',
      ask: 'Which two uses of a newtype does this part show?',
      options: ['It gives a type you did not write a trait of your own, and it keeps two values with the same inner type apart', 'It makes the inner Vec read-only, so the wrapper cannot change it', 'It turns the Vec into a reference, so no copy of the list is ever made', 'It lets you skip the orphan rule by writing a second Display impl for Vec'], answer: 0,
      say: 'A newtype lets you write a trait for a type you did not write, by wrapping it. It also keeps two types apart, so a Meters cannot pass as Millimeters.' },
  ],
  rules: [
    'A newtype is `struct Name(Type);`: a tuple struct with one field.',
    'You may write a trait for a newtype, even when the type inside is from std.',
    'You may not write a std trait for a std type (orphan rule, E0117).',
    'Two newtypes around one type are two different types. Mixing them is E0308.',
    'Reach the value inside with `self.0`.',
  ],
  codes: [
    '`E0117` = you wrote an impl of a trait for a type, and both come from another crate, so the orphan rule stops it.',
    '`E0308` = a value has one type, but the place wants another.',
  ],
  bug: {
    id: 'b1', title: 'Display for Vec<String>', expect: 'E0117',
    brief: 'The program should print [Ana, Ben]. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`use std::fmt;

impl fmt::Display for Vec<String> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "[{}]", self.join(", "))
    }
}

fn main() {
    let names = vec![String::from("Ana"), String::from("Ben")];
    println!("{}", names);
}
`,
    options: [
      { label: 'Change `String` to `&str` in the impl header', patch: [['for Vec<String> {', 'for Vec<&str> {']],
        why: 'Vec and Display both still come from std, so the orphan rule still applies. Only the item type changed.' },
      { label: 'Put `#[derive(Display)]` above the impl', patch: [['impl fmt::Display for Vec<String> {', '#[derive(Display)]\nimpl fmt::Display for Vec<String> {']],
        why: 'Display has no derive, and the impl under it is still a std trait for a std type.' },
      { label: 'Wrap the list in a `Wrapper` struct and implement Display for `Wrapper`', patch: [
        ['use std::fmt;\n\nimpl fmt::Display for Vec<String> {', 'use std::fmt;\n\nstruct Wrapper(Vec<String>);\n\nimpl fmt::Display for Wrapper {'],
        ['self.join(", ")', 'self.0.join(", ")'],
        ['    println!("{}", names);', '    println!("{}", Wrapper(names));']], expect: { stdout: '[Ana, Ben]\n' }, correct: true,
        why: '[[Wrapper]] is a type you wrote, so an impl for it is allowed. The fix moves the impl from the Vec to the newtype.' },
      { label: 'Add `pub` in front of the impl', patch: [['impl fmt::Display for Vec<String> {', 'pub impl fmt::Display for Vec<String> {']],
        why: 'An impl block takes no `pub`, and even with it the trait and the type would still both come from std.' },
    ],
  },
  sum: {
    ask: 'In your own words: why can you not write `impl Display for Vec<String>`, and what does a newtype change?',
    ref: 'The trait and the type both come from the standard library. The orphan rule allows an impl only when the trait or the type is yours. A newtype `Wrapper(Vec<String>)` is a type you wrote, so its impl is allowed. The Vec inside does not change.',
    points: ['the trait and the type both come from the standard library', 'a newtype is a type you wrote, so its impl is allowed', 'the Vec inside is unchanged'],
  },
};
