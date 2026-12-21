// p3 (7.3, structs and enums): a struct has its own lid per field. Private fields, E0616; E0451 in a struct literal.
const r = String.raw;
module.exports = {
  id: 'p3', brown: '7.3', title: 'Private fields: the struct has a lid for each field',
  focus: 'A `pub struct` opens the name of the struct, not its fields. Each field is private unless it has its own `pub`.',
  hook: {
    id: 'h1', expect: { stdout: 'rye\npear\n' },
    code: r`mod front {
    pub struct Breakfast {
        pub toast: String,
        pub fruit: String,
    }
}

fn main() {
    let meal = front::Breakfast {
        toast: String::from("rye"),
        fruit: String::from("pear"),
    };
    println!("{}", meal.toast);
    println!("{}", meal.fruit);
}
`,
    ask: 'Both fields here have `pub`, so `main` can build the struct and print both. Suppose you delete the `pub` in front of `fruit` and keep everything else. Does `main` still build? Say why.',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'rye\npeach\n' },
      code: r`mod front {
    pub struct Breakfast {
        pub toast: String,
        seasonal_fruit: String,
    }

    impl Breakfast {
        pub fn new(toast: &str) -> Breakfast {
            Breakfast {
                toast: String::from(toast),
                seasonal_fruit: String::from("peach"),
            }
        }

        pub fn fruit(&self) -> &str {
            &self.seasonal_fruit
        }
    }
}

fn main() {
    let meal = front::Breakfast::new("rye");
    println!("{}", meal.toast);
    println!("{}", meal.fruit());
}
`,
      read: [
        'The field `toast` has `pub`, so `main` reads it as `meal.toast`.',
        'The field `seasonal_fruit` has no `pub`. It is a [[private field]]: `main` cannot read it, so the struct gives out the value through a `pub fn fruit(&self)` instead.',
        'The `pub fn new` is the door in. It sits inside the module, so it can set the private field, and `main` calls it as `front::Breakfast::new("rye")`.',
      ],
      words: [
        ['private field', 'A field without `pub`. Only code inside the module that holds the struct, or in a module below it, can read or set it.'],
        ['struct literal', 'Writing a struct by its name and its fields in braces, like `Breakfast { toast: ..., fruit: ... }`.'],
      ] },
    { id: 'w2', text: true,
      code: r`mod front
  pub struct Breakfast
    pub toast            main: meal.toast           -> works
    seasonal_fruit       main: meal.seasonal_fruit  -> not allowed (E0616)
  impl Breakfast
    pub fn fruit(&self)  main: meal.fruit()         -> works
`,
      read: [
        'Read it as a table of one struct. Each row is a field or a function, and the last column says what `main` may do with it.',
        'Only the rows with `pub` open to `main`. The row without `pub` is a private field, and naming it from `main` stops the build with E0616.',
        'The `fruit` function has `pub`, and it sits in the same module as the field, so it may read the field and hand it out.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0616',
      code: r`mod front {
    pub struct Breakfast {
        pub toast: String,
        seasonal_fruit: String,
    }

    impl Breakfast {
        pub fn new(toast: &str) -> Breakfast {
            Breakfast {
                toast: String::from(toast),
                seasonal_fruit: String::from("peach"),
            }
        }

        pub fn fruit(&self) -> &str {
            &self.seasonal_fruit
        }
    }
}

fn main() {
    let meal = front::Breakfast::new("rye");
    println!("{}", meal.toast);
    println!("{}", meal.seasonal_fruit);
}
`,
      ask: 'The last line of `main` reads `meal.seasonal_fruit`. Does it compile?',
      options: ['It prints rye, then stops at run time because the fruit is missing', 'It does not compile: `seasonal_fruit` is private, so `main` cannot read it', 'It prints rye and peach, because a struct field is always readable from `main`', 'It does not compile: `toast` is public, so the whole struct is private'], answer: 1,
      say: 'The field `seasonal_fruit` has no `pub`, and `main` is outside `front`. The build stops with E0616. The `pub` on `toast` does not change that.',
      twin: {
        id: 'q1t', expect: 'E0616',
        code: r`mod shop {
    pub struct Ticket {
        pub number: u32,
        cost: u32,
    }

    impl Ticket {
        pub fn new(number: u32, cost: u32) -> Ticket {
            Ticket { number: number, cost: cost }
        }
    }
}

fn main() {
    let t = shop::Ticket::new(7, 12);
    println!("{}", t.number);
    println!("{}", t.cost);
}
`,
        ask: '`main` reads two fields of a `Ticket`. Does it compile?',
        options: ['It prints 7 and then 12', 'It prints 7, then stops at run time because `cost` is private', 'It does not compile: `cost` is private, so `main` cannot read it', 'It does not compile: `new` has no `self`, so `main` cannot call it'], answer: 2,
        say: '`number` has `pub`, but `cost` does not. `main` reads `cost` on the last line, so the build stops with E0616. `new` is a `pub fn`, so calling it is fine.' } },
    { id: 'q2', text: true,
      code: r`mod garden {
    pub struct Plant {
        pub name: String,
        age: u32,
    }
}
// main is outside garden and has a Plant called p
`,
      ask: 'Which line can `main` write?',
      options: ['let p = garden::Plant { name: String::from("fern"), age: 2 };', 'println!("{}", p.age);', 'p.age = 3;', 'println!("{}", p.name);'], answer: 3,
      say: 'The field `name` has `pub`, so `main` can read it. The field `age` is private, so reading it and setting it from `main` both fail, and a struct literal from outside also fails when a field is private.' },
  ],
  rules: [
    'A `pub struct` opens the name of the struct. Each field keeps its own privacy.',
    'A field with `pub` can be read from outside the module. A field without it cannot.',
    'A struct literal from outside the module needs every field to be `pub`.',
    'A `pub fn` inside the module can read a private field and hand the value out.',
    '`E0616` = you read a private field from outside. `E0451` = you build a struct from outside with a private field.',
  ],
  codes: [
    '`E0616` = you read a private field from outside the module that holds the struct.',
    '`E0451` = you write a struct literal from outside the module, and one of its fields is private.',
  ],
  bug: {
    id: 'b1', title: 'A struct literal with a private field', expect: 'E0451',
    brief: 'The program should print rye. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`mod front {
    pub struct Breakfast {
        pub toast: String,
        seasonal_fruit: String,
    }
}

