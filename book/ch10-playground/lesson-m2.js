// Lesson parts for Module 2 (Brown 10.2: traits). Same format as lesson-m1.js. Every snippet is compiled by build.js.
const r = String.raw;

module.exports = [
  // ------------------------------------------------------------------ 2.1 defining a trait
  {
    id: 'p7', brown: '10.2', title: 'Defining a trait',
    focus: 'A trait is a contract: a list of method signatures a type can promise to provide. Implementing it means writing every required method.',
    pre: [
      { id: 'a1', expect: 'E0046', code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet {
    user: String,
}

impl Summary for Tweet {}

fn main() {
    let t = Tweet { user: String::from("ann") };
    println!("{}", t.user);
}
` },
      { id: 'a2', expect: 'E0599', code: r`mod greet {
    pub trait Hello {
        fn hi(&self) -> String;
    }

    impl Hello for i32 {
        fn hi(&self) -> String {
            format!("hi {}", self)
        }
    }
}

fn main() {
    println!("{}", 5i32.hi());
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: 'horse_ebooks: of course\nPenguins win, (Pittsburgh)\n' },
        code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct NewsArticle {
    headline: String,
    location: String,
}

struct Tweet {
    username: String,
    content: String,
}

impl Summary for NewsArticle {
    fn summarize(&self) -> String {
        format!("{}, ({})", self.headline, self.location)
    }
}

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("{}: {}", self.username, self.content)
    }
}

fn main() {
    let t = Tweet { username: String::from("horse_ebooks"), content: String::from("of course") };
    let a = NewsArticle { headline: String::from("Penguins win"), location: String::from("Pittsburgh") };
    println!("{}", t.summarize());
    println!("{}", a.summarize());
}
`,
        ask: 'What is the trait for, in one sentence?',
        options: ['A contract: types promise this behaviour, and callers can rely on it without knowing the type.', 'A base class: types inherit fields and code from it.', 'A macro that writes the methods for you.'], answer: 0,
        say: 'A trait lists signatures only. Each type fills in its own body. There is [[no inheritance of data]]: <code>Tweet</code> and <code>NewsArticle</code> share nothing but the promise.' },
      { id: 'c2', expect: { stdout: '0 0\n' },
        code: r`trait Zero {
    fn zero() -> Self;
}

impl Zero for i32 {
    fn zero() -> Self {
        0
    }
}

impl Zero for f64 {
    fn zero() -> Self {
        0.0
    }
}

fn main() {
    let a = i32::zero();
    let b = <f64 as Zero>::zero();
    println!("{} {}", a, b);
}
`,
        ask: 'This trait has no `self`. How does Rust know which `zero()` to run?',
        options: ['You name the type: i32::zero() or <f64 as Zero>::zero(). The type picks the impl.', 'It cannot: traits may only contain methods with self.', 'It runs the first impl it finds.'], answer: 0,
        say: 'Traits can hold associated functions without <code>self</code> (constructors like <code>Default::default()</code>). The fully qualified form <code>&lt;Type as Trait&gt;::name</code> is how you disambiguate.' },
      { id: 'c3', expect: 'E0407',
        code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet;

impl Summary for Tweet {
    fn summary(&self) -> String {
        String::from("x")
    }
}

fn main() {}
`,
        say: 'An <code>impl Trait for Type</code> block may contain [[only the trait\'s own items]]. A misspelled name is E0407 ("not a member of trait"), and a forgotten required method is E0046. The signature must match exactly, too.' },
    ],
    rules: [
      'A trait is a list of method signatures: [[a contract, with no data]].',
      '<code>impl Trait for Type</code> must provide [[every required method, with the exact signature]].',
      'To call a trait method, the trait must be in scope (<code>use</code> it).',
      'Traits can have associated functions without <code>self</code>; call them with <code>Type::f()</code> or <code>&lt;Type as Trait&gt;::f()</code>.',
    ],
    interview: 'Traits vs interfaces vs inheritance? A trait is a contract with no data; implementations are separate from the type, and dispatch can be static or dynamic.',
    bug: {
      id: 'b7', title: 'Bug · The promise that was not kept',
      brief: 'The trait is fixed and you cannot change it. Which fix is correct?',
      code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet {
    username: String,
    content: String,
}

impl Summary for Tweet {}

fn main() {
    let t = Tweet { username: String::from("a"), content: String::from("b") };
    println!("{}", t.summarize());
}
`,
      expect: 'E0046',
      options: [
        { label: 'Write <code>summarize(&amp;self) -&gt; String</code> inside the impl block', patch: [['impl Summary for Tweet {}', 'impl Summary for Tweet {\n    fn summarize(&self) -> String {\n        format!("{}: {}", self.username, self.content)\n    }\n}']], correct: true, expect: 'ok', why: 'The impl must [[supply every method that has no default body]], with the same signature.' },
        { label: 'Put the method in a plain <code>impl Tweet</code> block instead', patch: [['impl Summary for Tweet {}', 'impl Tweet {\n    fn summarize(&self) -> String {\n        format!("{}: {}", self.username, self.content)\n    }\n}\n\nimpl Summary for Tweet {}']], expect: 'E0046', why: 'A method in a plain impl block is not part of the trait. The trait impl is still empty.' },
        { label: 'Derive it: <code>#[derive(Summary)]</code> on the struct', patch: [['struct Tweet {', '#[derive(Summary)]\nstruct Tweet {']], expect: 'err', why: 'You cannot derive a trait that has no derive macro. Only std traits like Debug and Clone have one.' },
        { label: 'Declare it without a body: <code>fn summarize(&amp;self);</code> in the impl', patch: [['impl Summary for Tweet {}', 'impl Summary for Tweet {\n    fn summarize(&self);\n}']], expect: 'err', why: 'In an impl block every function needs a body. A signature alone is only legal inside the trait.' },
      ],
    },
    ex: {
      name: 'notifier', goal: 'Implement `Notifier` for `Email` and `Sms`. The channel names are "email" and "sms". `send` returns "<channel> to <destination>: <msg>".',
      hint: 'Email destination is `self.address`, Sms is `self.number`. Use `format!`.',
      starter: r`trait Notifier {
    fn channel(&self) -> String;
    fn send(&self, msg: &str) -> String;
}

struct Email {
    address: String,
}

struct Sms {
    number: String,
}

impl Notifier for Email {
    fn channel(&self) -> String {
        todo!()
    }

    fn send(&self, msg: &str) -> String {
        todo!()
    }
}

impl Notifier for Sms {
    fn channel(&self) -> String {
        todo!()
    }

    fn send(&self, msg: &str) -> String {
        todo!()
    }
}

fn main() {
    let e = Email { address: String::from("a@b.c") };
    println!("{}", e.send("hi"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn email() {
        let e = Email { address: String::from("a@b.c") };
        assert_eq!(e.channel(), "email");
        assert_eq!(e.send("hi"), "email to a@b.c: hi");
    }

    #[test]
    fn sms() {
        let s = Sms { number: String::from("555") };
        assert_eq!(s.channel(), "sms");
        assert_eq!(s.send("yo"), "sms to 555: yo");
    }
}
`,
      patch: [
        [r`impl Notifier for Email {
    fn channel(&self) -> String {
        todo!()
    }

    fn send(&self, msg: &str) -> String {
        todo!()
    }
}`, r`impl Notifier for Email {
    fn channel(&self) -> String {
        String::from("email")
    }

    fn send(&self, msg: &str) -> String {
        format!("email to {}: {}", self.address, msg)
    }
}`],
        [r`impl Notifier for Sms {
    fn channel(&self) -> String {
        todo!()
    }

    fn send(&self, msg: &str) -> String {
        todo!()
    }
}`, r`impl Notifier for Sms {
    fn channel(&self) -> String {
        String::from("sms")
    }

    fn send(&self, msg: &str) -> String {
        format!("sms to {}: {}", self.number, msg)
    }
}`],
      ],
    },
    sum: {
      ask: 'What is a trait, what must a type do to implement it, and what happens if it forgets a method or misspells one?',
      ref: '[[A trait is a contract]]: a set of method signatures (and optionally defaults) that a type can promise to provide. A type implements it with impl Trait for Type and must write [[every required method with the exact signature]]. A forgotten method is error E0046; a method name that is not in the trait is E0407. The trait must also be in scope to call its methods.',
      points: ['a trait is a contract of method signatures', 'impl must provide every required method with the same signature', 'missing or wrong methods are compile errors; the trait must be in scope'],
    },
  },

  // ------------------------------------------------------------------ 2.2 implementing on types, orphan rule
  {
    id: 'p8', brown: '10.2', title: 'Implementing on types and the orphan rule',
    focus: 'You may implement a trait for a type only if the trait or the type belongs to your crate. The newtype pattern is the standard way around it.',
    pre: [
      { id: 'a1', expect: 'E0117', code: r`use std::fmt;

impl fmt::Display for Vec<i32> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "vec")
    }
}

