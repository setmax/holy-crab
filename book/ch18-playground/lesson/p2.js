// p2 (18.1): no inheritance. A default method shares code, generics + traits give polymorphism.
const r = String.raw;
const ANIMAL = `trait Animal {
    fn name(&self) -> String;

    fn describe(&self) -> String {
        format!("{} is an animal", self.name())
    }
}
`;
module.exports = {
  id: 'p2', brown: '18.1', title: 'No inheritance: default methods and generics',
  focus: 'Other languages share code with inheritance: a Cat class inherits from an Animal class. Rust has no inheritance. A trait can hold a default method that every type gets for free, and a generic function works for every type with the trait.',
  hook: {
    id: 'h1', expect: { stdout: 'Rex is an animal\nTom is an animal\n' },
    code: r`struct Dog {
    name: String,
}

struct Cat {
    name: String,
}

impl Dog {
    fn describe(&self) -> String {
        format!("{} is an animal", self.name)
    }
}

impl Cat {
    fn describe(&self) -> String {
        format!("{} is an animal", self.name)
    }
}

fn main() {
    let d = Dog { name: String::from("Rex") };
    let c = Cat { name: String::from("Tom") };
    println!("{}", d.describe());
    println!("{}", c.describe());
}
`,
    ask: 'The same `describe` is written twice. In many languages `Cat` and `Dog` would both inherit it from a shared parent class. Rust has no parent classes. What is repeated here, and what could Rust offer instead so that it is written once?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'Rex is an animal\nTom purrs\n' },
      code: ANIMAL + r`
struct Dog {
    name: String,
}

struct Cat {
    name: String,
}

impl Animal for Dog {
    fn name(&self) -> String {
        self.name.clone()
    }
}

impl Animal for Cat {
    fn name(&self) -> String {
        self.name.clone()
    }

    fn describe(&self) -> String {
        format!("{} purrs", self.name())
    }
}

fn intro<T: Animal>(pet: &T) {
    println!("{}", pet.describe());
}

fn main() {
    intro(&Dog { name: String::from("Rex") });
    intro(&Cat { name: String::from("Tom") });
}
`,
      read: [
        '`describe` in the trait has a body. This is a [[default method]]: every type that implements `Animal` gets it for free. `Dog` writes only `name` and uses the default.',
        '`Cat` writes its own `describe`. This is an override: the type\'s own version wins over the default.',
        '`intro<T: Animal>` works for any type that has the trait. One function, many types: this is [[polymorphism]]. Rust has no [[inheritance]]: sharing comes from default methods, and "many types" comes from generics and traits.',
      ],
      words: [
        ['default method', 'A trait method that has a body. Types get it without writing it, and may write their own to replace it.'],
        ['polymorphism', 'One piece of code that works with many types. In Rust a generic function with a trait bound does this.'],
        ['inheritance', 'A type taking its fields and methods from a parent type. Rust does not have it.'],
      ] },
    { id: 'w2', text: true,
      code: `call                       which describe runs        why

  intro(&dog)        the trait's default body   Dog has no describe of its own
  intro(&cat)        Cat's own describe         the type's version replaces the default
  Dog.name()                 Dog's name                 the trait asks every type to write it

fixed:      a type may use the default or override it, but it must write every method that has no body
not fixed:  nothing: both calls above are decided by the type
`,
      read: [
        'Read the "why" column. A method with a body in the trait is a choice: use it or replace it.',
        'A method without a body (`name`) has no default, so every type must write it.',
        'The last rows say what is fixed: which version runs is decided by the type and nothing else.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'Kiwi is an animal\n' },
      code: ANIMAL + r`
struct Bird {
    kind: String,
}

impl Animal for Bird {
    fn name(&self) -> String {
        self.kind.clone()
    }
}

fn main() {
    let b = Bird { kind: String::from("Kiwi") };
    println!("{}", b.describe());
}
`,
      ask: 'What does this program print?',
      options: ['Kiwi is an animal', 'Kiwi', 'It does not compile: `Bird` has no `describe`', 'is an animal'], answer: 0,
      say: '`Bird` writes only `name`. `describe` comes from the trait for free, and it calls `self.name()`, which gives "Kiwi". So the default body prints "Kiwi is an animal".',
      twin: {
        id: 'q1t', expect: { stdout: 'Hello, R2\n' },
        code: r`trait Greeter {
    fn who(&self) -> String;

    fn greet(&self) -> String {
        format!("Hello, {}", self.who())
    }
}

struct Robot {
    id: String,
}

impl Greeter for Robot {
    fn who(&self) -> String {
        self.id.clone()
    }
}

fn main() {
    let r = Robot { id: String::from("R2") };
    println!("{}", r.greet());
}
`,
        ask: 'What does this program print?',
        options: ['Hello, R2', 'Hello, ', 'R2', 'It does not compile: `Robot` has no `greet`'], answer: 0,
        say: '`greet` is a default method. `Robot` only writes `who`, and the default body calls it: "Hello, R2".' } },
    { id: 'q2', expect: { stdout: 'moo\n(silence)\n' },
      code: r`trait Speak {
    fn sound(&self) -> String {
        String::from("(silence)")
    }
}

struct Cow;
struct Fish;

impl Speak for Cow {
    fn sound(&self) -> String {
        String::from("moo")
    }
}

impl Speak for Fish {}

fn say<T: Speak>(animal: &T) {
    println!("{}", animal.sound());
}

fn main() {
    say(&Cow);
    say(&Fish);
}
`,
      ask: 'What does this program print?',
      options: ['moo, then (silence)', '(silence), then (silence)', 'moo, then moo', 'It does not compile: `impl Speak for Fish {}` is empty'], answer: 0,
      say: '`Cow` overrides `sound`, so its own version runs. `Fish` has an empty impl: it takes the default and prints "(silence)". An empty impl is fine when every method has a default.' },
  ],
  rules: [
    'Rust has no inheritance. A trait method with a body is a default method: every type gets it for free.',
    'A type may override the default by writing its own version in its `impl`.',
    'A method without a body must be written by every type, or the impl is incomplete.',
    'A generic function with a bound like `T: Animal` works with many types: this is polymorphism in Rust.',
    '`E0599` = no method with that name exists for the type (here: the type does not implement the trait).',
  ],
  codes: [
    '`E0599` = the type has no method with that name. A trait method only exists on types that have an `impl` of that trait.',
  ],
  bug: {
    id: 'b1', title: 'A default method the type never got', expect: 'E0599',
    brief: '`Cat` should get `describe` from the trait, but the compiler says it has no such method. Read the error first, then pick the fix.',
    code: ANIMAL + r`
struct Dog {
    name: String,
}

struct Cat {
    name: String,
}

impl Animal for Dog {
    fn name(&self) -> String {
        self.name.clone()
    }
}

impl Cat {
    fn name(&self) -> String {
        self.name.clone()
    }
}

fn main() {
    let c = Cat { name: String::from("Tom") };
    println!("{}", c.describe());
}
`,
    options: [
      { label: 'Copy the `describe` method into `impl Cat`', patch: [['impl Cat {\n    fn name(&self) -> String {\n        self.name.clone()\n    }', 'impl Cat {\n    fn name(&self) -> String {\n        self.name.clone()\n    }\n\n    fn describe(&self) -> String {\n        format!("{} is an animal", self.name())\n    }']],
        why: 'This would compile, but it is the copy-paste the trait was meant to remove. `Cat` would still not be an `Animal`, so a function with `T: Animal` could not take it.' },
      { label: 'Write `struct Cat: Animal` so that `Cat` inherits the trait', patch: [['struct Cat {', 'struct Cat: Animal {']],
        why: 'Rust has no syntax for a type to inherit. A type becomes an `Animal` only with `impl Animal for Cat`.' },
      { label: 'Change `impl Cat` to `impl Animal for Cat`', patch: [['impl Cat {', 'impl Animal for Cat {']], expect: { stdout: 'Tom is an animal\n' }, correct: true,
        why: '[[`describe` belongs to the trait]], so `Cat` needs `impl Animal for Cat`. It already has the `name` method that the trait asks for, and it gets `describe` for free.' },
      { label: 'Write `impl Animal for Cat {}` and keep `impl Cat` as well', patch: [['fn main() {', 'impl Animal for Cat {}\n\nfn main() {']],
        why: 'An empty impl is only allowed when every method has a default. `name` has no body in the trait, so the impl would be incomplete and the compiler would ask for it.' },
    ],
  },
  sum: {
    ask: 'In your own words: Rust has no inheritance. How do you share code between types, and how do you write one function for many types?',
    ref: 'To share code you put a default method with a body in a trait: every type that implements the trait gets it for free, and may override it with its own version. To write one function for many types you use a generic function with a trait bound, such as T: Animal, which works for every type that has the trait. Together these do what inheritance and polymorphism do in other languages.',
    points: ['a default method in a trait is shared by every implementing type, and a type may override it', 'a generic function with a trait bound works for many types', 'these two replace inheritance'],
  },
};
