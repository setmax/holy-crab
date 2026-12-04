// Three code exercises per lesson part (Easy -> Medium -> Hard) for parts 7-13 (Brown 10.2 traits + dispatch).
// `medium` keeps the exercise that already lives in lesson-m2.js (same starter, tests and patch) and only replaces its goal / hint
// with a longer text. `easy` and `hard` are new: { name, goal, hint, starter, patch }. build.js compiles every starter (must fail)
// and every patched solution (must pass) with `rustc --test`.
const r = String.raw;

module.exports = {
  // ------------------------------------------------------------------ p7 Defining a trait
  p7: {
    easy: {
      name: 'greeter',
      goal: `The trait \`Greeter\` and the two types \`English\` and \`Spanish\` are already written. Each \`impl\` block has a method \`greet\` whose body is \`todo!()\`.

Replace each \`todo!()\` so that \`greet\` returns a \`String\`:
- \`English\` returns \`"Hello!"\`
- \`Spanish\` returns \`"Hola!"\`

The tests call \`English.greet()\` and \`Spanish.greet()\` and compare the text exactly (capital letter and the \`!\` matter).`,
      hint: 'A body can be just `String::from("Hello!")`. You write nothing else: the trait, the structs and the impl lines are already there.',
      starter: r`trait Greeter {
    fn greet(&self) -> String;
}

struct English;
struct Spanish;

impl Greeter for English {
    fn greet(&self) -> String {
        todo!()
    }
}

impl Greeter for Spanish {
    fn greet(&self) -> String {
        todo!()
    }
}

fn main() {
    println!("{}", English.greet());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn english() {
        assert_eq!(English.greet(), "Hello!");
    }

    #[test]
    fn spanish() {
        assert_eq!(Spanish.greet(), "Hola!");
    }
}
`,
      patch: [
        [r`impl Greeter for English {
    fn greet(&self) -> String {
        todo!()
    }
}`, r`impl Greeter for English {
    fn greet(&self) -> String {
        String::from("Hello!")
    }
}`],
        [r`impl Greeter for Spanish {
    fn greet(&self) -> String {
        todo!()
    }
}`, r`impl Greeter for Spanish {
    fn greet(&self) -> String {
        String::from("Hola!")
    }
}`],
      ],
    },
    medium: {
      goal: `The trait \`Notifier\` and the structs \`Email\` and \`Sms\` are already written. Both \`impl\` blocks exist, but every method body is \`todo!()\`. Replace each \`todo!()\`.

- \`channel()\` returns the channel name as a \`String\`: \`"email"\` for \`Email\`, \`"sms"\` for \`Sms\`.
- \`send(msg)\` returns one \`String\` in exactly this shape: \`<channel> to <destination>: <msg>\`. The destination is a field of the struct: \`address\` for \`Email\`, \`number\` for \`Sms\`.

Examples: \`Email { address: "a@b.c" }.send("hi")\` returns \`email to a@b.c: hi\`. \`Sms { number: "555" }.send("yo")\` returns \`sms to 555: yo\`.

The tests compare the whole text, so the spaces and the colon must be exactly right.`,
      hint: 'Use `format!("email to {}: {}", self.address, msg)`. Do the same for `Sms` with `self.number`.',
    },
    hard: {
      name: 'animal_trait',
      goal: `This time you write the trait yourself. Two empty types, \`Dog\` and \`Bird\`, exist. Nothing else does yet, so the tests do not compile until you add three things:

1. A trait \`Animal\` with three required methods: \`fn name(&self) -> String;\`, \`fn legs(&self) -> u32;\` and \`fn describe(&self) -> String;\`
2. An \`impl Animal\` for \`Dog\` (name \`"dog"\`, \`4\` legs) and one for \`Bird\` (name \`"bird"\`, \`2\` legs). In each impl, \`describe\` returns \`"<name> has <legs> legs"\`, for example \`dog has 4 legs\`. Build it from \`self.name()\` and \`self.legs()\`.

Replace the \`// TODO\` comment block with your code. The tests call \`Dog.describe()\`, \`Bird.describe()\`, \`Dog.name()\` and \`Bird.legs()\`.`,
      hint: 'Trait: `trait Animal { fn name(&self) -> String; fn legs(&self) -> u32; fn describe(&self) -> String; }`. Then `impl Animal for Dog { ... }`. In `describe`, use `format!("{} has {} legs", self.name(), self.legs())`.',
      starter: r`struct Dog;
struct Bird;

// TODO: write the trait Animal and the two impls here.

fn main() {
    println!("ready");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dog() {
        assert_eq!(Dog.describe(), "dog has 4 legs");
        assert_eq!(Dog.name(), "dog");
    }

    #[test]
    fn bird() {
        assert_eq!(Bird.describe(), "bird has 2 legs");
        assert_eq!(Bird.legs(), 2);
    }
}
`,
      patch: [
        ['// TODO: write the trait Animal and the two impls here.', r`trait Animal {
    fn name(&self) -> String;
    fn legs(&self) -> u32;
    fn describe(&self) -> String;
}

impl Animal for Dog {
    fn name(&self) -> String {
        String::from("dog")
    }
    fn legs(&self) -> u32 {
        4
    }
    fn describe(&self) -> String {
        format!("{} has {} legs", self.name(), self.legs())
    }
}

impl Animal for Bird {
    fn name(&self) -> String {
        String::from("bird")
    }
    fn legs(&self) -> u32 {
        2
    }
    fn describe(&self) -> String {
        format!("{} has {} legs", self.name(), self.legs())
    }
}`],
      ],
    },
  },

  // ------------------------------------------------------------------ p8 Implementing on types, orphan rule
  p8: {
    easy: {
      name: 'celsius_display',
      goal: `The type \`Celsius\` wraps one \`f64\`. Fill in \`fmt\` so that printing it with \`{}\` shows the number with exactly one digit after the decimal point, then a space, then the letter C.

Examples: \`Celsius(36.6)\` prints \`36.6 C\` and \`Celsius(20.0)\` prints \`20.0 C\`.

Replace the \`todo!()\` with a \`write!(f, ...)\` call. \`write!\` returns the \`fmt::Result\` that \`fmt\` must return, so do not add a semicolon after it. The format \`{:.1}\` means one decimal digit.`,
      hint: '`write!(f, "{:.1} C", self.0)`. `self.0` is the first (and only) field of the tuple struct.',
      starter: r`use std::fmt;

struct Celsius(f64);

impl fmt::Display for Celsius {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        todo!()
    }
}

fn main() {
    println!("{}", Celsius(36.6));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn body_temperature() {
        assert_eq!(Celsius(36.6).to_string(), "36.6 C");
    }

    #[test]
    fn pads_the_decimal() {
        assert_eq!(Celsius(20.0).to_string(), "20.0 C");
    }
}
`,
      patch: [['        todo!()', '        write!(f, "{:.1} C", self.0)']],
    },
    medium: {
      goal: `The type \`Hex\` wraps a list of bytes (\`Vec<u8>\`). Fill in \`fmt\` so that printing a \`Hex\` with \`{}\` shows each byte as exactly two lowercase hex digits, with one space between the bytes and no space at the end.

Example: \`Hex(vec![0, 10, 255])\` prints \`00 0a ff\`. An empty list prints an empty string.

Replace the \`todo!()\`. Produce the output with \`write!(f, ...)\`: it returns the \`fmt::Result\` that \`fmt\` must return. The format \`{:02x}\` means: lowercase hex, at least two characters, padded with a leading zero. The tests check the normal case and the empty case.`,
      hint: 'Map each byte with `format!("{:02x}", b)`, collect into a `Vec<String>`, then `write!(f, "{}", parts.join(" "))`.',
    },
    hard: {
      name: 'shout_orphan',
      goal: `Two jobs. Both show what the orphan rule allows.

**Job 1.** The trait \`Shout\` is yours (it is defined in this file). So you may implement it for foreign types such as \`i32\` and \`String\`. Write two impls:
- \`i32\`: returns the number as text followed by \`!\`, so \`5.shout()\` is \`"5!"\`
- \`String\`: returns the text in uppercase followed by \`!\`, so \`String::from("hi").shout()\` is \`"HI!"\`

**Job 2.** \`Display\` and \`Vec<String>\` are both foreign, so you cannot implement \`Display for Vec<String>\`. That is why the newtype \`Names\` exists. Implement \`Display\` for \`Names\` so it prints the names joined by a comma and a space: \`Names(vec!["ann".to_string(), "bo".to_string()])\` prints \`ann, bo\`. An empty list prints an empty string.

Replace the two \`// TODO\` lines with your code.`,
      hint: 'For `String` use `format!("{}!", self.to_uppercase())`. For `Names`: `write!(f, "{}", self.0.join(", "))`.',
      starter: r`use std::fmt;

trait Shout {
    fn shout(&self) -> String;
}

struct Names(Vec<String>);

// TODO 1: impl Shout for i32 and for String.

// TODO 2: impl fmt::Display for Names.

fn main() {
    println!("{}", 5.shout());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shout_numbers_and_text() {
        assert_eq!(5.shout(), "5!");
        assert_eq!(String::from("hi").shout(), "HI!");
    }

    #[test]
    fn names_display() {
        let n = Names(vec![String::from("ann"), String::from("bo")]);
        assert_eq!(n.to_string(), "ann, bo");
        assert_eq!(Names(vec![]).to_string(), "");
    }
}
`,
      patch: [
        ['// TODO 1: impl Shout for i32 and for String.', r`impl Shout for i32 {
    fn shout(&self) -> String {
        format!("{}!", self)
    }
}

impl Shout for String {
    fn shout(&self) -> String {
        format!("{}!", self.to_uppercase())
    }
}`],
        ['// TODO 2: impl fmt::Display for Names.', r`impl fmt::Display for Names {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.0.join(", "))
    }
}`],
      ],
    },
  },

  // ------------------------------------------------------------------ p9 Default implementations
  p9: {
    easy: {
      name: 'default_greet',
      goal: `The trait \`Greet\` has one required method, \`name\`, and one default method, \`greet\`, that is already written: it returns \`"Hello, <name>!"\` using \`self.name()\`.

You only write \`name\` for the two types (replace each \`todo!()\`): \`Ann\` returns \`"Ann"\` and \`Bob\` returns \`"Bob"\`. Do not write \`greet\`: it comes from the trait for free.

The tests check \`Ann.greet()\` is \`Hello, Ann!\` and \`Bob.greet()\` is \`Hello, Bob!\`.`,
      hint: '`fn name(&self) -> String { String::from("Ann") }`. The default `greet` calls your `name` by itself.',
      starter: r`trait Greet {
    fn name(&self) -> String;

    fn greet(&self) -> String {
        format!("Hello, {}!", self.name())
    }
}

struct Ann;
struct Bob;

impl Greet for Ann {
    fn name(&self) -> String {
        todo!()
    }
}

impl Greet for Bob {
    fn name(&self) -> String {
        todo!()
    }
}

fn main() {
    println!("{}", Ann.greet());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ann() {
        assert_eq!(Ann.greet(), "Hello, Ann!");
    }

    #[test]
    fn bob() {
        assert_eq!(Bob.greet(), "Hello, Bob!");
    }
}
`,
      patch: [
        [r`impl Greet for Ann {
    fn name(&self) -> String {
        todo!()
    }
}`, r`impl Greet for Ann {
    fn name(&self) -> String {
        String::from("Ann")
    }
}`],
        [r`impl Greet for Bob {
    fn name(&self) -> String {
        todo!()
    }
}`, r`impl Greet for Bob {
    fn name(&self) -> String {
        String::from("Bob")
    }
}`],
      ],
    },
    medium: {
      goal: `The trait \`Logger\` has one required method, \`name\`, and two default methods, \`log\` and \`error\`, that are already written. The default \`log\` returns \`"[<name>] <msg>"\`. The default \`error\` calls \`self.log\` with \`"ERROR "\` in front of the message.

Two types implement it, both with \`todo!()\` bodies:
- \`Console\`: only write \`name\`, which returns \`"console"\`. It uses both defaults unchanged.
- \`File\`: write \`name\` (returns \`"file"\`) and also **override** \`log\` so it returns \`"file> <msg>"\` instead of the default shape.

Because the default \`error\` calls \`self.log\`, \`File.error("x")\` must end up as \`file> ERROR x\` without you touching \`error\`. The tests check \`Console\` (defaults) and \`File\` (override) separately.`,
      hint: 'In the `File` impl add a second method `log(&self, msg: &str) -> String` with `format!("file> {}", msg)`. Do not write `error` anywhere.',
    },
    hard: {
      name: 'shape_defaults',
      goal: `This time you write the default methods yourself, inside the trait.

The trait \`Shape\` has one required method, \`sides\`. Add two **default** methods to the trait (replace the two \`// TODO\` lines inside the trait):
1. \`fn is_polygon(&self) -> bool\`: true when \`self.sides()\` is 3 or more.
2. \`fn describe(&self) -> String\`: returns \`"<sides> sides, polygon: <is_polygon>"\`, for example \`3 sides, polygon: true\`.

Then override \`describe\` for \`Circle\` only (replace the third \`// TODO\` line inside \`impl Shape for Circle\`) so it returns \`"round"\`. \`Triangle\` keeps the default.

The tests check \`Triangle\` (defaults, 3 sides) and \`Circle\` (0 sides, not a polygon, \`describe\` is \`round\`).`,
      hint: 'In the trait: `fn is_polygon(&self) -> bool { self.sides() >= 3 }` and `fn describe(&self) -> String { format!("{} sides, polygon: {}", self.sides(), self.is_polygon()) }`. In the Circle impl add `fn describe(&self) -> String { String::from("round") }`.',
      starter: r`trait Shape {
    fn sides(&self) -> u32;
    // TODO 1: default method is_polygon
    // TODO 2: default method describe
}

struct Triangle;
struct Circle;

impl Shape for Triangle {
    fn sides(&self) -> u32 {
        3
    }
}

impl Shape for Circle {
    fn sides(&self) -> u32 {
        0
    }
    // TODO 3: override describe
}

fn main() {
    println!("{}", Triangle.describe());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn triangle_uses_defaults() {
        assert!(Triangle.is_polygon());
        assert_eq!(Triangle.describe(), "3 sides, polygon: true");
    }

    #[test]
    fn circle_overrides_describe() {
        assert!(!Circle.is_polygon());
        assert_eq!(Circle.describe(), "round");
        assert_eq!(Circle.sides(), 0);
    }
}
`,
      patch: [
        ['    // TODO 1: default method is_polygon', r`    fn is_polygon(&self) -> bool {
        self.sides() >= 3
    }`],
        ['    // TODO 2: default method describe', r`    fn describe(&self) -> String {
        format!("{} sides, polygon: {}", self.sides(), self.is_polygon())
    }`],
        ['    // TODO 3: override describe', r`    fn describe(&self) -> String {
        String::from("round")
    }`],
      ],
    },
  },

  // ------------------------------------------------------------------ p10 Traits as parameters
  p10: {
    easy: {
      name: 'greet_named',
      goal: `The trait \`Named\` (one method, \`name\`) is implemented for \`Cat\` and \`Dog\`. Write the body of the function \`greet\`. It takes any value that implements \`Named\` (that is what \`&impl Named\` means) and returns \`"Hi, <name>!"\`.

Examples: for a \`Cat { name: "Tom" }\` it returns \`Hi, Tom!\`; for a \`Dog { name: "Rex" }\` it returns \`Hi, Rex!\`. The same function must work for both types. Replace the \`todo!()\`.`,
      hint: 'Call `item.name()` and put it in `format!("Hi, {}!", ...)`.',
      starter: r`trait Named {
    fn name(&self) -> String;
}

struct Cat {
    name: String,
}

struct Dog {
    name: String,
}

impl Named for Cat {
    fn name(&self) -> String {
        self.name.clone()
    }
}

impl Named for Dog {
    fn name(&self) -> String {
        self.name.clone()
    }
}

fn greet(item: &impl Named) -> String {
    todo!()
}

fn main() {
    let c = Cat { name: String::from("Tom") };
    println!("{}", greet(&c));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn works_for_both_types() {
        assert_eq!(greet(&Cat { name: String::from("Tom") }), "Hi, Tom!");
        assert_eq!(greet(&Dog { name: String::from("Rex") }), "Hi, Rex!");
    }
}
`,
      patch: [['    todo!()', '    format!("Hi, {}!", item.name())']],
    },
    medium: {
      goal: `The trait \`Priced\` has one method, \`price_cents\`. \`Book\` and \`Gadget\` both implement it. Write the bodies of two functions (replace each \`todo!()\`):

- \`total(items)\`: takes a slice of items that all have the **same** type and returns the sum of all their prices. An empty slice gives \`0\`.
- \`priciest(items)\`: returns a reference to the item with the highest price, wrapped in \`Some\`. For an empty slice it returns \`None\`. If you return the whole item, not just the price, the tests can read its \`cents\` field.

Example: for books costing 1200 and 800, \`total\` is \`2000\`. For gadgets costing 30, 90 and 60, \`priciest\` returns the gadget that costs 90. The signatures are already correct, you only write the bodies.`,
      hint: 'Loop over the items with `for`. For `total`, add each price to a running total variable. For `priciest`, keep the best item seen so far in a variable and return it as an `Option<&T>`.',
    },
    hard: {
      name: 'mixed_bounds',
      goal: `Three functions, each with a different kind of bound. The trait \`Priced\` (\`price_cents\`) and the trait \`Labeled\` (\`label\`) are implemented for \`Book\` and \`Gadget\`. Replace each \`todo!()\`:

1. \`count_above(items, limit)\`: how many items in the slice cost **more than** \`limit\` cents. It takes any slice of one \`Priced\` type.
2. \`cheapest_label(items)\`: for a slice of items that are both \`Priced\` **and** \`Labeled\`, return \`Some("<label>: <cents>")\` for the cheapest item, or \`None\` for an empty slice. Example: \`Some("Rust book: 800")\`. The bound is already written: \`impl Priced + Labeled\`.
3. \`same_price(a, b)\`: takes two values that may have **different** types (for example a \`Book\` and a \`Gadget\`) and returns \`true\` if their prices are equal. The signature has no bounds yet: add \`A: Priced, B: Priced\` yourself (as a \`where\` clause or inline), otherwise the body does not compile.

The tests cover all three, including the empty slice and a \`Book\` against a \`Gadget\`.`,
      hint: '`count_above`: loop with `for`, and add 1 to a counter when the price is above `limit`. `cheapest_label`: keep the cheapest item seen so far in a variable, like `priciest`, then build the string from it. `same_price`: `fn same_price<A: Priced, B: Priced>(a: &A, b: &B) -> bool`.',
      starter: r`trait Priced {
    fn price_cents(&self) -> u32;
}

trait Labeled {
    fn label(&self) -> String;
}

struct Book {
    title: String,
    cents: u32,
}

struct Gadget {
    cents: u32,
}

impl Priced for Book {
    fn price_cents(&self) -> u32 {
        self.cents
    }
}

impl Labeled for Book {
    fn label(&self) -> String {
        self.title.clone()
    }
}

impl Priced for Gadget {
    fn price_cents(&self) -> u32 {
        self.cents
    }
}

// How many items cost more than limit cents.
fn count_above(items: &[impl Priced], limit: u32) -> usize {
    todo!()
}

// "<label>: <cents>" of the cheapest item, or None for an empty slice.
fn cheapest_label(items: &[impl Priced + Labeled]) -> Option<String> {
    todo!()
}

// True when both prices are equal. The two values may have different types.
fn same_price<A, B>(a: &A, b: &B) -> bool {
    todo!()
}

fn main() {
    let books = vec![Book { title: String::from("Rust book"), cents: 800 }];
    println!("{:?}", cheapest_label(&books));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn book(t: &str, c: u32) -> Book {
        Book { title: String::from(t), cents: c }
    }

    #[test]
    fn counts() {
        let g = [Gadget { cents: 10 }, Gadget { cents: 50 }, Gadget { cents: 90 }];
        assert_eq!(count_above(&g, 40), 2);
        assert_eq!(count_above(&g, 90), 0);
    }

    #[test]
    fn cheapest() {
        let v = [book("Go book", 1500), book("Rust book", 800)];
        assert_eq!(cheapest_label(&v), Some(String::from("Rust book: 800")));
        let none: [Book; 0] = [];
        assert_eq!(cheapest_label(&none), None);
    }

    #[test]
    fn two_types() {
        assert!(same_price(&book("x", 300), &Gadget { cents: 300 }));
        assert!(!same_price(&book("x", 300), &Gadget { cents: 301 }));
    }
}
`,
      patch: [
        ['fn count_above(items: &[impl Priced], limit: u32) -> usize {\n    todo!()\n}', 'fn count_above(items: &[impl Priced], limit: u32) -> usize {\n    let mut count = 0;\n    for i in items {\n        if i.price_cents() > limit {\n            count += 1;\n        }\n    }\n    count\n}'],
        ['fn cheapest_label(items: &[impl Priced + Labeled]) -> Option<String> {\n    todo!()\n}', 'fn cheapest_label(items: &[impl Priced + Labeled]) -> Option<String> {\n    let mut best: Option<String> = None;\n    let mut best_cents = 0;\n    for i in items {\n        if best.is_none() {\n            best = Some(format!("{}: {}", i.label(), i.price_cents()));\n            best_cents = i.price_cents();\n        } else if i.price_cents() < best_cents {\n            best = Some(format!("{}: {}", i.label(), i.price_cents()));\n            best_cents = i.price_cents();\n        }\n    }\n    best\n}'],
        ['fn same_price<A, B>(a: &A, b: &B) -> bool {\n    todo!()\n}', 'fn same_price<A: Priced, B: Priced>(a: &A, b: &B) -> bool {\n    a.price_cents() == b.price_cents()\n}'],
      ],
    },
  },

  // ------------------------------------------------------------------ p11 Multiple bounds and where clauses
  p11: {
    easy: {
      name: 'two_small_bounds',
      goal: `Two small generic functions. Their bounds are already written, you only replace each \`todo!()\` with the body.

1. \`show_twice(x)\`: returns the value written twice with one space between, for example \`show_twice(7)\` is \`"7 7"\` and \`show_twice("ab")\` is \`"ab ab"\`.2. \`bigger(a, b)\`: returns whichever of the two values is larger (if they are equal, return either). \`bigger(3, 9)\` is \`9\`, \`bigger(2.5, 1.5)\` is \`2.5\`.
The tests use integers, text and floats.`,
      hint: 'For the first, ask what the bound on `T` lets you do with `x`, then look up how `format!` puts values into one string. For the second, the bound on `T` tells you which comparison you may use.',
      starter: r`use std::fmt::Display;

fn show_twice<T: Display>(x: T) -> String {
    todo!()
}

fn bigger<T: PartialOrd>(a: T, b: T) -> T {
    todo!()
}

fn main() {
    println!("{}", show_twice(7));
    println!("{}", bigger(3, 9));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn twice() {
        assert_eq!(show_twice(7), "7 7");
        assert_eq!(show_twice("ab"), "ab ab");
    }

    #[test]
    fn larger() {
        assert_eq!(bigger(3, 9), 9);
        assert_eq!(bigger(2.5, 1.5), 2.5);
        assert_eq!(bigger("pear", "apple"), "pear");
    }
}
`,
      patch: [
        ['fn show_twice<T: Display>(x: T) -> String {\n    todo!()\n}', 'fn show_twice<T: Display>(x: T) -> String {\n    format!("{} {}", x, x)\n}'],
        ['fn bigger<T: PartialOrd>(a: T, b: T) -> T {\n    todo!()\n}', 'fn bigger<T: PartialOrd>(a: T, b: T) -> T {\n    if a > b {\n        a\n    } else {\n        b\n    }\n}'],
      ],
    },
    medium: {
      goal: `Write two generic functions. The signatures have **no bounds yet**: you add them yourself, then write the bodies (replace each \`todo!()\`).

1. \`describe_pair(a, b)\`: returns the text of \`a\`, then \` / \`, then the text of \`b\`. Show \`a\` as plain text and \`b\` in its debug form, so a text value shows its quotes. Example: \`describe_pair(&5, &"x")\` is \`5 / "x"\`. Put the bounds in a \`where\` clause.
2. \`max_of_three(a, b, c)\`: returns the largest of three values of the same type. It must work for integers, floats and chars.

The imports are already at the top. The tests call both functions with several types.`,
      hint: 'Ask what each body does with its values: print them, compare them, or use one after comparing it. The compiler error names the trait that is missing. For `max_of_three`, ask what the type must allow so that a value can still be used after you compare it.',
    },
    hard: {
      name: 'report_where',
      goal: `Write one function with a **where clause** and a real body. The signature has no bounds yet: add them yourself, all in one \`where\` clause.

\`report(items, tag)\` takes a slice of values and a \`tag\`, and returns:
- \`"<tag:?>: min=<smallest>, max=<largest>"\` when the slice has items. Example: \`report(&[3, 1, 2], "n")\` is \`"n": min=1, max=3\`. The tag is shown with its debug form, so the quotes around \`n\` come from that.
- \`"<tag:?>: empty"\` when the slice is empty.

The tests use integers, floats, a char tag and an empty slice. Your bounds must not include \`Copy\` or \`Clone\`: the body works with references to the items.`,
      hint: 'Ask what the body does with the items (compare them, print them) and with the tag (print it in debug form). Each action needs a trait. Think about what the function must return when the slice has no items, and what you need to remember while you walk through the others.',
      starter: r`use std::fmt::{Debug, Display};

fn report<T, U>(items: &[T], tag: U) -> String {
    todo!()
}

fn main() {
    println!("{}", report(&[3, 1, 2], "n"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn integers() {
        assert_eq!(report(&[3, 1, 2], "n"), "\"n\": min=1, max=3");
    }

    #[test]
    fn floats_and_char_tag() {
        assert_eq!(report(&[2.5, 0.5], 'x'), "'x': min=0.5, max=2.5");
    }

    #[test]
    fn empty() {
        let none: [i32; 0] = [];
        assert_eq!(report(&none, "e"), "\"e\": empty");
    }
}
`,
      patch: [
        ['fn report<T, U>(items: &[T], tag: U) -> String {\n    todo!()\n}', `fn report<T, U>(items: &[T], tag: U) -> String
where
    T: Display + PartialOrd,
    U: Debug,
{
    if items.is_empty() {
        return format!("{:?}: empty", tag);
    }
    let mut min = &items[0];
    let mut max = &items[0];
    for x in items {
        if x < min {
            min = x;
        }
        if x > max {
            max = x;
        }
    }
    format!("{:?}: min={}, max={}", tag, min, max)
}`],
      ],
    },
  },

  // ------------------------------------------------------------------ p12 Returning impl Trait
  p12: {
    easy: {
      name: 'hidden_tweet',
      goal: `Two functions return \`impl Summary\`. The caller sees only \`Summary\`. The real type is hidden inside the function. Each function builds the right type but with empty text, so the tests fail. Fix the bodies.

1. \`fresh_tweet(name)\` returns a \`Tweet\` whose \`username\` is \`name\` and whose \`content\` is \`"hello"\`. So \`fresh_tweet("ann").summarize()\` is \`ann: hello\`.
2. \`local_news(place)\` returns a \`NewsArticle\` whose \`headline\` is \`"Rust 2026"\` and whose \`location\` is \`place\`. So \`local_news("Oslo").summarize()\` is \`Rust 2026 (Oslo)\`.

Each function still returns one real type. Only the signature hides it.`,
      hint: 'Look at what `summarize` prints for each type. The text comes from the fields, so set the fields. The fields are `String`s but `name` and `place` are `&str`, so think about how you turned text into a `String` in earlier parts.',
      starter: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet {
    username: String,
    content: String,
}

struct NewsArticle {
    headline: String,
    location: String,
}

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("{}: {}", self.username, self.content)
    }
}

impl Summary for NewsArticle {
    fn summarize(&self) -> String {
        format!("{} ({})", self.headline, self.location)
    }
}

fn fresh_tweet(name: &str) -> impl Summary {
    Tweet { username: String::new(), content: String::new() }
}

fn local_news(place: &str) -> impl Summary {
    NewsArticle { headline: String::new(), location: String::new() }
}

fn main() {
    println!("{}", fresh_tweet("ann").summarize());
    println!("{}", local_news("Oslo").summarize());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tweet_text() {
        assert_eq!(fresh_tweet("ann").summarize(), "ann: hello");
        assert_eq!(fresh_tweet("bo").summarize(), "bo: hello");
    }

    #[test]
    fn news_text() {
        assert_eq!(local_news("Oslo").summarize(), "Rust 2026 (Oslo)");
    }
}
`,
      patch: [
        ['    Tweet { username: String::new(), content: String::new() }\n', '    Tweet { username: name.to_string(), content: String::from("hello") }\n'],
        ['    NewsArticle { headline: String::new(), location: String::new() }\n', '    NewsArticle { headline: String::from("Rust 2026"), location: place.to_string() }\n'],
      ],
    },
    medium: {
      goal: `Three functions. The starter bodies compile but give the wrong text, so replace them.

1. \`short_tweet(user, content)\` returns a \`Tweet\` (hidden behind \`impl Summary\`). The tweet keeps at most the first 5 characters of \`content\`. \`short_tweet("ann", "hello world").summarize()\` is \`ann: hello\`. Short text stays whole: \`short_tweet("bo", "hi").summarize()\` is \`bo: hi\`. The text is plain English letters, so one character is one byte.
2. \`breaking(place)\` returns a \`NewsArticle\` with the headline \`"BREAKING"\` and the location \`place\`. \`breaking("Oslo").summarize()\` is \`BREAKING (Oslo)\`.
3. \`framed(item)\` takes any value that has \`Summary\` (you know \`&impl Summary\` from a parameter) and returns its summary inside square brackets: \`[BREAKING (Rome)]\`.

\`framed\` works on the hidden values too, because it only needs the trait.`,
      hint: 'A slice like `&text[a..b]` takes part of a string. It panics if `b` is past the end, so think about what to do when the text is shorter than 5. For `framed`, the only thing you can do with the item is call its trait method.',
    },
    hard: {
      name: 'combo_summary',
      goal: `Build a new type that has \`Summary\`, and return it as \`impl Summary\`.

The struct \`Combo\` holds one \`String\` called \`text\`. Three things are missing:

1. Write \`impl Summary for Combo\`. Its \`summarize\` returns a copy of \`text\`.
2. \`combine(a, b)\` takes two values that have \`Summary\`. It returns a \`Combo\` whose text is the summary of \`a\`, then \` / \`, then the summary of \`b\`. So combining a tweet \`ann: hi\` and a news item \`Rust 2026 (Oslo)\` gives \`ann: hi / Rust 2026 (Oslo)\`.
3. \`loud(item)\` takes one value that has \`Summary\` and returns a \`Combo\` whose text is its summary in uppercase: \`ANN: HI\`.

Both functions return the same real type, \`Combo\`, hidden behind \`impl Summary\`. The tests even feed the result of \`combine\` back into \`combine\`. That works because the result has \`Summary\`.`,
      hint: 'The impl block looks like the ones for `Tweet` and `NewsArticle`. Inside `combine` and `loud` the only thing you can do with an `&impl Summary` is call its trait method. Build the `Combo` with a struct literal. Strings have a method that gives an uppercase copy.',
      starter: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet {
    username: String,
    content: String,
}

struct NewsArticle {
    headline: String,
    location: String,
}

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("{}: {}", self.username, self.content)
    }
}