fn main() {
    println!("{}", vec![1]);
}
` },
      { id: 'a2', expect: { stdout: '3 items\n' }, code: r`trait Summary {
    fn summarize(&self) -> String;
}

impl Summary for Vec<i32> {
    fn summarize(&self) -> String {
        format!("{} items", self.len())
    }
}

fn main() {
    println!("{}", vec![1, 2, 3].summarize());
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: 'HEY 7!\n' },
        code: r`trait Shout {
    fn shout(&self) -> String;
}

impl Shout for String {
    fn shout(&self) -> String {
        self.to_uppercase()
    }
}

impl Shout for i32 {
    fn shout(&self) -> String {
        format!("{}!", self)
    }
}

fn main() {
    println!("{} {}", String::from("hey").shout(), 7.shout());
}
`,
        ask: 'String and i32 are not yours. Why is this impl allowed?',
        options: ['The trait Shout is local to this crate, so one side of the impl is yours.', 'Rust allows any impl that compiles.', 'Because String and i32 are built-in types.'], answer: 0,
        say: 'The <b>orphan rule</b>: an impl is allowed [[only if the trait <i>or</i> the type is defined in your own crate]]. Local trait on a foreign type: allowed. Foreign trait on a local type: allowed. Both foreign: not allowed.' },
      { id: 'c2', expect: 'E0117',
        code: r`use std::fmt;

impl fmt::Display for Vec<String> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "[{}]", self.join(", "))
    }
}

fn main() {
    println!("{}", vec![String::from("a")]);
}
`,
        say: 'Both <code>Display</code> and <code>Vec</code> belong to std. If crates could do this, two of them could write [[conflicting impls]] and the compiler could not choose. The rule guarantees every impl is unique (this is called <b>coherence</b>).' },
      { id: 'c3', expect: { stdout: 'w = [hello, world]\n' },
        code: r`use std::fmt;

struct Wrapper(Vec<String>);

impl fmt::Display for Wrapper {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "[{}]", self.0.join(", "))
    }
}

fn main() {
    let w = Wrapper(vec![String::from("hello"), String::from("world")]);
    println!("w = {w}");
}
`,
        ask: 'What is this pattern called, and what does it cost?',
        options: ['The newtype pattern. Cost: you reach the inner value through self.0, or forward the methods you need.', 'Inheritance: Wrapper becomes a Vec.', 'A macro expansion done at compile time.'], answer: 0,
        say: 'A tuple struct with one field is a new, local type, so you may implement foreign traits on it. It costs nothing at run time (same layout). The price is ergonomics: <code>Wrapper</code> does not automatically get <code>Vec</code>\'s methods.' },
    ],
    rules: [
      'Allowed: your trait on any type, or any trait on your type. Forbidden: [[foreign trait on a foreign type]].',
      'The reason is coherence: two crates must never write conflicting impls.',
      'The fix is the [[b:newtype pattern]]: <code>struct Wrapper(Vec&lt;T&gt;)</code>, then impl the trait on the wrapper.',
      'Newtypes are free at run time. You may forward methods, or implement <code>Deref</code> if it fits.',
    ],
    interview: 'Why can\'t you implement <code>Display</code> for <code>Vec&lt;T&gt;</code>? The orphan rule, to keep impls coherent. Workaround: newtype.',
    bug: {
      id: 'b8', title: 'Bug · Display for a Vec',
      brief: 'You want <code>println!("{v}")</code> to print <code>[hello, world]</code>. Which fix is correct?',
      code: r`use std::fmt;

impl fmt::Display for Vec<String> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "[{}]", self.join(", "))
    }
}

fn main() {
    let v = vec![String::from("hello"), String::from("world")];
    println!("w = {v}");
}
`,
      expect: 'E0117',
      options: [
        { label: 'Wrap it in a local type: <code>struct Wrapper(Vec&lt;String&gt;)</code> and implement <code>Display</code> on that', patch: [['impl fmt::Display for Vec<String> {', 'struct Wrapper(Vec<String>);\n\nimpl fmt::Display for Wrapper {'], ['self.join(", ")', 'self.0.join(", ")'], ['let v = vec![String::from("hello"), String::from("world")];', 'let v = Wrapper(vec![String::from("hello"), String::from("world")]);']], correct: true, expect: 'ok', why: '[[The newtype is local]], so the orphan rule is satisfied. It has the same layout as the Vec.' },
        { label: 'Make it generic: <code>impl&lt;T&gt; fmt::Display for Vec&lt;T&gt;</code>', patch: [['impl fmt::Display for Vec<String> {', 'impl<T> fmt::Display for Vec<T> {']], expect: 'err', why: 'Still a foreign trait on a foreign type, now with an uncovered parameter T. The orphan rule is stricter, not looser.' },
        { label: 'Derive it: <code>#[derive(Display)]</code> above the impl', patch: [['impl fmt::Display for Vec<String> {', '#[derive(Display)]\nimpl fmt::Display for Vec<String> {']], expect: 'err', why: 'Display has no derive. Derive works only for some std traits, such as Debug and Clone, and only on a struct or enum.' },
        { label: 'Implement it for a reference: <code>impl fmt::Display for &amp;Vec&lt;String&gt;</code>', patch: [['impl fmt::Display for Vec<String> {', 'impl fmt::Display for &Vec<String> {']], expect: 'err', why: 'A reference to a foreign type is still foreign. You need a type that is yours.' },
      ],
    },
    ex: {
      name: 'hex_newtype', goal: 'Implement `Display` for the newtype `Hex`: bytes as two lowercase hex digits each, separated by a space. `Hex(vec![0, 10, 255])` prints `00 0a ff`.',
      hint: 'Make an empty `Vec<String>` first. Loop over the byte positions with a `for` loop, and push `format!("{:02x}", ...)` of each byte. Then `join(" ")`.',
      starter: r`use std::fmt;

struct Hex(Vec<u8>);

impl fmt::Display for Hex {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        todo!()
    }
}

fn main() {
    println!("{}", Hex(vec![0, 10, 255]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bytes() {
        assert_eq!(Hex(vec![0, 10, 255]).to_string(), "00 0a ff");
    }

    #[test]
    fn empty() {
        assert_eq!(Hex(vec![]).to_string(), "");
    }
}
`,
      patch: [[r`    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        todo!()
    }`, r`    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let mut parts: Vec<String> = Vec::new();
        for i in 0..self.0.len() {
            parts.push(format!("{:02x}", self.0[i]));
        }
        write!(f, "{}", parts.join(" "))
    }`]],
    },
    sum: {
      ask: 'State the orphan rule, say why it exists, and show how the newtype pattern gets around it.',
      ref: 'You may implement a trait for a type [[only if the trait or the type is defined in your own crate]]. It exists for coherence: if two crates could implement the same foreign trait for the same foreign type, the compiler could not choose between them. The [[b:newtype pattern]] wraps the foreign type in a local tuple struct (struct Wrapper(Vec<String>)); the wrapper is local, so you may implement the foreign trait on it, at no run-time cost.',
      points: ['trait or type must be local to your crate', 'reason: coherence, impls must be unique across crates', 'newtype: wrap the foreign type in a local struct and impl on that'],
    },
  },

  // ------------------------------------------------------------------ 2.3 default implementations
  {
    id: 'p9', brown: '10.2', title: 'Default implementations',
    focus: 'A trait method may have a body. Types can keep it or override it. A default body may call other methods of the same trait, and can use only what the trait promises.',
    pre: [
      { id: 'a1', expect: { stdout: '(Read more...)\n' }, code: r`trait Summary {
    fn summarize(&self) -> String {
        String::from("(Read more...)")
    }
}

struct NewsArticle;

impl Summary for NewsArticle {}

fn main() {
    println!("{}", NewsArticle.summarize());
}
` },
      { id: 'a2', expect: 'E0046', code: r`trait Summary {
    fn author(&self) -> String;

    fn summarize(&self) -> String {
        format!("(Read more from {}...)", self.author())
    }
}

struct Tweet {
    username: String,
}

impl Summary for Tweet {}

fn main() {
    let t = Tweet { username: String::from("horse") };
    println!("{}", t.summarize());
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: '(Read more from @horse...)\n' },
        code: r`trait Summary {
    fn author(&self) -> String;

    fn summarize(&self) -> String {
        format!("(Read more from {}...)", self.author())
    }
}

struct Tweet {
    username: String,
}

impl Summary for Tweet {
    fn author(&self) -> String {
        format!("@{}", self.username)
    }
}

fn main() {
    let t = Tweet { username: String::from("horse") };
    println!("{}", t.summarize());
}
`,
        ask: 'Which method did `Tweet` have to write?',
        options: ['Only author. summarize comes from the default and calls author.', 'Both author and summarize.', 'Neither: defaults cover everything.'], answer: 0,
        say: 'Design tip: [[make the trait small]]. One required method (<code>author</code>), many defaults built on it. Implementors write the minimum; callers get the full API.' },
      { id: 'c2', expect: { stdout: 'Hello! | Greetings, friend!\n' },
        code: r`trait Greeter {
    fn greet(&self) -> String {
        String::from("Hello!")
    }
}

struct Plain;
struct Fancy;

impl Greeter for Plain {}

impl Greeter for Fancy {
    fn greet(&self) -> String {
        String::from("Greetings, friend!")
    }
}

fn main() {
    println!("{} | {}", Plain.greet(), Fancy.greet());
}
`,
        ask: 'What does it print?',
        options: ['Hello! | Greetings, friend!', 'Hello! | Hello!', 'Greetings, friend! | Greetings, friend!'], answer: 0,
        say: 'An impl may <b>override</b> a default by writing the method. The override replaces the default completely. Note: inside an override you cannot call "the default version" of the same method.' },
      { id: 'c3', expect: 'E0277',
        code: r`trait Shape {
    fn name(&self) -> String {
        format!("{:?}", self)
    }
}

struct Square;

impl Shape for Square {}

fn main() {
    println!("{}", Square.name());
}
`,
        say: 'A default body can use [[only what the trait promises]]: its own methods and its supertraits. <code>Self</code> is not known to be <code>Debug</code>. Fix: make it a promise with a supertrait, <code>trait Shape: std::fmt::Debug</code>, so every implementor must be Debug.' },
      { id: 'c4', expect: { stdout: '212 32\n' },
        code: r`struct Celsius(f64);
struct Fahrenheit(f64);

impl From<Celsius> for Fahrenheit {
    fn from(c: Celsius) -> Fahrenheit {
        Fahrenheit(c.0 * 9.0 / 5.0 + 32.0)
    }
}

fn main() {
    let a = Fahrenheit::from(Celsius(100.0));
    let b: Fahrenheit = Celsius(0.0).into();
    println!("{} {}", a.0, b.0);
}
`,
        ask: 'The impl wrote only <code>from</code>, yet <code>.into()</code> also works. Why?',
        options: ['Std has a rule: wherever <code>From</code> exists, <code>Into</code> exists too. You write one, you get both.', 'Every type has an <code>into</code> method.', 'Tuple structs convert into each other on their own.', 'It does not work: the second line fails to compile.'], answer: 0,
        say: '<code>impl From&lt;Celsius&gt; for Fahrenheit</code> reads: a Fahrenheit can be made from a Celsius. You write the one method <code>from</code>. Std adds the matching <code>into</code> on Celsius. It is the same idea as defaults: write the minimum, get more for free.' },
    ],
    rules: [
      'A default body makes a method [[optional to implement]]. Writing it in the impl overrides it.',
      'A default may call the trait\'s other methods, including ones that have no default.',
      'A default can use [[only what the trait promises]]. To promise more, add a supertrait: <code>trait A: B</code>.',
      'An override must keep the exact signature of the trait method.',
    ],
    interview: 'Where is the default-method pattern in std? <code>PartialOrd</code>: you write <code>partial_cmp</code>, and you get <code>lt</code>, <code>le</code>, <code>gt</code> and <code>ge</code> for free.',
    bug: {
      id: 'b9', title: 'Bug · Same name, different signature',
      brief: 'The trait is fixed. The impl tries to override <code>summarize</code> but returns a different type. Which fix is correct?',
      code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet;

impl Summary for Tweet {
    fn summarize(&self) -> &str {
        "tweet"
    }
}

fn main() {
    println!("{}", Tweet.summarize());
}
`,
      expect: 'E0053',
      options: [
        { label: 'Match the trait signature: return <code>String</code>', patch: [['fn summarize(&self) -> &str {\n        "tweet"\n    }', 'fn summarize(&self) -> String {\n        String::from("tweet")\n    }']], correct: true, expect: 'ok', why: 'An impl method must have [[the same signature as the trait method]]. The trait says <code>String</code>.' },
        { label: 'Return <code>&amp;\'static str</code>', patch: [['fn summarize(&self) -> &str {', "fn summarize(&self) -> &'static str {"]], expect: 'err', why: 'It is still not <code>String</code>. A more specific lifetime does not make it match.' },
        { label: 'Return <code>Option&lt;String&gt;</code>', patch: [['fn summarize(&self) -> &str {\n        "tweet"', 'fn summarize(&self) -> Option<String> {\n        Some(String::from("tweet"))']], expect: 'err', why: 'The trait fixed the return type to <code>String</code>. An impl cannot pick a different one.' },
        { label: 'Return <code>Vec&lt;u8&gt;</code>', patch: [['fn summarize(&self) -> &str {\n        "tweet"', 'fn summarize(&self) -> Vec<u8> {\n        "tweet".as_bytes().to_vec()']], expect: 'err', why: 'Another owned type, but not <code>String</code>. The signature must match exactly.' },
      ],
    },
    ex: {
      name: 'logger', goal: 'Implement `name` for `Console` ("console") and `File` ("file"). `File` must also override `log` to return "file> <msg>". The default `error` calls `self.log`, so it should follow.',
      hint: '`Console` only needs `name`. For `File`, add a second method `log` in its impl. Defaults call the override automatically.',
      starter: r`trait Logger {
    fn name(&self) -> String;

    fn log(&self, msg: &str) -> String {
        format!("[{}] {}", self.name(), msg)
    }

    fn error(&self, msg: &str) -> String {
        self.log(&format!("ERROR {}", msg))
    }
}

struct Console;
struct File;

impl Logger for Console {
    fn name(&self) -> String {
        todo!()
    }
}

impl Logger for File {
    fn name(&self) -> String {
        todo!()
    }
}

fn main() {
    println!("{}", Console.error("disk full"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn console_uses_defaults() {
        assert_eq!(Console.log("hi"), "[console] hi");
        assert_eq!(Console.error("x"), "[console] ERROR x");
    }

    #[test]
    fn file_overrides_log() {
        assert_eq!(File.name(), "file");
        assert_eq!(File.log("hi"), "file> hi");
        assert_eq!(File.error("x"), "file> ERROR x");
    }
}
`,
      patch: [
        [r`impl Logger for Console {
    fn name(&self) -> String {
        todo!()
    }
}`, r`impl Logger for Console {
    fn name(&self) -> String {
        String::from("console")
    }
}`],
        [r`impl Logger for File {
    fn name(&self) -> String {
        todo!()
    }
}`, r`impl Logger for File {
    fn name(&self) -> String {
        String::from("file")
    }

    fn log(&self, msg: &str) -> String {
        format!("file> {}", msg)
    }
}`],
      ],
    },
    sum: {
      ask: 'How do default methods work: can they call other trait methods, can a type override them, and what can a default body assume about Self?',
      ref: 'A default method has [[a body inside the trait]], so implementors may skip it. A default can call the trait\'s other methods (including required ones), and a type can override it by writing the method in its impl with the exact same signature; calls then use the override. A default body can assume only what the trait promises (its methods and supertraits), so to use something like Debug on Self you [[b:add a supertrait]]: trait Shape: Debug.',
      points: ['defaults make a method optional; overriding replaces it with the same signature', 'defaults can call other methods of the trait', 'a default can only rely on what the trait or its supertraits promise'],
    },
  },

  // ------------------------------------------------------------------ 2.4 traits as parameters
  {
    id: 'p10', brown: '10.2', title: 'Traits as parameters',
    focus: '<code>&amp;impl Trait</code> and <code>&lt;T: Trait&gt;</code> mean the same thing: accept any type that keeps the promise. Use one T when two arguments must be the same type.',
    pre: [
      { id: 'a1', expect: { stdout: 'Breaking! ann: hi\n' }, code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet {
    user: String,
    text: String,
}

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("{}: {}", self.user, self.text)
    }
}

fn notify(item: &impl Summary) {
    println!("Breaking! {}", item.summarize());
}

fn main() {
    let t = Tweet { user: String::from("ann"), text: String::from("hi") };
    notify(&t);
}
` },
      { id: 'a2', expect: 'E0277', code: r`trait Summary {
    fn summarize(&self) -> String;
}

fn notify(item: &impl Summary) {
    println!("Breaking! {}", item.summarize());
}

fn main() {
    notify(&String::from("hello"));
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: 'ann: hi\nann: hi\n' },
        code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet {
    user: String,
    text: String,
}

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("{}: {}", self.user, self.text)
    }
}

