// New cards for the five lifetime parts the owner has NOT reached yet (2026-11-12): p17, p19, p20, p21, p23.
// Each part gets: hook (1 compiled program), worked (1 compiled example + 1 TEXT trace card, `text: true`, not compiled) and twin (1 compiled card,
// a twin of the FIRST kept predict card: new names, values and order). Merged by build-shared.js through shared/cut.js; lesson-m*.js is not edited.
// Quota: hook 1 + worked 1 + predict 2 + twin 1 + bug 2 + exercise 2 = 9 programs per part.
// Shape: hook { id, code, expect, ask }; worked [{ id, code, expect, read: [3 lines], words: [[term, plain line]] }, { id, text: true, code: <trace as text>, read, words }];
//        twin { from: '<first kept predict card>', id, code, expect, ask, options (4), answer, say, autoOptions? }.
// Only words and concepts taught before the part are used (check-taught.js is the judge). Every program here is compiled and run by build-shared.js.
const r = String.raw;
const COMPILES = ['It compiles', 'It does not compile'];

module.exports = {
  // ------------------------------------------------------------------ p17  Lifetime annotations: syntax and relationships
  p17: {
    hook: {
      id: 'h1', expect: { stdout: 'ignoring Bob\ninside: Ada\n' },
      code: r`fn first_of<'a>(x: &'a str, y: &'a str) -> &'a str {
    println!("ignoring {}", y);
    x
}

fn main() {
    let name = String::from("Ada");
    let result;
    {
        let other = String::from("Bob");
        result = first_of(name.as_str(), other.as_str());
        println!("inside: {}", result);
    }
}
`,
      ask: 'This is like `longest` from the last part: both inputs and the output share one name, `\'a`. But `first_of` only prints `y` and always returns `x`. Guess what the program prints. Then guess: if the last `println!` stood after the closing brace of the block, would it still compile?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'ignoring Bob\nAda\n' },
        code: r`fn keep_first<'a>(first: &'a str, other: &str) -> &'a str {
    println!("ignoring {}", other);
    first
}

fn main() {
    let name = String::from("Ada");
    let result;
    {
        let spare = String::from("Bob");
        result = keep_first(name.as_str(), spare.as_str());
    }
    println!("{}", result);
}
`,
        read: [
          'The name `\'a` is declared in `<>` after the function name. It is written after `&` on `first` and on the result. That says: the result comes from `first`.',
          '`other` has no name. The function reads it and [[never returns it]], so nothing ties `other` to the result.',
          'That is why `spare` can be dropped at the closing brace and `result` still works. In the hook, `y` was tied to the result as well, so `other` had to stay alive as long as the result was used.',
        ],
        words: [['tie', 'To tie two references is to give them the same lifetime name. The compiler then checks that they stay valid together.']] },
      { id: 'w3', expect: 'E0502',
        code: r`fn first_or_push(v: &mut Vec<String>) -> &String {
    if let Some(s) = v.first() {
        return s;
    }
    v.push(String::from("new"));
    &v[0]
}

fn main() {
    let mut v: Vec<String> = Vec::new();
    println!("{}", first_or_push(&mut v));
}
`,
        read: [
          "The function returns a reference, so the borrow of `v` that `return s` hands back must live as long as the output. The compiler counts that borrow as alive on every path, even the path where the `if` did not run.",
          "So `v.push` sees `v` as still borrowed: E0502. To a reader the code looks fine, but the check cannot tell which path really runs.",
          "Ask first with a check that holds no borrow, `if v.is_empty() { v.push(..) }`, change `v` if needed, and borrow once at the end with `&v[0]`.",
        ],
        words: [] },
      { id: 'w4', expect: 'E0502',
        code: r`fn main() {
    let mut v = vec![1, 2];
    let r = &mut v;

    let a = &*r;
    r.push(3);
    println!("{}", a[0]);
}
`,
        read: [
          "`*r` is the vector itself, and `&*r` is a new shared reference to it: a reborrow. `r` is still the one `&mut`, but it is paused while `a` lives.",
          "The pause lasts until the last use of `a`, not until the end of the block. The `r.push(3)` comes before the last use of `a`, so it fails with E0502. Print `a[0]` first and the same code compiles.",
          "Passing `r` to a function that takes `&mut Vec<i32>` does the same reborrow for you without writing `&mut *r`, so `r` is usable again after the call.",
        ],
        words: [] },
      { id: 'w2', text: true,
        code: r`line in main                                  name    spare   result
let name = String::from("Ada");               alive   -       -
let result;                                   alive   -       empty
{ let spare = String::from("Bob");            alive   alive   empty
  result = keep_first(name, spare);           alive   alive   points into name
}  (spare is dropped here)                    alive   gone    points into name
println!("{}", result);                       alive   gone    points into name
}  (end of main)                              gone    gone    gone
`,
        read: [
          'Read the rows from top to bottom. After the call, `result` points into `name`, because `\'a` ties the output to `first` only.',
          'On the fifth row `spare` is gone, but `result` does not point into `spare`. So reading `result` on the sixth row is safe.',
          'This table is only a picture of the program above. Nothing in it is run or checked.',
        ],
        words: [] },
    ],
    twin: { from: 'c1', id: 't1', expect: { stdout: 'rust\n' },
      code: r`fn clip<'a>(_scratch: &str, text: &'a str) -> &'a str {
    &text[..4]
}

fn main() {
    let line = String::from("rustacean");
    let shown;
    {
        let scratch = String::from("temp");
        shown = clip(&scratch, &line);
    }
    println!("{}", shown);
}
`,
      ask: '`scratch` is gone before `shown` is printed. What lets the compiler accept this?',
      options: [
        'Strings are copied when they are passed to a function, so nothing points at `scratch`.',
        'The signature ties the result to `text` only, and `line` is still alive.',
        'The compiler checks only the last line of `main`.',
        'A reference to a value from an inner block is always safe when it is not returned.',
      ], answer: 1,
      say: 'Only `text` carries `\'a`, so the result points into `line`, which lives to the end of `main`. `_scratch` has no link to the result. It may die early. The annotations say which references are connected.' },
  },

  // ------------------------------------------------------------------ p19  Lifetimes in struct definitions
  p19: {
    hook: {
      id: 'h1', expect: { stdout: 'Call me Ishmael\n34\n' },
      code: r`struct Note {
    text: String,
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let note = Note { text: String::from(&novel[..15]) };
    println!("{}", note.text);
    println!("{}", novel.len());
}
`,
      ask: '`Note` owns its text, so `String::from` makes a new copy of the first 15 letters. Guess what the program prints. Then think: what would you change in `Note` to point into `novel` and make no copy? What do you think Rust will ask you to add?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'It was the\nthe worst of times\n' },
        code: r`struct Quote<'a> {
    words: &'a str,
}

fn main() {
    let book = String::from("It was the best of times, it was the worst of times");
    let first = Quote { words: &book[..10] };
    let second = Quote { words: &book[33..] };
    println!("{}", first.words);
    println!("{}", second.words);
}
`,
        read: [
          '`Quote<\'a>` declares a lifetime name after the struct name. The field `words: &\'a str` uses it. The struct holds a reference, not its own text.',
          '`first` and `second` both point into `book`. Nothing is copied, and one book can have many quotes.',
          '`book` must stay alive as long as any `Quote` made from it. `book` is declared first, so it is dropped last.',
        ],
        words: [['lifetime parameter', 'A name like `\'a`, written in `<>` after the struct name. The struct uses it on its reference field, so each value of the struct is [[linked to the text it points into]].']] },
      { id: 'w3', expect: 'E0505',
        code: r`struct Page<'a> {
    text: String,
    first: &'a str,
}

fn main() {
    let text = String::from("hello world");
    let p = Page { first: &text[..5], text };
    println!("{}", p.first);
}
`,
        read: [
          "The struct owns `text` and wants `first` to point into it. A lifetime `'a` must name a borrow of something that outlives the struct, and here the borrowed value is the one being moved into the struct.",
          "Building the struct moves `text` while `first` still borrows it, and a borrowed value cannot be moved: E0505. In safe code a struct cannot hold a reference into its own field.",
          "Keep the position instead: a field `first_end: usize` and a method `fn first(&self) -> &str { &self.text[..self.first_end] }`. The reference is made fresh from `&self` each time, so it is always valid.",
        ],
        words: [] },
      { id: 'w2', text: true,
        code: r`line in main                                    book           first          second
let book = String::from("It was the ...");      owns the text  -              -
let first = Quote { words: &book[..10] };       owns the text  borrows book   -
let second = Quote { words: &book[33..] };      owns the text  borrows book   borrows book
println!("{}", first.words);                    alive          alive          alive
println!("{}", second.words);                   alive          alive          alive
}  (end of main)                                dropped 3rd    dropped 2nd    dropped 1st
`,
        read: [
          'Each row shows who owns the text and who only borrows it. `book` owns it. `first` and `second` borrow it.',
          'At the end of `main`, values are dropped in the reverse order they were made: `second`, then `first`, then `book`.',
          'So a `Quote` is always dropped before the text it points into. The `\'a` on the struct is how the compiler keeps this true for every `Quote`. This table is only a picture of the program above: nothing in it is run or checked.',
        ],
        words: [] },
    ],
    twin: { from: 'c1', id: 't1', expect: { stdout: '@rustlang\n' },
      code: r`struct Mention<'a> {
    handle: &'a str,
}

fn main() {
    let post = String::from("thanks @rustlang for the release");
    let m = Mention { handle: &post[7..16] };
    println!("{}", m.handle);
}
`,
      ask: 'Which sentence is true for every `Mention` value?',
      options: [
        'It keeps its own copy of the handle, so `post` may go away.',
        'It keeps `post` alive until the program ends.',
        '`\'a` counts how many seconds the `Mention` lives.',
        'It is usable only while `post`, the text it points into, is alive.',
      ], answer: 3,
      say: 'A struct with a reference field borrows. `\'a` links each `Mention` to the text it points into, so a `Mention` cannot outlive that text. Nothing is copied, and `\'a` is a link, not a time.' },
  },

  // ------------------------------------------------------------------ p20  Lifetime elision
  p20: {
    hook: {
      id: 'h1', expect: { stdout: 'ru\n' },
      code: r`fn first_two(word: &str) -> &str {
    &word[..2]
}

fn main() {
    let word = String::from("rustacean");
    println!("{}", first_two(&word));
}
`,
      ask: 'In the last parts, `longest` needed `\'a` on every reference. `first_two` also takes a reference and returns one, but there is no `\'a` anywhere. Guess what the program prints. Why do you think the compiler accepts it?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'bc\nnote: short\nhell\n' },
        code: r`fn tail(text: &str) -> &str {
    &text[1..]
}

struct Page {
    body: String,
}

impl Page {
    fn head(&self, note: &str) -> &str {
        println!("note: {}", note);
        &self.body[..4]
    }
}

fn main() {
    let page = Page { body: String::from("hello world") };
    println!("{}", tail("abc"));
    println!("{}", page.head("short"));
}
`,
        read: [
          '`tail` has one reference input and a reference output, and no `\'a`. With exactly one input, [[the output gets the same lifetime]]. This is rule 2.',
          '`head` takes `&self`. When one input is `&self`, the output gets the lifetime of `self`. This is rule 3. `note` is only read, so it does not matter that it has its own lifetime.',
          'Rule 1 comes first: every input reference gets its own lifetime. Rules 2 and 3 then pick the one for the output. If they cannot, you write it yourself.',
        ],
        words: [['elision', 'The compiler fills in lifetime names for you by three fixed rules, so you may leave them out. A lifetime you leave out is called [[b:elided]].']] },
      { id: 'w2', text: true,
        code: r`what you wrote                           what the compiler fills in

fn tail(text: &str) -> &str              fn tail<'a>(text: &'a str) -> &'a str
                                           rule 1: text gets 'a
                                           rule 2: one input lifetime, so the output gets 'a

fn head(&self, note: &str) -> &str       fn head<'a, 'b>(&'a self, note: &'b str) -> &'a str
                                           rule 1: self gets 'a, note gets 'b
                                           rule 3: one input is &self, so the output gets 'a
`,
        read: [
          'The left side is what you type. The right side is what the compiler works with. It adds the names and then checks the function body against them.',
          'In `tail` there is only one name to give, so rule 2 is enough. In `head`, the output follows `self`, never `note`.',
          'The output of `head` has the lifetime of `self`. If the output should follow `note` instead, rule 3 does not help, and you write the lifetimes out yourself.',
        ],
        words: [] },
    ],
    twin: { from: 'c1', id: 't1', expect: { stdout: '30 30\n' },
      code: r`fn head_of(list: &[i32]) -> &i32 {
    &list[0]
}

fn head_of_named<'a>(list: &'a [i32]) -> &'a i32 {
    &list[0]
}

fn main() {
    let nums = [30, 20, 10];
    println!("{} {}", head_of(&nums), head_of_named(&nums));
}
`,
      ask: 'How does the compiler read `fn head_of(list: &[i32]) -> &i32`, where no lifetime name is written?',
      options: [
        'It uses no lifetime at all, because a number needs none.',
        'The input and the output get one shared lifetime, as if `\'a` stood on both.',
        'The result gets a new lifetime of its own, separate from `list`.',
        'It refuses to compile: only `&str` may leave the names out.',
      ], answer: 1,
      say: 'By the rules, the one input reference gets a lifetime, and with exactly one input lifetime the output gets the same one. So `head_of` means the same as `head_of_named`. This works for any reference type, not only `&str`.' },
  },

  // ------------------------------------------------------------------ p21  Lifetimes in methods, and the 'static lifetime
  p21: {
    hook: {
      id: 'h1', expect: { stdout: 'hello world\n' },
      code: r`struct Cut<'a> {
    piece: &'a str,
}

impl<'a> Cut<'a> {
    fn get(&self) -> &str {
        self.piece
    }
}

fn main() {
    let text = String::from("hello world");
    let c = Cut { piece: &text };
    let p = c.get();
    println!("{}", p);
}
`,
      ask: 'A `Cut` holds a piece of `text`. The method `get` hands the piece back. Guess what the program prints. Now change it. Make `c` inside an inner block. Set `p` inside that block too. Print `p` after the block. Would that compile? `text` stays alive the whole time.',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'ann #7 label\nann\nkept\n' },
        code: r`struct Label<'a> {
    name: &'a str,
    id: u32,
}

impl<'a> Label<'a> {
    fn name(&self) -> &'a str {
        self.name
    }
    fn describe(&self) -> &str {
        self.name
    }
    fn kind(&self) -> &'static str {
        "label"
    }
}

fn keep<T: 'static>(_value: T) {
    println!("kept");
}

fn main() {
    let owner = String::from("ann");
    let name;
    {
        let label = Label { name: &owner, id: 7 };
        name = label.name();
        println!("{} #{} {}", label.describe(), label.id, label.kind());
    }
    println!("{}", name);
    keep(String::from("bob"));
}
`,
        read: [
          '`owner` is a plain `String` in `main`, not the struct. `label` is the struct, and it only holds a borrow of `owner`. `\'a` is the lifetime of that borrow of `owner`, not of `label`. '
          + '`impl<\'a> Label<\'a>` brings the struct\'s lifetime into the impl block. `describe` writes no names. Its output follows `&self`. So it is good only while `label` is alive. `name` writes `&\'a str`. Its output points into `owner`. So it stays good after `label` is gone.',
          '`kind` returns `&\'static str`. A string literal is stored in the program itself, so it is [[good for the whole run]]. `T: \'static` on `keep` means "`T` holds no short-lived borrows". An owned `String` holds none, so it fits.',
          'In `main`, `label` ends at the closing brace, but `name` is printed after it. That is fine only because `name()` is tied to `\'a`, not to `&self`.',
        ],
        words: [['\'static', 'The lifetime of the whole run of the program. String literals have it. As a bound, `T: \'static` does not mean "lives forever": it means `T` [[holds no borrows that can end early]].']] },
      { id: 'w3', expect: 'E0499',
        code: r`struct Counter<'a> {
    name: &'a str,
    n: u32,
}

impl<'a> Counter<'a> {
    fn bump(&'a mut self) {
        self.n += 1;
    }
}

fn main() {
    let mut c = Counter { name: "c", n: 0 };
    c.bump();
    c.bump();
}
`,
        read: [
          "`'a` is the lifetime of the data inside the struct (`name`). Writing `&'a mut self` says \"borrow me mutably for that long\", which is usually the whole life of `c`.",
          "After the first `bump`, `c` stays borrowed, so the second call asks for a second `&mut` at the same time: E0499.",
          "Plain `&mut self` gets a new short lifetime on every call, and the same code compiles. Write `'a` on `self` only when the output must carry it.",
        ],
        words: [] },
      { id: 'w4', expect: 'E0597',
        code: r`fn needs_static<T: 'static>(_value: T) {}

fn main() {
    let owned = String::from("hi");
    needs_static(owned.clone());
    needs_static(&owned);
}
`,
        read: [
          "`'static` is about what a value may hold, not how long a variable lives. `\"hi\"` points into the program, which lasts to the end. A `String` variable ends with its block, so a reference to it is not `'static`.",
          "`T: 'static` does not mean \"lives forever\". It means `T` holds no borrow that can end early. The owned clone passes. `&owned` is a short borrow, so E0597 stops the second call.",
          "When the compiler asks for `'static`, do not write it just to make the error go away: the short borrow is the problem. Give the value ownership instead, for example with `clone`.",
        ],
        words: [] },
      { id: 'w2', text: true,
        code: r`method                         output type        the result is good for
describe(&self) -> &str        &str (rule 3)      as long as the borrow of label: label must stay alive
name(&self) -> &'a str         &'a str            as long as the text in owner: label may go first
kind(&self) -> &'static str    &'static str       the whole run of the program

keep<T: 'static>(_value: T)    T holds no short-lived borrows
  keep(String::from("bob"))      an owned String borrows nothing: fits
`,
        read: [
          'Three methods on one struct, three different promises. Only the lifetime in the output type decides how long the result may be used.',
          'You do not need a lifetime on the method for `\'a`: it is already declared on the impl block, so the method just uses it.',
          'The last two rows are about the bound. It looks at what is inside `T`. An owned value has no borrows inside, so it fits. This table is only a picture of the program above: nothing in it is run or checked.',
        ],
        words: [] },
    ],
    twin: { from: 'c2', id: 't1', expect: { stdout: 'rust\n' },
      code: r`struct Tag<'a> {
    name: &'a str,
}

impl<'a> Tag<'a> {
    fn label(&self) -> &'a str {
        self.name
    }
}

fn lead<'a>(text: &'a str) -> &'a str {
    let tag = Tag { name: &text[..4] };
    tag.label()
}

fn main() {
    let line = String::from("rustacean");
    println!("{}", lead(&line));
}
`,
      ask: '`tag` is a local variable and dies when `lead` ends. The caller can still use the result. What allows this?',
      options: [
        'A function may return anything it built from its own locals.',
        '`label` hands back a `&\'a str` that points into `text`, not into `tag`.',
        '`text` is copied into `tag` when the struct is made.',
        'Rust waits to drop `tag` until the caller is done.',
      ], answer: 1,
      say: 'Writing `&\'a str` says: "this points into the original text". The result does not depend on `tag`, so `tag` may die first. With a plain `&str`, rule 3 would tie the result to `&self`, and returning it from `lead` would be an error.' },
  },

  // ------------------------------------------------------------------ p23  Generics, bounds and lifetimes together
  p23: {
    hook: {
      id: 'h1', expect: { stdout: '30\nx\n' },
      code: r`fn largest<T: PartialOrd>(items: &[T]) -> &T {
    let mut best = &items[0];
    for item in items {
        if item > best {
            best = item;
        }
    }
    best
}

fn main() {
    println!("{}", largest(&[12, 7, 30]));
    println!("{}", largest(&['m', 'x', 'c']));
}
`,
      ask: '`largest` has a generic type `T` and a bound `PartialOrd`. It also returns a reference, but you see no lifetime name. Guess what the program prints. Where do you think the lifetime is?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'ints: comparing 5 and 9\n9\nwords: comparing pear and apple\npear\n' },
        code: r`use std::fmt::Display;

fn bigger<'a, T: PartialOrd + Display>(x: &'a T, y: &'a T, label: &str) -> &'a T {
    println!("{}: comparing {} and {}", label, x, y);
    if x > y {
        x
    } else {
        y
    }
}

fn main() {
    let a = 5;
    let b = 9;
    println!("{}", bigger(&a, &b, "ints"));
    let s1 = String::from("pear");
    let s2 = String::from("apple");
    println!("{}", bigger(&s1, &s2, "words"));
}
`,
        read: [
          'Read the `<>` from left to right: the lifetime `\'a` first, then the type `T` with its bounds. A lifetime [[always comes before the type parameters]].',
          '`T: PartialOrd + Display` says what `T` must be able to do: be compared with `>` and be printed with `{}`. `i32` and `String` both can.',
          '`x`, `y` and the result share `\'a`, because the result is one of them. `label` is only printed, so it has no name and is not tied to the result.',
        ],
        words: [['bound', 'A line after `T:` that says what `T` must be able to do. The compiler checks the bound at every call.']] },
      { id: 'w2', text: true,
        code: r`the call                           what each part of the signature does

bigger(&s1, &s2, "words")
  T                                T = String, because x and y are &String
  T: PartialOrd + Display          String can be compared and printed: the bound is met
  'a                               the result is one of the two borrows, so it is
                                   good while both s1 and s2 are alive
  label: &str                      its own lifetime, not tied to the result
`,
        read: [
          'One signature answers [[three questions]]: which types (`T`), what they can do (the bounds), and how long the borrows live (`\'a`).',
          'The call `bigger(&a, &b, "ints")` fills in `T = i32`. The same function serves both calls, with a different `T` each time.',
          'This table is only a picture of the program above. Nothing in it is run or checked.',
        ],
        words: [] },
    ],
    twin: { from: 'c1', id: 't1', expect: 'err:must be declared prior',
      code: r`struct Slot<T: Clone, 'a> {
    item: &'a T,
}

fn main() {
    let n = 5;
    let s = Slot { item: &n };
    println!("{}", s.item);
}
`,
      ask: 'rustc stops at the first line of this struct. What is the mistake?',
      options: [
        'A struct may not have both a lifetime and a type parameter.',
        '`\'a` is written after `T`. The lifetime must come first in the `<>` list.',
        '`T: Clone` is not allowed on a struct, only on a function.',
        '`\'a` must carry a bound of its own, like `T: \'a`.',
      ], answer: 1,
      say: 'The rule is the same for a struct as for a function: lifetime parameters come before type parameters in one `<>`. `Slot<\'a, T: Clone>` would be fine. The bound on `T` does not change the order.' },
  },
};
