// PARKED 2026-11-12 by build-shared.js --write-parked: everything the SHARED ch10 build cuts (spare predict cards, the bug card and the exercises of a merged half,
// easy and hard exercises where a ladder exists, the cards that became twin sources). The old files lesson-m*.js and exercises-m2.js still hold all of it unchanged.
// `parked.predict[part]` = cards cut from the lesson path; `twinSources[part]` = the spare card each twin was copied from; `merged` = old ids per new part.
module.exports = {
 "predict": {
  "p1": [
   {
    "from": "p1",
    "id": "a1",
    "code": "fn largest(list: &[i32]) -> &i32 {\n    let mut best = &list[0];\n    for x in list {\n        if x > best {\n            best = x;\n        }\n    }\n    best\n}\n\nfn main() {\n    let chars = vec!['y', 'm', 'a', 'q'];\n    println!(\"{}\", largest(&chars));\n}\n",
    "expect": "E0308",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p1",
    "id": "c1",
    "code": "fn largest_i32(list: &[i32]) -> &i32 {\n    let mut best = &list[0];\n    for x in list {\n        if x > best {\n            best = x;\n        }\n    }\n    best\n}\n\nfn largest_char(list: &[char]) -> &char {\n    let mut best = &list[0];\n    for x in list {\n        if x > best {\n            best = x;\n        }\n    }\n    best\n}\n\nfn main() {\n    println!(\"{}\", largest_i32(&[34, 50, 25, 100, 65]));\n    println!(\"{}\", largest_char(&['y', 'm', 'a', 'q']));\n}\n",
    "expect": {
     "stdout": "100\ny\n"
    },
    "ask": "This compiles and runs. What is the real problem with it?",
    "options": [
     "It is slower than a generic version.",
     "The same logic is written twice, so every fix must be made twice, and one copy can be forgotten.",
     "Rust 2021 does not allow two similar functions."
    ],
    "answer": 1,
    "say": "Nothing is wrong with the result. The cost is in maintenance: two bodies that must stay identical. When the only difference is the type, that is a generic function waiting to be written."
   },
   {
    "from": "p1",
    "id": "c2",
    "code": "// Step 1: spot the duplicate. Step 2: pull it into one function\n// whose signature shows the input and output. Step 3: call it from both places.\nfn largest(list: &[i32]) -> &i32 {\n    let mut best = &list[0];\n    for x in list {\n        if x > best {\n            best = x;\n        }\n    }\n    best\n}\n\nfn main() {\n    println!(\"{}\", largest(&[34, 50, 25, 100, 65]));\n    println!(\"{}\", largest(&[102, 34, 6000, 89, 54, 2, 43, 8]));\n}\n",
    "expect": {
     "stdout": "100\n6000\n"
    },
    "ask": "Which order of steps does the Rust Book use to remove duplication?",
    "options": [
     "Find the duplicate code, extract it into a function (inputs and outputs in the signature), replace each copy with a call.",
     "Copy the function once more and rename it for the new type.",
     "Turn the code into a macro first, then decide."
    ],
    "answer": 0,
    "say": "The same three steps work for types. Extract a function to remove duplicated code. Then make the type a parameter to remove duplicated types. Generics are the second step of the same idea."
   },
   {
    "from": "p2",
    "id": "a1",
    "code": "fn largest<T: PartialOrd>(list: &[T]) -> T {\n    let mut largest = list[0];\n    for &item in list {\n        if item > largest {\n            largest = item;\n        }\n    }\n    largest\n}\n\nfn main() {\n    println!(\"{}\", largest(&[3, 9, 4]));\n}\n",
    "expect": "err",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p2",
    "id": "a2",
    "code": "fn pair<T>(a: T, b: T) -> (T, T) {\n    (a, b)\n}\n\nfn main() {\n    let p = pair(1, \"x\");\n    println!(\"{}\", p.0);\n}\n",
    "expect": "E0308",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p2",
    "id": "c2",
    "code": "fn main() {\n    let n = \"42\".parse().unwrap();\n    println!(\"{}\", n);\n}\n",
    "expect": "err:type annotations needed",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "Rust fills in `T` from the arguments and from how you use the result. If nothing decides it, the compiler refuses to guess. Tell it: `\"42\".parse::<i32>()` (turbofish) or `let n: i32 = ...`.",
    "autoOptions": true
   },
   {
    "from": "p2",
    "id": "c3",
    "code": "fn swap<A, B>(a: A, b: B) -> (B, A) {\n    (b, a)\n}\n\nfn main() {\n    let (s, n) = swap(7, \"seven\");\n    println!(\"{} {}\", s, n);\n}\n",
    "expect": {
     "stdout": "seven 7\n"
    },
    "ask": "What is the type of `s`?",
    "options": [
     "&str",
     "i32",
     "A"
    ],
    "answer": 0,
    "say": "Different letters are independent parameters. The same letter means the same type: that is why `pair(1, \"x\")` with a single `T` failed. The tuple comes back as `(B, A)`, so `s` is the `&str`."
   }
  ],
  "p3": [
   {
    "from": "p3",
    "id": "a1",
    "code": "struct Point<T> {\n    x: T,\n    y: T,\n}\n\nfn main() {\n    let p = Point { x: 5, y: 4.0 };\n    println!(\"{}\", p.x);\n}\n",
    "expect": "E0308",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p3",
    "id": "a2",
    "code": "struct Point<T, U> {\n    x: T,\n    y: U,\n}\n\nfn main() {\n    let p = Point { x: 5, y: 4.0 };\n    println!(\"{} {}\", p.x, p.y);\n}\n",
    "expect": {
     "stdout": "5 4\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p3",
    "id": "c3",
    "code": "struct Point<T, U> {\n    x: T,\n    y: U,\n}\n\nfn main() {\n    let p: Point<u8, &str> = Point { x: 1, y: \"a\" };\n    println!(\"{} {}\", p.x, p.y);\n}\n",
    "expect": {
     "stdout": "1 a\n"
    },
    "ask": "Why are there two parameters here?",
    "options": [
     "So x and y may have different types.",
     "Because Rust requires one parameter per field.",
     "To make the struct bigger in memory."
    ],
    "answer": 0,
    "say": "Use more parameters only when fields need to differ. Too many parameters make the code hard to read: if you need lots, the type is probably too big and should be split."
   },
   {
    "from": "p4",
    "id": "a1",
    "code": "enum Maybe<T> {\n    Just(T),\n    Nothing,\n}\n\nfn main() {\n    let x: Maybe<i32> = Maybe::Nothing;\n    match x {\n        Maybe::Just(v) => println!(\"{}\", v),\n        Maybe::Nothing => println!(\"nothing\"),\n    }\n}\n",
    "expect": {
     "stdout": "nothing\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p4",
    "id": "a2",
    "code": "fn main() {\n    let n = None;\n    println!(\"{}\", n.is_some());\n}\n",
    "expect": "E0282",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p4",
    "id": "c1",
    "code": "enum Maybe<T> {\n    Just(T),\n    Nothing,\n}\n\nfn show<T: std::fmt::Display>(m: Maybe<T>) -> String {\n    match m {\n        Maybe::Just(v) => v.to_string(),\n        Maybe::Nothing => String::from(\"-\"),\n    }\n}\n\nfn main() {\n    println!(\"{} {}\", show(Maybe::Just(5)), show(Maybe::Just(\"hi\")));\n}\n",
    "expect": {
     "stdout": "5 hi\n"
    },
    "ask": "What does it print?",
    "options": [
     "5 hi",
     "It does not compile: one enum cannot hold an i32 in one place and a &str in another.",
     "- -"
    ],
    "answer": 0,
    "say": "`Option<T>` in the standard library is exactly this: `enum Option<T> { Some(T), None }`. Each use picks its `T`. The enum is defined once."
   },
   {
    "from": "p4",
    "id": "c3",
    "code": "enum Either<L, R> {\n    Left(L),\n}\n\nfn main() {\n    let e: Either<i32, bool> = Either::Left(1);\n    match e {\n        Either::Left(v) => println!(\"{}\", v),\n    }\n}\n",
    "expect": "E0392",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "A type parameter that no field uses is an error (E0392). The compiler cannot know what the unused parameter means for layout or ownership. Fix: use it in a variant, or remove it. (`PhantomData<R>` is the escape hatch for marker types.)",
    "autoOptions": true
   }
  ],
  "p5": [
   {
    "from": "p5",
    "id": "a1",
    "code": "struct Point<T> {\n    x: T,\n    y: T,\n}\n\nimpl<T> Point<T> {\n    fn x(&self) -> &T {\n        &self.x\n    }\n}\n\nfn main() {\n    let p = Point { x: 5, y: 10 };\n    println!(\"{}\", p.x());\n}\n",
    "expect": {
     "stdout": "5\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p5",
    "id": "a2",
    "code": "struct Point<T> {\n    x: T,\n    y: T,\n}\n\nimpl Point<T> {\n    fn x(&self) -> &T {\n        &self.x\n    }\n}\n\nfn main() {\n    let p = Point { x: 5, y: 10 };\n    println!(\"{}\", p.x());\n}\n",
    "expect": "E0412",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   }
  ],
  "p6": [
   {
    "from": "p6",
    "id": "a1",
    "code": "fn id<T>(x: T) -> T {\n    x\n}\n\nfn main() {\n    let f = id;\n    println!(\"{}\", f(1));\n    println!(\"{}\", f(\"a\"));\n}\n",
    "expect": "E0308",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p6",
    "id": "a2",
    "code": "fn twice_value<T: std::ops::Add<Output = T> + Copy>(x: T) -> T {\n    x + x\n}\n\nfn main() {\n    println!(\"{}\", twice_value(2));\n    println!(\"{}\", twice_value(21));\n    println!(\"{}\", twice_value(1.5));\n}\n",
    "expect": "ok",
    "ask": "The compiler generates machine code for `twice_value` once per type used. How many copies does this program contain?",
    "options": [
     "1 copy, shared",
     "2 copies: one for i32, one for f64",
     "3 copies, one per call"
    ],
    "answer": 1,
    "say": "",
    "symCheck": [
     "twice_value",
     2
    ]
   }
  ],
  "p7": [
   {
    "from": "p7",
    "id": "a2",
    "code": "mod greet {\n    pub trait Hello {\n        fn hi(&self) -> String;\n    }\n\n    impl Hello for i32 {\n        fn hi(&self) -> String {\n            format!(\"hi {}\", self)\n        }\n    }\n}\n\nfn main() {\n    println!(\"{}\", 5i32.hi());\n}\n",
    "expect": "E0599",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p7",
    "id": "c2",
    "code": "trait Zero {\n    fn zero() -> Self;\n}\n\nimpl Zero for i32 {\n    fn zero() -> Self {\n        0\n    }\n}\n\nimpl Zero for f64 {\n    fn zero() -> Self {\n        0.0\n    }\n}\n\nfn main() {\n    let a = i32::zero();\n    let b = <f64 as Zero>::zero();\n    println!(\"{} {}\", a, b);\n}\n",
    "expect": {
     "stdout": "0 0\n"
    },
    "ask": "This trait has no `self`. How does Rust know which `zero()` to run?",
    "options": [
     "You name the type: i32::zero() or <f64 as Zero>::zero(). The type picks the impl.",
     "It cannot: traits may only contain methods with self.",
     "It runs the first impl it finds."
    ],
    "answer": 0,
    "say": "Traits can hold associated functions without `self` (constructors like `Default::default()`). The fully qualified form `<Type as Trait>::name` is how you disambiguate."
   }
  ],
  "p8": [
   {
    "from": "p8",
    "id": "a2",
    "code": "trait Summary {\n    fn summarize(&self) -> String;\n}\n\nimpl Summary for Vec<i32> {\n    fn summarize(&self) -> String {\n        format!(\"{} items\", self.len())\n    }\n}\n\nfn main() {\n    println!(\"{}\", vec![1, 2, 3].summarize());\n}\n",
    "expect": {
     "stdout": "3 items\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p8",
    "id": "c3",
    "code": "use std::fmt;\n\nstruct Wrapper(Vec<String>);\n\nimpl fmt::Display for Wrapper {\n    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {\n        write!(f, \"[{}]\", self.0.join(\", \"))\n    }\n}\n\nfn main() {\n    let w = Wrapper(vec![String::from(\"hello\"), String::from(\"world\")]);\n    println!(\"w = {w}\");\n}\n",
    "expect": {
     "stdout": "w = [hello, world]\n"
    },
    "ask": "What is this pattern called, and what does it cost?",
    "options": [
     "The newtype pattern. Cost: you reach the inner value through self.0, or forward the methods you need.",
     "Inheritance: Wrapper becomes a Vec.",
     "A macro expansion done at compile time."
    ],
    "answer": 0,
    "say": "A tuple struct with one field is a new, local type, so you may implement foreign traits on it. It costs nothing at run time (same layout). The price is ergonomics: `Wrapper` does not automatically get `Vec`'s methods."
   }
  ],
  "p9": [
   {
    "from": "p9",
    "id": "a1",
    "code": "trait Summary {\n    fn summarize(&self) -> String {\n        String::from(\"(Read more...)\")\n    }\n}\n\nstruct NewsArticle;\n\nimpl Summary for NewsArticle {}\n\nfn main() {\n    println!(\"{}\", NewsArticle.summarize());\n}\n",
    "expect": {
     "stdout": "(Read more...)\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p9",
    "id": "a2",
    "code": "trait Summary {\n    fn author(&self) -> String;\n\n    fn summarize(&self) -> String {\n        format!(\"(Read more from {}...)\", self.author())\n    }\n}\n\nstruct Tweet {\n    username: String,\n}\n\nimpl Summary for Tweet {}\n\nfn main() {\n    let t = Tweet { username: String::from(\"horse\") };\n    println!(\"{}\", t.summarize());\n}\n",
    "expect": "E0046",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p9",
    "id": "c4",
    "code": "struct Celsius(f64);\nstruct Fahrenheit(f64);\n\nimpl From<Celsius> for Fahrenheit {\n    fn from(c: Celsius) -> Fahrenheit {\n        Fahrenheit(c.0 * 9.0 / 5.0 + 32.0)\n    }\n}\n\nfn main() {\n    let a = Fahrenheit::from(Celsius(100.0));\n    let b: Fahrenheit = Celsius(0.0).into();\n    println!(\"{} {}\", a.0, b.0);\n}\n",
    "expect": {
     "stdout": "212 32\n"
    },
    "ask": "The impl wrote only `from`, yet `.into()` also works. Why?",
    "options": [
     "Std has a rule: wherever `From` exists, `Into` exists too. You write one, you get both.",
     "Every type has an `into` method.",
     "Tuple structs convert into each other on their own.",
     "It does not work: the second line fails to compile."
    ],
    "answer": 0,
    "say": "`impl From<Celsius> for Fahrenheit` reads: a Fahrenheit can be made from a Celsius. You write the one method `from`. Std adds the matching `into` on Celsius. It is the same idea as defaults: write the minimum, get more for free."
   }
  ],
  "p10": [
   {
    "from": "p10",
    "id": "a1",
    "code": "trait Summary {\n    fn summarize(&self) -> String;\n}\n\nstruct Tweet {\n    user: String,\n    text: String,\n}\n\nimpl Summary for Tweet {\n    fn summarize(&self) -> String {\n        format!(\"{}: {}\", self.user, self.text)\n    }\n}\n\nfn notify(item: &impl Summary) {\n    println!(\"Breaking! {}\", item.summarize());\n}\n\nfn main() {\n    let t = Tweet { user: String::from(\"ann\"), text: String::from(\"hi\") };\n    notify(&t);\n}\n",
    "expect": {
     "stdout": "Breaking! ann: hi\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p10",
    "id": "c3",
    "code": "trait Summary {\n    fn summarize(&self) -> String;\n}\n\nstruct Tweet {\n    user: String,\n}\n\nimpl Summary for Tweet {\n    fn summarize(&self) -> String {\n        format!(\"@{}\", self.user)\n    }\n}\n\nfn consume(item: impl Summary) -> String {\n    item.summarize()\n}\n\nfn main() {\n    let t = Tweet { user: String::from(\"ann\") };\n    let s = consume(t);\n    println!(\"{} {}\", s, t.user);\n}\n",
    "expect": "E0382",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "Taking `impl Summary` by value moves the argument in. To keep using it afterwards, take `&impl Summary`. Traits do not change ownership rules.",
    "autoOptions": true
   }
  ],
  "p11": [
   {
    "from": "p11",
    "id": "a2",
    "code": "use std::fmt::{Debug, Display};\n\nfn some_function<T, U>(t: &T, u: &U) -> String\nwhere\n    T: Display + Clone,\n    U: Clone + Debug,\n{\n    format!(\"{} {:?}\", t, u)\n}\n\nfn main() {\n    println!(\"{}\", some_function(&1, &\"x\"));\n}\n",
    "expect": {
     "stdout": "1 \"x\"\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p11",
    "id": "c2",
    "code": "use std::fmt::Debug;\n\nfn show_all<T>(items: &[T]) -> String\nwhere\n    Vec<T>: Debug,\n    T: Clone,\n{\n    format!(\"{:?}\", items.to_vec())\n}\n\nfn main() {\n    println!(\"{}\", show_all(&[1, 2]));\n}\n",
    "expect": {
     "stdout": "[1, 2]\n"
    },
    "ask": "Why does this one need a where clause?",
    "options": [
     "The bound is on Vec<T>, not on a bare parameter. Inline <T: ...> syntax cannot say that.",
     "where clauses are faster.",
     "Debug cannot be written inline."
    ],
    "answer": 0,
    "say": "`where` is mostly a readability tool: it keeps the signature short when bounds pile up. It can also state bounds that inline syntax cannot, like `Vec<T>: Debug` or bounds on associated types."
   }
  ],
  "p12": [
   {
    "from": "p12",
    "id": "a1",
    "code": "trait Summary {\n    fn summarize(&self) -> String;\n}\n\nstruct Tweet(String);\n\nimpl Summary for Tweet {\n    fn summarize(&self) -> String {\n        format!(\"tweet: {}\", self.0)\n    }\n}\n\nfn make() -> impl Summary {\n    Tweet(String::from(\"hi\"))\n}\n\nfn main() {\n    println!(\"{}\", make().summarize());\n}\n",
    "expect": {
     "stdout": "tweet: hi\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p12",
    "id": "a2",
    "code": "trait Summary {\n    fn summarize(&self) -> String;\n}\n\nstruct Tweet(String);\nstruct Note(String);\n\nimpl Summary for Tweet {\n    fn summarize(&self) -> String {\n        format!(\"tweet: {}\", self.0)\n    }\n}\n\nfn make() -> impl Summary {\n    Note(String::from(\"hi\"))\n}\n\nfn main() {\n    println!(\"{}\", make().summarize());\n}\n",
    "expect": "E0277",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p12",
    "id": "c4",
    "code": "trait Summary {\n    fn summarize(&self) -> String;\n}\n\nstruct Tweet {\n    username: String,\n    content: String,\n}\n\nstruct NewsArticle {\n    headline: String,\n    location: String,\n}\n\nimpl Summary for Tweet {\n    fn summarize(&self) -> String {\n        format!(\"{}: {}\", self.username, self.content)\n    }\n}\n\nimpl Summary for NewsArticle {\n    fn summarize(&self) -> String {\n        format!(\"{} ({})\", self.headline, self.location)\n    }\n}\n\nfn latest_tweet() -> impl Summary {\n    Tweet {\n        username: String::from(\"ann\"),\n        content: String::from(\"hello\"),\n    }\n}\n\nfn latest_news() -> impl Summary {\n    NewsArticle {\n        headline: String::from(\"Rust 2026\"),\n        location: String::from(\"Oslo\"),\n    }\n}\n\nfn main() {\n    println!(\"{}\", latest_tweet().summarize());\n    println!(\"{}\", latest_news().summarize());\n}\n",
    "expect": {
     "stdout": "ann: hello\nRust 2026 (Oslo)\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "Each function returns one type, so this is fine. The rule is per function, not per program. Two different functions may hide two different types behind the same trait.",
    "autoOptions": true
   }
  ],
  "p13": [
   {
    "from": "p13",
    "id": "a2",
    "code": "use std::fmt::Display;\n\nstruct Tag<T>(T);\n\nimpl<T: Display> Tag<T> {\n    fn tagged(&self) -> String {\n        format!(\"#{}\", self.0)\n    }\n}\n\nfn main() {\n    println!(\"{} {}\", Tag(7).tagged(), Tag(\"rust\").tagged());\n}\n",
    "expect": {
     "stdout": "#7 #rust\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p13",
    "id": "c3",
    "code": "use std::fmt;\n\nstruct Point {\n    x: i32,\n    y: i32,\n}\n\n// Point only has Display. Nobody wrote anything called ToString for it.\nimpl fmt::Display for Point {\n    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {\n        write!(f, \"({}, {})\", self.x, self.y)\n    }\n}\n\nfn main() {\n    let p = Point { x: 1, y: 2 };\n    let text: String = p.to_string();\n    println!(\"{}\", text);\n}\n",
    "expect": {
     "stdout": "(1, 2)\n"
    },
    "ask": "`Point` only wrote `Display`, yet `p.to_string()` works. Why?",
    "options": [
     "std has a blanket impl: every type that has Display also gets ToString.",
     "Rust adds to_string to every struct as a built-in.",
     "to_string only works on numbers, so this is a mistake."
    ],
    "answer": 0,
    "say": "This is a blanket impl you already use. std says: every type that has `Display` gets `ToString`. So `.to_string()` works on anything you can print with `{}`: numbers, text, and your own types once they have `Display`."
   },
   {
    "from": "p13",
    "id": "c2",
    "code": "trait Named {\n    fn name(&self) -> String;\n}\n\ntrait Describe {\n    fn describe(&self) -> String;\n}\n\nstruct Dog;\n\nimpl Named for Dog {\n    fn name(&self) -> String {\n        String::from(\"Rex\")\n    }\n}\n\nimpl<T: Named> Describe for T {\n    fn describe(&self) -> String {\n        format!(\"this is {}\", self.name())\n    }\n}\n\nimpl Describe for Dog {\n    fn describe(&self) -> String {\n        String::from(\"a dog\")\n    }\n}\n\nfn main() {}\n",
    "expect": "E0119",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "`Dog` has `Named`, so the blanket impl already gives it `Describe`. Writing `impl Describe for Dog` adds a second impl for the same type. Two impls that both fit one type are rejected (E0119): rustc would not know which one to run. Fix: keep only one of them.",
    "autoOptions": true
   }
  ],
  "p14": [
   {
    "from": "p14",
    "id": "a2",
    "code": "fn main() {\n    let x = 5;\n    let r;\n    {\n        r = &x;\n    }\n    println!(\"r: {r}\");\n}\n",
    "expect": {
     "stdout": "r: 5\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p14",
    "id": "c2",
    "code": "fn no_dangle() -> String {\n    let s = String::from(\"hello\");\n    s\n}\n\nfn main() {\n    let s = no_dangle();\n    println!(\"{s}\");\n}\n",
    "expect": {
     "stdout": "hello\n"
    },
    "ask": "How does returning the String fix the problem?",
    "options": [
     "Ownership moves out to the caller, so the value is not dropped at the end of the function.",
     "The String is copied into a global area.",
     "The compiler extends the life of s."
    ],
    "answer": 0,
    "say": "If a function creates a value, it should return it (move), not a reference to it. This is the usual fix for \"returns a reference to a local\"."
   },
   {
    "from": "p14",
    "id": "c3",
    "code": "fn main() {\n    let len;\n    {\n        let s = String::from(\"hello\");\n        len = s.len();\n    }\n    println!(\"{}\", len);\n}\n",
    "expect": {
     "stdout": "5\n"
    },
    "ask": "s is dropped at the closing brace, but len is used after. Why is this fine?",
    "options": [
     "len is a plain usize copied out. It does not borrow s.",
     "The compiler keeps s alive.",
     "It is not fine: it fails to compile."
    ],
    "answer": 0,
    "say": "A dangling reference needs a reference. Copying a number out of a value that later dies is always safe. Only a live borrow of a dead value is rejected."
   },
   {
    "from": "p15",
    "id": "a1",
    "code": "fn main() {\n    let r: &i32;\n    {\n        let a = 1;\n        r = &a;\n        println!(\"{}\", r);\n    }\n}\n",
    "expect": {
     "stdout": "1\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p15",
    "id": "a2",
    "code": "fn main() {\n    let mut v = vec![1, 2, 3];\n    let first = &v[0];\n    v.push(4);\n    println!(\"{}\", first);\n}\n",
    "expect": "E0502",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p15",
    "id": "c2",
    "code": "fn main() {\n    let a = String::from(\"long string\");\n    let r;\n    {\n        let b = String::from(\"xyz\");\n        r = if a.len() > b.len() { &a } else { &b };\n    }\n    println!(\"{}\", r);\n}\n",
    "expect": "E0597",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "`r` may point to `a` or to `b`. The compiler does not know which, so it assumes the worst: `r` must be valid for every use, so `b` must live that long. It does not.",
    "autoOptions": true
   },
   {
    "from": "p15",
    "id": "c3",
    "code": "fn main() {\n    let s1 = String::from(\"hi\");\n    let r = &s1;\n    drop(s1);\n    println!(\"{}\", r);\n}\n",
    "expect": "E0505",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "While a borrow is alive the owner cannot be mutated (E0502/E0506), moved or dropped (E0505). All of these are the same rule: **the data must outlive its references**.",
    "autoOptions": true
   }
  ],
  "p16": [
   {
    "from": "p16",
    "id": "a2",
    "code": "fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {\n    if x.len() > y.len() {\n        x\n    } else {\n        y\n    }\n}\n\nfn main() {\n    println!(\"{}\", longest(\"abcd\", \"xyz\"));\n}\n",
    "expect": {
     "stdout": "abcd\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p16",
    "id": "c3",
    "code": "fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {\n    if x.len() > y.len() {\n        x\n    } else {\n        y\n    }\n}\n\nfn main() {\n    let string1 = String::from(\"long string is long\");\n    {\n        let string2 = String::from(\"xyz\");\n        let result = longest(string1.as_str(), string2.as_str());\n        println!(\"The longest string is {result}\");\n    }\n}\n",
    "expect": {
     "stdout": "The longest string is long string is long\n"
    },
    "ask": "Same function, same strings. Why does this one compile?",
    "options": [
     "result is used only while both inputs are alive.",
     "result is declared inside the block.",
     "The compiler trusts the programmer here."
    ],
    "answer": 0,
    "say": "Lifetimes are about **uses**. Moving the `println!` into the block shortens how long `result` must stay valid, and the overlap is enough."
   }
  ],
  "p17": [
   {
    "from": "p17",
    "id": "a1",
    "code": "fn first<'a>(x: &'a mut i32) -> &'a mut i32 {\n    x\n}\n\nfn main() {\n    let mut n = 1;\n    *first(&mut n) += 1;\n    println!(\"{}\", n);\n}\n",
    "expect": {
     "stdout": "2\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p17",
    "id": "a2",
    "code": "fn first(x: &'a i32) -> &'a i32 {\n    x\n}\n\nfn main() {\n    println!(\"{}\", first(&5));\n}\n",
    "expect": "E0261",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p17",
    "id": "c2",
    "code": "fn pick<'a, 'b>(x: &'a str, y: &'b str) -> &'a str {\n    y\n}\n\nfn main() {\n    println!(\"{}\", pick(\"a\", \"b\"));\n}\n",
    "expect": "err:lifetime may not live long enough",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "The signature promises the result is tied to `'a`. The body returns `y`, which is `'b`. The compiler checks that the body keeps the promise made in the signature.",
    "autoOptions": true
   },
   {
    "from": "p17",
    "id": "c4",
    "code": "fn first_word_of<'a>(text: &'a str, _sep: &str) -> &'a str {\n    &text[..5]\n}\n\nfn main() {\n    println!(\"{}\", first_word_of(\"hello world\", \" \"));\n}\n",
    "expect": {
     "stdout": "hello\n"
    },
    "ask": "Why is only `text` annotated?",
    "options": [
     "The output is a slice of text. sep is only read, so it needs no link to the output.",
     "sep is not allowed to have a lifetime.",
     "Because text is the first parameter."
    ],
    "answer": 0,
    "say": "Rule: **tie the output to the inputs it really comes from**, and nothing more. Fewer ties means fewer restrictions on callers."
   }
  ],
  "p19": [
   {
    "from": "p19",
    "id": "a1",
    "code": "struct Excerpt {\n    part: &str,\n}\n\nfn main() {\n    let e = Excerpt { part: \"hi\" };\n    println!(\"{}\", e.part);\n}\n",
    "expect": "E0106",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p19",
    "id": "a2",
    "code": "struct Excerpt<'a> {\n    part: &'a str,\n}\n\nfn main() {\n    let e = Excerpt { part: \"hi\" };\n    println!(\"{}\", e.part);\n}\n",
    "expect": {
     "stdout": "hi\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p19",
    "id": "c3",
    "code": "struct Diff<'a, 'b> {\n    old: &'a str,\n    new: &'b str,\n}\n\nfn main() {\n    let old = String::from(\"v1\");\n    let d;\n    {\n        let new = String::from(\"v2\");\n        d = Diff { old: &old, new: &new };\n        println!(\"{} -> {}\", d.old, d.new);\n    }\n}\n",
    "expect": {
     "stdout": "v1 -> v2\n"
    },
    "ask": "When would you use two lifetimes in one struct?",
    "options": [
     "When the references come from unrelated sources and you need to keep using one after the other is gone.",
     "Always: one per field.",
     "Never: one is always enough."
    ],
    "answer": 0,
    "say": "Start with one lifetime. Add a second only when the compiler complains that two sources must outlive each other for no good reason. Often the better design is to **own** the data (`String`) instead of borrowing it."
   }
  ],
  "p20": [
   {
    "from": "p20",
    "id": "a1",
    "code": "fn first_word(s: &str) -> &str {\n    &s[..5]\n}\n\nfn main() {\n    println!(\"{}\", first_word(\"hello world\"));\n}\n",
    "expect": {
     "stdout": "hello\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p20",
    "id": "a2",
    "code": "fn pick(a: &str, b: &str) -> &str {\n    if a.len() > b.len() { a } else { b }\n}\n\nfn main() {\n    println!(\"{}\", pick(\"ab\", \"c\"));\n}\n",
    "expect": "E0106",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p20",
    "id": "c2",
    "code": "struct Excerpt<'a> {\n    part: &'a str,\n}\n\nimpl<'a> Excerpt<'a> {\n    fn announce(&self, announcement: &str) -> &str {\n        println!(\"Attention: {announcement}\");\n        self.part\n    }\n}\n\nfn main() {\n    let e = Excerpt { part: \"p\" };\n    println!(\"{}\", e.announce(\"hi\"));\n}\n",
    "expect": {
     "stdout": "Attention: hi\np\n"
    },
    "ask": "Two reference inputs and a reference output, yet no annotations. Why is this allowed?",
    "options": [
     "Rule 3: in a method with &self, the output gets self's lifetime.",
     "Because the struct has a lifetime.",
     "Rule 2 handles it."
    ],
    "answer": 0,
    "say": "Methods are friendly: if you take `&self`, returning a reference needs no annotation. The compiler assumes the output borrows from `self`."
   }
  ],
  "p21": [
   {
    "from": "p21",
    "id": "a1",
    "code": "struct Excerpt<'a> {\n    part: &'a str,\n}\n\nimpl<'a> Excerpt<'a> {\n    fn level(&self) -> i32 {\n        3\n    }\n}\n\nfn main() {\n    let e = Excerpt { part: \"p\" };\n    println!(\"{}\", e.level());\n}\n",
    "expect": {
     "stdout": "3\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p21",
    "id": "a2",
    "code": "struct Excerpt<'a> {\n    part: &'a str,\n}\n\nimpl Excerpt {\n    fn level(&self) -> i32 {\n        3\n    }\n}\n\nfn main() {\n    let e = Excerpt { part: \"p\" };\n    println!(\"{}\", e.level());\n}\n",
    "expect": "E0726",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p21",
    "id": "c1",
    "code": "struct Excerpt<'a> {\n    part: &'a str,\n}\n\nimpl<'a> Excerpt<'a> {\n    fn part(&self) -> &str {\n        self.part\n    }\n}\n\nfn main() {\n    let text = String::from(\"a. b\");\n    let e = Excerpt { part: &text };\n    println!(\"{}\", e.part());\n}\n",
    "expect": {
     "stdout": "a. b\n"
    },
    "ask": "What lifetime does the output of `part(&self) -> &str` get?",
    "options": [
     "The lifetime of &self (rule 3): it cannot outlive the borrow of e.",
     "'a, the struct's own parameter.",
     "'static."
    ],
    "answer": 0,
    "say": "By elision rule 3 the output follows `&self`. That is safe but a little restrictive: the result is tied to the struct value, not directly to the text."
   },
   {
    "from": "p21",
    "id": "c3",
    "code": "fn greeting() -> &'static str {\n    \"hello\"\n}\n\nfn main() {\n    let g = greeting();\n    println!(\"{}\", g);\n}\n",
    "expect": {
     "stdout": "hello\n"
    },
    "ask": "Why can this function return a reference without owning anything?",
    "options": [
     "A string literal is stored in the program binary, so it lives for the whole run.",
     "The compiler copies it to the heap.",
     "It is a dangling reference the compiler missed."
    ],
    "answer": 0,
    "say": "All string literals have type `&'static str`. `static` items do too. This is the one safe way to return a reference with no input to borrow from."
   }
  ],
  "p23": [
   {
    "from": "p23",
    "id": "a1",
    "code": "use std::fmt::Display;\n\nfn longest_with_an_announcement<'a, T>(x: &'a str, y: &'a str, ann: T) -> &'a str\nwhere\n    T: Display,\n{\n    println!(\"Announcement! {ann}\");\n    if x.len() > y.len() { x } else { y }\n}\n\nfn main() {\n    println!(\"{}\", longest_with_an_announcement(\"abcd\", \"xyz\", \"go\"));\n}\n",
    "expect": {
     "stdout": "Announcement! go\nabcd\n"
    },
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 0,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p23",
    "id": "a2",
    "code": "fn longest_with_an_announcement<'a, T>(x: &'a str, y: &'a str, ann: T) -> &'a str {\n    println!(\"Announcement! {ann}\");\n    if x.len() > y.len() { x } else { y }\n}\n\nfn main() {\n    println!(\"{}\", longest_with_an_announcement(\"abcd\", \"xyz\", \"go\"));\n}\n",
    "expect": "E0277",
    "ask": "Will this compile?",
    "options": [
     "It compiles",
     "It does not compile"
    ],
    "answer": 1,
    "say": "",
    "autoOptions": true
   },
   {
    "from": "p23",
    "id": "c2",
    "code": "struct Holder<'a, T> {\n    item: &'a T,\n}\n\nfn main() {\n    let n = 42;\n    let h = Holder { item: &n };\n    println!(\"{}\", h.item);\n}\n",
    "expect": {
     "stdout": "42\n"
    },
    "ask": "Do you have to write `T: 'a` on the struct?",
    "options": [
     "No. Since Rust 2018 the compiler infers that T must outlive 'a.",
     "Yes, always.",
     "Only for functions."
    ],
    "answer": 0,
    "say": "The compiler adds the \"T outlives 'a\" requirement for you (inferred outlives). Older code and docs still show `T: 'a` written out. You may leave it off."
   }
  ]
 },
 "bugs": {
  "p1": [
   {
    "id": "b1",
    "title": "Bug · Compare any two things",
    "brief": "The function must work for any type that can be checked for equality. Which fix is correct?",
    "code": "fn same<T>(a: &T, b: &T) -> bool {\n    a == b\n}\n\nfn main() {\n    println!(\"{}\", same(&3, &3));\n    println!(\"{}\", same(&\"a\", &\"b\"));\n}\n",
    "expect": "E0369",
    "options": [
     {
      "label": "Add `T: Copy`",
      "why": "`Copy` is about duplicating a value. It gives no way to compare.",
      "patch": [
       [
        "fn same<T>",
        "fn same<T: Copy>"
       ]
      ],
      "expect": "E0369"
     },
     {
      "label": "Add `T: Clone`",
      "why": "`Clone` gives `.clone()`, not `==`.",
      "patch": [
       [
        "fn same<T>",
        "fn same<T: Clone>"
       ]
      ],
      "expect": "E0369"
     },
     {
      "label": "Add `T: PartialEq`",
      "why": "`==` is the method `PartialEq::eq`. The bound on the signature is what lets the body use it.",
      "patch": [
       [
        "fn same<T>",
        "fn same<T: PartialEq>"
       ]
      ],
      "expect": "ok",
      "correct": true
     },
     {
      "label": "Add `T: Debug`",
      "why": "`Debug` lets you print with `{:?}`. It does not give equality.",
      "patch": [
       [
        "fn same<T>",
        "fn same<T: std::fmt::Debug>"
       ]
      ],
      "expect": "E0369"
     }
    ]
   }
  ],
  "p3": [
   {
    "id": "b4",
    "title": "Bug · Where is T?",
    "brief": "The enum below uses `T` but the compiler cannot find it. Which fix is correct?",
    "code": "enum Maybe {\n    Just(T),\n    Nothing,\n}\n\nfn main() {\n    let m = Maybe::Just(5);\n    match m {\n        Maybe::Just(v) => println!(\"{}\", v),\n        Maybe::Nothing => println!(\"nothing\"),\n    }\n}\n",
    "expect": "E0412",
    "options": [
     {
      "label": "Declare it on the variant: `Just<T>(T)`",
      "why": "Variants cannot declare parameters. Only the enum, struct, function or impl can.",
      "patch": [
       [
        "Just(T)",
        "Just<T>(T)"
       ]
      ],
      "expect": "err"
     },
     {
      "label": "Rename the parameter: `enum Maybe<U>`",
      "why": "The parameter is now called `U`, but the variant still uses `T`. `T` is still an unknown name.",
      "patch": [
       [
        "enum Maybe {",
        "enum Maybe<U> {"
       ]
      ],
      "expect": "err"
     },
     {
      "label": "Declare it after the name: `enum Maybe<T>`",
      "why": "A generic parameter must be declared in the angle brackets right after the name. Then the variants may use it.",
      "patch": [
       [
        "enum Maybe {",
        "enum Maybe<T> {"
       ]
      ],
      "expect": "ok",
      "correct": true
     },
     {
      "label": "Use a reference: `Just(&T)`",
      "why": "A reference to `T` still needs `T` to be declared. It is still an unknown name.",
      "patch": [
       [
        "Just(T)",
        "Just(&T)"
       ]
      ],
      "expect": "err"
     }
    ]
   }
  ],
  "p5": [],
  "p6": [],
  "p7": [],
  "p8": [],
  "p9": [],
  "p10": [],
  "p11": [],
  "p12": [],
  "p13": [],
  "p14": [
   {
    "id": "b15",
    "title": "Bug · Returning a reference to a local",
    "brief": "The function must hand a greeting back to the caller. Which fix is correct?",
    "code": "fn dangle() -> &String {\n    let s = String::from(\"hello\");\n    &s\n}\n\nfn main() {\n    let r = dangle();\n    println!(\"{r}\");\n}\n",
    "expect": "E0106",
    "options": [
     {
      "label": "Promise it lives forever: `-> &'static String`",
      "why": "A lifetime name does not make `s` live longer. It still dies at the closing brace.",
      "patch": [
       [
        "fn dangle() -> &String {",
        "fn dangle() -> &'static String {"
       ]
      ],
      "expect": "err"
     },
     {
      "label": "Return a mutable reference: `-> &mut String`",
      "why": "Same problem: there is still nothing for the reference to borrow from.",
      "patch": [
       [
        "fn dangle() -> &String {",
        "fn dangle() -> &mut String {"
       ]
      ],
      "expect": "err"
     },
     {
      "label": "Return a string slice: `-> &str`",
      "why": "Still nothing to borrow from: `s` dies at the closing brace, so the missing lifetime error stays.",
      "patch": [
       [
        "fn dangle() -> &String {",
        "fn dangle() -> &str {"
       ]
      ],
      "expect": "err"
     },
     {
      "label": "Return the `String` by value: `-> String` and `s`",
      "why": "The value moves to the caller, so it is not dropped when the function ends.",
      "patch": [
       [
        "fn dangle() -> &String {",
        "fn dangle() -> String {"
       ],
       [
        "    &s\n",
        "    s\n"
       ]
      ],
      "expect": "ok",
      "correct": true
     }
    ]
   }
  ],
  "p16": [],
  "p17": [],
  "p19": [],
  "p20": [],
  "p21": [],
  "p23": []
 },
 "exercises": {
  "p1": [
   {
    "from": "p2",
    "level": "easy",
    "name": "top_score",
    "goal": "Return the highest score by value (Copy) or None when empty. It must work for u32, f64 and char.",
    "hint": "Bounds: `T: PartialOrd + Copy`. `*scores.first()?` copies the first item out.",
    "starter": "// Return the highest score (by value) or None when the slice is empty.\nfn top_score<T>(scores: &[T]) -> Option<T> {\n    todo!()\n}\n\nfn main() {\n    println!(\"{:?}\", top_score(&[3u32, 9, 4]));\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn numbers() {\n        assert_eq!(top_score(&[3u32, 9, 4]), Some(9));\n    }\n\n    #[test]\n    fn floats() {\n        assert_eq!(top_score(&[1.5f64, 0.25]), Some(1.5));\n    }\n\n    #[test]\n    fn chars() {\n        assert_eq!(top_score(&['y', 'm', 'a']), Some('y'));\n    }\n\n    #[test]\n    fn empty() {\n        let e: [i8; 0] = [];\n        assert_eq!(top_score(&e), None);\n    }\n}\n",
    "patch": [
     [
      "fn top_score<T>(scores: &[T]) -> Option<T> {\n    todo!()\n}",
      "fn top_score<T: PartialOrd + Copy>(scores: &[T]) -> Option<T> {\n    let mut best = *scores.first()?;\n    for &s in scores {\n        if s > best {\n            best = s;\n        }\n    }\n    Some(best)\n}"
     ]
    ]
   }
  ],
  "p3": [
   {
    "from": "p3",
    "level": "easy",
    "name": "pair_swap",
    "goal": "Finish `Pair<A, B>`: `new` builds it, `swap` returns a `Pair<B, A>`, `first` returns a reference to the first value.",
    "hint": "`swap(self)` moves the fields: `Pair { first: self.second, second: self.first }`.",
    "starter": "struct Pair<A, B> {\n    first: A,\n    second: B,\n}\n\nimpl<A, B> Pair<A, B> {\n    fn new(first: A, second: B) -> Self {\n        todo!()\n    }\n\n    fn first(&self) -> &A {\n        todo!()\n    }\n\n    fn swap(self) -> Pair<B, A> {\n        todo!()\n    }\n}\n\nfn main() {\n    let p = Pair::new(1, \"one\").swap();\n    println!(\"{} {}\", p.first, p.second);\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn new_and_first() {\n        let p = Pair::new(7u8, \"seven\");\n        assert_eq!(*p.first(), 7);\n    }\n\n    #[test]\n    fn swap_changes_types() {\n        let p = Pair::new(7u8, \"seven\").swap();\n        assert_eq!(*p.first(), \"seven\");\n        assert_eq!(p.second, 7u8);\n    }\n}\n",
    "patch": [
     [
      "    fn new(first: A, second: B) -> Self {\n        todo!()\n    }",
      "    fn new(first: A, second: B) -> Self {\n        Pair { first, second }\n    }"
     ],
     [
      "    fn first(&self) -> &A {\n        todo!()\n    }",
      "    fn first(&self) -> &A {\n        &self.first\n    }"
     ],
     [
      "    fn swap(self) -> Pair<B, A> {\n        todo!()\n    }",
      "    fn swap(self) -> Pair<B, A> {\n        Pair { first: self.second, second: self.first }\n    }"
     ]
    ]
   }
  ],
  "p5": [],
  "p6": [],
  "p7": [
   {
    "from": "p7",
    "level": "easy",
    "name": "greeter",
    "goal": "The trait `Greeter` and the two types `English` and `Spanish` are already written. Each `impl` block has a method `greet` whose body is `todo!()`.\n\nReplace each `todo!()` so that `greet` returns a `String`:\n- `English` returns `\"Hello!\"`\n- `Spanish` returns `\"Hola!\"`\n\nThe tests call `English.greet()` and `Spanish.greet()` and compare the text exactly (capital letter and the `!` matter).",
    "hint": "A body can be just `String::from(\"Hello!\")`. You write nothing else: the trait, the structs and the impl lines are already there.",
    "starter": "trait Greeter {\n    fn greet(&self) -> String;\n}\n\nstruct English;\nstruct Spanish;\n\nimpl Greeter for English {\n    fn greet(&self) -> String {\n        todo!()\n    }\n}\n\nimpl Greeter for Spanish {\n    fn greet(&self) -> String {\n        todo!()\n    }\n}\n\nfn main() {\n    println!(\"{}\", English.greet());\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn english() {\n        assert_eq!(English.greet(), \"Hello!\");\n    }\n\n    #[test]\n    fn spanish() {\n        assert_eq!(Spanish.greet(), \"Hola!\");\n    }\n}\n",
    "patch": [
     [
      "impl Greeter for English {\n    fn greet(&self) -> String {\n        todo!()\n    }\n}",
      "impl Greeter for English {\n    fn greet(&self) -> String {\n        String::from(\"Hello!\")\n    }\n}"
     ],
     [
      "impl Greeter for Spanish {\n    fn greet(&self) -> String {\n        todo!()\n    }\n}",
      "impl Greeter for Spanish {\n    fn greet(&self) -> String {\n        String::from(\"Hola!\")\n    }\n}"
     ]
    ]
   },
   {
    "from": "p7",
    "level": "hard",
    "name": "animal_trait",
    "goal": "This time you write the trait yourself. Two empty types, `Dog` and `Bird`, exist. Nothing else does yet, so the tests do not compile until you add three things:\n\n1. A trait `Animal` with three required methods: `fn name(&self) -> String;`, `fn legs(&self) -> u32;` and `fn describe(&self) -> String;`\n2. An `impl Animal` for `Dog` (name `\"dog\"`, `4` legs) and one for `Bird` (name `\"bird\"`, `2` legs). In each impl, `describe` returns `\"<name> has <legs> legs\"`, for example `dog has 4 legs`. Build it from `self.name()` and `self.legs()`.\n\nReplace the `// TODO` comment block with your code. The tests call `Dog.describe()`, `Bird.describe()`, `Dog.name()` and `Bird.legs()`.",
    "hint": "Trait: `trait Animal { fn name(&self) -> String; fn legs(&self) -> u32; fn describe(&self) -> String; }`. Then `impl Animal for Dog { ... }`. In `describe`, use `format!(\"{} has {} legs\", self.name(), self.legs())`.",
    "starter": "struct Dog;\nstruct Bird;\n\n// TODO: write the trait Animal and the two impls here.\n\nfn main() {\n    println!(\"ready\");\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn dog() {\n        assert_eq!(Dog.describe(), \"dog has 4 legs\");\n        assert_eq!(Dog.name(), \"dog\");\n    }\n\n    #[test]\n    fn bird() {\n        assert_eq!(Bird.describe(), \"bird has 2 legs\");\n        assert_eq!(Bird.legs(), 2);\n    }\n}\n",
    "patch": [
     [
      "// TODO: write the trait Animal and the two impls here.",
      "trait Animal {\n    fn name(&self) -> String;\n    fn legs(&self) -> u32;\n    fn describe(&self) -> String;\n}\n\nimpl Animal for Dog {\n    fn name(&self) -> String {\n        String::from(\"dog\")\n    }\n    fn legs(&self) -> u32 {\n        4\n    }\n    fn describe(&self) -> String {\n        format!(\"{} has {} legs\", self.name(), self.legs())\n    }\n}\n\nimpl Animal for Bird {\n    fn name(&self) -> String {\n        String::from(\"bird\")\n    }\n    fn legs(&self) -> u32 {\n        2\n    }\n    fn describe(&self) -> String {\n        format!(\"{} has {} legs\", self.name(), self.legs())\n    }\n}"
     ]
    ]
   }
  ],
  "p8": [
   {
    "from": "p8",
    "level": "easy",
    "name": "celsius_display",
    "goal": "The type `Celsius` wraps one `f64`. Fill in `fmt` so that printing it with `{}` shows the number with exactly one digit after the decimal point, then a space, then the letter C.\n\nExamples: `Celsius(36.6)` prints `36.6 C` and `Celsius(20.0)` prints `20.0 C`.\n\nReplace the `todo!()` with a `write!(f, ...)` call. `write!` returns the `fmt::Result` that `fmt` must return, so do not add a semicolon after it. The format `{:.1}` means one decimal digit.",
    "hint": "`write!(f, \"{:.1} C\", self.0)`. `self.0` is the first (and only) field of the tuple struct.",
    "starter": "use std::fmt;\n\nstruct Celsius(f64);\n\nimpl fmt::Display for Celsius {\n    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {\n        todo!()\n    }\n}\n\nfn main() {\n    println!(\"{}\", Celsius(36.6));\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn body_temperature() {\n        assert_eq!(Celsius(36.6).to_string(), \"36.6 C\");\n    }\n\n    #[test]\n    fn pads_the_decimal() {\n        assert_eq!(Celsius(20.0).to_string(), \"20.0 C\");\n    }\n}\n",
    "patch": [
     [
      "        todo!()",
      "        write!(f, \"{:.1} C\", self.0)"
     ]
    ]
   },
   {
    "from": "p8",
    "level": "hard",
    "name": "shout_orphan",
    "goal": "Two jobs. Both show what the orphan rule allows.\n\n**Job 1.** The trait `Shout` is yours (it is defined in this file). So you may implement it for foreign types such as `i32` and `String`. Write two impls:\n- `i32`: returns the number as text followed by `!`, so `5.shout()` is `\"5!\"`\n- `String`: returns the text in uppercase followed by `!`, so `String::from(\"hi\").shout()` is `\"HI!\"`\n\n**Job 2.** `Display` and `Vec<String>` are both foreign, so you cannot implement `Display for Vec<String>`. That is why the newtype `Names` exists. Implement `Display` for `Names` so it prints the names joined by a comma and a space: `Names(vec![\"ann\".to_string(), \"bo\".to_string()])` prints `ann, bo`. An empty list prints an empty string.\n\nReplace the two `// TODO` lines with your code.",
    "hint": "For `String` use `format!(\"{}!\", self.to_uppercase())`. For `Names`: `write!(f, \"{}\", self.0.join(\", \"))`.",
    "starter": "use std::fmt;\n\ntrait Shout {\n    fn shout(&self) -> String;\n}\n\nstruct Names(Vec<String>);\n\n// TODO 1: impl Shout for i32 and for String.\n\n// TODO 2: impl fmt::Display for Names.\n\nfn main() {\n    println!(\"{}\", 5.shout());\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn shout_numbers_and_text() {\n        assert_eq!(5.shout(), \"5!\");\n        assert_eq!(String::from(\"hi\").shout(), \"HI!\");\n    }\n\n    #[test]\n    fn names_display() {\n        let n = Names(vec![String::from(\"ann\"), String::from(\"bo\")]);\n        assert_eq!(n.to_string(), \"ann, bo\");\n        assert_eq!(Names(vec![]).to_string(), \"\");\n    }\n}\n",
    "patch": [
     [
      "// TODO 1: impl Shout for i32 and for String.",
      "impl Shout for i32 {\n    fn shout(&self) -> String {\n        format!(\"{}!\", self)\n    }\n}\n\nimpl Shout for String {\n    fn shout(&self) -> String {\n        format!(\"{}!\", self.to_uppercase())\n    }\n}"
     ],
     [
      "// TODO 2: impl fmt::Display for Names.",
      "impl fmt::Display for Names {\n    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {\n        write!(f, \"{}\", self.0.join(\", \"))\n    }\n}"
     ]
    ]
   }
  ],
  "p9": [
   {
    "from": "p9",
    "level": "easy",
    "name": "default_greet",
    "goal": "The trait `Greet` has one required method, `name`, and one default method, `greet`, that is already written: it returns `\"Hello, <name>!\"` using `self.name()`.\n\nYou only write `name` for the two types (replace each `todo!()`): `Ann` returns `\"Ann\"` and `Bob` returns `\"Bob\"`. Do not write `greet`: it comes from the trait for free.\n\nThe tests check `Ann.greet()` is `Hello, Ann!` and `Bob.greet()` is `Hello, Bob!`.",
    "hint": "`fn name(&self) -> String { String::from(\"Ann\") }`. The default `greet` calls your `name` by itself.",
    "starter": "trait Greet {\n    fn name(&self) -> String;\n\n    fn greet(&self) -> String {\n        format!(\"Hello, {}!\", self.name())\n    }\n}\n\nstruct Ann;\nstruct Bob;\n\nimpl Greet for Ann {\n    fn name(&self) -> String {\n        todo!()\n    }\n}\n\nimpl Greet for Bob {\n    fn name(&self) -> String {\n        todo!()\n    }\n}\n\nfn main() {\n    println!(\"{}\", Ann.greet());\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn ann() {\n        assert_eq!(Ann.greet(), \"Hello, Ann!\");\n    }\n\n    #[test]\n    fn bob() {\n        assert_eq!(Bob.greet(), \"Hello, Bob!\");\n    }\n}\n",
    "patch": [
     [
      "impl Greet for Ann {\n    fn name(&self) -> String {\n        todo!()\n    }\n}",
      "impl Greet for Ann {\n    fn name(&self) -> String {\n        String::from(\"Ann\")\n    }\n}"
     ],
     [
      "impl Greet for Bob {\n    fn name(&self) -> String {\n        todo!()\n    }\n}",
      "impl Greet for Bob {\n    fn name(&self) -> String {\n        String::from(\"Bob\")\n    }\n}"
     ]
    ]
   },
   {
    "from": "p9",
    "level": "hard",
    "name": "shape_defaults",
    "goal": "This time you write the default methods yourself, inside the trait.\n\nThe trait `Shape` has one required method, `sides`. Add two **default** methods to the trait (replace the two `// TODO` lines inside the trait):\n1. `fn is_polygon(&self) -> bool`: true when `self.sides()` is 3 or more.\n2. `fn describe(&self) -> String`: returns `\"<sides> sides, polygon: <is_polygon>\"`, for example `3 sides, polygon: true`.\n\nThen override `describe` for `Circle` only (replace the third `// TODO` line inside `impl Shape for Circle`) so it returns `\"round\"`. `Triangle` keeps the default.\n\nThe tests check `Triangle` (defaults, 3 sides) and `Circle` (0 sides, not a polygon, `describe` is `round`).",
    "hint": "In the trait: `fn is_polygon(&self) -> bool { self.sides() >= 3 }` and `fn describe(&self) -> String { format!(\"{} sides, polygon: {}\", self.sides(), self.is_polygon()) }`. In the Circle impl add `fn describe(&self) -> String { String::from(\"round\") }`.",
    "starter": "trait Shape {\n    fn sides(&self) -> u32;\n    // TODO 1: default method is_polygon\n    // TODO 2: default method describe\n}\n\nstruct Triangle;\nstruct Circle;\n\nimpl Shape for Triangle {\n    fn sides(&self) -> u32 {\n        3\n    }\n}\n\nimpl Shape for Circle {\n    fn sides(&self) -> u32 {\n        0\n    }\n    // TODO 3: override describe\n}\n\nfn main() {\n    println!(\"{}\", Triangle.describe());\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn triangle_uses_defaults() {\n        assert!(Triangle.is_polygon());\n        assert_eq!(Triangle.describe(), \"3 sides, polygon: true\");\n    }\n\n    #[test]\n    fn circle_overrides_describe() {\n        assert!(!Circle.is_polygon());\n        assert_eq!(Circle.describe(), \"round\");\n        assert_eq!(Circle.sides(), 0);\n    }\n}\n",
    "patch": [
     [
      "    // TODO 1: default method is_polygon",
      "    fn is_polygon(&self) -> bool {\n        self.sides() >= 3\n    }"
     ],
     [
      "    // TODO 2: default method describe",
      "    fn describe(&self) -> String {\n        format!(\"{} sides, polygon: {}\", self.sides(), self.is_polygon())\n    }"
     ],
     [
      "    // TODO 3: override describe",
      "    fn describe(&self) -> String {\n        String::from(\"round\")\n    }"
     ]
    ]
   }
  ],
  "p10": [
   {
    "from": "p10",
    "level": "easy",
    "name": "greet_named",
    "goal": "The trait `Named` (one method, `name`) is implemented for `Cat` and `Dog`. Write the body of the function `greet`. It takes any value that implements `Named` (that is what `&impl Named` means) and returns `\"Hi, <name>!\"`.\n\nExamples: for a `Cat { name: \"Tom\" }` it returns `Hi, Tom!`; for a `Dog { name: \"Rex\" }` it returns `Hi, Rex!`. The same function must work for both types. Replace the `todo!()`.",
    "hint": "Call `item.name()` and put it in `format!(\"Hi, {}!\", ...)`.",
    "starter": "trait Named {\n    fn name(&self) -> String;\n}\n\nstruct Cat {\n    name: String,\n}\n\nstruct Dog {\n    name: String,\n}\n\nimpl Named for Cat {\n    fn name(&self) -> String {\n        self.name.clone()\n    }\n}\n\nimpl Named for Dog {\n    fn name(&self) -> String {\n        self.name.clone()\n    }\n}\n\nfn greet(item: &impl Named) -> String {\n    todo!()\n}\n\nfn main() {\n    let c = Cat { name: String::from(\"Tom\") };\n    println!(\"{}\", greet(&c));\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn works_for_both_types() {\n        assert_eq!(greet(&Cat { name: String::from(\"Tom\") }), \"Hi, Tom!\");\n        assert_eq!(greet(&Dog { name: String::from(\"Rex\") }), \"Hi, Rex!\");\n    }\n}\n",
    "patch": [
     [
      "    todo!()",
      "    format!(\"Hi, {}!\", item.name())"
     ]
    ]
   },
   {
    "from": "p10",
    "level": "hard",
    "name": "mixed_bounds",
    "goal": "Three functions, each with a different kind of bound. The trait `Priced` (`price_cents`) and the trait `Labeled` (`label`) are implemented for `Book` and `Gadget`. Replace each `todo!()`:\n\n1. `count_above(items, limit)`: how many items in the slice cost **more than** `limit` cents. It takes any slice of one `Priced` type.\n2. `cheapest_label(items)`: for a slice of items that are both `Priced` **and** `Labeled`, return `Some(\"<label>: <cents>\")` for the cheapest item, or `None` for an empty slice. Example: `Some(\"Rust book: 800\")`. The bound is already written: `impl Priced + Labeled`.\n3. `same_price(a, b)`: takes two values that may have **different** types (for example a `Book` and a `Gadget`) and returns `true` if their prices are equal. The signature has no bounds yet: add `A: Priced, B: Priced` yourself (as a `where` clause or inline), otherwise the body does not compile.\n\nThe tests cover all three, including the empty slice and a `Book` against a `Gadget`.",
    "hint": "`count_above`: loop with `for`, and add 1 to a counter when the price is above `limit`. `cheapest_label`: keep the cheapest item seen so far in a variable, like `priciest`, then build the string from it. `same_price`: `fn same_price<A: Priced, B: Priced>(a: &A, b: &B) -> bool`.",
    "starter": "trait Priced {\n    fn price_cents(&self) -> u32;\n}\n\ntrait Labeled {\n    fn label(&self) -> String;\n}\n\nstruct Book {\n    title: String,\n    cents: u32,\n}\n\nstruct Gadget {\n    cents: u32,\n}\n\nimpl Priced for Book {\n    fn price_cents(&self) -> u32 {\n        self.cents\n    }\n}\n\nimpl Labeled for Book {\n    fn label(&self) -> String {\n        self.title.clone()\n    }\n}\n\nimpl Priced for Gadget {\n    fn price_cents(&self) -> u32 {\n        self.cents\n    }\n}\n\n// How many items cost more than limit cents.\nfn count_above(items: &[impl Priced], limit: u32) -> usize {\n    todo!()\n}\n\n// \"<label>: <cents>\" of the cheapest item, or None for an empty slice.\nfn cheapest_label(items: &[impl Priced + Labeled]) -> Option<String> {\n    todo!()\n}\n\n// True when both prices are equal. The two values may have different types.\nfn same_price<A, B>(a: &A, b: &B) -> bool {\n    todo!()\n}\n\nfn main() {\n    let books = vec![Book { title: String::from(\"Rust book\"), cents: 800 }];\n    println!(\"{:?}\", cheapest_label(&books));\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    fn book(t: &str, c: u32) -> Book {\n        Book { title: String::from(t), cents: c }\n    }\n\n    #[test]\n    fn counts() {\n        let g = [Gadget { cents: 10 }, Gadget { cents: 50 }, Gadget { cents: 90 }];\n        assert_eq!(count_above(&g, 40), 2);\n        assert_eq!(count_above(&g, 90), 0);\n    }\n\n    #[test]\n    fn cheapest() {\n        let v = [book(\"Go book\", 1500), book(\"Rust book\", 800)];\n        assert_eq!(cheapest_label(&v), Some(String::from(\"Rust book: 800\")));\n        let none: [Book; 0] = [];\n        assert_eq!(cheapest_label(&none), None);\n    }\n\n    #[test]\n    fn two_types() {\n        assert!(same_price(&book(\"x\", 300), &Gadget { cents: 300 }));\n        assert!(!same_price(&book(\"x\", 300), &Gadget { cents: 301 }));\n    }\n}\n",
    "patch": [
     [
      "fn count_above(items: &[impl Priced], limit: u32) -> usize {\n    todo!()\n}",
      "fn count_above(items: &[impl Priced], limit: u32) -> usize {\n    let mut count = 0;\n    for i in items {\n        if i.price_cents() > limit {\n            count += 1;\n        }\n    }\n    count\n}"
     ],
     [
      "fn cheapest_label(items: &[impl Priced + Labeled]) -> Option<String> {\n    todo!()\n}",
      "fn cheapest_label(items: &[impl Priced + Labeled]) -> Option<String> {\n    let mut best: Option<String> = None;\n    let mut best_cents = 0;\n    for i in items {\n        if best.is_none() {\n            best = Some(format!(\"{}: {}\", i.label(), i.price_cents()));\n            best_cents = i.price_cents();\n        } else if i.price_cents() < best_cents {\n            best = Some(format!(\"{}: {}\", i.label(), i.price_cents()));\n            best_cents = i.price_cents();\n        }\n    }\n    best\n}"
     ],
     [
      "fn same_price<A, B>(a: &A, b: &B) -> bool {\n    todo!()\n}",
      "fn same_price<A: Priced, B: Priced>(a: &A, b: &B) -> bool {\n    a.price_cents() == b.price_cents()\n}"
     ]
    ]
   }
  ],
  "p11": [
   {
    "from": "p11",
    "level": "easy",
    "name": "two_small_bounds",
    "goal": "Two small generic functions. Their bounds are already written, you only replace each `todo!()` with the body.\n\n1. `show_twice(x)`: returns the value written twice with one space between, for example `show_twice(7)` is `\"7 7\"` and `show_twice(\"ab\")` is `\"ab ab\"`.2. `bigger(a, b)`: returns whichever of the two values is larger (if they are equal, return either). `bigger(3, 9)` is `9`, `bigger(2.5, 1.5)` is `2.5`.\nThe tests use integers, text and floats.",
    "hint": "For the first, ask what the bound on `T` lets you do with `x`, then look up how `format!` puts values into one string. For the second, the bound on `T` tells you which comparison you may use.",
    "starter": "use std::fmt::Display;\n\nfn show_twice<T: Display>(x: T) -> String {\n    todo!()\n}\n\nfn bigger<T: PartialOrd>(a: T, b: T) -> T {\n    todo!()\n}\n\nfn main() {\n    println!(\"{}\", show_twice(7));\n    println!(\"{}\", bigger(3, 9));\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn twice() {\n        assert_eq!(show_twice(7), \"7 7\");\n        assert_eq!(show_twice(\"ab\"), \"ab ab\");\n    }\n\n    #[test]\n    fn larger() {\n        assert_eq!(bigger(3, 9), 9);\n        assert_eq!(bigger(2.5, 1.5), 2.5);\n        assert_eq!(bigger(\"pear\", \"apple\"), \"pear\");\n    }\n}\n",
    "patch": [
     [
      "fn show_twice<T: Display>(x: T) -> String {\n    todo!()\n}",
      "fn show_twice<T: Display>(x: T) -> String {\n    format!(\"{} {}\", x, x)\n}"
     ],
     [
      "fn bigger<T: PartialOrd>(a: T, b: T) -> T {\n    todo!()\n}",
      "fn bigger<T: PartialOrd>(a: T, b: T) -> T {\n    if a > b {\n        a\n    } else {\n        b\n    }\n}"
     ]
    ]
   },
   {
    "from": "p11",
    "level": "hard",
    "name": "report_where",
    "goal": "Write one function with a **where clause** and a real body. The signature has no bounds yet: add them yourself, all in one `where` clause.\n\n`report(items, tag)` takes a slice of values and a `tag`, and returns:\n- `\"<tag:?>: min=<smallest>, max=<largest>\"` when the slice has items. Example: `report(&[3, 1, 2], \"n\")` is `\"n\": min=1, max=3`. The tag is shown with its debug form, so the quotes around `n` come from that.\n- `\"<tag:?>: empty\"` when the slice is empty.\n\nThe tests use integers, floats, a char tag and an empty slice. Your bounds must not include `Copy` or `Clone`: the body works with references to the items.",
    "hint": "Ask what the body does with the items (compare them, print them) and with the tag (print it in debug form). Each action needs a trait. Think about what the function must return when the slice has no items, and what you need to remember while you walk through the others.",
    "starter": "use std::fmt::{Debug, Display};\n\nfn report<T, U>(items: &[T], tag: U) -> String {\n    todo!()\n}\n\nfn main() {\n    println!(\"{}\", report(&[3, 1, 2], \"n\"));\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn integers() {\n        assert_eq!(report(&[3, 1, 2], \"n\"), \"\\\"n\\\": min=1, max=3\");\n    }\n\n    #[test]\n    fn floats_and_char_tag() {\n        assert_eq!(report(&[2.5, 0.5], 'x'), \"'x': min=0.5, max=2.5\");\n    }\n\n    #[test]\n    fn empty() {\n        let none: [i32; 0] = [];\n        assert_eq!(report(&none, \"e\"), \"\\\"e\\\": empty\");\n    }\n}\n",
    "patch": [
     [
      "fn report<T, U>(items: &[T], tag: U) -> String {\n    todo!()\n}",
      "fn report<T, U>(items: &[T], tag: U) -> String\nwhere\n    T: Display + PartialOrd,\n    U: Debug,\n{\n    if items.is_empty() {\n        return format!(\"{:?}: empty\", tag);\n    }\n    let mut min = &items[0];\n    let mut max = &items[0];\n    for x in items {\n        if x < min {\n            min = x;\n        }\n        if x > max {\n            max = x;\n        }\n    }\n    format!(\"{:?}: min={}, max={}\", tag, min, max)\n}"
     ]
    ]
   }
  ],
  "p12": [
   {
    "from": "p12",
    "level": "easy",
    "name": "hidden_tweet",
    "goal": "Two functions return `impl Summary`. The caller sees only `Summary`. The real type is hidden inside the function. Each function builds the right type but with empty text, so the tests fail. Fix the bodies.\n\n1. `fresh_tweet(name)` returns a `Tweet` whose `username` is `name` and whose `content` is `\"hello\"`. So `fresh_tweet(\"ann\").summarize()` is `ann: hello`.\n2. `local_news(place)` returns a `NewsArticle` whose `headline` is `\"Rust 2026\"` and whose `location` is `place`. So `local_news(\"Oslo\").summarize()` is `Rust 2026 (Oslo)`.\n\nEach function still returns one real type. Only the signature hides it.",
    "hint": "Look at what `summarize` prints for each type. The text comes from the fields, so set the fields. The fields are `String`s but `name` and `place` are `&str`, so think about how you turned text into a `String` in earlier parts.",
    "starter": "trait Summary {\n    fn summarize(&self) -> String;\n}\n\nstruct Tweet {\n    username: String,\n    content: String,\n}\n\nstruct NewsArticle {\n    headline: String,\n    location: String,\n}\n\nimpl Summary for Tweet {\n    fn summarize(&self) -> String {\n        format!(\"{}: {}\", self.username, self.content)\n    }\n}\n\nimpl Summary for NewsArticle {\n    fn summarize(&self) -> String {\n        format!(\"{} ({})\", self.headline, self.location)\n    }\n}\n\nfn fresh_tweet(name: &str) -> impl Summary {\n    Tweet { username: String::new(), content: String::new() }\n}\n\nfn local_news(place: &str) -> impl Summary {\n    NewsArticle { headline: String::new(), location: String::new() }\n}\n\nfn main() {\n    println!(\"{}\", fresh_tweet(\"ann\").summarize());\n    println!(\"{}\", local_news(\"Oslo\").summarize());\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn tweet_text() {\n        assert_eq!(fresh_tweet(\"ann\").summarize(), \"ann: hello\");\n        assert_eq!(fresh_tweet(\"bo\").summarize(), \"bo: hello\");\n    }\n\n    #[test]\n    fn news_text() {\n        assert_eq!(local_news(\"Oslo\").summarize(), \"Rust 2026 (Oslo)\");\n    }\n}\n",
    "patch": [
     [
      "    Tweet { username: String::new(), content: String::new() }\n",
      "    Tweet { username: name.to_string(), content: String::from(\"hello\") }\n"
     ],
     [
      "    NewsArticle { headline: String::new(), location: String::new() }\n",
      "    NewsArticle { headline: String::from(\"Rust 2026\"), location: place.to_string() }\n"
     ]
    ]
   },
   {
    "from": "p12",
    "level": "hard",
    "name": "combo_summary",
    "goal": "Build a new type that has `Summary`, and return it as `impl Summary`.\n\nThe struct `Combo` holds one `String` called `text`. Three things are missing:\n\n1. Write `impl Summary for Combo`. Its `summarize` returns a copy of `text`.\n2. `combine(a, b)` takes two values that have `Summary`. It returns a `Combo` whose text is the summary of `a`, then ` / `, then the summary of `b`. So combining a tweet `ann: hi` and a news item `Rust 2026 (Oslo)` gives `ann: hi / Rust 2026 (Oslo)`.\n3. `loud(item)` takes one value that has `Summary` and returns a `Combo` whose text is its summary in uppercase: `ANN: HI`.\n\nBoth functions return the same real type, `Combo`, hidden behind `impl Summary`. The tests even feed the result of `combine` back into `combine`. That works because the result has `Summary`.",
    "hint": "The impl block looks like the ones for `Tweet` and `NewsArticle`. Inside `combine` and `loud` the only thing you can do with an `&impl Summary` is call its trait method. Build the `Combo` with a struct literal. Strings have a method that gives an uppercase copy.",
    "starter": "trait Summary {\n    fn summarize(&self) -> String;\n}\n\nstruct Tweet {\n    username: String,\n    content: String,\n}\n\nstruct NewsArticle {\n    headline: String,\n    location: String,\n}\n\nimpl Summary for Tweet {\n    fn summarize(&self) -> String {\n        format!(\"{}: {}\", self.username, self.content)\n    }\n}\n\nimpl Summary for NewsArticle {\n    fn summarize(&self) -> String {\n        format!(\"{} ({})\", self.headline, self.location)\n    }\n}\n\nstruct Combo {\n    text: String,\n}\n\n// TODO 1: implement Summary for Combo.\n\nfn combine(a: &impl Summary, b: &impl Summary) -> impl Summary {\n    // TODO 2: build a Combo: summary of a, then \" / \", then summary of b.\n}\n\nfn loud(item: &impl Summary) -> impl Summary {\n    // TODO 3: build a Combo with the summary of item in uppercase.\n}\n\nfn main() {\n    let t = Tweet { username: String::from(\"ann\"), content: String::from(\"hi\") };\n    println!(\"{}\", loud(&t).summarize());\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    fn tweet() -> Tweet {\n        Tweet { username: String::from(\"ann\"), content: String::from(\"hi\") }\n    }\n\n    fn news() -> NewsArticle {\n        NewsArticle { headline: String::from(\"Rust 2026\"), location: String::from(\"Oslo\") }\n    }\n\n    #[test]\n    fn combines_two() {\n        assert_eq!(combine(&tweet(), &news()).summarize(), \"ann: hi / Rust 2026 (Oslo)\");\n    }\n\n    #[test]\n    fn shouts() {\n        assert_eq!(loud(&tweet()).summarize(), \"ANN: HI\");\n        assert_eq!(loud(&news()).summarize(), \"RUST 2026 (OSLO)\");\n    }\n\n    #[test]\n    fn result_can_be_combined_again() {\n        let first = combine(&tweet(), &news());\n        assert_eq!(combine(&first, &tweet()).summarize(), \"ann: hi / Rust 2026 (Oslo) / ann: hi\");\n    }\n}\n",
    "patch": [
     [
      "// TODO 1: implement Summary for Combo.",
      "impl Summary for Combo {\n    fn summarize(&self) -> String {\n        self.text.clone()\n    }\n}"
     ],
     [
      "    // TODO 2: build a Combo: summary of a, then \" / \", then summary of b.\n",
      "    Combo { text: format!(\"{} / {}\", a.summarize(), b.summarize()) }\n"
     ],
     [
      "    // TODO 3: build a Combo with the summary of item in uppercase.\n",
      "    Combo { text: item.summarize().to_uppercase() }\n"
     ]
    ]
   }
  ],
  "p13": [
   {
    "from": "p13",
    "level": "easy",
    "name": "wrapper_show",
    "goal": "The struct `Wrapper<T>` holds one value. Its method `show` only exists when `T` can be printed: the `impl` block already says `impl<T: Display>`, so inside `show` you may use `{}` on the value.\n\nReplace the `todo!()` so `show` returns the value inside square brackets: `Wrapper(5).show()` is `\"[5]\"` and `Wrapper(\"hi\").show()` is `\"[hi]\"`. The value is the first (and only) field: `self.0`.",
    "hint": "`format!` builds a `String`, like `println!` but it returns the text. The value in the wrapper is `self.0`.",
    "starter": "use std::fmt::Display;\n\nstruct Wrapper<T>(T);\n\nimpl<T: Display> Wrapper<T> {\n    fn show(&self) -> String {\n        todo!()\n    }\n}\n\nfn main() {\n    println!(\"{}\", Wrapper(5).show());\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn shows_numbers_and_text() {\n        assert_eq!(Wrapper(5).show(), \"[5]\");\n        assert_eq!(Wrapper(\"hi\").show(), \"[hi]\");\n    }\n}\n",
    "patch": [
     [
      "        todo!()",
      "        format!(\"[{}]\", self.0)"
     ]
    ]
   },
   {
    "from": "p13",
    "level": "hard",
    "name": "shout_blanket",
    "goal": "Write one blanket impl and one conditional method. Both are missing; the tests do not compile until you add them.\n\n1. **Blanket impl.** The trait `Shout` is declared. Implement it for **every type that has `Display`** with a single blanket impl block. `shout` returns the value as text in uppercase followed by `!`. Examples: `5.shout()` is `\"5!\"` and `\"abc\".shout()` is `\"ABC!\"`.\n2. **Conditional method.** `Pair<T>` has a constructor `new`. Add a method `max_label(&self) -> String` that exists only when `T: PartialOrd + Display`. It returns `\"max=<the larger value>\"`. Examples: `Pair::new(3, 8).max_label()` is `\"max=8\"` and `Pair::new(\"b\", \"a\").max_label()` is `\"max=b\"`. Do not require `Copy`: compare references and print the larger one.\n\nReplace the two `// TODO` lines with your impl blocks.",
    "hint": "Blanket: the same shape as the Named and Describe example in the lesson, with `Display` as the bound. Think about which method from this lesson turns a `Display` value into text. Method: a second impl block for `Pair<T>` with two bounds joined by `+`. Without `Copy` you cannot move a value out of `self`, so decide what to return while only holding references.",
    "starter": "use std::fmt::Display;\n\ntrait Shout {\n    fn shout(&self) -> String;\n}\n\nstruct Pair<T> {\n    a: T,\n    b: T,\n}\n\nimpl<T> Pair<T> {\n    fn new(a: T, b: T) -> Self {\n        Pair { a, b }\n    }\n}\n\n// TODO 1: blanket impl of Shout for every T: Display.\n\n// TODO 2: max_label, only when T: PartialOrd + Display.\n\nfn main() {\n    println!(\"{}\", 5.shout());\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn shout_anything_printable() {\n        assert_eq!(5.shout(), \"5!\");\n        assert_eq!(\"abc\".shout(), \"ABC!\");\n    }\n\n    #[test]\n    fn max_label_for_ordered_printable() {\n        assert_eq!(Pair::new(3, 8).max_label(), \"max=8\");\n        assert_eq!(Pair::new(\"b\", \"a\").max_label(), \"max=b\");\n    }\n}\n",
    "patch": [
     [
      "// TODO 1: blanket impl of Shout for every T: Display.",
      "impl<T: Display> Shout for T {\n    fn shout(&self) -> String {\n        format!(\"{}!\", self.to_string().to_uppercase())\n    }\n}"
     ],
     [
      "// TODO 2: max_label, only when T: PartialOrd + Display.",
      "impl<T: PartialOrd + Display> Pair<T> {\n    fn max_label(&self) -> String {\n        let m = if self.a > self.b { &self.a } else { &self.b };\n        format!(\"max={}\", m)\n    }\n}"
     ]
    ]
   }
  ],
  "p14": [
   {
    "from": "p15",
    "level": "easy",
    "name": "refs_into_slice",
    "goal": "Return references into the input slice: `first_last` gives `Some((first, last))` and `nth_from_end(v, 0)` is the last item, `1` the one before it.",
    "hint": "`Some((v.first()?, v.last()?))`. For `nth_from_end`: `v.len().checked_sub(n + 1)` then `v.get(index)`.",
    "starter": "// References into the slice: nothing is copied or allocated.\nfn first_last(v: &[i32]) -> Option<(&i32, &i32)> {\n    todo!()\n}\n\n// nth_from_end(v, 0) is the last item, 1 is the one before it, ...\nfn nth_from_end(v: &[i32], n: usize) -> Option<&i32> {\n    todo!()\n}\n\nfn main() {\n    println!(\"{:?}\", first_last(&[1, 2, 3]));\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn first_and_last() {\n        assert_eq!(first_last(&[1, 2, 3]), Some((&1, &3)));\n        assert_eq!(first_last(&[7]), Some((&7, &7)));\n        assert_eq!(first_last(&[]), None);\n    }\n\n    #[test]\n    fn from_end() {\n        let v = [10, 20, 30];\n        assert_eq!(nth_from_end(&v, 0), Some(&30));\n        assert_eq!(nth_from_end(&v, 2), Some(&10));\n        assert_eq!(nth_from_end(&v, 3), None);\n    }\n}\n",
    "patch": [
     [
      "fn first_last(v: &[i32]) -> Option<(&i32, &i32)> {\n    todo!()\n}",
      "fn first_last(v: &[i32]) -> Option<(&i32, &i32)> {\n    Some((v.first()?, v.last()?))\n}"
     ],
     [
      "fn nth_from_end(v: &[i32], n: usize) -> Option<&i32> {\n    todo!()\n}",
      "fn nth_from_end(v: &[i32], n: usize) -> Option<&i32> {\n    let i = v.len().checked_sub(n + 1)?;\n    v.get(i)\n}"
     ]
    ]
   }
  ],
  "p16": [],
  "p17": [],
  "p19": [],
  "p20": [],
  "p21": [],
  "p23": []
 },
 "twinSources": {
  "p1": {
   "id": "a2",
   "code": "fn first<T>(items: &[T]) -> &T {\n    &items[0]\n}\n\nfn main() {\n    println!(\"{}\", first(&[10, 20, 30]));\n    println!(\"{}\", first(&[\"a\", \"b\"]));\n}\n",
   "expect": {
    "stdout": "10\na\n"
   },
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 0,
   "say": "",
   "autoOptions": true
  },
  "p3": {
   "id": "c2",
   "code": "struct Pair<T> {\n    a: T,\n    b: T,\n}\n\nfn total(p: Pair<i32>) -> i32 {\n    p.a + p.b\n}\n\nfn main() {\n    let p = Pair { a: 1.5, b: 2.5 };\n    println!(\"{}\", total(p));\n}\n",
   "expect": "E0308",
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 1,
   "say": "The function asks for exactly `Pair<i32>`. A `Pair<f64>` is a different type, like `Vec<u8>` and `Vec<String>`. Generic parameters are part of the type's identity.",
   "autoOptions": true
  },
  "p5": {
   "id": "c3",
   "code": "use std::fmt::Display;\n\nstruct Point<T> {\n    x: T,\n}\n\nimpl<T: Display> Point<T> {\n    fn show(&self) -> String {\n        format!(\"x = {}\", self.x)\n    }\n}\n\nfn main() {\n    let p = Point { x: vec![1, 2] };\n    println!(\"{}\", p.show());\n}\n",
   "expect": "E0599",
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 1,
   "say": "A bound on the `impl` block makes the method exist only for types that meet it. `Vec<i32>` has no `Display`, so `show` does not exist for `Point<Vec<i32>>`. The error is \"method exists but trait bounds were not satisfied\".",
   "autoOptions": true
  },
  "p6": {
   "id": "c3",
   "code": "struct Wrap<T> {\n    value: T,\n}\n\nimpl<T: std::fmt::Display> Wrap<T> {\n    fn show_wrapped(&self) -> String {\n        format!(\"<{}>\", self.value)\n    }\n}\n\nfn main() {\n    let a = Wrap { value: 1 };\n    let b = Wrap { value: \"two\" };\n    println!(\"{}\", a.show_wrapped());\n    println!(\"{}\", b.show_wrapped());\n}\n",
   "expect": "ok",
   "ask": "The method `show_wrapped` is used with two types. How many copies of it does the compiler make?",
   "options": [
    "1, shared by both types.",
    "2, one for Wrap<i32> and one for Wrap<&str>.",
    "0, it is inlined away."
   ],
   "answer": 1,
   "say": "The compiler makes one copy of `show_wrapped` for each type it is used with, here `Wrap<i32>` and `Wrap<&str>`. Same rule as the functions above: one copy per type, not per call.",
   "symCheck": [
    "show_wrapped",
    2
   ]
  },
  "p7": {
   "id": "a1",
   "code": "trait Summary {\n    fn summarize(&self) -> String;\n}\n\nstruct Tweet {\n    user: String,\n}\n\nimpl Summary for Tweet {}\n\nfn main() {\n    let t = Tweet { user: String::from(\"ann\") };\n    println!(\"{}\", t.user);\n}\n",
   "expect": "E0046",
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 1,
   "say": "",
   "autoOptions": true
  },
  "p8": {
   "id": "a1",
   "code": "use std::fmt;\n\nimpl fmt::Display for Vec<i32> {\n    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {\n        write!(f, \"vec\")\n    }\n}\n\nfn main() {\n    println!(\"{}\", vec![1]);\n}\n",
   "expect": "E0117",
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 1,
   "say": "",
   "autoOptions": true
  },
  "p9": {
   "id": "c2",
   "code": "trait Greeter {\n    fn greet(&self) -> String {\n        String::from(\"Hello!\")\n    }\n}\n\nstruct Plain;\nstruct Fancy;\n\nimpl Greeter for Plain {}\n\nimpl Greeter for Fancy {\n    fn greet(&self) -> String {\n        String::from(\"Greetings, friend!\")\n    }\n}\n\nfn main() {\n    println!(\"{} | {}\", Plain.greet(), Fancy.greet());\n}\n",
   "expect": {
    "stdout": "Hello! | Greetings, friend!\n"
   },
   "ask": "What does it print?",
   "options": [
    "Hello! | Greetings, friend!",
    "Hello! | Hello!",
    "Greetings, friend! | Greetings, friend!"
   ],
   "answer": 0,
   "say": "An impl may **override** a default by writing the method. The override replaces the default completely. Note: inside an override you cannot call \"the default version\" of the same method."
  },
  "p10": {
   "id": "a2",
   "code": "trait Summary {\n    fn summarize(&self) -> String;\n}\n\nfn notify(item: &impl Summary) {\n    println!(\"Breaking! {}\", item.summarize());\n}\n\nfn main() {\n    notify(&String::from(\"hello\"));\n}\n",
   "expect": "E0277",
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 1,
   "say": "",
   "autoOptions": true
  },
  "p11": {
   "id": "a1",
   "code": "use std::fmt::Display;\n\nfn show_pair<T: Display + Clone>(x: &T) -> String {\n    format!(\"{} / {}\", x, x.clone())\n}\n\nfn main() {\n    println!(\"{}\", show_pair(&vec![1, 2]));\n}\n",
   "expect": "E0277",
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 1,
   "say": "",
   "autoOptions": true
  },
  "p12": {
   "id": "c2",
   "code": "trait Summary {\n    fn summarize(&self) -> String;\n}\n\nstruct Tweet {\n    username: String,\n    content: String,\n}\n\nimpl Summary for Tweet {\n    fn summarize(&self) -> String {\n        format!(\"{}: {}\", self.username, self.content)\n    }\n}\n\nfn latest() -> impl Summary {\n    Tweet {\n        username: String::from(\"ann\"),\n        content: String::from(\"hello\"),\n    }\n}\n\nfn main() {\n    let item = latest();\n    println!(\"{}\", item.username);\n}\n",
   "expect": "E0609",
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 1,
   "say": "The type is hidden, so `main` may use only what the trait promises. `summarize()` is fine. A field is not (E0609). This is useful: the author of `latest` can change the real type later and no caller breaks. Remember: the type is hidden, but the function still returns **one** concrete type.",
   "autoOptions": true
  },
  "p13": {
   "id": "a1",
   "code": "use std::fmt::Display;\n\nstruct Pair<T> {\n    x: T,\n    y: T,\n}\n\nimpl<T> Pair<T> {\n    fn new(x: T, y: T) -> Self {\n        Self { x, y }\n    }\n}\n\nimpl<T: Display + PartialOrd> Pair<T> {\n    fn cmp_display(&self) {\n        if self.x >= self.y {\n            println!(\"The largest member is x = {}\", self.x);\n        } else {\n            println!(\"The largest member is y = {}\", self.y);\n        }\n    }\n}\n\nfn main() {\n    let p = Pair::new(vec![1], vec![2]);\n    p.cmp_display();\n}\n",
   "expect": "E0599",
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 1,
   "say": "",
   "autoOptions": true
  },
  "p14": {
   "id": "a1",
   "code": "fn main() {\n    let r;\n    {\n        let x = 5;\n        r = &x;\n    }\n    println!(\"r: {r}\");\n}\n",
   "expect": "E0597",
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 1,
   "say": "",
   "autoOptions": true
  },
  "p16": {
   "id": "a1",
   "code": "fn longest(x: &str, y: &str) -> &str {\n    if x.len() > y.len() {\n        x\n    } else {\n        y\n    }\n}\n\nfn main() {\n    println!(\"{}\", longest(\"abcd\", \"xyz\"));\n}\n",
   "expect": "E0106",
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 1,
   "say": "",
   "autoOptions": true
  },
  "p17": {
   "id": "c1",
   "code": "fn pick<'a>(x: &'a i32, _y: &i32) -> &'a i32 {\n    x\n}\n\nfn main() {\n    let a = 1;\n    let r;\n    {\n        let b = 2;\n        r = pick(&a, &b);\n    }\n    println!(\"{}\", r);\n}\n",
   "expect": {
    "stdout": "1\n"
   },
   "ask": "b dies before r is used. Why is this fine?",
   "options": [
    "The output is tied only to x ('a). y has a separate, unrelated lifetime.",
    "The compiler forgot to check y.",
    "Because b is a number."
   ],
   "answer": 0,
   "say": "Annotations tell the compiler **which references are connected**. `_y` is not connected to the result, so its early death does not matter."
  },
  "p19": {
   "id": "c1",
   "code": "struct ImportantExcerpt<'a> {\n    part: &'a str,\n}\n\nfn main() {\n    let novel = String::from(\"Call me Ishmael. Some years ago...\");\n    let first_sentence = &novel[..15];\n    let i = ImportantExcerpt { part: first_sentence };\n    println!(\"{}\", i.part);\n}\n",
   "expect": {
    "stdout": "Call me Ishmael\n"
   },
   "ask": "What does `'a` on the struct promise?",
   "options": [
    "An ImportantExcerpt cannot outlive the string its part points into.",
    "The struct owns the string.",
    "The string lives as long as the program."
   ],
   "answer": 0,
   "say": "A struct with a reference field **borrows**. The lifetime parameter is the link between the struct and the data. Types like this are cheap (no copy), but they are tied to their source."
  },
  "p20": {
   "id": "c1",
   "code": "fn first<'a>(s: &'a str) -> &'a str {\n    &s[..1]\n}\n\nfn first_elided(s: &str) -> &str {\n    &s[..1]\n}\n\nfn main() {\n    println!(\"{} {}\", first(\"hello\"), first_elided(\"hello\"));\n}\n",
   "expect": {
    "stdout": "h h\n"
   },
   "ask": "What does the compiler do for `fn first_elided(s: &str) -> &str`?",
   "options": [
    "It fills in one shared lifetime by rule: the same as fn first_elided<'a>(s: &'a str) -> &'a str.",
    "It makes the output 'static.",
    "It skips the lifetime check."
   ],
   "answer": 0,
   "say": "The three rules: **1)** every elided input reference gets its own lifetime. **2)** if there is exactly one input lifetime, the output gets it. **3)** if one input is `&self` or `&mut self`, the output gets self's lifetime. If the output still has none, error."
  },
  "p21": {
   "id": "c2",
   "code": "struct Excerpt<'a> {\n    part: &'a str,\n}\n\nimpl<'a> Excerpt<'a> {\n    fn part(&self) -> &'a str {\n        self.part\n    }\n}\n\nfn main() {\n    let text = String::from(\"hello world\");\n    let p;\n    {\n        let e = Excerpt { part: &text };\n        p = e.part();\n    }\n    println!(\"{}\", p);\n}\n",
   "expect": {
    "stdout": "hello world\n"
   },
   "ask": "e is gone but p still works. Why?",
   "options": [
    "The method returns &'a str, tied to the text, not to the borrow of e.",
    "p was copied.",
    "e is not dropped until the end of main."
   ],
   "answer": 0,
   "say": "Writing `&'a str` says: \"this points into the original text\". The result can then outlive the struct value, which is often exactly what a parser or view needs."
  },
  "p23": {
   "id": "c1",
   "code": "fn pick<T, 'a>(x: &'a T) -> &'a T {\n    x\n}\n\nfn main() {}\n",
   "expect": "err:must be declared prior",
   "ask": "Will this compile?",
   "options": [
    "It compiles",
    "It does not compile"
   ],
   "answer": 1,
   "say": "Lifetime parameters always come **before** type and const parameters in the same `<>`. It is a hard rule, not a style choice.",
   "autoOptions": true
  }
 },
 "merged": {
  "p1": [
   "p1",
   "p2"
  ],
  "p3": [
   "p3",
   "p4"
  ],
  "p14": [
   "p14",
   "p15"
  ]
 }
};