fn notify_a(item: &impl Summary) -> String {
    item.summarize()
}

fn notify_b<T: Summary>(item: &T) -> String {
    item.summarize()
}

fn main() {
    let t = Tweet { user: String::from("ann"), text: String::from("hi") };
    println!("{}", notify_a(&t));
    println!("{}", notify_b(&t));
}
`,
        ask: 'How do `&impl Summary` and `<T: Summary>(&T)` differ here?',
        options: ['No difference in behaviour: impl Trait is shorthand for a trait bound. Both are monomorphized.', 'impl Trait looks up each method at run time, so it is slower.', 'The bound form is checked at run time.'], answer: 0,
        say: '<code>impl Trait</code> in argument position is sugar for an anonymous generic parameter. It is [[b:static dispatch]], the same as <code>&lt;T: Trait&gt;</code>. Pick the shorter one unless you need to name <code>T</code>.' },
      { id: 'c2', expect: 'E0308',
        code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet;
struct Article;

impl Summary for Tweet {
    fn summarize(&self) -> String {
        String::from("tweet")
    }
}

impl Summary for Article {
    fn summarize(&self) -> String {
        String::from("article")
    }
}

fn pair<T: Summary>(a: &T, b: &T) -> String {
    format!("{} / {}", a.summarize(), b.summarize())
}

fn main() {
    println!("{}", pair(&Tweet, &Article));
}
`,
        say: 'One <code>T</code> means <b>one type</b> for both arguments. With <code>a: &amp;impl Summary, b: &amp;impl Summary</code> each argument gets [[its own anonymous type]], so a <code>Tweet</code> and an <code>Article</code> are fine. Use a named <code>T</code> when the types must match.' },
      { id: 'c3', expect: 'E0382',
        code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet {
    user: String,
}

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("@{}", self.user)
    }
}