impl Summary for NewsArticle {
    fn summarize(&self) -> String {
        format!("{} ({})", self.headline, self.location)
    }
}

struct Combo {
    text: String,
}

// TODO 1: implement Summary for Combo.

fn combine(a: &impl Summary, b: &impl Summary) -> impl Summary {
    // TODO 2: build a Combo: summary of a, then " / ", then summary of b.
}

fn loud(item: &impl Summary) -> impl Summary {
    // TODO 3: build a Combo with the summary of item in uppercase.
}

fn main() {
    let t = Tweet { username: String::from("ann"), content: String::from("hi") };
    println!("{}", loud(&t).summarize());
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tweet() -> Tweet {
        Tweet { username: String::from("ann"), content: String::from("hi") }
    }

    fn news() -> NewsArticle {
        NewsArticle { headline: String::from("Rust 2026"), location: String::from("Oslo") }
    }

    #[test]
    fn combines_two() {
        assert_eq!(combine(&tweet(), &news()).summarize(), "ann: hi / Rust 2026 (Oslo)");
    }

    #[test]
    fn shouts() {
        assert_eq!(loud(&tweet()).summarize(), "ANN: HI");
        assert_eq!(loud(&news()).summarize(), "RUST 2026 (OSLO)");
    }

    #[test]
    fn result_can_be_combined_again() {
        let first = combine(&tweet(), &news());
        assert_eq!(combine(&first, &tweet()).summarize(), "ann: hi / Rust 2026 (Oslo) / ann: hi");
    }
}
`,
      patch: [
        ['// TODO 1: implement Summary for Combo.', r`impl Summary for Combo {
    fn summarize(&self) -> String {
        self.text.clone()
    }
}`],
        ['    // TODO 2: build a Combo: summary of a, then " / ", then summary of b.\n', '    Combo { text: format!("{} / {}", a.summarize(), b.summarize()) }\n'],
        ['    // TODO 3: build a Combo with the summary of item in uppercase.\n', '    Combo { text: item.summarize().to_uppercase() }\n'],
      ],
    },
  },

  // ------------------------------------------------------------------ p13 Conditional methods and blanket impls
  p13: {
    easy: {
      name: 'wrapper_show',
      goal: `The struct \`Wrapper<T>\` holds one value. Its method \`show\` only exists when \`T\` can be printed: the \`impl\` block already says \`impl<T: Display>\`, so inside \`show\` you may use \`{}\` on the value.

Replace the \`todo!()\` so \`show\` returns the value inside square brackets: \`Wrapper(5).show()\` is \`"[5]"\` and \`Wrapper("hi").show()\` is \`"[hi]"\`. The value is the first (and only) field: \`self.0\`.`,
      hint: '`format!` builds a `String`, like `println!` but it returns the text. The value in the wrapper is `self.0`.',
      starter: r`use std::fmt::Display;

struct Wrapper<T>(T);

impl<T: Display> Wrapper<T> {
    fn show(&self) -> String {
        todo!()
    }
}

fn main() {
    println!("{}", Wrapper(5).show());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shows_numbers_and_text() {
        assert_eq!(Wrapper(5).show(), "[5]");
        assert_eq!(Wrapper("hi").show(), "[hi]");
    }
}
`,
      patch: [['        todo!()', '        format!("[{}]", self.0)']],
    },
    medium: {
      goal: `Two things to write. Both have a \`// TODO\` comment in the starter.

1. **A blanket impl.** (A blanket impl is one impl block that covers every type that has a bound.) Implement the trait \`Label\` for **every** type that has \`Debug\`, with one \`impl\` block. You write it once, and \`5\`, \`"x"\` and \`vec![1, 2]\` all get \`label\`. \`label\` returns the value wrapped in angle brackets, using the \`{:?}\` format: \`5.label()\` is \`"<5>"\`, \`"x".label()\` is \`"<\\"x\\">"\` and \`vec![1, 2].label()\` is \`"<[1, 2]>"\`.
2. **A conditional method.** Give \`Pair<T>\` a method \`larger(&self) -> T\` that returns the bigger of \`a\` and \`b\`. It must exist **only** when \`T: PartialOrd + Copy\`, so put it in its own \`impl\` block for \`Pair<T>\` with that bound (a second block, next to the one that has \`new\`).

The tests use integers, floats, text and a vector.`,
      hint: 'Compare with the Named and Describe example in the lesson: the bound goes after `T:`, and `Label` is the trait you give. For `larger`, the block looks like the one that has `new`, plus a bound. Why does `Copy` matter when you return `self.a` or `self.b`?',
    },
    hard: {
      name: 'shout_blanket',
      goal: `Write one blanket impl and one conditional method. Both are missing; the tests do not compile until you add them.

1. **Blanket impl.** The trait \`Shout\` is declared. Implement it for **every type that has \`Display\`** with a single blanket impl block. \`shout\` returns the value as text in uppercase followed by \`!\`. Examples: \`5.shout()\` is \`"5!"\` and \`"abc".shout()\` is \`"ABC!"\`.
2. **Conditional method.** \`Pair<T>\` has a constructor \`new\`. Add a method \`max_label(&self) -> String\` that exists only when \`T: PartialOrd + Display\`. It returns \`"max=<the larger value>"\`. Examples: \`Pair::new(3, 8).max_label()\` is \`"max=8"\` and \`Pair::new("b", "a").max_label()\` is \`"max=b"\`. Do not require \`Copy\`: compare references and print the larger one.

Replace the two \`// TODO\` lines with your impl blocks.`,
      hint: 'Blanket: the same shape as the Named and Describe example in the lesson, with `Display` as the bound. Think about which method from this lesson turns a `Display` value into text. Method: a second impl block for `Pair<T>` with two bounds joined by `+`. Without `Copy` you cannot move a value out of `self`, so decide what to return while only holding references.',
      starter: r`use std::fmt::Display;

trait Shout {
    fn shout(&self) -> String;
}

struct Pair<T> {
    a: T,
    b: T,
}

impl<T> Pair<T> {
    fn new(a: T, b: T) -> Self {
        Pair { a, b }
    }
}

// TODO 1: blanket impl of Shout for every T: Display.

// TODO 2: max_label, only when T: PartialOrd + Display.

fn main() {
    println!("{}", 5.shout());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shout_anything_printable() {
        assert_eq!(5.shout(), "5!");
        assert_eq!("abc".shout(), "ABC!");
    }

    #[test]
    fn max_label_for_ordered_printable() {
        assert_eq!(Pair::new(3, 8).max_label(), "max=8");
        assert_eq!(Pair::new("b", "a").max_label(), "max=b");
    }
}
`,
      patch: [
        ['// TODO 1: blanket impl of Shout for every T: Display.', r`impl<T: Display> Shout for T {
    fn shout(&self) -> String {
        format!("{}!", self.to_string().to_uppercase())
    }
}`],
        ['// TODO 2: max_label, only when T: PartialOrd + Display.', r`impl<T: PartialOrd + Display> Pair<T> {
    fn max_label(&self) -> String {
        let m = if self.a > self.b { &self.a } else { &self.b };
        format!("max={}", m)
    }
}`],
      ],
    },
  },
};
