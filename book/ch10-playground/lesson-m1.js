// Lesson parts for Module 1 (Brown 10.0 + 10.1: generic data types). Every snippet is compiled by build.js.
// part = { id, brown, title, focus, pre:[quiz x2], learn:[quiz x3+ with say], rules:[], interview, bug, ex, sum }
// quiz = { id, code, expect, ask?, options?, answer?, say?, symCheck? }  (no options => "Will this compile?")
// ex   = { name, goal, hint, starter, patch }  (tests must FAIL on the starter and PASS on the solution)
const r = String.raw;

module.exports = [
  // ------------------------------------------------------------------ 1.1 why generics
  {
    id: 'p1', brown: '10.0', title: 'Why generics: removing duplication',
    focus: 'Same logic, different type = one generic function. A bare type parameter can do nothing until a bound gives it powers.',
    pre: [
      { id: 'a1', expect: 'E0308', code: r`fn largest(list: &[i32]) -> &i32 {
    let mut best = &list[0];
    for x in list {
        if x > best {
            best = x;
        }
    }
    best
}

fn main() {
    let chars = vec!['y', 'm', 'a', 'q'];
    println!("{}", largest(&chars));
}
` },
      { id: 'a2', expect: { stdout: '10\na\n' }, code: r`fn first<T>(items: &[T]) -> &T {
    &items[0]
}

fn main() {
    println!("{}", first(&[10, 20, 30]));
    println!("{}", first(&["a", "b"]));
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: '100\ny\n' },
        code: r`fn largest_i32(list: &[i32]) -> &i32 {
    let mut best = &list[0];
    for x in list {
        if x > best {
            best = x;
        }
    }
    best
}

fn largest_char(list: &[char]) -> &char {
    let mut best = &list[0];
    for x in list {
        if x > best {
            best = x;
        }
    }
    best
}

fn main() {
    println!("{}", largest_i32(&[34, 50, 25, 100, 65]));
    println!("{}", largest_char(&['y', 'm', 'a', 'q']));
}
`,
        ask: 'This compiles and runs. What is the real problem with it?',
        options: ['It is slower than a generic version.', 'The same logic is written twice, so every fix must be made twice, and one copy can be forgotten.', 'Rust 2021 does not allow two similar functions.'], answer: 1,
        say: 'Nothing is <i>wrong</i> with the result. The cost is in maintenance: two bodies that must stay identical. When the only difference is the type, that is a generic function waiting to be written.' },
      { id: 'c2', expect: { stdout: '100\n6000\n' },
        code: r`// Step 1: spot the duplicate. Step 2: pull it into one function
// whose signature shows the input and output. Step 3: call it from both places.
fn largest(list: &[i32]) -> &i32 {
    let mut best = &list[0];
    for x in list {
        if x > best {
            best = x;
        }
    }
    best
}

fn main() {
    println!("{}", largest(&[34, 50, 25, 100, 65]));
    println!("{}", largest(&[102, 34, 6000, 89, 54, 2, 43, 8]));
}
`,
        ask: 'Which order of steps does the Rust Book use to remove duplication?',
        options: ['Find the duplicate code, extract it into a function (inputs and outputs in the signature), replace each copy with a call.', 'Copy the function once more and rename it for the new type.', 'Turn the code into a macro first, then decide.'], answer: 0,
        say: 'The same three steps work for types. Extract a function to remove duplicated <i>code</i>. Then make the type a parameter to remove duplicated <i>types</i>. Generics are the second step of the same idea.' },
      { id: 'c3', expect: 'E0277',
        code: r`fn show_it<T>(item: T) {
    println!("{}", item);
}

fn main() {
    show_it(5);
}
`,
        say: '<code>T</code> means "any type", so the body may only use what every type has: almost nothing. <code>{}</code> needs <code>Display</code>, and not every type has it. Fix: <code>T: std::fmt::Display</code>. [[The bound is a promise]] the caller must keep and the body may rely on.' },
    ],
    rules: [
      'Duplicate code that differs only in the type is a generic function waiting to happen.',
      'Remove duplication in two steps: extract a function, then make the type a parameter.',
      'A bare <code>T</code> can do nothing. Comparing, printing, copying each needs [[a trait bound]].',
      'Rust checks the generic body [[once, against its bounds]]. It does not wait for the call.',
    ],
    interview: 'Why generics and not copy-paste? One place to fix bugs, full type checking at compile time, no run-time cost.',
    bug: {
      id: 'b1', title: 'Bug · Compare any two things',
      brief: 'The function must work for any type that can be checked for equality. Which fix is correct?',
      code: r`fn same<T>(a: &T, b: &T) -> bool {
    a == b
}

fn main() {
    println!("{}", same(&3, &3));
    println!("{}", same(&"a", &"b"));
}
`,
      expect: 'E0369',
      options: [
        { label: 'Add <code>T: PartialEq</code>', patch: [['fn same<T>', 'fn same<T: PartialEq>']], correct: true, expect: 'ok', why: '<code>==</code> is the method <code>PartialEq::eq</code>. The bound on the signature is what lets the body use it.' },
        { label: 'Add <code>T: Copy</code>', patch: [['fn same<T>', 'fn same<T: Copy>']], expect: 'E0369', why: '<code>Copy</code> is about duplicating a value. It gives no way to compare.' },
        { label: 'Add <code>T: Clone</code>', patch: [['fn same<T>', 'fn same<T: Clone>']], expect: 'E0369', why: '<code>Clone</code> gives <code>.clone()</code>, not <code>==</code>.' },
        { label: 'Add <code>T: Debug</code>', patch: [['fn same<T>', 'fn same<T: std::fmt::Debug>']], expect: 'E0369', why: '<code>Debug</code> lets you print with <code>{:?}</code>. It does not give equality.' },
      ],
    },
    ex: {
      name: 'smallest', goal: 'Return a reference to the smallest item, or None for an empty slice. Make it generic over any type that can be ordered.',
      hint: 'Add a bound `T: PartialOrd`. Start from `items.first()?` and compare each item with `<`.',
      starter: r`// Return a reference to the smallest item, or None for an empty slice.
fn smallest<T>(items: &[T]) -> Option<&T> {
    todo!()
}

fn main() {
    println!("{:?}", smallest(&[4, 2, 9]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ints() {
        assert_eq!(smallest(&[4, 2, 9]), Some(&2));
    }

    #[test]
    fn strs() {
        assert_eq!(smallest(&["pear", "apple", "fig"]), Some(&"apple"));
    }

    #[test]
    fn floats() {
        assert_eq!(smallest(&[2.5, 0.5, 1.0]), Some(&0.5));
    }

    #[test]
    fn empty() {
        let e: [u8; 0] = [];
        assert_eq!(smallest(&e), None);
    }
}
`,
      patch: [[r`fn smallest<T>(items: &[T]) -> Option<&T> {
    todo!()
}`, r`fn smallest<T: PartialOrd>(items: &[T]) -> Option<&T> {
    let mut best = items.first()?;
    for x in items {
        if x < best {
            best = x;
        }
    }
    Some(best)
}`]],
    },
    sum: {
      ask: 'In your own words: what problem do generics solve, and what must you add before a function can compare or print a value of type T?',
      ref: 'Generics let one function or type work for many types, so the logic is written once instead of copied for each type. A bare T supports nothing: before the body can compare, print or copy a T, the signature [[must carry a trait bound]] (PartialOrd, Display, Copy, ...) that promises the ability.',
      points: ['one piece of logic for many types, no copy-paste', 'a bare T can do nothing', 'a trait bound adds the needed ability and goes on the signature'],
    },
  },

  // ------------------------------------------------------------------ 1.2 generic functions
  {
    id: 'p2', brown: '10.1', title: 'Generic functions',
    focus: 'Declare the parameter in <>, use it in the signature, and give it exactly the bounds the body needs. Return a reference to avoid needing Copy.',
    pre: [
      { id: 'a1', expect: 'err', code: r`fn largest<T: PartialOrd>(list: &[T]) -> T {
    let mut largest = list[0];
    for &item in list {
        if item > largest {
            largest = item;
        }
    }
    largest
}

fn main() {
    println!("{}", largest(&[3, 9, 4]));
}
` },
      { id: 'a2', expect: 'E0308', code: r`fn pair<T>(a: T, b: T) -> (T, T) {
    (a, b)
}

fn main() {
    let p = pair(1, "x");
    println!("{}", p.0);
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: '50\nzebra\n0.5\n' },
        code: r`fn largest<T: PartialOrd>(list: &[T]) -> &T {
    let mut best = &list[0];
    for item in list {
        if item > best {
            best = item;
        }
    }
    best
}

fn main() {
    println!("{}", largest(&[34, 50, 25]));
    println!("{}", largest(&["pear", "zebra", "apple"]));
    println!("{}", largest(&[0.5, 0.25]));
}
`,
        ask: 'What happens here?',
        options: ['It compiles and prints 50, zebra, 0.5. It does not need Copy because it returns a reference.', 'It does not compile: the return type needs T: Copy.', 'It compiles, but only for numbers.'], answer: 0,
        say: 'Returning <code>&amp;T</code> never moves a <code>T</code> out of the slice, so no <code>Copy</code> or <code>Clone</code> bound is needed. [[The weakest bound that works is the best bound]]: more bounds mean fewer callers.' },
      { id: 'c2', expect: 'err:type annotations needed',
        code: r`fn main() {
    let n = "42".parse().unwrap();
    println!("{}", n);
}
`,
        say: 'Rust fills in <code>T</code> from the arguments and from how you use the result. If nothing decides it, the compiler refuses to guess. Tell it: <code>"42".parse::&lt;i32&gt;()</code> (turbofish) or <code>let n: i32 = ...</code>.' },
      { id: 'c3', expect: { stdout: 'seven 7\n' },
        code: r`fn swap<A, B>(a: A, b: B) -> (B, A) {
    (b, a)
}

fn main() {
    let (s, n) = swap(7, "seven");
    println!("{} {}", s, n);
}
`,
        ask: 'What is the type of `s`?',
        options: ['&str', 'i32', 'A'], answer: 0,
        say: 'Different letters are independent parameters. The same letter means the same type: that is why <code>pair(1, "x")</code> with a single <code>T</code> failed. The tuple comes back as <code>(B, A)</code>, so <code>s</code> is the <code>&amp;str</code>.' },
    ],
    rules: [
      'Declare parameters right after the function name: <code>fn name&lt;T, U&gt;</code>.',
      'The same letter means the same type everywhere in the signature. Different letters are independent.',
      'Return <code>&amp;T</code> if you can. It avoids <code>Copy</code> and <code>Clone</code> bounds.',
      'If the compiler cannot infer <code>T</code>, annotate the let or use the turbofish <code>::&lt;Type&gt;</code>.',
    ],
    interview: 'Why does the Book\'s first <code>largest&lt;T: PartialOrd&gt;</code> fail with "cannot move out of type [T]"? Because it tries to move a non-Copy value out of a borrowed slice.',
    bug: {
      id: 'b2', title: 'Bug · Moving out of a slice',
      brief: 'Keep the return type <code>T</code> (by value) and the loop <code>for &amp;item in list</code>. The function is used with numbers and chars. What is the smallest correct change?',
      code: r`fn largest<T: PartialOrd>(list: &[T]) -> T {
    let mut largest = list[0];
    for &item in list {
        if item > largest {
            largest = item;
        }
    }
    largest
}

fn main() {
    println!("{}", largest(&[34, 50, 25]));
    println!("{}", largest(&['y', 'm', 'a', 'q']));
}
`,
      expect: 'err',
      options: [
        { label: 'Add <code>Copy</code>: <code>T: PartialOrd + Copy</code>', patch: [['<T: PartialOrd>', '<T: PartialOrd + Copy>']], correct: true, expect: 'ok', why: 'With <code>Copy</code>, <code>list[0]</code> and <code>&amp;item</code> [[copy the value instead of moving it]] out of the slice.' },
        { label: 'Add <code>Clone</code>: <code>T: PartialOrd + Clone</code>', patch: [['<T: PartialOrd>', '<T: PartialOrd + Clone>']], expect: 'err', why: '<code>Clone</code> only helps if the code calls <code>.clone()</code>. The code still moves out of the slice.' },
        { label: 'Add <code>Sized</code>: <code>T: PartialOrd + Sized</code>', patch: [['<T: PartialOrd>', '<T: PartialOrd + Sized>']], expect: 'err', why: 'Every generic <code>T</code> is already <code>Sized</code> by default. Nothing changes.' },
        { label: 'Add <code>Default</code>: <code>T: PartialOrd + Default</code>', patch: [['<T: PartialOrd>', '<T: PartialOrd + Default>']], expect: 'err', why: '<code>Default</code> makes a new value. It does not make an existing one copyable.' },
      ],
    },
    ex: {
      name: 'top_score', goal: 'Return the highest score by value (Copy) or None when empty. It must work for u32, f64 and char.',
      hint: 'Bounds: `T: PartialOrd + Copy`. `*scores.first()?` copies the first item out.',
      starter: r`// Return the highest score (by value) or None when the slice is empty.
fn top_score<T>(scores: &[T]) -> Option<T> {
    todo!()
}

fn main() {
    println!("{:?}", top_score(&[3u32, 9, 4]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn numbers() {
        assert_eq!(top_score(&[3u32, 9, 4]), Some(9));
    }

    #[test]
    fn floats() {
        assert_eq!(top_score(&[1.5f64, 0.25]), Some(1.5));
    }

    #[test]
    fn chars() {
        assert_eq!(top_score(&['y', 'm', 'a']), Some('y'));
    }

    #[test]
    fn empty() {
        let e: [i8; 0] = [];
        assert_eq!(top_score(&e), None);
    }
}
`,
      patch: [[r`fn top_score<T>(scores: &[T]) -> Option<T> {
    todo!()
}`, r`fn top_score<T: PartialOrd + Copy>(scores: &[T]) -> Option<T> {
    let mut best = *scores.first()?;
    for &s in scores {
        if s > best {
            best = s;
        }
    }
    Some(best)
}`]],
    },
    sum: {
      ask: 'Explain why `fn largest<T: PartialOrd>(list: &[T]) -> T` fails to compile, and give two different ways to fix it.',
      ref: 'The body moves a T out of a borrowed slice (list[0] and the pattern &item), and a generic T is not Copy, so the compiler refuses to move out of a slice. Fix 1: add Copy (T: PartialOrd + Copy) so the value is copied. Fix 2: return a reference, &T, so nothing is moved (or use Clone and call .clone()).',
      points: ['cannot move a non-Copy T out of a borrowed slice', 'fix: add a Copy bound (or Clone and clone())', 'fix: return &T so nothing moves'],
    },
  },

  // ------------------------------------------------------------------ 1.3 generic structs
  {
    id: 'p3', brown: '10.1', title: 'Generic structs',
    focus: 'One parameter = all fields share one type. Use two parameters when fields may differ. Each choice of type makes a different type.',
    pre: [
      { id: 'a1', expect: 'E0308', code: r`struct Point<T> {
    x: T,
    y: T,
}

fn main() {
    let p = Point { x: 5, y: 4.0 };
    println!("{}", p.x);
}
` },
      { id: 'a2', expect: { stdout: '5 4\n' }, code: r`struct Point<T, U> {
    x: T,
    y: U,
}

fn main() {
    let p = Point { x: 5, y: 4.0 };
    println!("{} {}", p.x, p.y);
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: '5 1.5\n' },
        code: r`struct Point<T> {
    x: T,
    y: T,
}

fn main() {
    let ints = Point { x: 5, y: 10 };
    let floats = Point { x: 1.0, y: 4.0 };
    println!("{} {}", ints.x, floats.y - 2.5);
}
`,
        ask: 'What does it print?',
        options: ['5 1.5', 'It does not compile: one struct cannot hold both integers and floats.', '5 4'], answer: 0,
        say: '<code>Point&lt;i32&gt;</code> and <code>Point&lt;f64&gt;</code> are two [[b:<i>different types</i>]] made from one definition. Each value picks its <code>T</code> once. Inside one value, all <code>T</code> fields agree.' },
      { id: 'c2', expect: 'E0308',
        code: r`struct Pair<T> {
    a: T,
    b: T,
}

fn total(p: Pair<i32>) -> i32 {
    p.a + p.b
}

fn main() {
    let p = Pair { a: 1.5, b: 2.5 };
    println!("{}", total(p));
}
`,
        say: 'The function asks for exactly <code>Pair&lt;i32&gt;</code>. A <code>Pair&lt;f64&gt;</code> is a different type, like <code>Vec&lt;u8&gt;</code> and <code>Vec&lt;String&gt;</code>. Generic parameters are part of the type\'s identity.' },
      { id: 'c3', expect: { stdout: '1 a\n' },
        code: r`struct Point<T, U> {
    x: T,
    y: U,
}

fn main() {
    let p: Point<u8, &str> = Point { x: 1, y: "a" };
    println!("{} {}", p.x, p.y);
}
`,
        ask: 'Why are there two parameters here?',
        options: ['So x and y may have different types.', 'Because Rust requires one parameter per field.', 'To make the struct bigger in memory.'], answer: 0,
        say: 'Use more parameters only when fields need to differ. Too many parameters make the code hard to read: if you need lots, the type is probably too big and should be split.' },
    ],
    rules: [
      'Declare <code>&lt;T&gt;</code> after the struct name, then use <code>T</code> for the fields.',
      'All fields typed <code>T</code> must be the same type in one value.',
      'Use <code>&lt;T, U&gt;</code> when fields may differ. Do not add more than you need.',
      '<code>Point&lt;i32&gt;</code> and <code>Point&lt;f64&gt;</code> [[are different types]].',
    ],
    interview: 'Is <code>Vec&lt;u8&gt;</code> the same type as <code>Vec&lt;i32&gt;</code>? No. Same definition, different types, different layouts.',
    bug: {
      id: 'b3', title: 'Bug · Mixed coordinates',
      brief: 'Keep the values <code>x: 5</code> and <code>y: 4.0</code> exactly as they are in <code>main</code>. Which change to the struct makes it compile?',
      code: r`struct Point<T> {
    x: T,
    y: T,
}

fn main() {
    let p = Point { x: 5, y: 4.0 };
    println!("{} {}", p.x, p.y);
}
`,
      expect: 'E0308',
      options: [
        { label: 'Give <code>y</code> its own parameter: <code>Point&lt;T, U&gt;</code> with <code>y: U</code>', patch: [['struct Point<T> {\n    x: T,\n    y: T,\n}', 'struct Point<T, U> {\n    x: T,\n    y: U,\n}']], correct: true, expect: 'ok', why: 'Two fields with two different types [[need two type parameters]].' },
        { label: 'Add a bound: <code>struct Point&lt;T: Copy&gt;</code>', patch: [['struct Point<T> {', 'struct Point<T: Copy> {']], expect: 'E0308', why: 'A bound restricts T. It does not let one T be an integer and a float at the same time.' },
        { label: 'Add a default: <code>struct Point&lt;T = f64&gt;</code>', patch: [['struct Point<T> {', 'struct Point<T = f64> {']], expect: 'E0308', why: 'A default is used only when nothing decides T. Here the field values decide, and they disagree.' },
        { label: 'Require conversion: <code>struct Point&lt;T: Into&lt;f64&gt;&gt;</code>', patch: [['struct Point<T> {', 'struct Point<T: Into<f64>> {']], expect: 'E0308', why: 'The bound says a T can be converted. The compiler still needs one single T for both fields.' },
      ],
    },
    ex: {
      name: 'pair_swap', goal: 'Finish `Pair<A, B>`: `new` builds it, `swap` returns a `Pair<B, A>`, `first` returns a reference to the first value.',
      hint: '`swap(self)` moves the fields: `Pair { first: self.second, second: self.first }`.',
      starter: r`struct Pair<A, B> {
    first: A,
    second: B,
}

impl<A, B> Pair<A, B> {
    fn new(first: A, second: B) -> Self {
        todo!()
    }

    fn first(&self) -> &A {
        todo!()
    }

    fn swap(self) -> Pair<B, A> {
        todo!()
    }
}

fn main() {
    let p = Pair::new(1, "one").swap();
    println!("{} {}", p.first, p.second);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn new_and_first() {
        let p = Pair::new(7u8, "seven");
        assert_eq!(*p.first(), 7);
    }

    #[test]
    fn swap_changes_types() {
        let p = Pair::new(7u8, "seven").swap();
        assert_eq!(*p.first(), "seven");
        assert_eq!(p.second, 7u8);
    }
}
`,
      patch: [
        [r`    fn new(first: A, second: B) -> Self {
        todo!()
    }`, r`    fn new(first: A, second: B) -> Self {
        Pair { first, second }
    }`],
        [r`    fn first(&self) -> &A {
        todo!()
    }`, r`    fn first(&self) -> &A {
        &self.first
    }`],
        [r`    fn swap(self) -> Pair<B, A> {
        todo!()
    }`, r`    fn swap(self) -> Pair<B, A> {
        Pair { first: self.second, second: self.first }
    }`],
      ],
    },
    sum: {
      ask: 'When do you need two type parameters on a struct instead of one? What is the difference between Point<i32> and Point<f64>?',
      ref: 'With one parameter T, every field of type T must be the same type in a given value. If fields need different types [[you need a second parameter]] (T, U). Point<i32> and Point<f64> are two different types created from the same definition; each has its own layout, and they cannot be mixed.',
      points: ['one parameter means all those fields share one type', 'use a second parameter when fields differ', 'each concrete choice is a different type'],
    },
  },

  // ------------------------------------------------------------------ 1.4 generic enums
  {
    id: 'p4', brown: '10.1', title: 'Generic enums: Option and Result',
    focus: 'Option<T> and Result<T, E> are plain generic enums. A value that does not mention T still needs T to be known.',
    pre: [
      { id: 'a1', expect: { stdout: 'nothing\n' }, code: r`enum Maybe<T> {
    Just(T),
    Nothing,
}

fn main() {
    let x: Maybe<i32> = Maybe::Nothing;
    match x {
        Maybe::Just(v) => println!("{}", v),
        Maybe::Nothing => println!("nothing"),
    }
}
` },
      { id: 'a2', expect: 'E0282', code: r`fn main() {
    let n = None;
    println!("{}", n.is_some());
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: '5 hi\n' },
        code: r`enum Maybe<T> {
    Just(T),
    Nothing,
}

fn show<T: std::fmt::Display>(m: Maybe<T>) -> String {
    match m {
        Maybe::Just(v) => v.to_string(),
        Maybe::Nothing => String::from("-"),
    }
}

fn main() {
    println!("{} {}", show(Maybe::Just(5)), show(Maybe::Just("hi")));
}
`,
        ask: 'What does it print?',
        options: ['5 hi', 'It does not compile: one enum cannot hold an i32 in one place and a &str in another.', '- -'], answer: 0,
        say: '<code>Option&lt;T&gt;</code> in the standard library is exactly this: <code>enum Option&lt;T&gt; { Some(T), None }</code>. Each use picks its <code>T</code>. The enum is defined once.' },
      { id: 'c2', expect: 'E0282',
        code: r`fn main() {
    let r = Ok(1);
    match r {
        Ok(v) => println!("{}", v),
        Err(_) => println!("failed"),
    }
}
`,
        say: '<code>Result&lt;T, E&gt;</code> has two parameters. <code>Ok(1)</code> fixes <code>T</code> but nothing says what <code>E</code> is. Annotate: <code>let r: Result&lt;i32, String&gt; = Ok(1);</code>. Parameters that no value mentions [[must still be known]].' },
      { id: 'c3', expect: 'E0392',
        code: r`enum Either<L, R> {
    Left(L),
}

fn main() {
    let e: Either<i32, bool> = Either::Left(1);
    match e {
        Either::Left(v) => println!("{}", v),
    }
}
`,
        say: 'A type parameter that no field uses is an error (E0392). The compiler cannot know what the unused parameter means for layout or ownership. Fix: use it in a variant, or remove it. (<code>PhantomData&lt;R&gt;</code> is the escape hatch for marker types.)' },
    ],
    rules: [
      '<code>Option&lt;T&gt;</code> and <code>Result&lt;T, E&gt;</code> are ordinary generic enums, nothing magic.',
      'Declare the parameter after the enum name. Use it inside variants.',
      'Every parameter must be used in some variant, and must be knowable at the use site.',
      '<code>None</code> and <code>Ok(x)</code> alone [[often need a type annotation]].',
    ],
    interview: 'How would you write <code>Option</code> yourself? <code>enum Option&lt;T&gt; { Some(T), None }</code>. And why is it zero-cost for <code>Option&lt;&amp;T&gt;</code>? A reference can never be null, so <code>None</code> needs no extra tag.',
    bug: {
      id: 'b4', title: 'Bug · Where is T?',
      brief: 'The enum below uses <code>T</code> but the compiler cannot find it. Which fix is correct?',
      code: r`enum Maybe {
    Just(T),
    Nothing,
}

fn main() {
    let m = Maybe::Just(5);
    match m {
        Maybe::Just(v) => println!("{}", v),
        Maybe::Nothing => println!("nothing"),
    }
}
`,
      expect: 'E0412',
      options: [
        { label: 'Declare it after the name: <code>enum Maybe&lt;T&gt;</code>', patch: [['enum Maybe {', 'enum Maybe<T> {']], correct: true, expect: 'ok', why: 'A generic parameter must be declared in the angle brackets right after the name. Then the variants may use it.' },
        { label: 'Declare it on the variant: <code>Just&lt;T&gt;(T)</code>', patch: [['Just(T)', 'Just<T>(T)']], expect: 'err', why: 'Variants cannot declare parameters. Only the enum, struct, function or impl can.' },
        { label: 'Rename the parameter: <code>enum Maybe&lt;U&gt;</code>', patch: [['enum Maybe {', 'enum Maybe<U> {']], expect: 'err', why: 'The parameter is now called <code>U</code>, but the variant still uses <code>T</code>. <code>T</code> is still an unknown name.' },
        { label: 'Use a reference: <code>Just(&amp;T)</code>', patch: [['Just(T)', 'Just(&T)']], expect: 'err', why: 'A reference to <code>T</code> still needs <code>T</code> to be declared. It is still an unknown name.' },
      ],
    },
    ex: {
      name: 'either', goal: 'Implement `Either<L, R>`: `is_left`, `left` (an Option of the left value), and `flip` which swaps the sides.',
      hint: 'Use `match self { Either::Left(l) => ..., Either::Right(r) => ... }`. `flip` returns `Either<R, L>`.',
      starter: r`enum Either<L, R> {
    Left(L),
    Right(R),
}

impl<L, R> Either<L, R> {
    fn is_left(&self) -> bool {
        todo!()
    }

    fn left(self) -> Option<L> {
        todo!()
    }

    fn flip(self) -> Either<R, L> {
        todo!()
    }
}

fn main() {
    let e: Either<i32, &str> = Either::Left(3);
    println!("{}", e.is_left());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn is_left() {
        let a: Either<i32, &str> = Either::Left(1);
        let b: Either<i32, &str> = Either::Right("x");
        assert!(a.is_left());
        assert!(!b.is_left());
    }

    #[test]
    fn left_value() {
        let a: Either<i32, &str> = Either::Left(9);
        let b: Either<i32, &str> = Either::Right("x");
        assert_eq!(a.left(), Some(9));
        assert_eq!(b.left(), None);
    }

    #[test]
    fn flip_swaps() {
        let a: Either<i32, &str> = Either::Left(5);
        let f: Either<&str, i32> = a.flip();
        assert!(!f.is_left());
        assert_eq!(f.flip().left(), Some(5));
    }
}
`,
      patch: [
        [r`    fn is_left(&self) -> bool {
        todo!()
    }`, r`    fn is_left(&self) -> bool {
        matches!(self, Either::Left(_))
    }`],
        [r`    fn left(self) -> Option<L> {
        todo!()
    }`, r`    fn left(self) -> Option<L> {
        match self {
            Either::Left(l) => Some(l),
            Either::Right(_) => None,
        }
    }`],
        [r`    fn flip(self) -> Either<R, L> {
        todo!()
    }`, r`    fn flip(self) -> Either<R, L> {
        match self {
            Either::Left(l) => Either::Right(l),
            Either::Right(r) => Either::Left(r),
        }
    }`],
      ],
    },
    sum: {
      ask: 'How is Option<T> defined, and why does `let n = None;` or `let r = Ok(1);` often need a type annotation?',
      ref: 'Option<T> is a normal generic enum: enum Option<T> { Some(T), None }. Result<T, E> has two parameters. A value like None or Ok(1) does not tell the compiler every parameter (T for None, E for Ok), and nothing else in the code decides it, so [[you must annotate the type or use the turbofish]].',
      points: ['Option<T> = enum with Some(T) and None', 'Result has two parameters, T and E', 'the compiler needs every parameter to be known, so it asks for an annotation'],
    },
  },

  // ------------------------------------------------------------------ 1.5 generic methods
  {
    id: 'p5', brown: '10.1', title: 'Generic methods and specialised impls',
    focus: '<code>impl&lt;T&gt;</code> declares T for the whole block. Methods may add their own parameters. An impl for one concrete type gives that type extra methods.',
    pre: [
      { id: 'a1', expect: { stdout: '5\n' }, code: r`struct Point<T> {
    x: T,
    y: T,
}

impl<T> Point<T> {
    fn x(&self) -> &T {
        &self.x
    }
}

fn main() {
    let p = Point { x: 5, y: 10 };
    println!("{}", p.x());
}
` },
      { id: 'a2', expect: 'E0412', code: r`struct Point<T> {
    x: T,
    y: T,
}

impl Point<T> {
    fn x(&self) -> &T {
        &self.x
    }
}

fn main() {
    let p = Point { x: 5, y: 10 };
    println!("{}", p.x());
}
` },
    ],
    learn: [
      { id: 'c1', expect: 'E0599',
        code: r`struct Point<T> {
    x: T,
    y: T,
}

impl Point<f32> {
    fn distance_from_origin(&self) -> f32 {
        (self.x.powi(2) + self.y.powi(2)).sqrt()
    }
}

fn main() {
    let p = Point { x: 3.0_f64, y: 4.0_f64 };
    println!("{}", p.distance_from_origin());
}
`,
        say: '<code>impl Point&lt;f32&gt;</code> (no <code>&lt;T&gt;</code> after <code>impl</code>) defines a method only on <code>Point&lt;f32&gt;</code>. A <code>Point&lt;f64&gt;</code> does not have it. This is how you give [[one concrete type extra behaviour]].' },
      { id: 'c2', expect: { stdout: 'p3.x = 5, p3.y = c\n' },
        code: r`struct Point<X1, Y1> {
    x: X1,
    y: Y1,
}

impl<X1, Y1> Point<X1, Y1> {
    // X2 and Y2 belong to this method only.
    fn mixup<X2, Y2>(self, other: Point<X2, Y2>) -> Point<X1, Y2> {
        Point { x: self.x, y: other.y }
    }
}

fn main() {
    let p1 = Point { x: 5, y: 10.4 };
    let p2 = Point { x: "Hello", y: 'c' };
    let p3 = p1.mixup(p2);
    println!("p3.x = {}, p3.y = {}", p3.x, p3.y);
}
`,
        ask: 'Which parameters belong to the impl block and which to the method?',
        options: ['X1, Y1 belong to the impl block; X2, Y2 belong only to the method mixup.', 'All four belong to the impl block.', 'All four belong to the method.'], answer: 0,
        say: 'Parameters on <code>impl&lt;...&gt;</code> follow the struct definition. Parameters on <code>fn name&lt;...&gt;</code> [[exist only for that method call]]. They may differ, so <code>mixup</code> can take any other <code>Point</code>.' },
      { id: 'c3', expect: 'E0599',
        code: r`use std::fmt::Display;

struct Point<T> {
    x: T,
}

impl<T: Display> Point<T> {
    fn show(&self) -> String {
        format!("x = {}", self.x)
    }
}

fn main() {
    let p = Point { x: vec![1, 2] };
    println!("{}", p.show());
}
`,
        say: 'A bound on the <code>impl</code> block makes the method exist only for types that meet it. <code>Vec&lt;i32&gt;</code> has no <code>Display</code>, so <code>show</code> does not exist for <code>Point&lt;Vec&lt;i32&gt;&gt;</code>. The error is "method exists but trait bounds were not satisfied".' },
    ],
    rules: [
      '<code>impl&lt;T&gt; Point&lt;T&gt;</code>: the first <code>&lt;T&gt;</code> declares, the second uses.',
      '<code>impl Point&lt;f32&gt;</code> (no declaration) adds methods for [[that one concrete type only]].',
      'A method can have [[its own parameters]] (<code>fn mixup&lt;X2, Y2&gt;</code>) that differ from the struct\'s.',
      'Bounds on the impl block gate whole groups of methods.',
    ],
    interview: 'How do you give <code>Point&lt;f32&gt;</code> a method that <code>Point&lt;i32&gt;</code> does not have? A separate <code>impl Point&lt;f32&gt;</code> block.',
    bug: {
      id: 'b5', title: 'Bug · Mixing two points',
      brief: 'The method <code>mixup</code> must accept a point of <em>any</em> other types and return a point with <code>self.x</code> and <code>other.y</code>. Which change is correct?',
      code: r`struct Point<T, U> {
    x: T,
    y: U,
}

impl<T, U> Point<T, U> {
    fn mixup(self, other: Point<T, U>) -> Point<T, U> {
        Point { x: self.x, y: other.y }
    }
}

fn main() {
    let p1 = Point { x: 5, y: 10.4 };
    let p2 = Point { x: "Hello", y: 'c' };
    let p3 = p1.mixup(p2);
    println!("p3.x = {}, p3.y = {}", p3.x, p3.y);
}
`,
      expect: 'E0308',
      options: [
        { label: 'Give the method its own parameters: <code>fn mixup&lt;X2, Y2&gt;(self, other: Point&lt;X2, Y2&gt;) -&gt; Point&lt;T, Y2&gt;</code>', patch: [['fn mixup(self, other: Point<T, U>) -> Point<T, U> {', 'fn mixup<X2, Y2>(self, other: Point<X2, Y2>) -> Point<T, Y2> {']], correct: true, expect: 'ok', why: 'The struct\'s T and U are fixed by <code>self</code>. The other point needs fresh parameters, and the result mixes T with Y2.' },
        { label: 'Add a bound to the impl: <code>impl&lt;T: Clone, U&gt;</code>', patch: [['impl<T, U> Point<T, U> {', 'impl<T: Clone, U> Point<T, U> {']], expect: 'E0308', why: 'A bound adds a requirement. It does not allow a different type for <code>other</code>.' },
        { label: 'Use placeholders: <code>other: Point&lt;_, _&gt;</code>', patch: [['other: Point<T, U>) -> Point<T, U>', 'other: Point<_, _>) -> Point<T, U>']], expect: 'err', why: '<code>_</code> is not allowed in a function signature. Signatures must be fully written.' },
        { label: 'Return the other point: <code>-&gt; Point&lt;T, U&gt;</code> with <code>other</code>', patch: [['Point { x: self.x, y: other.y }', 'other']], expect: 'E0308', why: 'That returns a point of the wrong type, and the intended result (self.x with other.y) is gone.' },
      ],
    },
    ex: {
      name: 'stack', goal: 'Build `Stack<T>`: `new`, `push`, `pop`, `peek` (a reference to the top) and `len`. Then add `sum` that exists only for `Stack<i32>`.',
      hint: 'Use a `Vec<T>` inside. `peek` is `self.items.last()`. The `sum` method goes in `impl Stack<i32>` (no `<T>`).',
      starter: r`struct Stack<T> {
    items: Vec<T>,
}

impl<T> Stack<T> {
    fn new() -> Self {
        todo!()
    }

    fn push(&mut self, item: T) {
        todo!()
    }

    fn pop(&mut self) -> Option<T> {
        todo!()
    }

    fn peek(&self) -> Option<&T> {
        todo!()
    }

    fn len(&self) -> usize {
        todo!()
    }
}

// TODO: a method that exists only for Stack<i32>.
// fn sum(&self) -> i32

fn main() {
    let mut s = Stack::new();
    s.push(1);
    println!("{:?}", s.peek());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn push_pop_peek() {
        let mut s = Stack::new();
        s.push("a");
        s.push("b");
        assert_eq!(s.peek(), Some(&"b"));
        assert_eq!(s.pop(), Some("b"));
        assert_eq!(s.len(), 1);
    }

    #[test]
    fn sum_for_ints() {
        let mut s = Stack::new();
        s.push(4);
        s.push(6);
        assert_eq!(s.sum(), 10);
    }
}
`,
      patch: [
        [r`    fn new() -> Self {
        todo!()
    }`, r`    fn new() -> Self {
        Stack { items: Vec::new() }
    }`],
        [r`    fn push(&mut self, item: T) {
        todo!()
    }`, r`    fn push(&mut self, item: T) {
        self.items.push(item);
    }`],
        [r`    fn pop(&mut self) -> Option<T> {
        todo!()
    }`, r`    fn pop(&mut self) -> Option<T> {
        self.items.pop()
    }`],
        [r`    fn peek(&self) -> Option<&T> {
        todo!()
    }`, r`    fn peek(&self) -> Option<&T> {
        self.items.last()
    }`],
        [r`    fn len(&self) -> usize {
        todo!()
    }`, r`    fn len(&self) -> usize {
        self.items.len()
    }`],
        [r`// TODO: a method that exists only for Stack<i32>.
// fn sum(&self) -> i32`, r`impl Stack<i32> {
    fn sum(&self) -> i32 {
        let mut total = 0;
        for i in 0..self.items.len() {
            total += self.items[i];
        }
        total
    }
}`],
      ],
    },
    sum: {
      ask: 'Explain the difference between `impl<T> Point<T>` and `impl Point<f32>`. When would you write each?',
      ref: 'impl<T> Point<T> declares a type parameter and defines methods for every Point<T>. impl Point<f32> has no declaration: it defines methods only for Point<f32>, so other instantiations like Point<i32> do not get them. Use the first for [[behaviour that works for any T]], the second for behaviour that [[only makes sense for one concrete type]] (for example distance using f32 math).',
      points: ['impl<T> declares T and applies to all instantiations', 'impl Point<f32> applies only to that concrete type', 'use the specialised impl for type-specific behaviour'],
    },
  },

  // ------------------------------------------------------------------ 1.6 monomorphization
  {
    id: 'p6', brown: '10.1', title: 'Performance: monomorphization',
    focus: 'Generics cost nothing at run time. The compiler makes one real copy per type you use, so you pay in code size and compile time instead.',
    pre: [
      { id: 'a1', expect: 'E0308', code: r`fn id<T>(x: T) -> T {
    x
}

fn main() {
    let f = id;
    println!("{}", f(1));
    println!("{}", f("a"));
}
` },
      { id: 'a2', expect: 'ok', symCheck: ['twice_value', 2],
        ask: 'The compiler generates machine code for `twice_value` once per type used. How many copies does this program contain?',
        options: ['1 copy, shared', '2 copies: one for i32, one for f64', '3 copies, one per call'], answer: 1,
        code: r`fn twice_value<T: std::ops::Add<Output = T> + Copy>(x: T) -> T {
    x + x
}

fn main() {
    println!("{}", twice_value(2));
    println!("{}", twice_value(21));
    println!("{}", twice_value(1.5));
}
` },
    ],
    learn: [
      { id: 'c1', expect: 'ok', symCheck: ['biggest_of', 2],
        code: r`fn biggest_of<T: PartialOrd + Copy>(a: T, b: T) -> T {
    if a > b { a } else { b }
}

fn main() {
    println!("{}", biggest_of(3, 9));
    println!("{}", biggest_of('a', 'z'));
}
`,
        ask: 'At run time, how does `biggest_of::<i32>` compare to a hand-written `biggest_i32`?',
        options: ['Same machine code: the compiler wrote that copy for you. Zero extra cost.', 'Slower: it checks the type on every call.', 'Slower: the value is boxed.'], answer: 0,
        say: 'This is <b>monomorphization</b>: the compiler replaces <code>T</code> with each real type and compiles a normal function for it. No type tags, no boxing, no lookup at run time. The result [[runs as fast as code you duplicated by hand]] for each type.' },
      { id: 'c2', expect: 'ok', symCheck: ['describe_it', 4],
        code: r`fn describe_it<T: std::fmt::Debug>(x: T) -> String {
    format!("{:?}", x)
}

fn main() {
    println!("{}", describe_it(1u8));
    println!("{}", describe_it(2u16));
    println!("{}", describe_it('c'));
    println!("{}", describe_it("s"));
    println!("{}", describe_it(3u8));
}
`,
        ask: 'Five calls, four different types. How many copies of `describe_it` exist?',
        options: ['5, one per call', '4, one per type', '1'], answer: 1,
        say: '[[One copy per <i>type</i>, not per call]]. The price: binary size and compile time grow with the number of distinct types. In a tight program (Solana, embedded) count the instantiations of hot generic helpers.' },
      { id: 'c3', expect: 'ok', symCheck: ['show_wrapped', 2],
        code: r`struct Wrap<T> {
    value: T,
}

impl<T: std::fmt::Display> Wrap<T> {
    fn show_wrapped(&self) -> String {
        format!("<{}>", self.value)
    }
}

fn main() {
    let a = Wrap { value: 1 };
    let b = Wrap { value: "two" };
    println!("{}", a.show_wrapped());
    println!("{}", b.show_wrapped());
}
`,
        ask: 'The method `show_wrapped` is used with two types. How many copies of it does the compiler make?',
        options: ['1, shared by both types.', '2, one for Wrap<i32> and one for Wrap<&str>.', '0, it is inlined away.'], answer: 1,
        say: 'The compiler makes one copy of <code>show_wrapped</code> for each type it is used with, here <code>Wrap&lt;i32&gt;</code> and <code>Wrap&lt;&amp;str&gt;</code>. Same rule as the functions above: one copy per <i>type</i>, not per call.' },
    ],
    rules: [
      'Generics are monomorphized: the compiler makes [[a real, separate copy for each concrete type]] used.',
      '[[Cost at run time: zero]]. Cost elsewhere: binary size and compile time.',
      'One copy per <i>type</i> used, not per call.',
      'The compiler checks each generic call against its bounds. A type without the bound is a compile error.',
    ],
    interview: 'What does "zero-cost abstraction" mean for generics? Monomorphization: same speed as hand-written code, paid for in code size and compile time.',
    bug: {
      id: 'b6', title: 'Bug · Make a default value',
      brief: 'The function must work for any type that has a "default" value. Which fix is correct?',
      code: r`fn make<T>() -> T {
    Default::default()
}

fn main() {
    let a: u32 = make();
    let b: String = make();
    println!("{} {:?}", a, b);
}
`,
      expect: 'E0277',
      options: [
        { label: 'Add <code>T: Default</code>', patch: [['fn make<T>()', 'fn make<T: Default>()']], correct: true, expect: 'ok', why: '<code>Default::default()</code> needs <code>T: Default</code>. With it, the compiler writes <code>make::&lt;u32&gt;</code> and <code>make::&lt;String&gt;</code>.' },
        { label: 'Add <code>T: Clone</code>', patch: [['fn make<T>()', 'fn make<T: Clone>()']], expect: 'E0277', why: '<code>Clone</code> copies an existing value. There is no value to copy here.' },
        { label: 'Add <code>T: From&lt;u8&gt;</code>', patch: [['fn make<T>()', 'fn make<T: From<u8>>()']], expect: 'E0277', why: 'Converting from a <code>u8</code> is another ability. <code>Default::default()</code> still needs <code>Default</code>.' },
        { label: 'Add <code>T: Sized</code>', patch: [['fn make<T>()', 'fn make<T: Sized>()']], expect: 'E0277', why: 'Type parameters are already <code>Sized</code> by default. It adds nothing.' },
      ],
    },
    ex: {
      name: 'bytes_used', goal: 'Return how many bytes `count` values of type `T` take: `count * size_of::<T>()`. Then check it for u8, u32, u64 and a 3-byte array.',
      hint: '`std::mem::size_of::<T>()` is evaluated per instantiation. That is monomorphization at work.',
      starter: r`use std::mem::size_of;

// How many bytes do count values of type T take?
fn bytes_used<T>(count: usize) -> usize {
    todo!()
}

fn main() {
    println!("{}", bytes_used::<u32>(10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn small_types() {
        assert_eq!(bytes_used::<u8>(10), 10);
        assert_eq!(bytes_used::<u32>(10), 40);
    }

    #[test]
    fn wide_and_array() {
        assert_eq!(bytes_used::<u64>(3), 24);
        assert_eq!(bytes_used::<[u8; 3]>(4), 12);
    }
}
`,
      patch: [[r`fn bytes_used<T>(count: usize) -> usize {
    todo!()
}`, r`fn bytes_used<T>(count: usize) -> usize {
    count * size_of::<T>()
}`]],
    },
    sum: {
      ask: 'What is monomorphization, and what does it cost you? Say it in terms of run time and program size.',
      ref: 'Monomorphization means the compiler turns generic code into [[a separate concrete copy for each type]] it is used with, so calls are direct and can be inlined: no run-time cost. The cost is [[b:bigger binary size and longer compile time]] (one copy per type used).',
      points: ['generic code is copied per concrete type at compile time', 'no run-time cost; cost is binary size and compile time', 'one copy per type used, not per call'],
    },
  },
];