fn consume(item: impl Summary) -> String {
    item.summarize()
}

fn main() {
    let t = Tweet { user: String::from("ann") };
    let s = consume(t);
    println!("{} {}", s, t.user);
}
`,
        say: 'Taking <code>impl Summary</code> by value moves the argument in. To keep using it afterwards, take <code>&amp;impl Summary</code>. Traits do not change ownership rules.' },
    ],
    rules: [
      '<code>fn f(x: &amp;impl Trait)</code> is shorthand for <code>fn f&lt;T: Trait&gt;(x: &amp;T)</code>.',
      'Use <code>impl Trait</code> when [[each argument may be a different type]].',
      'Use a named <code>T</code> when arguments [[must share one type]], or when you need to refer to <code>T</code> elsewhere.',
      'Both are static dispatch: one compiled copy per concrete type.',
    ],
    interview: 'What does <code>impl Trait</code> in argument position compile to? Does the compiler make one copy per concrete type or one shared copy? Say why.',
    bug: {
      id: 'b10', title: 'Bug · The method nobody promised',
      brief: 'The function must accept any type that can summarize itself. Which fix is correct?',
      code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet;

impl Summary for Tweet {
    fn summarize(&self) -> String {
        String::from("tweet")
    }
}

fn show<T>(item: &T) {
    println!("{}", item.summarize());
}

fn main() {
    show(&Tweet);
}
`,
      expect: 'E0599',
      options: [
        { label: 'Add the bound <code>T: Summary</code>', patch: [['fn show<T>(item: &T)', 'fn show<T: Summary>(item: &T)']], correct: true, expect: 'ok', why: 'Inside the body, <code>T</code> can use [[only what its bounds promise]]. <code>Summary</code> promises <code>summarize</code>.' },
        { label: 'Add the bound <code>T: Clone</code>', patch: [['fn show<T>(item: &T)', 'fn show<T: Clone>(item: &T)']], expect: 'E0599', why: '<code>Clone</code> does not give <code>summarize</code>.' },
        { label: 'Add the bound <code>T: ?Sized</code>', patch: [['fn show<T>(item: &T)', 'fn show<T: ?Sized>(item: &T)']], expect: 'E0599', why: '<code>?Sized</code> relaxes a requirement. It adds no ability.' },
        { label: 'Add the bound <code>T: Sized</code>', patch: [['fn show<T>(item: &T)', 'fn show<T: Sized>(item: &T)']], expect: 'E0599', why: 'Already implied for every type parameter. No new method appears.' },
      ],
    },
    ex: {
      name: 'priced', goal: 'Write `total` (sum of all prices in a slice of one type) and `priciest` (a reference to the item with the highest price, or None).',
      hint: 'Loop over the items with `for`. For `total`, add each price to a running total variable. For `priciest`, keep the best item seen so far in a variable.',
      starter: r`trait Priced {
    fn price_cents(&self) -> u32;
}

struct Book {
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

impl Priced for Gadget {
    fn price_cents(&self) -> u32 {
        self.cents
    }
}

// Sum of all prices.
fn total(items: &[impl Priced]) -> u32 {
    todo!()
}

// The item with the highest price, or None for an empty slice.
fn priciest<T: Priced>(items: &[T]) -> Option<&T> {
    todo!()
}

fn main() {
    let books = vec![Book { cents: 1200 }, Book { cents: 800 }];
    println!("{}", total(&books));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn totals() {
        assert_eq!(total(&[Book { cents: 1200 }, Book { cents: 800 }]), 2000);
        assert_eq!(total(&[Gadget { cents: 5 }]), 5);
    }

    #[test]
    fn most_expensive() {
        let g = [Gadget { cents: 30 }, Gadget { cents: 90 }, Gadget { cents: 60 }];
        assert_eq!(priciest(&g).unwrap().cents, 90);
        let none: [Book; 0] = [];
        assert!(priciest(&none).is_none());
    }
}
`,
      patch: [
        [r`fn total(items: &[impl Priced]) -> u32 {
    todo!()
}`, r`fn total(items: &[impl Priced]) -> u32 {
    let mut sum = 0;
    for i in items {
        sum += i.price_cents();
    }
    sum
}`],
        [r`fn priciest<T: Priced>(items: &[T]) -> Option<&T> {
    todo!()
}`, r`fn priciest<T: Priced>(items: &[T]) -> Option<&T> {
    let mut best: Option<&T> = None;
    for i in items {
        match best {
            None => best = Some(i),
            Some(b) if i.price_cents() > b.price_cents() => best = Some(i),
            Some(_) => {}
        }
    }
    best
}`],
      ],
    },
    sum: {
      ask: 'Explain `fn f(x: &impl Trait)` versus `fn f<T: Trait>(x: &T)`, and when you must use the named form.',
      ref: 'They mean the same thing: impl Trait in argument position is [[shorthand for an anonymous generic parameter]] with that bound, with static dispatch. The named form is needed when [[two parameters must be the same type]] (one T used twice), when you need to name T elsewhere (return type, where clause, turbofish), or for more complex bounds. With impl Trait on two parameters, each may be a different type.',
      points: ['impl Trait in arguments is shorthand for a bound, still static dispatch', 'separate impl Trait params may differ in type', 'use a named T when types must match or when T is referred to again'],
    },
  },

  // ------------------------------------------------------------------ 2.5 multiple bounds + where
  {
    id: 'p11', brown: '10.2', title: 'Multiple bounds and where clauses',
    focus: 'Combine promises with <code>+</code>. Move long bounds into a <code>where</code> clause. Ask for exactly the abilities the body uses, nothing extra.',
    pre: [
      { id: 'a1', expect: 'E0277', code: r`use std::fmt::Display;

fn show_pair<T: Display + Clone>(x: &T) -> String {
    format!("{} / {}", x, x.clone())
}

fn main() {
    println!("{}", show_pair(&vec![1, 2]));
}
` },
      { id: 'a2', expect: { stdout: '1 "x"\n' }, code: r`use std::fmt::{Debug, Display};

fn some_function<T, U>(t: &T, u: &U) -> String
where
    T: Display + Clone,
    U: Clone + Debug,
{
    format!("{} {:?}", t, u)
}

fn main() {
    println!("{}", some_function(&1, &"x"));
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: '@ann says tweet: ann\n' },
        code: r`use std::fmt::{self, Display};

trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet(String);

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("tweet: {}", self.0)
    }
}

impl Display for Tweet {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "@{}", self.0)
    }
}

