// p4 (20.2): associated types. A trait names a placeholder type; each impl fills it in once. E0119, E0046.
const r = String.raw;
module.exports = {
  id: 'p4', brown: '20.2', title: 'Associated types: a type the impl fills in',
  focus: 'You met `type Item` inside an `Iterator` impl in chapter 13. A trait can hold such a placeholder type of its own. It is called an [[associated type]]. Each impl says what it is, once, and the trait methods use the name.',
  hook: {
    id: 'h1', expect: { stdout: '1\n2\n3\n' },
    code: r`struct Counter {
    n: u32,
}

impl Iterator for Counter {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        if self.n < 3 {
            self.n += 1;
            Some(self.n)
        } else {
            None
        }
    }
}

fn main() {
    let c = Counter { n: 0 };
    for x in c {
        println!("{}", x);
    }
}
`,
    ask: 'The line `type Item = u32;` sits inside the impl, next to `next`. The trait `Iterator` is the same for every type, but `Counter` hands out numbers and another type may hand out words. Where does the trait get to know which one it is?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '30 Ada\n' },
      code: r`trait Source {
    type Item;
    fn get(&self) -> Self::Item;
}

struct Age(u32);
struct Name(String);

impl Source for Age {
    type Item = u32;
    fn get(&self) -> u32 {
        self.0
    }
}

impl Source for Name {
    type Item = String;
    fn get(&self) -> String {
        self.0.clone()
    }
}

fn main() {
    let a = Age(30);
    let n = Name(String::from("Ada"));
    println!("{} {}", a.get(), n.get());
}
`,
      read: [
        '`type Item;` inside the trait is a placeholder: "each type that implements `Source` picks one type and calls it `Item`". The method says `Self::Item` to mean that type.',
        'Each impl fills the placeholder once: `Age` says `type Item = u32;`, `Name` says `type Item = String;`. Now `get` gives a `u32` for one and a `String` for the other.',
        'The caller never writes `Item`. `a.get()` is a number and `n.get()` is a `String`, because each type has only one impl of `Source`.',
      ],
      words: [
        ['associated type', 'A type name declared inside a trait with `type Item;` and filled in by each impl with `type Item = SomeType;`. Methods refer to it as `Self::Item`.'],
      ] },
    { id: 'w2', text: true,
      code: r`impl Source for Age   ->  Item = u32     ->  get gives u32
impl Source for Name  ->  Item = String  ->  get gives String
a.get()   : look up the one impl for Age   -> u32
n.get()   : look up the one impl for Name  -> String
`,
      read: [
        'Read the arrows left to right. The impl fixes `Item` for its type.',
        'The call picks the impl by the type of the value, so the answer type follows with no extra words.',
        'A type cannot have two impls of a trait that has an associated type, so it cannot have two `Item` types.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0119',
      code: r`trait Source {
    type Item;
    fn get(&self) -> Self::Item;
}

struct Age(u32);

impl Source for Age {
    type Item = u32;
    fn get(&self) -> u32 {
        self.0
    }
}

impl Source for Age {
    type Item = String;
    fn get(&self) -> String {
        self.0.to_string()
    }
}

fn main() {
    println!("{}", Age(3).get());
}
`,
      ask: 'This gives `Age` a second impl of `Source` that picks `String`. Does it compile?',
      options: ['It prints 3', 'It does not compile: a trait with `type Item;` allows only one impl per type, so there is only one `Item`', 'It compiles, and `get` returns whichever type the caller asks for', 'It does not compile: `to_string` is not allowed on a number'], answer: 1,
      say: 'Two impls of the same trait for the same type conflict (E0119). That is why an associated type is safe to leave unnamed at the call: there is only one answer.',
      twin: {
        id: 'q1t', expect: 'E0119',
        code: r`trait Measure {
    type Unit;
    fn size(&self) -> Self::Unit;
}

struct Plank {
    cm: u32,
}

impl Measure for Plank {
    type Unit = u32;
    fn size(&self) -> u32 {
        self.cm
    }
}

impl Measure for Plank {
    type Unit = f64;
    fn size(&self) -> f64 {
        self.cm as f64 / 100.0
    }
}

fn main() {
    let p = Plank { cm: 250 };
    println!("{}", p.size());
}
`,
        ask: 'Different program, same question: `Plank` gets two impls of `Measure`, one with `u32` and one with `f64`. Does it compile?',
        options: ['It does not compile: one type, one impl of the trait, so one `Unit`', 'It prints 250 and 2.5', 'It prints 2.5', 'It does not compile: `as f64` needs `unsafe`'], answer: 0,
        say: 'The two impls conflict (E0119). If you need one type to offer several answer types, the trait should take a generic parameter instead.' } },
    { id: 'q2', text: true,
      code: '',
      ask: 'A trait `Source<T>` has a generic parameter. A trait `Source` has `type Item;`. Which one lets the same type implement it more than once, for different `T`?',
      options: ['Only the one with `type Item;`', 'Only the one with the generic parameter `<T>`', 'Both of them', 'Neither: a type can never implement a trait twice'], answer: 1,
      say: 'With `Source<u32>` and `Source<String>` the trait names are different, so one type can have both impls. With an associated type there is one impl and one `Item`.' },
  ],
  rules: [
    '`type Item;` in a trait is a placeholder. Each impl fills it with `type Item = SomeType;`, and methods write `Self::Item`.',
    'A type has one impl of a trait, so one associated type. A generic trait `Trait<T>` allows several impls.',
    'Use an associated type when the answer type is decided by the implementing type (like `Iterator`).',
    '`E0046` = an impl is missing something the trait asks for (here, the `type Item = ...;` line).',
    '`E0119` = two impls of the same trait overlap for one type.',
  ],
  codes: [
    '`E0046` = the impl leaves out an item the trait requires, such as the associated type.',
    '`E0119` = two impls of one trait apply to the same type, so the compiler cannot pick one.',
  ],
  bug: {
    id: 'b1', title: 'An impl without its associated type', expect: 'E0046',
    brief: 'The program should print 30. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`trait Source {
    type Item;
    fn get(&self) -> Self::Item;
}

struct Age(u32);

impl Source for Age {
    fn get(&self) -> u32 {
        self.0
    }
}

fn main() {
    println!("{}", Age(30).get());
}
`,
    options: [
      { label: 'Write `type Item;` inside the impl', patch: [['impl Source for Age {', 'impl Source for Age {\n    type Item;']],
        why: 'A bare `type Item;` is a declaration, and it belongs in the trait. The impl must give the type a value with `=`.' },
      { label: 'Add `type Item = u32;` inside the impl', patch: [['impl Source for Age {', 'impl Source for Age {\n    type Item = u32;']], expect: { stdout: '30\n' }, correct: true,
        why: '[[The impl must fill the placeholder]]. `get` gives a `u32`, so `Item` is `u32`.' },
      { label: 'Change the return type of `get` to `Self::Item`', patch: [['fn get(&self) -> u32 {', 'fn get(&self) -> Self::Item {']],
        why: 'This only changes how the signature is written. The impl still does not say what `Item` is.' },
      { label: 'Delete `type Item;` from the trait', patch: [['    type Item;\n', '']],
        why: 'Now `Self::Item` in the trait has no meaning, so the program breaks in a new place.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is an associated type, and why can a type have only one for a given trait?',
    ref: 'An associated type is a placeholder type declared in a trait with `type Item;`. Each impl fills it in with `type Item = SomeType;`, and the methods use it as `Self::Item`. A type can implement a trait that has an associated type only once, so it has exactly one value for it.',
    points: ['a placeholder type declared in the trait and filled in by each impl', 'methods refer to it as Self::Item', 'one impl per type, so one associated type'],
  },
};
