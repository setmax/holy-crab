// p6 (20.2): fully qualified syntax. Two traits, one method name: name the trait in the call. E0034, E0790.
const r = String.raw;
module.exports = {
  id: 'p6', brown: '20.2', title: 'Same method name twice: name the trait',
  focus: 'Two traits can each have a method called `fly`, and a type can take both. The call must then say which one it means. A call that names the trait, such as `Pilot::fly(&h)`, picks the impl. The full form that also names the type is called [[fully-qualified syntax]]: `<Human as Pilot>::fly(&h)`.',
  hook: {
    id: 'h1', expect: { stdout: 'waving arms\n' },
    code: r`trait Pilot {
    fn fly(&self) -> String;
}

trait Wizard {
    fn fly(&self) -> String;
}

struct Human;

impl Pilot for Human {
    fn fly(&self) -> String {
        String::from("captain")
    }
}

impl Wizard for Human {
    fn fly(&self) -> String {
        String::from("up")
    }
}

impl Human {
    fn fly(&self) -> String {
        String::from("waving arms")
    }
}

fn main() {
    let h = Human;
    println!("{}", h.fly());
}
`,
    ask: 'Three different functions here are all called `fly`. Which one does `h.fly()` run, and why does the compiler pick it?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'captain\nup\n' },
      code: r`trait Pilot {
    fn fly(&self) -> String;
}

trait Wizard {
    fn fly(&self) -> String;
}

struct Human;

impl Pilot for Human {
    fn fly(&self) -> String {
        String::from("captain")
    }
}

impl Wizard for Human {
    fn fly(&self) -> String {
        String::from("up")
    }
}

fn main() {
    let h = Human;
    println!("{}", Pilot::fly(&h));
    println!("{}", Wizard::fly(&h));
}
`,
      read: [
        'Both traits give `Human` a method called `fly`. Each trait has its own impl for `Human`, so `Human` has two `fly` methods to choose from.',
        '`Pilot::fly(&h)` puts the trait name in front. The compiler then runs the `fly` from `impl Pilot for Human`, and `&h` is the `self` value.',
        'Writing the trait name in front is a trait-name call. Here `Wizard::fly(&h)` runs the second impl.',
      ],
      words: [
        ['fully-qualified syntax', 'The full form `<Type as Trait>::function`, such as `<Human as Pilot>::fly(&h)`. It names both the type and the trait. The short `Pilot::fly(&h)` is a trait-name call.'],
      ] },
    { id: 'w2', text: true,
      code: r`Pilot::fly(&h)   -> look in impl Pilot for Human   -> "captain"
Wizard::fly(&h)  -> look in impl Wizard for Human  -> "up"
h.fly()          -> two traits match, no choice made: E0034
`,
      read: [
        'Read each line left to right. The trait name picks the impl, so the answer is clear.',
        'The last line has no trait name. The compiler sees two matches and stops, because it will not guess.',
        'Putting the trait name in front of the call is the fix.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0034',
      code: r`trait Pilot {
    fn fly(&self) -> String;
}

trait Wizard {
    fn fly(&self) -> String;
}

struct Human;

impl Pilot for Human {
    fn fly(&self) -> String {
        String::from("captain")
    }
}

impl Wizard for Human {
    fn fly(&self) -> String {
        String::from("up")
    }
}

fn main() {
    let h = Human;
    println!("{}", Pilot::fly(&h));
    println!("{}", h.fly());
}
`,
      ask: 'Both traits give `Human` a method called `fly`. Does the `h.fly()` call in `main` compile?',
      options: ['It prints captain and then up', 'It does not compile: `h.fly()` could mean either trait, so the call is ambiguous', 'It prints up and then captain', 'It does not compile: `Human` needs a `fly` written in its own impl block, and this one has none'], answer: 1,
      say: 'Two traits give `Human` a method called `fly`, and the call does not say which one. That is E0034. Naming the trait in front fixes it.',
      twin: {
        id: 'q1t', expect: 'E0790',
        code: r`trait Animal {
    fn baby_name() -> String;
}

struct Dog;

impl Animal for Dog {
    fn baby_name() -> String {
        String::from("puppy")
    }
}

fn main() {
    println!("{}", Animal::baby_name());
}
`,
        ask: 'Does it compile?',
        options: ['It prints puppy', 'It does not compile: `Animal::baby_name()` gives no type, so the compiler cannot pick the impl (E0790)', 'It prints an empty line', 'It does not compile: `baby_name` needs a `self` argument'], answer: 1,
        say: '`baby_name` has no `self`, so the call must name the type: `<Dog as Animal>::baby_name()`. Without it the compiler has no impl to pick (E0790). The `self` argument is not the problem.' } },
    { id: 'q2', text: true,
      code: '',
      ask: 'When do you need to write `<Dog as Animal>::baby_name()` instead of `Dog::baby_name()`?',
      options: ['Every time you call a function from a trait', 'Only when the trait is in another crate, so the compiler can find the impl', 'When two functions with that name could match, and you want the one from the trait', 'Only inside an `unsafe` block, because it skips the checks'], answer: 2,
      say: 'Dog can have its own `baby_name` and the trait can have one too. The long form names the trait, so the compiler knows which one you mean.' },
  ],
  rules: [
    'When two traits give a type a method with the same name, `x.method()` does not compile (E0034). Name the trait: `Pilot::fly(&x)`.',
    'A method written in `impl Type` is picked first by `x.method()`.',
    '`<Type as Trait>::function()` picks the impl of one trait for one type.',
    'A function with no `self` has no value to pick the type from, so name the type: `<Dog as Animal>::baby_name()`.',
    '`E0790` = a call with no `self` and no type, such as `Animal::baby_name()`, does not compile.',
  ],
  codes: [
    '`E0034` = a method call matches two traits, and the call does not say which one.',
    '`E0790` = a function with no `self` was called with no type, so the compiler cannot pick the impl.',
  ],
  bug: {
    id: 'b1', title: 'Two traits, one method name', expect: 'E0034',
    brief: 'The program should print captain. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`trait Pilot {
    fn fly(&self) -> String;
}

trait Wizard {
    fn fly(&self) -> String;
}

struct Human;

impl Pilot for Human {
    fn fly(&self) -> String {
        String::from("captain")
    }
}

impl Wizard for Human {
    fn fly(&self) -> String {
        String::from("up")
    }
}

fn main() {
    let h = Human;
    println!("{}", h.fly());
}
`,
    options: [
      { label: 'Write `Human::fly(&h)` instead of `h.fly()`', patch: [['    println!("{}", h.fly());', '    println!("{}", Human::fly(&h));']],
        why: '`Human` has no `fly` written in its own impl block, so `Human::fly` still has to choose between the two traits.' },
      { label: 'Write `Pilot::fly(&h)` instead of `h.fly()`', patch: [['    println!("{}", h.fly());', '    println!("{}", Pilot::fly(&h));']], expect: { stdout: 'captain\n' }, correct: true,
        why: 'The [[trait name in front]] says which `fly` to run, so the compiler has one choice and prints captain.' },
      { label: 'Add `#[derive(Debug)]` above `struct Human;`', patch: [['struct Human;', '#[derive(Debug)]\nstruct Human;']],
        why: '`Debug` adds a printing trait, not a `fly` method, so `h.fly()` still has two choices.' },
      { label: 'Write `h.fly` without the brackets', patch: [['    println!("{}", h.fly());', '    println!("{}", h.fly);']],
        why: 'Without brackets the line is not a call. It still fails, for another reason, so this is not the fix.' },
    ],
  },
  sum: {
    ask: 'In your own words: A type `Human` has two traits, `Pilot` and `Wizard`, and both have a method named `fly`. How do you call the `Pilot` one by naming the trait, and why does plain `h.fly()` fail?',
    ref: 'Put the trait name in front and pass the value: `Pilot::fly(&h)`. The plain `h.fly()` fails because both traits give `Human` a `fly`, and the call does not say which one, so the compiler stops (E0034).',
    points: ['put the trait name in front of the call', 'pass the value as the first argument, `&h`', 'both traits match, so the plain call is ambiguous'],
  },
};