fn notify(item: &(impl Summary + Display)) -> String {
    format!("{} says {}", item, item.summarize())
}

fn main() {
    println!("{}", notify(&Tweet(String::from("ann"))));
}
`,
        ask: 'What does `+` mean in a bound?',
        options: ['The type must implement BOTH traits.', 'Either trait is enough.', 'It merges the two traits into a new trait.'], answer: 0,
        say: 'Bounds are promises, and <code>+</code> [[demands all of them]]. The body may then use the methods of both. This works with <code>impl</code> and with <code>&lt;T: A + B&gt;</code>.' },
      { id: 'c2', expect: { stdout: '[1, 2]\n' },
        code: r`use std::fmt::Debug;

fn show_all<T>(items: &[T]) -> String
where
    Vec<T>: Debug,
    T: Clone,
{
    format!("{:?}", items.to_vec())
}

fn main() {
    println!("{}", show_all(&[1, 2]));
}
`,
        ask: 'Why does this one need a where clause?',
        options: ['The bound is on Vec<T>, not on a bare parameter. Inline <T: ...> syntax cannot say that.', 'where clauses are faster.', 'Debug cannot be written inline.'], answer: 0,
        say: '<code>where</code> is mostly a readability tool: it keeps the signature short when bounds pile up. It can also state bounds that inline syntax cannot, like <code>Vec&lt;T&gt;: Debug</code> or bounds on associated types.' },
      { id: 'c3', expect: 'E0369',
        code: r`use std::fmt::Display;

fn show_bigger<T: Display>(a: T, b: T) -> String {
    if a > b {
        format!("{}", a)
    } else {
        format!("{}", b)
    }
}

fn main() {
    println!("{}", show_bigger(3, 8));
}
`,
        say: 'One operation, one bound: <code>Display</code> to print, <code>PartialOrd</code> to compare with <code>&gt;</code>. Write <code>T: Display + PartialOrd</code>. [[Do not ask for more than the body uses]]: every extra bound shrinks the set of types callers can pass.' },
    ],
    rules: [
      '<code>T: A + B</code> [[requires both]]. The body may use methods from both.',
      '<code>where</code> keeps long signatures readable. It can also bound types like <code>Vec&lt;T&gt;</code>.',
      'One operation, one bound: print needs Display, <code>&gt;</code> needs PartialOrd, <code>.clone()</code> needs Clone.',
      'Ask for [[the weakest bounds]] that make the body compile.',
    ],
    interview: 'How do you decide which bounds to put on a generic function? Add exactly what the body needs, and let the compiler tell you what is missing.',
    bug: {
      id: 'b11', title: 'Bug · Cloning through a reference',
      brief: 'The function must return a copy of the first item together with its text. The items only promise <code>Display</code> so far. Which fix is correct?',
      code: r`use std::fmt::Display;

fn first_shown<T: Display>(items: &[T]) -> (T, String) {
    (items[0].clone(), format!("{}", items[0]))
}

fn main() {
    let (v, s) = first_shown(&[5, 6]);
    println!("{} {}", v, s);
}
`,
      expect: 'E0599',
      options: [
        { label: 'Add <code>Clone</code>: <code>T: Display + Clone</code>', patch: [['fn first_shown<T: Display>', 'fn first_shown<T: Display + Clone>']], correct: true, expect: 'ok', why: '<code>.clone()</code> is a method of the <code>Clone</code> trait. The body can call it [[only when the bounds promise it]]. With <code>Clone</code> in the bound, the call returns a <code>T</code>.' },
        { label: 'Add <code>Debug</code>: <code>T: Display + Debug</code>', patch: [['fn first_shown<T: Display>', 'fn first_shown<T: Display + std::fmt::Debug>']], expect: 'E0599', why: '<code>Debug</code> is for printing. It does not let you duplicate a value.' },
        { label: 'Add <code>PartialEq</code>: <code>T: Display + PartialEq</code>', patch: [['fn first_shown<T: Display>', 'fn first_shown<T: Display + PartialEq>']], expect: 'E0599', why: 'Equality does not give you a copy.' },
        { label: 'Add <code>Default</code>: <code>T: Display + Default</code>', patch: [['fn first_shown<T: Display>', 'fn first_shown<T: Display + Default>']], expect: 'E0599', why: '<code>Default</code> makes a brand new value, not a copy of an existing one.' },
      ],
    },
    ex: {
      name: 'bounds_mix', goal: 'Write `describe_pair` (returns the text of `a`, then " / ", then `b` in debug form, so `describe_pair(&5, &"x")` is `5 / "x"`) and `max_of_three` (returns the largest of three values of one type). The signatures have no bounds yet: add the bounds yourself.',
      hint: 'Ask what each body does with its values: print them, compare them, or use one after comparing it. The compiler error names the trait that is missing, so leave a bound out and read it. For `max_of_three`, ask what the type must allow so a value can still be used after a comparison.',
      starter: r`use std::fmt::{Debug, Display};

