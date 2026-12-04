// Content for the Chapter 10 playground. Every Rust snippet here is compiled by build.js
// (rustc, edition 2021) and the result must match `expect`, so nothing shown is guessed.
// expect: 'ok' | 'E0xxx' | 'err' | 'err:<text>' | {stdout:'...'} | {sym:['pattern', count]}
const r = String.raw;

// ---------------------------------------------------------------- MODULE 1
const m1 = {
  id: 'm1',
  title: 'Generics & Monomorphization',
  tagline: 'A type parameter is a compile-time hole. The compiler fills each hole with real code.',
  intro:
    'Rust generics are not erased and not boxed. Every distinct instantiation gets its own machine code and its own layout. ' +
    'You pay in code size, never at run time. Read a bound as the contract the body may rely on, and nothing more.',
  snippets: [
    {
      id: 's1',
      title: 'Generic container with a conditional method',
      code: r`use std::fmt::Debug;

#[derive(Debug)]
struct Pipeline<T> {
    items: Vec<T>,
}

impl<T> Pipeline<T> {
    fn new() -> Self {
        Pipeline { items: Vec::new() }
    }

    // Takes ownership of the item and stores it.
    fn add(&mut self, item: T) {
        self.items.push(item);
    }

    fn count(&self) -> usize {
        self.items.len()
    }
}

// Conditional impl: this method exists only when T: Debug.
impl<T: Debug> Pipeline<T> {
    fn dump(&self) {
        for i in 0..self.items.len() {
            println!("{i}: {:?}", self.items[i]);
        }
    }
}

fn main() {
    let mut p = Pipeline::new();
    p.add("a");
    p.add("bcd");
    p.add("ef");
    println!("{}", p.count());
    p.dump();
}
`,
      expect: { stdout: '3\n0: "a"\n1: "bcd"\n2: "ef"\n' },
      notes: [
        { at: 'struct Pipeline<T>', title: 'A parameterized type', text: '<code>Pipeline&lt;u8&gt;</code> and <code>Pipeline&lt;String&gt;</code> are two different types with two different layouts. No boxing, no type tag, no runtime check. <code>T</code> is gone after type checking.' },
        { at: 'impl<T> Pipeline<T>', title: '<code>impl&lt;T&gt;</code> declares T', text: 'The <code>&lt;T&gt;</code> after <code>impl</code> introduces the parameter for the whole block. Writing <code>impl Pipeline&lt;T&gt;</code> is error E0412: the compiler reads <code>T</code> as a type name that does not exist.' },
        { at: 'fn add(&mut self, item: T)', title: 'One type for every call', text: '<code>T</code> is one hole for the whole value. The first <code>add</code> call fixes it. Passing a number after a <code>&amp;str</code> would be E0308.' },
        { at: 'impl<T: Debug> Pipeline<T>', title: 'Methods that appear per instantiation', text: '<code>dump</code> exists only for <code>T: Debug</code>. Calling it on a <code>Pipeline</code> of a non-Debug type is E0599 at compile time (see Assessment Q3). No run-time check exists.' },
        { at: 'for i in 0..self.items.len()', title: 'Index loop', text: 'A plain loop over the positions. <code>println!</code> only borrows <code>self.items[i]</code>, so the <code>Vec</code> is not moved.' },
        { at: 'let mut p = Pipeline::new();', title: 'Inference does the rest', text: 'No type is written. The first <code>add</code> call sets <code>T = &amp;str</code>, so <code>p</code> is <code>Pipeline&lt;&amp;str&gt;</code>. <code>&amp;str: Debug</code>, so <code>dump</code> resolves.' },
      ],
    },
    {
      id: 's2',
      title: 'Monomorphization and layout',
      code: r`use std::mem::size_of;

struct Tagged<T> {
    tag: u8,
    value: T,
}

fn largest<T: PartialOrd + Copy>(xs: &[T]) -> T {
    let mut best = xs[0];
    for &x in xs {
        if x > best {
            best = x;
        }
    }
    best
}

fn main() {
    // The compiler emits one copy of \`largest\` per concrete T.
    let a = largest(&[3_i32, 9, 4]);
    let b = largest(&[1.5_f64, 0.2]);
    println!("{a} {b}");
    println!("{}", size_of::<Tagged<u8>>());
    println!("{}", size_of::<Tagged<u64>>());
}
`.replace(/\\`/g, '`'),
      expect: { stdout: '9 1.5\n2\n16\n' },
      notes: [
        { at: 'struct Tagged<T>', title: 'Layout is per instantiation', text: '<code>size_of::&lt;Tagged&lt;T&gt;&gt;()</code> is computed separately for each <code>T</code>. Generic code cannot assume one size. That is also why <code>T</code> is <code>Sized</code> by default.' },
        { at: 'fn largest<T: PartialOrd + Copy>', title: 'Each bound buys one capability', text: '<code>PartialOrd</code> buys <code>&gt;</code>. <code>Copy</code> buys reading out of the slice by value. Without <code>Copy</code> you must return <code>&amp;T</code>.' },
        { at: 'let mut best = xs[0];', title: 'A copy, not a move', text: 'Indexing a slice cannot move out of it. This line compiles only because of <code>T: Copy</code>. Remove the bound and you get E0508.' },
        { at: 'for &x in xs', title: 'Pattern destructures the reference', text: '<code>&amp;x</code> turns each <code>&amp;T</code> into a <code>T</code> by copy. Also needs <code>Copy</code>.' },
        { at: 'largest(&[3_i32, 9, 4])', title: 'Instance #1: <code>largest::&lt;i32&gt;</code>', text: 'First copy of the function, specialized for <code>i32</code>. The comparison becomes one signed integer compare.' },
        { at: 'largest(&[1.5_f64, 0.2])', title: 'Instance #2: <code>largest::&lt;f64&gt;</code>', text: 'Separate machine code with a float compare. Nothing is shared with instance #1. Zero indirection, zero dispatch, but the code size is the sum of all copies.' },
        { at: 'size_of::<Tagged<u8>>()', title: '1 + 1 = 2', text: 'Both fields have alignment 1, so no padding is needed.' },
        { at: 'size_of::<Tagged<u64>>()', title: 'Not 9: padding', text: '<code>u64</code> must sit on an 8-byte boundary. A 1-byte tag plus 8 bytes becomes 16, not 9. Try the Layout Probe below.' },
      ],
    },
  ],
  bugs: [
    {
      id: 'b1',
      title: 'Bug 1.1 · The comparison that does not exist',
      brief: 'The function must work for any type that can be ordered. Which fix is correct?',
      code: r`fn largest<T>(xs: &[T]) -> &T {
    let mut best = &xs[0];
    for x in xs {
        if x > best {
            best = x;
        }
    }
    best
}

fn main() {
    println!("{}", largest(&[3, 9, 4]));
}
`,
      expect: 'E0369',
      options: [
        { label: 'Add the bound <code>T: PartialOrd</code>', patch: [['fn largest<T>', 'fn largest<T: PartialOrd>']], correct: true, expect: 'ok',
          why: '<code>&gt;</code> is the method <code>PartialOrd::gt</code>. The body may only use what the bounds promise, so the bound must be on the signature.' },
        { label: 'Add the bound <code>T: Copy</code>', patch: [['fn largest<T>', 'fn largest<T: Copy>']], expect: 'E0369',
          why: '<code>Copy</code> says values can be duplicated. It says nothing about ordering.' },
        { label: 'Add the bound <code>T: Clone</code>', patch: [['fn largest<T>', 'fn largest<T: Clone>']], expect: 'E0369',
          why: '<code>Clone</code> gives <code>.clone()</code>. It still gives no <code>&gt;</code>.' },
        { label: 'Add the bound <code>T: Eq</code>', patch: [['fn largest<T>', 'fn largest<T: Eq>']], expect: 'E0369',
          why: '<code>Eq</code> is "equality is total". It has no ordering. <code>&gt;</code> needs <code>PartialOrd</code>, and <code>Eq</code> does not imply it.' },
      ],
    },
    {
      id: 'b2',
      title: 'Bug 1.2 · Used after move',
      brief: 'Keep the signature <code>x: T -> (T, T)</code> and the body <code>(x, x)</code>. Which bound makes it compile?',
      code: r`fn duplicate<T>(x: T) -> (T, T) {
    (x, x)
}

fn main() {
    println!("{:?}", duplicate(5));
}
`,
      expect: 'E0382',
      options: [
        { label: '<code>T: Copy</code>', patch: [['fn duplicate<T>', 'fn duplicate<T: Copy>']], correct: true, expect: 'ok',
          why: 'With <code>Copy</code>, using <code>x</code> twice copies it. Nothing moves.' },
        { label: '<code>T: Clone</code>', patch: [['fn duplicate<T>', 'fn duplicate<T: Clone>']], expect: 'E0382',
          why: '<code>Clone</code> is explicit. The body would have to call <code>x.clone()</code>. A bound is a permission, not an automatic action.' },
        { label: '<code>T: Default</code>', patch: [['fn duplicate<T>', 'fn duplicate<T: Default>']], expect: 'E0382',
          why: '<code>Default</code> makes new values. It does not make a value usable twice.' },
        { label: '<code>T: Send + \'static</code>', patch: [['fn duplicate<T>', "fn duplicate<T: Send + 'static>"]], expect: 'E0382',
          why: 'Thread-safety and lifetime bounds are not about copying.' },
      ],
    },
    {
      id: 'b3',
      title: 'Bug 1.3 · Two arrays, two lengths',
      brief: 'Keep one generic function, both arguments as arrays (no slices, no Vec, no heap), lengths known to the type system. Which signature works?',
      code: r`fn sum_both<const N: usize>(a: [u8; N], b: [u8; N]) -> u32 {
    let mut total: u32 = 0;
    for x in a {
        total += x as u32;
    }
    for x in b {
        total += x as u32;
    }
    total
}

fn main() {
    println!("{}", sum_both([1, 2, 3], [4, 5]));
}
`,
      expect: 'E0308',
      options: [
        { label: '<code>&lt;const N: usize, const M: usize&gt;(a: [u8; N], b: [u8; M])</code>', patch: [['fn sum_both<const N: usize>(a: [u8; N], b: [u8; N])', 'fn sum_both<const N: usize, const M: usize>(a: [u8; N], b: [u8; M])']], correct: true, expect: 'ok',
          why: 'Each array length is its own const parameter. Both are inferred from the call. This is monomorphized per pair <code>(N, M)</code>.' },
        { label: '<code>b: [u8; N + 1]</code>', patch: [['b: [u8; N]', 'b: [u8; N + 1]']], expect: 'err',
          why: 'Arithmetic on const parameters in a type needs <code>generic_const_exprs</code>, which is unstable.' },
        { label: '<code>b: [u8; _]</code>', patch: [['b: [u8; N]', 'b: [u8; _]']], expect: 'err',
          why: '<code>_</code> is allowed in expressions and let-types, not in a function signature.' },
        { label: 'Add <code>where [(); N]:</code>', patch: [['-> u32 {', '-> u32\nwhere\n    [(); N]:,\n{']], expect: 'E0308',
          why: 'A where-clause cannot change the type of an argument. The two arrays still must share one <code>N</code>.' },
      ],
    },
  ],
};

// ---------------------------------------------------------------- MODULE 2
const m2 = {
  id: 'm2',
  title: 'Traits, Coherence & Blanket Implementations',
  tagline: 'A trait is a contract. Coherence keeps the contract unambiguous across every crate.',
  intro:
    'For a given type, a trait may be implemented once in the whole dependency graph. The orphan rule and the overlap check enforce it. ' +
    'Blanket impls are the strongest tool here and the reason you sometimes cannot write one more impl.',
  snippets: [
    {
      id: 's1',
      title: 'Blanket impl over Display',
      code: r`use std::fmt::{self, Display};

trait Describe {
    fn describe(&self) -> String;
}

// Blanket impl: every Display type gets Describe for free.
impl<T: Display> Describe for T {
    fn describe(&self) -> String {
        format!("<{}>", self)
    }
}

struct Money(u64);

impl fmt::Display for Money {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{} coins", self.0)
    }
}

fn main() {
    println!("{}", 42.describe());
    println!("{}", "hi".describe());
    println!("{}", Money(7).describe());
}
`,
      expect: { stdout: '<42>\n<hi>\n<7 coins>\n' },
      notes: [
        { at: 'trait Describe', title: 'A local trait', text: 'You own this trait, so you may implement it for any type, even types from other crates. This is the "local trait" half of the orphan rule.' },
        { at: 'impl<T: Display> Describe for T', title: 'Blanket impl', text: 'Covers every type that implements <code>Display</code>, now and in future crates. std uses the same shape for <code>impl&lt;T: Display&gt; ToString for T</code>. Resolved at compile time: zero run-time cost.' },
        { at: 'impl fmt::Display for Money', title: 'A local type with Display', text: '<code>Money</code> is a local type and implements <code>Display</code> by hand. The blanket impl then covers it with no extra code.' },
        { at: '42.describe()', title: 'Resolution', text: '<code>i32: Display</code>, so the blanket impl applies. The trait only has to be in scope.' },
        { at: 'Money(7).describe()', title: 'Same method, new type', text: '<code>Money: Display</code>, so the blanket impl applies. No second impl of <code>Describe</code> is written.' },
      ],
    },
  ],
  bugs: [
    {
      id: 'b1',
      title: 'Bug 2.1 · The orphan rule',
      brief: 'You want <code>println!("{}", vec![Money(1)])</code> to work. Which fix is correct?',
      code: r`use std::fmt;

struct Money(u64);

impl fmt::Display for Vec<Money> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{} coins", self.len())
    }
}

fn main() {
    println!("{}", vec![Money(1)]);
}
`,
      expect: 'E0117',
      options: [
        { label: 'Wrap it: <code>struct Wallet(Vec&lt;Money&gt;)</code> and implement <code>Display</code> for <code>Wallet</code>', correct: true, expect: 'ok',
          patch: [['struct Money(u64);', 'struct Money(u64);\nstruct Wallet(Vec<Money>);'], ['for Vec<Money>', 'for Wallet'], ['self.len()', 'self.0.len()'], ['vec![Money(1)]', 'Wallet(vec![Money(1)])']],
          why: 'The newtype is a local type, so a foreign trait on it is allowed. This is the standard answer: new type, new impl.' },
        { label: 'Make it generic: <code>impl&lt;T&gt; fmt::Display for Vec&lt;T&gt;</code>', patch: [['for Vec<Money>', 'for Vec<T>'], ['impl fmt::Display', 'impl<T> fmt::Display']], expect: 'E0117',
          why: 'Generic does not help. <code>Vec</code> and <code>Display</code> are both foreign. Local-ness cannot come from a parameter.' },
        { label: 'Implement it for <code>&amp;Vec&lt;Money&gt;</code> instead', patch: [['for Vec<Money>', 'for &Vec<Money>']], expect: 'E0117',
          why: '<code>&amp;</code> is transparent for the rule, but <code>Vec&lt;Money&gt;</code> itself is not local. Only a local type in the right position counts.' },
        { label: 'Add <code>#[allow(orphan_rules)]</code>', patch: [['impl fmt::Display', '#[allow(orphan_rules)]\nimpl fmt::Display']], expect: 'E0117',
          why: 'The orphan rule is a hard error, not a lint. That name is not even a lint.' },
      ],
    },
    {
      id: 'b2',
      title: 'Bug 2.2 · Overlapping implementations',
      brief: 'Both impls are valid on their own. Which change makes the pair compile and keeps both behaviors?',
      code: r`use std::fmt::Display;

trait Describe {
    fn describe(&self) -> String;
}

impl<T: Display> Describe for T {
    fn describe(&self) -> String {
        format!("<{}>", self)
    }
}

impl Describe for Vec<u8> {
    fn describe(&self) -> String {
        format!("{} bytes", self.len())
    }
}

fn main() {
    println!("{}", vec![1u8].describe());
}
`,
      expect: 'E0119',
      options: [
        { label: 'Use a local newtype <code>Bytes(Vec&lt;u8&gt;)</code> for the second impl', correct: true, expect: 'ok',
          patch: [['impl Describe for Vec<u8> {', 'struct Bytes(Vec<u8>);\n\nimpl Describe for Bytes {'], ['self.len()', 'self.0.len()'], ['vec![1u8].describe()', 'Bytes(vec![1u8]).describe()']],
          why: 'For a local type the compiler knows Display is not implemented (nobody else can add it), so the impls cannot overlap.' },
        { label: 'Remove the bound: <code>impl&lt;T&gt; Describe for T</code>', patch: [['impl<T: Display> Describe', 'impl<T> Describe'], ['format!("<{}>", self)', 'String::from("any")']], expect: 'E0119',
          why: 'That blanket impl covers every type, including <code>Vec&lt;u8&gt;</code>. It overlaps even more.' },
        { label: 'Add <code>where Vec&lt;u8&gt;: !Display</code>', patch: [['impl Describe for Vec<u8> {', 'impl Describe for Vec<u8>\nwhere\n    Vec<u8>: !Display,\n{']], expect: 'err',
          why: 'Negative bounds do not exist on stable Rust.' },
        { label: 'Use specialization: <code>default fn</code> + <code>#![feature(specialization)]</code>', patch: [['use std::fmt::Display;', '#![feature(specialization)]\nuse std::fmt::Display;'], ['    fn describe(&self) -> String {\n        format!("<{}>", self)', '    default fn describe(&self) -> String {\n        format!("<{}>", self)']], expect: 'E0554',
          why: 'Specialization is nightly only and still not sound. It is not a stable answer.' },
      ],
    },
    {
      id: 'b3',
      title: 'Bug 2.3 · Missing trait bound',
      brief: 'The generic function prints <code>item</code> with <code>{}</code>, but <code>T</code> promises nothing. Which change makes it compile and keeps <code>main</code> as it is?',
      code: r`fn label<T>(item: &T) -> String {
    format!("[{}]", item)
}

fn main() {
    println!("{}", label(&7u8));
}
`,
      expect: 'E0277',
      options: [
        { label: 'Add the bound: <code>fn label&lt;T: std::fmt::Display&gt;(item: &amp;T)</code>', correct: true, expect: 'ok',
          patch: [['fn label<T>(item: &T)', 'fn label<T: std::fmt::Display>(item: &T)']],
          why: 'A bound is the contract. <code>{}</code> needs <code>Display</code>, so the function asks for it. Callers must now pass a type that has it, and <code>u8</code> does.' },
        { label: 'Use the wrong bound: <code>T: std::fmt::Debug</code>', patch: [['fn label<T>(item: &T)', 'fn label<T: std::fmt::Debug>(item: &T)']], expect: 'E0277',
          why: '<code>Debug</code> is for <code>{:?}</code>. The body still uses <code>{}</code>, which needs <code>Display</code>.' },
        { label: 'Switch to <code>{:?}</code> and keep <code>T</code> bare', patch: [['format!("[{}]", item)', 'format!("[{:?}]", item)']], expect: 'E0277',
          why: 'Now the body needs <code>Debug</code>, and <code>T</code> still promises nothing. The bound is still missing.' },
        { label: 'Use the wrong bound: <code>T: Clone</code>', patch: [['fn label<T>(item: &T)', 'fn label<T: Clone>(item: &T)']], expect: 'E0277',
          why: '<code>Clone</code> lets you copy a value. It does not let you print one. Ask for the bound the body really uses.' },
      ],
    },
  ],
};

// ---------------------------------------------------------------- MODULE 3
const m3 = {
  id: 'm3',
  title: 'Lifetimes, Subtyping & Zero-Copy Parsing',
  tagline: 'A lifetime names a region where a borrow is valid. It never changes how long data lives.',
  intro:
    'Lifetimes are checked at compile time and erased before code generation. They prove that a reference cannot outlive its owner. ' +
    'Zero-copy parsing is where you spend them: a view struct holds <code>&amp;\'a</code> slices of one buffer, and the signature says so.',
  snippets: [
    {
      id: 's1',
      title: 'Zero-copy record parser',
      code: r`#[derive(Debug)]
struct Record<'a> {
    id: u32,
    name: &'a str,
    payload: &'a [u8],
}

fn parse_record<'a>(buf: &'a [u8]) -> Option<(Record<'a>, &'a [u8])> {
    let id = u32::from_le_bytes(buf.get(..4)?.try_into().ok()?);
    let name_len = *buf.get(4)? as usize;
    let name = std::str::from_utf8(buf.get(5..5 + name_len)?).ok()?;
    let rest = buf.get(5 + name_len..)?;
    let payload_len = *rest.first()? as usize;
    let payload = rest.get(1..1 + payload_len)?;
    let tail = &rest[1 + payload_len..];
    Some((Record { id, name, payload }, tail))
}

fn main() {
    let wire = [7, 0, 0, 0, 2, b'h', b'i', 3, 1, 2, 3, 9];
    let (rec, tail) = parse_record(&wire).unwrap();
    println!("{rec:?} tail={tail:?}");
}
`,
      expect: { stdout: 'Record { id: 7, name: "hi", payload: [1, 2, 3] } tail=[9]\n' },
      notes: [
        { at: "struct Record<'a>", title: 'A struct that borrows', text: "<code>'a</code> is a region of the input buffer. <code>Record</code> holds views, not copies, so building one allocates nothing. The struct cannot outlive the buffer, and the compiler checks it." },
        { at: "fn parse_record<'a>", title: 'One lifetime ties output to input', text: "Both the <code>Record</code> and the returned tail borrow from <code>buf</code>. The caller must keep <code>buf</code> alive for as long as it uses either of them." },
        { at: 'let id = u32::from_le_bytes', title: 'Small fields are copied', text: 'A <code>u32</code> is 4 bytes. Copying it out is cheaper than holding a reference (8 bytes) and removes a lifetime dependency for that field. Borrow only what is big.' },
        { at: 'std::str::from_utf8', title: 'Validation is not free', text: 'Returns a <code>&amp;str</code> pointing into the same buffer, so no allocation. But checking UTF-8 is O(n). If you do not need text, keep <code>&amp;[u8]</code>.' },
        { at: 'let tail = &rest[1 + payload_len..];', title: 'The rest of the stream', text: "Same <code>'a</code>. Feed the tail to <code>parse_record</code> again to read a sequence of records with no copying at all." },
        { at: 'let wire = [7, 0, 0, 0', title: 'The owner', text: '<code>wire</code> owns the bytes. <code>rec</code> and <code>tail</code> are borrows and must not outlive it. In an on-chain program this owner is the account data.' },
      ],
    },
    {
      id: 's2',
      title: 'Lifetime subtyping and independent lifetimes',
      code: r`struct Config {
    max_len: usize,
}

// 'b: 'a means "'b outlives 'a". A longer-lived borrow can be used as a shorter one.
fn pick<'a, 'b: 'a>(primary: &'a str, fallback: &'b str, cfg: &Config) -> &'a str {
    if primary.len() <= cfg.max_len {
        primary
    } else {
        fallback
    }
}

struct Parser<'src, 'cfg> {
    input: &'src str,
    cfg: &'cfg Config,
}

impl<'src, 'cfg> Parser<'src, 'cfg> {
    // The output borrows only from the input, never from cfg or from self.
    fn token(&self) -> &'src str {
        let end = self.input.len().min(self.cfg.max_len);
        &self.input[..end]
    }
}

fn main() {
    let cfg = Config { max_len: 3 };
    println!("{}", pick("ab", "xyz", &cfg));
    let token;
    {
        let p = Parser { input: "abcdef", cfg: &cfg };
        token = p.token();
    } // p is dropped here, but token only borrows the input.
    println!("{token}");
}
`,
      expect: { stdout: 'ab\nabc\n' },
      notes: [
        { at: "fn pick<'a, 'b: 'a>", title: "<code>'b: 'a</code> reads \"'b outlives 'a\"", text: "Subtyping for lifetimes: a longer region is a subtype of a shorter one, so <code>&amp;'b str</code> can be used where <code>&amp;'a str</code> is expected. Returning <code>fallback</code> as <code>&amp;'a str</code> is sound only with this bound." },
        { at: 'cfg: &Config) ->', title: 'An unrelated lifetime', text: 'This reference has its own elided lifetime. The return type does not mention it, so the result never borrows from <code>cfg</code>. Fewer links means fewer constraints for callers.' },
        { at: "struct Parser<'src, 'cfg>", title: 'Two independent regions', text: "Input and config can live in different scopes. A single <code>'a</code> would force both to the shorter one. Split lifetimes when two borrows have different owners." },
        { at: "fn token(&self) -> &'src str", title: "Name <code>'src</code>, not <code>&amp;self</code>", text: "With elision, the returned reference would be tied to <code>&amp;self</code>. Writing <code>'src</code> says: the token outlives the parser, only the input must stay alive. This is Bug 3.2." },
        { at: 'let end = self.input.len().min(self.cfg.max_len);', title: 'Reading through two borrows', text: 'Reading <code>cfg</code> inside the method is fine. It just does not leak into the return type.' },
        { at: 'token = p.token();', title: 'Used after the parser is gone', text: "<code>p</code> is dropped at the closing brace, yet <code>token</code> stays valid, because its type is <code>&amp;'src str</code> and not a borrow of <code>p</code>." },
      ],
    },
  ],
  bugs: [
    {
      id: 'b1',
      title: 'Bug 3.1 · E0515, returning a dangling reference',
      brief: 'The function must return the upper-cased text as a string slice. Which fix is correct?',
      code: r`fn shout(text: &str) -> &str {
    let upper = text.to_uppercase();
    &upper
}

fn main() {
    println!("{}", shout("ab"));
}
`,
      expect: 'E0515',
      options: [
        { label: 'Return an owned value: <code>-&gt; String</code> and return <code>upper</code> itself', correct: true, expect: 'ok',
          patch: [['-> &str {', '-> String {'], ['&upper\n}', 'upper\n}']],
          why: '<code>upper</code> is dropped when the function returns, so nothing can borrow from it. The data must be moved out (owned), or the borrow must come from the argument.' },
        { label: "Annotate the return as <code>&amp;'static str</code>", patch: [['-> &str {', "-> &'static str {"]], expect: 'err',
          why: "A lifetime annotation describes a relationship. It cannot make a local value live longer." },
        { label: "Add a free lifetime: <code>fn shout&lt;'a&gt;(text: &amp;str) -&gt; &amp;'a str</code>", patch: [['fn shout(text: &str) -> &str {', "fn shout<'a>(text: &str) -> &'a str {"]], expect: 'E0515',
          why: "An output lifetime with no input to borrow from just means \"any lifetime the caller likes\". The body still returns a reference to a local." },
        { label: 'Turn the local into a <code>static</code>', patch: [['let upper = text.to_uppercase();', 'static UPPER: String = text.to_uppercase();'], ['&upper\n}', '&UPPER\n}']], expect: 'err',
          why: 'A static is built at compile time from constants. It cannot depend on a run-time argument.' },
      ],
    },
    {
      id: 'b2',
      title: 'Bug 3.2 · The elided <code>&self</code> lifetime',
      brief: 'The parser is dropped, but the returned text is still used. Which change fixes it?',
      code: r`struct Parser<'a> {
    input: &'a str,
}

impl<'a> Parser<'a> {
    fn rest(&self) -> &str {
        &self.input[1..]
    }
}

fn main() {
    let rest;
    {
        let p = Parser { input: "abc" };
        rest = p.rest();
    }
    println!("{rest}");
}
`,
      expect: 'E0597',
      options: [
        { label: "Return <code>&amp;'a str</code>", patch: [['fn rest(&self) -> &str', "fn rest(&self) -> &'a str"]], correct: true, expect: 'ok',
          why: "Elision ties the result to <code>&amp;self</code>, the short borrow of the parser. Naming <code>'a</code> ties it to the input, which outlives the parser." },
        { label: "Take <code>&amp;'a self</code>", patch: [['fn rest(&self) -> &str', "fn rest(&'a self) -> &str"]], expect: 'E0597',
          why: "That borrows the parser for all of <code>'a</code>. It makes the borrow of <code>p</code> longer, which is the opposite of what you need." },
        { label: "Return <code>&amp;'static str</code>", patch: [['fn rest(&self) -> &str', "fn rest(&self) -> &'static str"]], expect: 'err',
          why: "<code>input</code> is only <code>'a</code>, not <code>'static</code>. The compiler refuses to promote it." },
        { label: "Spell out the same thing: <code>fn rest&lt;'b&gt;(&amp;'b self) -&gt; &amp;'b str</code>", patch: [['fn rest(&self) -> &str', "fn rest<'b>(&'b self) -> &'b str"]], expect: 'E0597',
          why: 'That is exactly what elision already did. Writing it out changes nothing.' },
      ],
    },
    {
      id: 'b3',
      title: 'Bug 3.3 · Which lifetime outlives which',
      brief: 'The function returns data from <code>b</code> as <code>&amp;\'a str</code>. Which signature is correct?',
      code: r`fn pick<'a, 'b>(a: &'a str, b: &'b str, first: bool) -> &'a str {
    if first { a } else { b }
}

fn main() {
    println!("{}", pick("x", "y", false));
}
`,
      expect: 'err:lifetime may not live long enough',
      options: [
        { label: "<code>&lt;'a, 'b: 'a&gt;</code>", patch: [["fn pick<'a, 'b>", "fn pick<'a, 'b: 'a>"]], correct: true, expect: 'ok',
          why: "To use <code>&amp;'b str</code> as <code>&amp;'a str</code>, <code>'b</code> must outlive <code>'a</code>. That is <code>'b: 'a</code>." },
        { label: "<code>&lt;'a: 'b, 'b&gt;</code>", patch: [["fn pick<'a, 'b>", "fn pick<'a: 'b, 'b>"]], expect: 'err:lifetime may not live long enough',
          why: "Wrong direction. It says <code>'a</code> outlives <code>'b</code>, which helps returning <code>a</code> as <code>&amp;'b</code>, not <code>b</code> as <code>&amp;'a</code>." },
        { label: "Change the return to <code>&amp;'b str</code>", patch: [["-> &'a str {", "-> &'b str {"]], expect: 'err:lifetime may not live long enough',
          why: "Now returning <code>a</code> is the problem. Same bug, other branch." },
        { label: "Change the return to <code>&amp;'static str</code>", patch: [["-> &'a str {", "-> &'static str {"]], expect: 'err:lifetime may not live long enough',
          why: "Neither input is <code>'static</code>, so neither branch can be returned." },
      ],
    },
  ],
};

// ------------------------------------------------------------ LABS (data)
// Layout probe: Tagged<T> { tag: u8, value: T }. Sizes are measured by build.js with real rustc.
const sizeTypes = ['u8', 'u16', 'u32', 'u64', 'u128', '[u8; 3]', '(u8, u32)', '&str', 'Option<u32>', 'Option<&u8>'];

// Instantiation explorer: what each T adds. `bad` means the bound check fails.
const instTypes = [
  { t: 'i32', cmp: 'signed integer compare', ok: true },
  { t: 'u64', cmp: 'unsigned integer compare', ok: true },
  { t: 'f64', cmp: 'float compare (NaN: always false)', ok: true },
  { t: 'char', cmp: 'compare as a 32-bit scalar value', ok: true },
  { t: 'String', cmp: '', ok: false, code: r`fn largest<T: PartialOrd + Copy>(xs: &[T]) -> T { xs[0] }
fn main() { largest(&[String::new()]); }
` },
];

// Coherence lab: compile every (trait, type) pair in a tiny crate.
const coherence = {
  traits: [
    { id: 'display', label: 'Display (from std, foreign)', head: 'std::fmt::Display', body: "fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result { Ok(()) }" },
    { id: 'describe', label: 'Describe (declared here, local)', head: 'Describe', body: '' },
  ],
  types: [
    { id: 'vec_i32', label: 'Vec<i32>', header: (t) => `impl ${t} for Vec<i32>`, note: 'foreign type' },
    { id: 'money', label: 'Money', header: (t) => `impl ${t} for Money`, note: 'local type' },
    { id: 'vec_money', label: 'Vec<Money>', header: (t) => `impl ${t} for Vec<Money>`, note: 'foreign type with a local parameter' },
    { id: 'ref_money', label: '&Money', header: (t) => `impl ${t} for &Money`, note: 'a reference to a local type' },
    { id: 'any_t', label: 'any T', header: (t) => `impl<T> ${t} for T`, note: 'blanket over every type' },
  ],
  prelude: 'struct Money;\ntrait Describe { }\n',
};

// Lifetime timelines. Anchors are matched against a line's text; `$end` is the last line.
const timelines = [
  {
    id: 'tl1',
    title: 'Dangling across a scope',
    blurb: 'A borrow lives from where it is made to its last use. It must not run past the owner.',
    variants: [
      {
        label: 'Use `result` inside the block',
        code: r`fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() >= y.len() { x } else { y }
}

fn main() {
    let outer = String::from("long string");
    let result;
    {
        let inner = String::from("xyz");
        result = longest(&outer, &inner);
        println!("{result}");
    }
}
`,
        expect: 'ok',
        bars: [
          { name: 'outer', kind: 'owner', from: 'let outer', to: '$end' },
          { name: 'inner', kind: 'owner', from: 'let inner', to: '    }' },
          { name: 'result', kind: 'borrow', from: 'result = longest', to: 'println!("{result}")' },
        ],
        conflict: { at: '    }', label: 'inner dropped' },
      },
      {
        label: 'Use `result` after the block',
        code: r`fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() >= y.len() { x } else { y }
}

fn main() {
    let outer = String::from("long string");
    let result;
    {
        let inner = String::from("xyz");
        result = longest(&outer, &inner);
    }
    println!("{result}");
}
`,
        expect: 'E0597',
        bars: [
          { name: 'outer', kind: 'owner', from: 'let outer', to: '$end' },
          { name: 'inner', kind: 'owner', from: 'let inner', to: '    }' },
          { name: 'result', kind: 'borrow', from: 'result = longest', to: 'println!("{result}")' },
        ],
        conflict: { at: '    }', label: 'inner dropped' },
      },
    ],
  },
  {
    id: 'tl2',
    title: 'Borrow vs mutation (NLL)',
    blurb: 'The borrow ends at its last use, not at the end of the block. A write in between is fine only if the borrow is already dead.',
    variants: [
      {
        label: 'Last use before the push',
        code: r`fn main() {
    let mut v = vec![1, 2, 3];
    let first = &v[0];
    println!("{first}");
    v.push(4);
}
`,
        expect: 'ok',
        bars: [
          { name: 'v', kind: 'owner', from: 'let mut v', to: '$end' },
          { name: 'first', kind: 'borrow', from: 'let first', to: 'println!("{first}")' },
        ],
        conflict: { at: 'v.push(4)', label: 'v may reallocate' },
      },
      {
        label: 'Use after the push',
        code: r`fn main() {
    let mut v = vec![1, 2, 3];
    let first = &v[0];
    v.push(4);
    println!("{first}");
}
`,
        expect: 'E0502',
        bars: [
          { name: 'v', kind: 'owner', from: 'let mut v', to: '$end' },
          { name: 'first', kind: 'borrow', from: 'let first', to: 'println!("{first}")' },
        ],
        conflict: { at: 'v.push(4)', label: 'v may reallocate' },
      },
    ],
  },
  {
    id: 'tl3',
    title: 'Parsed view vs buffer write',
    blurb: 'Same rule with a zero-copy view. Writing to the buffer while a view is alive is rejected.',
    variants: [
      {
        label: 'View printed, then buffer written',
        code: r`fn name(buf: &[u8]) -> &str {
    std::str::from_utf8(&buf[1..3]).unwrap()
}

fn main() {
    let mut buf = vec![0u8, b'h', b'i'];
    let n = name(&buf);
    println!("{n}");
    buf[0] = 9;
}
`,
        expect: 'ok',
        bars: [
          { name: 'buf', kind: 'owner', from: 'let mut buf', to: '$end' },
          { name: 'n', kind: 'borrow', from: 'let n = name', to: 'println!("{n}")' },
        ],
        conflict: { at: 'buf[0] = 9;', label: 'buf written' },
      },
      {
        label: 'Buffer written, then view printed',
        code: r`fn name(buf: &[u8]) -> &str {
    std::str::from_utf8(&buf[1..3]).unwrap()
}

fn main() {
    let mut buf = vec![0u8, b'h', b'i'];
    let n = name(&buf);
    buf[0] = 9;
    println!("{n}");
}
`,
        expect: 'E0502',
        bars: [
          { name: 'buf', kind: 'owner', from: 'let mut buf', to: '$end' },
          { name: 'n', kind: 'borrow', from: 'let n = name', to: 'println!("{n}")' },
        ],
        conflict: { at: 'buf[0] = 9;', label: 'buf written' },
      },
    ],
  },
];

// ------------------------------------------------------------- ASSESSMENT
// `verify`: programs compiled by build.js. `optionCode`: one program per option (same order as options).
const assessment = [
  {
    id: 'q1', mod: 1,
    q: 'How many separate machine-code copies of <code>largest</code> exist in this program (debug build, no inlining)?',
    code: r`fn largest<T: PartialOrd + Copy>(xs: &[T]) -> T {
    let mut best = xs[0];
    for &x in xs {
        if x > best {
            best = x;
        }
    }
    best
}

fn main() {
    let a = largest(&[3_i32, 9, 4]);
    let b = largest(&[7_i32, 1]);
    let c = largest(&[1.5_f64, 0.2]);
    let d = largest(&[b'a', b'z']);
    println!("{a} {b} {c} {d}");
}
`,
    options: ['1', '2', '3', '4'],
    answer: 2,
    why: 'Monomorphization emits one copy per distinct type argument. The calls for <code>a</code> and <code>b</code> share <code>largest::&lt;i32&gt;</code>. <code>f64</code> and <code>u8</code> add two more: 3. Release builds may inline and drop copies, but "one per distinct T" is the model that predicts code size.',
    verify: [{ name: 'symbols', expect: { sym: ['largest', 3] } }],
  },
  {
    id: 'q2', mod: 1,
    q: 'What does <code>main</code> print?',
    code: r`use std::mem::size_of;

struct Tagged<T> {
    tag: u8,
    value: T,
}

fn main() {
    println!("{} {} {}",
        size_of::<Tagged<u8>>(),
        size_of::<Tagged<u32>>(),
        size_of::<Tagged<u64>>());
}
`,
    options: ['2 5 9', '2 8 16', '2 8 12', '1 4 8'],
    answer: 1,
    why: 'A struct\'s size is a multiple of its alignment. <code>u32</code> aligns to 4, so the 1-byte tag grows to 8 in total. <code>u64</code> aligns to 8, giving 16. Adding field sizes (2 5 9) forgets padding.',
    verify: [{ name: 'run', expect: { stdout: '2 8 16\n' } }],
  },
  {
    id: 'q3', mod: 1,
    q: 'What happens when you build and run this?',
    code: r`use std::fmt::Display;

struct Wrapper<T>(T);

impl<T: Display> Wrapper<T> {
    fn show(&self) -> String {
        format!("[{}]", self.0)
    }
}

fn main() {
    let a = Wrapper(7).show();
    let b = Wrapper(vec![1, 2]).show();
    println!("{a} {b}");
}
`,
    options: [
      'It prints <code>[7] [[1, 2]]</code>',
      'Compile error E0599: <code>show</code> exists for <code>Wrapper&lt;Vec&lt;i32&gt;&gt;</code> but its trait bounds are not satisfied',
      'It compiles and panics at run time on the second call',
      'Compile error: the struct definition must also say <code>T: Display</code>',
    ],
    answer: 1,
    why: 'A conditional impl block adds methods only to instantiations that meet its bounds. <code>Vec&lt;i32&gt;</code> is not <code>Display</code>, so the method does not exist for that instantiation. The struct needs no bound, which is the point of putting bounds on <code>impl</code> blocks, not on structs.',
    verify: [{ name: 'compile', expect: 'E0599' }],
  },
  {
    id: 'q4', mod: 1,
    q: 'How many separate copies of <code>show</code> does the compiler produce for this program?',
    code: r`use std::fmt::Display;

fn show<T: Display>(x: T) -> String {
    format!("<{}>", x)
}

fn main() {
    let a = show(7u8);
    let b = show("hi");
    let c = show(9u8);
    println!("{a} {b} {c}");
}
`,
    options: [
      'One copy: the body is shared by every type',
      'Two copies: one for <code>u8</code> and one for <code>&amp;str</code>',
      'Three copies: one for each call',
      'Zero copies: generics are erased at run time',
    ],
    answer: 1,
    why: 'The compiler makes one copy for each distinct type argument (monomorphization). <code>show(7u8)</code> and <code>show(9u8)</code> share one copy. <code>show("hi")</code> needs a second copy. Nothing is erased, and there is no run-time type check.',
    verify: [{ name: 'run', expect: { stdout: '<7> <hi> <9>\n' } }, { name: 'symbols', expect: { sym: ['show', 2] } }],
  },
  {
    id: 'q5', mod: 1,
    q: 'Which signature lets <code>wrap(7)</code> and <code>wrap("hi")</code> compile, with the body printing <code>x</code> using <code>{}</code>?',
    options: [
      '<code>fn wrap&lt;T&gt;(x: T) -&gt; String</code>',
      '<code>fn wrap&lt;T: Display&gt;(x: T) -&gt; String</code>',
      '<code>fn wrap&lt;T: Debug&gt;(x: T) -&gt; String</code>',
      '<code>fn wrap&lt;T: Copy&gt;(x: T) -&gt; String</code>',
    ],
    answer: 1,
    why: 'The body prints with <code>{}</code>, and that needs <code>Display</code>. The version with no bound fails (E0277). <code>Debug</code> is for <code>{:?}</code>, so the <code>Debug</code> version still fails (E0277). <code>Copy</code> says values can be duplicated, not printed, so the <code>Copy</code> version fails too (E0277).',
    optionCode: [
      { expect: 'E0277', code: r`fn wrap<T>(x: T) -> String { format!("<{}>", x) }
fn main() {
    println!("{}", wrap(7));
    println!("{}", wrap("hi"));
}
` },
      { expect: 'ok', code: r`use std::fmt::Display;
fn wrap<T: Display>(x: T) -> String { format!("<{}>", x) }
fn main() {
    println!("{}", wrap(7));
    println!("{}", wrap("hi"));
}
` },
      { expect: 'E0277', code: r`use std::fmt::Debug;
fn wrap<T: Debug>(x: T) -> String { format!("<{}>", x) }
fn main() {
    println!("{}", wrap(7));
    println!("{}", wrap("hi"));
}
` },
      { expect: 'E0277', code: r`fn wrap<T: Copy>(x: T) -> String { format!("<{}>", x) }
fn main() {
    println!("{}", wrap(7));
    println!("{}", wrap("hi"));
}
` },
    ],
  },
  {
    id: 'q6', mod: 2,
    q: 'Your crate defines <code>struct Money(u64);</code>. Which impl is allowed here?',
    options: [
      '<code>impl From&lt;Money&gt; for u64</code>',
      '<code>impl fmt::Display for Vec&lt;Money&gt;</code>',
      '<code>impl&lt;T&gt; From&lt;Money&gt; for T</code>',
      '<code>impl Default for Vec&lt;Money&gt;</code>',
    ],
    answer: 0,
    why: 'The orphan rule asks for a local type among the trait\'s type parameters, and no uncovered type parameter before it. <code>From&lt;Money&gt;</code> carries the local <code>Money</code>, so it is fine even though <code>u64</code> is foreign. <code>Vec&lt;Money&gt;</code> is not local (a reference <code>&amp;</code> is transparent, <code>Vec</code> is not). In <code>impl&lt;T&gt; From&lt;Money&gt; for T</code> a bare <code>T</code> comes first: E0210.',
    optionCode: [
      { expect: 'ok', code: r`struct Money(u64);
impl From<Money> for u64 { fn from(m: Money) -> u64 { m.0 } }
fn main() { println!("{}", u64::from(Money(5))); }
` },
      { expect: 'E0117', code: r`use std::fmt;
struct Money(u64);
impl fmt::Display for Vec<Money> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result { write!(f, "{}", self.len()) }
}
fn main() {}
` },
      { expect: 'E0210', code: r`struct Money(u64);
impl<T> From<Money> for T { fn from(_: Money) -> T { loop {} } }
fn main() {}
` },
      { expect: 'E0117', code: r`struct Money(u64);
impl Default for Vec<Money> {
    fn default() -> Self { Vec::new() }
}
fn main() {}
` },
    ],
  },
  {
    id: 'q7', mod: 2,
    q: '<code>Money</code> does not implement <code>Display</code>. Does this compile?',
    code: r`use std::fmt::Display;

trait Describe {
    fn describe(&self) -> String;
}

impl<T: Display> Describe for T {
    fn describe(&self) -> String {
        format!("<{}>", self)
    }
}

struct Money(u64);

impl Describe for Money {
    fn describe(&self) -> String {
        format!("{} cents", self.0)
    }
}

fn main() {
    println!("{}", Money(5).describe());
}
`,
    options: [
      'No: E0119, conflicting implementations',
      'Yes: <code>Money</code> is a local type, so the compiler can prove it does not implement <code>Display</code>',
      'Yes, but only on nightly (it needs specialization)',
      'No: E0117, the orphan rule',
    ],
    answer: 1,
    why: 'The overlap check reasons about who could still add an impl. For a local type, only your crate can implement <code>Display</code> for it, so the compiler may assume it does not. If you add <code>impl Display for Money</code> later, this code starts failing with E0119. Compare Bug 2.2 where the type is foreign: upstream could add the impl in a future release.',
    verify: [
      { name: 'as shown', expect: 'ok' },
      {
        name: 'after adding Display', expect: 'E0119',
        code: r`use std::fmt::{self, Display};
trait Describe { fn describe(&self) -> String; }
impl<T: Display> Describe for T { fn describe(&self) -> String { format!("<{}>", self) } }
struct Money(u64);
impl Display for Money { fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result { write!(f, "m") } }
impl Describe for Money { fn describe(&self) -> String { String::new() } }
fn main() {}
`,
      },
    ],
  },
  {
    id: 'q8', mod: 2, negative: true,
    q: 'Which impl does <b>not</b> compile?',
    options: [
      '<code>impl fmt::Display for Money</code>, where <code>struct Money(u64)</code> is defined in the same file',
      '<code>impl From&lt;Money&gt; for u64</code>',
      '<code>impl Add for Vec&lt;u8&gt;</code>',
      '<code>impl&lt;T: Display&gt; Describe for T</code>, where <code>trait Describe</code> is defined in the same file',
    ],
    answer: 2,
    why: 'The orphan rule: a foreign trait needs a local type among its trait parameters, and <code>Vec&lt;u8&gt;</code> is not local. <code>Add</code> is from std and nothing local is in it, so it fails (E0117). The other three are fine: <code>Money</code> is local, <code>From&lt;Money&gt;</code> carries a local type, and <code>Describe</code> is a local trait, so a blanket impl over every <code>T</code> is allowed.',
    optionCode: [
      { expect: 'ok', code: 'use std::fmt;\n\nstruct Money(u64);\n\nimpl fmt::Display for Money {\n    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {\n        write!(f, "{}", self.0)\n    }\n}\n\nfn main() {}\n' },
      { expect: 'ok', code: 'struct Money(u64);\n\nimpl From<Money> for u64 {\n    fn from(m: Money) -> u64 {\n        m.0\n    }\n}\n\nfn main() {}\n' },
      { expect: 'E0117', code: 'use std::ops::Add;\n\nimpl Add for Vec<u8> {\n    type Output = Vec<u8>;\n    fn add(self, other: Vec<u8>) -> Vec<u8> {\n        self\n    }\n}\n\nfn main() {}\n' },
      { expect: 'ok', code: 'use std::fmt::Display;\n\ntrait Describe {\n    fn describe(&self) -> String;\n}\n\nimpl<T: Display> Describe for T {\n    fn describe(&self) -> String {\n        format!("<{}>", self)\n    }\n}\n\nfn main() {}\n' },
    ],
  },
  {
    id: 'q9', mod: 2,
    q: 'Does this compile?',
    code: r`trait Decode<O> {
    fn decode(&self) -> O;
}

struct Wire;

impl Decode<u8> for Wire {
    fn decode(&self) -> u8 { 1 }
}

impl Decode<u16> for Wire {
    fn decode(&self) -> u16 { 2 }
}

fn main() {
    let a: u8 = Wire.decode();
    let b: u16 = Wire.decode();
    println!("{a} {b}");
}
`,
    options: [
      'No: E0119, conflicting implementations. One type can only have one impl of a trait',
      'Yes: the <code>let</code> type picks the impl. A generic trait <code>Decode&lt;O&gt;</code> lets one type have one impl per <code>O</code>',
      'No: E0046, missing items in the impls',
      'Yes, if you add <code>#[allow(overlapping_impls)]</code>',
    ],
    answer: 1,
    why: 'A trait parameter is an input. <code>Decode&lt;u8&gt;</code> and <code>Decode&lt;u16&gt;</code> are two different traits, so <code>Wire</code> can implement both. The type on the <code>let</code> tells the compiler which one to call. Rule of thumb: use a generic parameter when one type can convert in several ways (<code>From&lt;T&gt;</code>).',
    verify: [
      { name: 'as shown', expect: { stdout: '1 2\n' } },
    ],
  },
  {
    id: 'q10', mod: 2,
    q: 'This does not compile (E0308: the <code>if</code> and <code>else</code> branches have different types). Which change compiles <b>and</b> keeps <code>main</code> exactly as it is?',
    code: r`trait Area {
    fn area(&self) -> u32;
}

struct Square(u32);
struct Rect(u32, u32);

impl Area for Square {
    fn area(&self) -> u32 {
        self.0 * self.0
    }
}

impl Area for Rect {
    fn area(&self) -> u32 {
        self.0 * self.1
    }
}

fn make(big: bool) -> impl Area {
    if big { Square(4) } else { Rect(2, 3) }
}

fn main() {
    println!("{}", make(true).area());
}
`,
    options: [
      'Return <code>impl Area + Copy</code>',
      'Make the return type <code>u32</code> and call <code>area()</code> inside <code>make</code>',
      'Return a small enum <code>enum Shape { Sq(Square), Re(Rect) }</code> that implements <code>Area</code> by matching on itself, and return <code>Shape</code>',
      'Add a type alias: <code>type Rect = Square;</code>',
    ],
    answer: 2,
    verify: [{ name: 'as shown', expect: 'E0308' }],
    why: '<code>impl Trait</code> in return position names <b>one</b> hidden type, so both branches must give that same type. Two different structs are two types, and <code>Copy</code> does not change that. Returning <code>u32</code> means <code>main</code> calls <code>area()</code> on a number (E0599). A type alias gives both names to one struct, but an alias is not a constructor, so <code>Rect(2, 3)</code> fails (E0423). An enum with one variant per shape is one type, and it needs no heap.',
    optionCode: [
      { expect: 'E0308', code: 'trait Area {\n    fn area(&self) -> u32;\n}\nstruct Square(u32);\nstruct Rect(u32, u32);\nimpl Area for Square {\n    fn area(&self) -> u32 { self.0 * self.0 }\n}\nimpl Area for Rect {\n    fn area(&self) -> u32 { self.0 * self.1 }\n}\nfn make(big: bool) -> impl Area + Copy {\n    if big { Square(4) } else { Rect(2, 3) }\n}\nfn main() {\n    println!("{}", make(true).area());\n}\n' },
      { expect: 'E0599', code: 'trait Area {\n    fn area(&self) -> u32;\n}\nstruct Square(u32);\nstruct Rect(u32, u32);\nimpl Area for Square {\n    fn area(&self) -> u32 { self.0 * self.0 }\n}\nimpl Area for Rect {\n    fn area(&self) -> u32 { self.0 * self.1 }\n}\nfn make(big: bool) -> u32 {\n    if big { Square(4).area() } else { Rect(2, 3).area() }\n}\nfn main() {\n    println!("{}", make(true).area());\n}\n' },
      { expect: 'ok', code: 'trait Area {\n    fn area(&self) -> u32;\n}\nstruct Square(u32);\nstruct Rect(u32, u32);\nimpl Area for Square {\n    fn area(&self) -> u32 { self.0 * self.0 }\n}\nimpl Area for Rect {\n    fn area(&self) -> u32 { self.0 * self.1 }\n}\nenum Shape {\n    Sq(Square),\n    Re(Rect),\n}\nimpl Area for Shape {\n    fn area(&self) -> u32 {\n        match self {\n            Shape::Sq(s) => s.area(),\n            Shape::Re(r) => r.area(),\n        }\n    }\n}\nfn make(big: bool) -> Shape {\n    if big { Shape::Sq(Square(4)) } else { Shape::Re(Rect(2, 3)) }\n}\nfn main() {\n    println!("{}", make(true).area());\n}\n' },
      { expect: 'E0423', code: 'trait Area {\n    fn area(&self) -> u32;\n}\nstruct Square(u32);\nimpl Area for Square {\n    fn area(&self) -> u32 { self.0 * self.0 }\n}\ntype Rect = Square;\nfn make(big: bool) -> impl Area {\n    if big { Square(4) } else { Rect(2, 3) }\n}\nfn main() {\n    println!("{}", make(true).area());\n}\n' },
    ],
  },
  {
    id: 'q11', mod: 3,
    q: 'What does the compiler say about this function?',
    code: r`fn pick(a: &str, b: &str) -> &str {
    if a.len() > b.len() { a } else { b }
}

fn main() {
    println!("{}", pick("ab", "c"));
}
`,
    options: [
      'It compiles: elision gives the result the lifetime of the first parameter',
      'E0106: missing lifetime specifier. Two input lifetimes and no <code>&amp;self</code>, so elision has nothing to pick',
      'It compiles: the result gets the shorter of the two lifetimes automatically',
      'E0597: <code>b</code> does not live long enough',
    ],
    answer: 1,
    why: 'Elision has three rules: each input reference gets its own lifetime; if exactly one input lifetime exists it goes to the output; if there is <code>&amp;self</code> its lifetime goes to the output. Here there are two inputs and no <code>self</code>, so you must write <code>fn pick&lt;\'a&gt;(a: &amp;\'a str, b: &amp;\'a str) -&gt; &amp;\'a str</code>.',
    verify: [{ name: 'as shown', expect: 'E0106' }],
  },
  {
    id: 'q12', mod: 3,
    q: 'Why does this fail, even though a <code>&amp;\'static str</code> can normally be used where a shorter-lived <code>&amp;str</code> is expected?',
    code: r`fn assign<'a>(slot: &mut &'a str, val: &'a str) {
    *slot = val;
}

fn main() {
    let mut s: &'static str = "static";
    let local = String::from("short");
    assign(&mut s, &local);
    println!("{s}");
}
`,
    options: [
      '<code>String</code> is not <code>Copy</code>, so <code>&amp;local</code> cannot be passed',
      '<code>&amp;mut T</code> is invariant in <code>T</code>. Here <code>T = &amp;\'a str</code>, so <code>\'a</code> cannot shrink and must be <code>\'static</code>, which <code>&amp;local</code> is not',
      'A function with a lifetime parameter cannot take <code>&amp;mut</code>',
      '<code>println!</code> moves <code>s</code> out of scope',
    ],
    answer: 1,
    why: 'Shared references are covariant, so a long-lived one coerces to a short-lived one. A mutable reference is invariant in the type it points to: if it could shrink, you could write a short-lived reference into a slot that is declared long-lived. So <code>\'a</code> is forced to equal <code>\'static</code>, and <code>&amp;local</code> would have to be <code>\'static</code> too (E0597).',
    verify: [{ name: 'as shown', expect: 'E0597' }],
  },
  {
    id: 'q13', mod: 3,
    q: '<code>fn needs_static&lt;T: \'static&gt;(_t: T) {}</code>. Which call compiles?',
    options: [
      '<code>needs_static(String::from("x"))</code>',
      '<code>let s = String::from("x"); needs_static(&amp;s);</code>',
      '<code>let s = String::from("x"); needs_static(vec![s.as_str()]);</code>',
      '<code>let mut n = 0; needs_static(&amp;mut n);</code>',
    ],
    answer: 0,
    why: '<code>T: \'static</code> does not mean "lives forever". It means the type contains no borrows shorter than <code>\'static</code>. An owned <code>String</code> holds no borrows, so it qualifies. Any type holding a reference to a local fails. This is why spawned tasks need owned data.',
    optionCode: [
      { expect: 'ok', code: "fn needs_static<T: 'static>(_t: T) {}\nfn main() { needs_static(String::from(\"x\")); }\n" },
      { expect: 'E0597', code: "fn needs_static<T: 'static>(_t: T) {}\nfn main() { let s = String::from(\"x\"); needs_static(&s); }\n" },
      { expect: 'E0597', code: "fn needs_static<T: 'static>(_t: T) {}\nfn main() { let s = String::from(\"x\"); needs_static(vec![s.as_str()]); }\n" },
      { expect: 'E0597', code: "fn needs_static<T: 'static>(_t: T) {}\nfn main() { let mut n = 0; needs_static(&mut n); }\n" },
    ],
  },
  {
    id: 'q14', mod: 3,
    q: 'Why does this fail with E0515, and what is the right fix?',
    code: r`fn head() -> &'static [u8] {
    let v = vec![1, 2, 3, 4, 5];
    &v[..4]
}

fn main() {
    println!("{:?}", head());
}
`,
    options: [
      '<code>&amp;v[..4]</code> is fine: the numbers are constant, so the slice lives forever',
      'The slice only views <code>v</code>. <code>v</code> is dropped when <code>head</code> returns, so the reference would point at freed memory. Return the owned <code>Vec</code> itself: <code>-&gt; Vec&lt;u8&gt;</code> and <code>v</code> at the end',
      'Slices cannot be returned from functions',
      'The slice needs a <code>mut</code> binding: <code>let mut v</code>',
    ],
    answer: 1,
    why: 'A slice is only a view into data that someone else owns. Here the owner is <code>v</code>, a local, and it is dropped at the closing brace of <code>head</code>. Returning the <code>Vec</code> moves the data out to the caller, so nothing dangles.',
    verify: [
      { name: 'as shown', expect: 'E0515' },
      {
        name: 'owned fix', expect: { stdout: '[1, 2, 3, 4, 5]\n' },
        code: r`fn head() -> Vec<u8> {
    let v = vec![1, 2, 3, 4, 5];
    v
}

fn main() {
    println!("{:?}", head());
}
`,
      },
    ],
  },
  {
    id: 'q15', mod: 3,
    q: 'A <code>Doc</code> owns its text and must remember where the title is inside that text. What is the idiomatic safe design?',
    code: r`struct Doc {
    text: String,
    title: ???,   // a view of part of text
}
`,
    options: [
      '<code>title: &amp;\'static str</code>',
      '<code>title: &amp;\'self str</code>, a lifetime that means "as long as this struct"',
      'Store the position: <code>title: std::ops::Range&lt;usize&gt;</code>, and slice <code>&amp;self.text[self.title.clone()]</code> when needed',
      'Add a lifetime: <code>struct Doc&lt;\'a&gt; { text: String, title: &amp;\'a str }</code>. The struct can then borrow its own <code>text</code>',
    ],
    answer: 2,
    why: 'Safe Rust cannot express a struct that borrows from its own field: moving the struct would invalidate the pointer. <code>\'self</code> does not exist, and a lifetime on <code>Doc</code> does not help, because the struct would still be borrowing from itself. Offsets survive moves, cost 16 bytes, and turn into a slice on demand. This is also how zero-copy account layouts are written: offsets and lengths, not pointers.',
    verify: [
      {
        name: 'range design', expect: { stdout: 'Hello\n' },
        code: r`struct Doc {
    text: String,
    title: std::ops::Range<usize>,
}

impl Doc {
    fn title(&self) -> &str {
        &self.text[self.title.clone()]
    }
}

fn main() {
    let d = Doc { text: String::from("Hello, world"), title: 0..5 };
    println!("{}", d.title());
}
`,
      },
    ],
  },
];

module.exports = { modules: [m1, m2, m3], sizeTypes, instTypes, coherence, timelines, assessment };