fn main() {
    let meal = front::Breakfast {
        toast: String::from("rye"),
        seasonal_fruit: String::from("peach"),
    };
    println!("{}", meal.toast);
}
`,
    options: [
      { label: 'Remove `pub` from `toast`', patch: [['        pub toast: String,', '        toast: String,']],
        why: 'The name in the error is `seasonal_fruit`, not `toast`. Closing `toast` does not open the field that is closed.' },
      { label: 'Write `front.Breakfast` with a dot', patch: [['front::Breakfast {', 'front.Breakfast {']],
        why: 'Modules are joined with `::`. A dot is for a field or a method, so this does not reach the struct.' },
      { label: 'Write `pub` in front of `seasonal_fruit`', patch: [['        seasonal_fruit: String,', '        pub seasonal_fruit: String,']], expect: { stdout: 'rye\n' }, correct: true,
        why: 'A [[struct literal]] from outside sets every field it names, so each one must be `pub`. With `pub` on `seasonal_fruit`, `main` may set it and the program prints rye.' },
      { label: 'Call `Breakfast::new` in `main`', patch: [['front::Breakfast {\n        toast: String::from("rye"),\n        seasonal_fruit: String::from("peach"),\n    };', 'front::Breakfast::new("rye");']],
        why: 'This program has no `new` function on `Breakfast`, so the name is not there to call. Calling a name does not change who may set a field.' },
    ],
  },
  sum: {
    ask: 'In your own words: in module `front`, the struct `Breakfast` has `pub toast` and a private `seasonal_fruit`. Why can `main`, outside `front`, read `meal.toast` but not `meal.seasonal_fruit`? Name one way to let `main` read the fruit.',
    ref: 'A `pub struct` opens only the name of the struct. Each field has its own privacy: `toast` has `pub`, so `main` can read it, and `seasonal_fruit` has none, so it is private. To let `main` read the fruit, add a `pub fn` inside the module that returns the field, or put `pub` on the field.',
    points: ['pub on the struct does not open its fields', 'each field is private unless it has its own pub', 'a pub fn inside the module can hand out a private field'],
  },
};