fn describe_pair<T, U>(a: &T, b: &U) -> String {
    todo!()
}

fn max_of_three<T>(a: T, b: T, c: T) -> T {
    todo!()
}

fn main() {
    println!("{}", describe_pair(&5, &"x"));
    println!("{}", max_of_three(1, 9, 4));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pair() {
        assert_eq!(describe_pair(&5, &"x"), "5 / \"x\"");
        assert_eq!(describe_pair(&"hi", &Some(2)), "hi / Some(2)");
    }

    #[test]
    fn biggest() {
        assert_eq!(max_of_three(1, 9, 4), 9);
        assert_eq!(max_of_three(0.5, 0.2, 0.7), 0.7);
        assert_eq!(max_of_three('b', 'z', 'a'), 'z');
    }
}
`,
      patch: [
        [r`fn describe_pair<T, U>(a: &T, b: &U) -> String {
    todo!()
}`, r`fn describe_pair<T, U>(a: &T, b: &U) -> String
where
    T: Display,
    U: Debug,
{
    format!("{} / {:?}", a, b)
}`],
        [r`fn max_of_three<T>(a: T, b: T, c: T) -> T {
    todo!()
}`, r`fn max_of_three<T: PartialOrd + Copy>(a: T, b: T, c: T) -> T {
    let mut best = a;
    if b > best {
        best = b;
    }
    if c > best {
        best = c;
    }
    best
}`],
      ],
    },
    sum: {
      ask: 'How do you combine several trait bounds, when do you reach for a where clause, and how do you decide which bounds to ask for?',
      ref: 'Combine bounds with +, e.g. T: Display + PartialOrd, which requires all of them. Use a where clause when bounds make the signature hard to read, or when you need a bound that inline syntax cannot express (like Vec<T>: Debug). [[Ask only for the abilities the body actually uses]] (printing needs Display, > needs PartialOrd, clone needs Clone), because each extra bound reduces which types callers can pass.',
      points: ['+ requires all the traits', 'where clause for readability or bounds on other types', 'each operation needs one bound; add only what the body uses'],
    },
  },

  // ------------------------------------------------------------------ 2.6 returning impl trait
  {
    id: 'p12', brown: '10.2', title: 'Returning types that implement traits',
    focus: '<code>-&gt; impl Trait</code> says "I return something that has this trait" and hides the real type from the caller. The function still returns exactly one real type.',
    pre: [
      { id: 'a1', expect: { stdout: 'tweet: hi\n' }, code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet(String);

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("tweet: {}", self.0)
    }
}

fn make() -> impl Summary {
    Tweet(String::from("hi"))
}

fn main() {
    println!("{}", make().summarize());
}
` },
      { id: 'a2', expect: 'E0277', code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet(String);
struct Note(String);

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("tweet: {}", self.0)
    }
}

fn make() -> impl Summary {
    Note(String::from("hi"))
}

fn main() {
    println!("{}", make().summarize());
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: 'ann: hello\n' },
        code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet {
    username: String,
    content: String,
}

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("{}: {}", self.username, self.content)
    }
}

// "-> impl Summary" means: I return something that has Summary.
// The real type (here Tweet) is called the concrete type.
// The caller does not get to see it.
fn latest() -> impl Summary {
    Tweet {
        username: String::from("ann"),
        content: String::from("hello"),
    }
}

fn main() {
    let item = latest();
    println!("{}", item.summarize());
}
`,
        ask: 'What does `main` know about `item`?',
        options: ['Only that it has Summary, so it can call summarize().', 'That it is a Tweet, so it can read item.username.', 'Nothing at all, so it can call no methods.'], answer: 0,
        say: 'You know <code>&amp;impl Summary</code> for a parameter. Here it is on the way out: the function promises a type with <code>Summary</code>. The <b>concrete type</b> is the real type behind the promise. Inside <code>latest</code> it is <code>Tweet</code>. For <code>main</code> [[it stays hidden]].' },
      { id: 'c2', expect: 'E0609',
        code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet {
    username: String,
    content: String,
}

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("{}: {}", self.username, self.content)
    }
}

fn latest() -> impl Summary {
    Tweet {
        username: String::from("ann"),
        content: String::from("hello"),
    }
}

fn main() {
    let item = latest();
    println!("{}", item.username);
}
`,
        say: 'The type is hidden, so <code>main</code> may use only what the trait promises. <code>summarize()</code> is fine. A field is not (E0609). This is useful: the author of <code>latest</code> can change the real type later and no caller breaks. Remember: the type is hidden, but the function still returns <b>one</b> concrete type.' },
      { id: 'c3', expect: 'E0308',
        code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet;
struct NewsArticle;

impl Summary for Tweet {
    fn summarize(&self) -> String {
        String::from("tweet")
    }
}

impl Summary for NewsArticle {
    fn summarize(&self) -> String {
        String::from("article")
    }
}

fn pick(use_tweet: bool) -> impl Summary {
    if use_tweet {
        Tweet
    } else {
        NewsArticle
    }
}

fn main() {
    println!("{}", pick(true).summarize());
}
`,
        say: '[[One function, one concrete type]]. The <code>if</code> branch gives a <code>Tweet</code> and the <code>else</code> branch gives a <code>NewsArticle</code>: two types, so rustc says mismatched types (E0308). Both have <code>Summary</code>, but that is not enough. Returning different types from one function needs a tool you will learn in a later chapter. For now, keep one type per function.' },
      { id: 'c4', expect: { stdout: 'ann: hello\nRust 2026 (Oslo)\n' },
        code: r`trait Summary {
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

fn latest_tweet() -> impl Summary {
    Tweet {
        username: String::from("ann"),
        content: String::from("hello"),
    }
}

fn latest_news() -> impl Summary {
    NewsArticle {
        headline: String::from("Rust 2026"),
        location: String::from("Oslo"),
    }
}

fn main() {
    println!("{}", latest_tweet().summarize());
    println!("{}", latest_news().summarize());
}
`,
        say: 'Each function returns one type, so this is fine. The rule is per function, not per program. Two different functions may hide two different types behind the same trait.' },
    ],
    rules: [
      '<code>-&gt; impl Trait</code> means: this function returns [[something that has the trait]]. The caller does not learn the real type.',
      'The real type is [[hidden, not flexible]]. The function still returns exactly one type.',
      'The caller may use only what the trait promises. Reading a field of the hidden type is an error.',
      'An <code>if</code> or <code>match</code> that returns two different types is error E0308, even if both have the trait. Fixing that needs a tool from a later chapter.',
    ],
    interview: 'What does <code>-> impl Trait</code> do? It hides the real type from the caller, who sees only the trait. The function still returns one type. Returning different types from different branches needs another tool, which comes later.',
    bug: {
      id: 'b12', title: 'Bug · Two types, one return',
      brief: 'The function must return a <code>Tweet</code> in both cases (the flag only changes the text). By mistake the <code>else</code> branch returns a <code>NewsArticle</code>. Which fix is correct?',
      code: r`trait Summary {
    fn summarize(&self) -> String;
}

struct Tweet(String);
struct NewsArticle;

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("tweet: {}", self.0)
    }
}

impl Summary for NewsArticle {
    fn summarize(&self) -> String {
        String::from("article")
    }
}

fn pick(loud: bool) -> impl Summary {
    if loud {
        Tweet(String::from("HI"))
    } else {
        NewsArticle
    }
}

fn main() {
    println!("{}", pick(true).summarize());
    println!("{}", pick(false).summarize());
}
`,
      expect: 'E0308',
      options: [
        { label: 'Return a <code>Tweet</code> from the <code>else</code> branch too', patch: [['        NewsArticle\n    }', '        Tweet(String::from("hi"))\n    }']], correct: true, expect: 'ok', why: 'Now both branches have the same type, <code>Tweet</code>. The function returns [[one concrete type]], as <code>impl Summary</code> requires.' },
        { label: 'Change the return type to <code>impl Tweet</code>', patch: [['-> impl Summary {', '-> impl Tweet {']], expect: 'err', why: '<code>impl</code> must be followed by a trait. <code>Tweet</code> is a struct, not a trait.' },
        { label: 'Write <code>return</code> before each value', patch: [['        Tweet(String::from("HI"))\n    } else {\n        NewsArticle\n    }', '        return Tweet(String::from("HI"));\n    } else {\n        return NewsArticle;\n    }']], expect: 'E0308', why: '<code>return</code> only changes how the value leaves the function. The two values are still two different types.' },
        { label: 'Change the parameter type from <code>bool</code> to <code>i32</code>', patch: [['fn pick(loud: bool)', 'fn pick(loud: i32)']], expect: 'err', why: 'The flag is not the problem. The two branches still return different types.' },
      ],
    },
    ex: {
      name: 'impl_return', goal: 'Write `short_tweet`, `breaking` and `framed`.',
      hint: 'Each starter body builds the right kind of value, but with empty text.',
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

fn short_tweet(user: &str, content: &str) -> impl Summary {
    Tweet { username: String::new(), content: String::new() }
}

fn breaking(place: &str) -> impl Summary {
    NewsArticle { headline: String::new(), location: String::new() }
}

fn framed(item: &impl Summary) -> String {
    String::new()
}

fn main() {
    println!("{}", framed(&breaking("Oslo")));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuts_long_text() {
        assert_eq!(short_tweet("ann", "hello world").summarize(), "ann: hello");
    }

    #[test]
    fn keeps_short_text() {
        assert_eq!(short_tweet("bo", "hi").summarize(), "bo: hi");
    }

    #[test]
    fn breaking_news() {
        assert_eq!(breaking("Oslo").summarize(), "BREAKING (Oslo)");
    }

    #[test]
    fn frames_any_summary() {
        assert_eq!(framed(&breaking("Rome")), "[BREAKING (Rome)]");
        assert_eq!(framed(&short_tweet("a", "b")), "[a: b]");
    }
}
`,
      patch: [
        ['    Tweet { username: String::new(), content: String::new() }\n', '    let cut = &content[..content.len().min(5)];\n    Tweet { username: user.to_string(), content: cut.to_string() }\n'],
        ['    NewsArticle { headline: String::new(), location: String::new() }\n', '    NewsArticle { headline: String::from("BREAKING"), location: place.to_string() }\n'],
        ['fn framed(item: &impl Summary) -> String {\n    String::new()\n}', 'fn framed(item: &impl Summary) -> String {\n    format!("[{}]", item.summarize())\n}'],
      ],
    },
    sum: {
      ask: 'What does `-> impl Trait` do for the caller, what can the caller do with the result, and what is the one-type rule?',
      ref: 'A function that returns impl Trait promises to return something that has the trait, and [[hides the real (concrete) type]] from the caller. The caller can use only what the trait promises: calling a trait method works, reading a field of the hidden type does not (E0609). The function still returns [[exactly one concrete type]]. If an if/else returns two different types, rustc reports E0308 even when both have the trait. Fixing that needs a tool taught in a later chapter.',
      points: ['impl Trait in return position hides one concrete type', 'the caller can use only the trait methods', 'one function returns one type: two types from if/else is E0308'],
    },
  },

  // ------------------------------------------------------------------ 2.7 conditional + blanket impls
  {
    id: 'p13', brown: '10.2', title: 'Conditional methods and blanket impls',
    focus: 'A bound on an impl block turns methods on only for types that qualify. A blanket impl is one impl that gives a trait to every type that already has another trait.',
    pre: [
      { id: 'a1', expect: 'E0599', code: r`use std::fmt::Display;

struct Pair<T> {
    x: T,
    y: T,
}

impl<T> Pair<T> {
    fn new(x: T, y: T) -> Self {
        Self { x, y }
    }
}

impl<T: Display + PartialOrd> Pair<T> {
    fn cmp_display(&self) {
        if self.x >= self.y {
            println!("The largest member is x = {}", self.x);
        } else {
            println!("The largest member is y = {}", self.y);
        }
    }
}

fn main() {
    let p = Pair::new(vec![1], vec![2]);
    p.cmp_display();
}
` },
      { id: 'a2', expect: { stdout: '#7 #rust\n' }, code: r`use std::fmt::Display;

struct Tag<T>(T);

impl<T: Display> Tag<T> {
    fn tagged(&self) -> String {
        format!("#{}", self.0)
    }
}

fn main() {
    println!("{} {}", Tag(7).tagged(), Tag("rust").tagged());
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: 'The largest member is y = 7\n' },
        code: r`use std::fmt::Display;

struct Pair<T> {
    x: T,
    y: T,
}

// This block is for every T.
impl<T> Pair<T> {
    fn new(x: T, y: T) -> Self {
        Self { x, y }
    }
}

// This block adds cmp_display, but only for types that have
// both Display and PartialOrd.
impl<T: Display + PartialOrd> Pair<T> {
    fn cmp_display(&self) {
        if self.x >= self.y {
            println!("The largest member is x = {}", self.x);
        } else {
            println!("The largest member is y = {}", self.y);
        }
    }
}

fn main() {
    let p = Pair::new(3, 7);
    p.cmp_display();
}
`,
        ask: 'Which methods does `Pair<i32>` have?',
        options: ['new and cmp_display: i32 is Display and PartialOrd.', 'Only new.', 'Neither: methods need a trait.'], answer: 0,
        say: 'The first <code>impl&lt;T&gt;</code> works for every <code>T</code>. The second adds <code>cmp_display</code> only when <code>T: Display + PartialOrd</code>. A type that does not qualify, like <code>Vec</code>, [[simply does not have that method]].' },
      { id: 'c4', expect: { stdout: 'this is Rex\nthis is Mini\n' },
        code: r`trait Named {
    fn name(&self) -> String;
}

trait Describe {
    fn describe(&self) -> String;
}

struct Dog;
struct Car;

impl Named for Dog {
    fn name(&self) -> String {
        String::from("Rex")
    }
}

impl Named for Car {
    fn name(&self) -> String {
        String::from("Mini")
    }
}

// Step 1: a normal impl is for ONE type, like "impl Describe for Dog".
// Step 2: this is a blanket impl. It is for EVERY type that has Named.
//         T stands for any such type, so you write the code once.
impl<T: Named> Describe for T {
    fn describe(&self) -> String {
        format!("this is {}", self.name())
    }
}

fn main() {
    // Step 3: nobody wrote "impl Describe for Car". The call works anyway.
    println!("{}", Dog.describe());
    println!("{}", Car.describe());
}
`,
        ask: 'Nobody wrote `impl Describe for Car`. Why does `Car.describe()` work?',
        options: ['Car has Named, and the blanket impl covers every type that has Named.', 'Rust copies the impl that was written for Dog.', 'Every type has a describe method built in.'], answer: 0,
        say: 'A <b>blanket impl</b> is one impl for every type that has a bound.<br><b>Step 1.</b> A normal impl is for one type.<br><b>Step 2.</b> A blanket impl, <code>impl&lt;T: Named&gt; Describe for T</code>, is for every type that has <code>Named</code>. You write it once.<br><b>Step 3.</b> It works for types you never wrote an impl for. <code>Car</code> only has <code>Named</code>, and it still gets <code>describe</code>. A type without <code>Named</code> would get nothing.' },
      { id: 'c3', expect: { stdout: '(1, 2)\n' },
        code: r`use std::fmt;

struct Point {
    x: i32,
    y: i32,
}

// Point only has Display. Nobody wrote anything called ToString for it.
impl fmt::Display for Point {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "({}, {})", self.x, self.y)
    }
}

fn main() {
    let p = Point { x: 1, y: 2 };
    let text: String = p.to_string();
    println!("{}", text);
}
`,
        ask: '`Point` only wrote `Display`, yet `p.to_string()` works. Why?',
        options: ['std has a blanket impl: every type that has Display also gets ToString.', 'Rust adds to_string to every struct as a built-in.', 'to_string only works on numbers, so this is a mistake.'], answer: 0,
        say: 'This is a blanket impl you already use. std says: every type that has <code>Display</code> gets <code>ToString</code>. So <code>.to_string()</code> works on anything you can print with <code>{}</code>: numbers, text, and your own types once they have <code>Display</code>.' },
      { id: 'c2', expect: 'E0119',
        code: r`trait Named {
    fn name(&self) -> String;
}

trait Describe {
    fn describe(&self) -> String;
}

struct Dog;

impl Named for Dog {
    fn name(&self) -> String {
        String::from("Rex")
    }
}

impl<T: Named> Describe for T {
    fn describe(&self) -> String {
        format!("this is {}", self.name())
    }
}

impl Describe for Dog {
    fn describe(&self) -> String {
        String::from("a dog")
    }
}

fn main() {}
`,
        say: '<code>Dog</code> has <code>Named</code>, so the blanket impl already gives it <code>Describe</code>. Writing <code>impl Describe for Dog</code> adds a second impl for the same type. Two impls that both fit one type are rejected (E0119): rustc would not know which one to run. Fix: keep only one of them.' },
    ],
    rules: [
      'Bounds on an <code>impl</code> block switch its methods on [[only for types that satisfy the bounds]].',
      'A blanket impl is [[one impl for every type that has a bound]]. <code>impl&lt;T: Named&gt; Describe for T</code> means: every type with <code>Named</code> gets <code>Describe</code>, and you write it once.',
      'A type does not need its own impl. If it has the bound it gets the trait. If it does not, it gets nothing.',
      'std example: <code>ToString</code> is a blanket impl for every type with <code>Display</code>, so <code>.to_string()</code> works on anything printable.',
      'Two impls that both fit one type are error E0119, because rustc would not know which one to run.',
      'Coming later (chapter 17): the other way to use a trait, where one function accepts many different types and picks the right method while the program runs. Generics, which you learned here, decide at compile time.',
    ],
    interview: 'How does <code>.to_string()</code> work on any type with Display? ToString is a blanket impl for every Display type. Why can\'t you add your own impl for one such type? Two impls would fit the same type, which is error E0119.',
    bug: {
      id: 'b13', title: 'Bug · Two impls, one type',
      brief: 'Keep the blanket impl and keep every call in <code>main</code>. Which change makes it compile?',
      code: r`trait Named {
    fn name(&self) -> String;
}

trait Describe {
    fn describe(&self) -> String;
}

struct Dog;
struct Car;

impl Named for Dog {
    fn name(&self) -> String {
        String::from("Rex")
    }
}

impl Named for Car {
    fn name(&self) -> String {
        String::from("Mini")
    }
}

impl<T: Named> Describe for T {
    fn describe(&self) -> String {
        format!("this is {}", self.name())
    }
}

impl Describe for Dog {
    fn describe(&self) -> String {
        String::from("a dog")
    }
}

fn main() {
    println!("{}", Dog.describe());
    println!("{}", Car.describe());
}
`,
      expect: 'E0119',
      options: [
        { label: 'Delete the extra <code>impl Describe for Dog</code> block', patch: [['impl Describe for Dog {\n    fn describe(&self) -> String {\n        String::from("a dog")\n    }\n}\n\n', '']], correct: true, expect: 'ok', why: 'The blanket impl already gives <code>describe</code> to <code>Dog</code>. With the extra block gone, [[exactly one impl fits each type]].' },
        { label: 'Mark the blanket method <code>default fn</code>', patch: [['impl<T: Named> Describe for T {\n    fn describe', 'impl<T: Named> Describe for T {\n    default fn describe']], expect: 'err', why: '<code>default</code> belongs to an unstable feature. Stable Rust rejects it.' },
        { label: 'Rename the method in the <code>Dog</code> impl to <code>describe_dog</code>', patch: [['impl Describe for Dog {\n    fn describe(&self)', 'impl Describe for Dog {\n    fn describe_dog(&self)']], expect: 'err', why: 'The method name is not the problem. The two impls still both fit <code>Dog</code>, and now <code>Dog</code> also has a method the trait does not have.' },
        { label: 'Remove the bound: <code>impl&lt;T&gt; Describe for T</code>', patch: [['impl<T: Named> Describe for T', 'impl<T> Describe for T']], expect: 'err', why: 'Without the bound the body cannot call <code>name()</code>, and the blanket impl now fits every type, so it still overlaps with the <code>Dog</code> impl.' },
      ],
    },
    ex: {
      name: 'blanket', goal: 'Write one blanket impl of `Label` for every type that has `Debug`, and give `Pair<T>` a method `larger` that exists only when `T: PartialOrd + Copy`.',
      hint: 'Compare with the Named and Describe example in the lesson: which bound goes after `T:`?',
      starter: r`use std::fmt::Debug;

trait Label {
    fn label(&self) -> String;
}

// TODO: implement Label for every type that implements Debug. Output: "<{:?}>".

struct Pair<T> {
    a: T,
    b: T,
}

impl<T> Pair<T> {
    fn new(a: T, b: T) -> Self {
        Pair { a, b }
    }
}

// TODO: larger() should exist only when T: PartialOrd + Copy.

fn main() {
    println!("{}", 5.label());
    println!("{}", Pair::new(3, 8).larger());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn label_any_debug() {
        assert_eq!(5.label(), "<5>");
        assert_eq!("x".label(), "<\"x\">");
        assert_eq!(vec![1, 2].label(), "<[1, 2]>");
    }

    #[test]
    fn larger_only_for_ordered() {
        assert_eq!(Pair::new(3, 8).larger(), 8);
        assert_eq!(Pair::new(2.5, 1.5).larger(), 2.5);
    }
}
`,
      patch: [
        [r`// TODO: implement Label for every type that implements Debug. Output: "<{:?}>".`, r`impl<T: Debug> Label for T {
    fn label(&self) -> String {
        format!("<{:?}>", self)
    }
}`],
        [r`// TODO: larger() should exist only when T: PartialOrd + Copy.`, r`impl<T: PartialOrd + Copy> Pair<T> {
    fn larger(&self) -> T {
        if self.a >= self.b { self.a } else { self.b }
    }
}`],
      ],
    },
    sum: {
      ask: 'What is a blanket impl? Give an example from std, and say what happens if you add a second impl for a type it already covers.',
      ref: 'A [[b:blanket impl]] is one impl that gives a trait to every type that already has a bound, for example impl<T: Named> Describe for T: every type with Named gets Describe, and you write the code once. std example: ToString is a blanket impl for every type with Display, so .to_string() works on anything printable. If you add a second impl of the same trait for a type the blanket impl already covers (like Dog above), [[two impls fit one type]]. That is error E0119, because rustc would not know which one to run. A bound on an impl block of a struct works in a similar way: its methods exist only for types that satisfy the bound.',
      points: ['impl<T: Bound> Trait for T covers every type with that bound, written once', 'example: ToString for every type with Display', 'a second impl for a covered type is E0119: two impls fit one type'],
    },
  },
];
