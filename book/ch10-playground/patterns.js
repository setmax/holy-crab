// Design Patterns bonus group for the Chapter 10 playground: one list of patterns per module.
// Reference (idea + names only; every text and program here is our own, nothing is copied):
//   https://rust-unofficial.github.io/patterns/  (repo rust-unofficial/patterns, MPL-2.0)
// Shape of one pattern:
//   { id, kind: 'Idiom' | 'Pattern' | 'Anti-pattern', title, min, src (page path under /patterns/),
//     text (HTML: what + why + when not), blocks: [{label, code, expect, say}], solana (HTML),
//     question, hint, ref, points }
// build.js compiles every block with rustc and checks it against `expect` (same format as content.js),
// so every "bad" and "good" version is real. Std only. The question is graded by the AI agent (like a drill).
const r = String.raw;

const m1 = [
  {
    id: 'typeclass', kind: 'Pattern', title: 'Generics as type classes', min: 10, src: 'functional/generics-type-classes.html',
    text: `
<p><b>The idea.</b> A generic parameter is not only for storing different types. It can also be a <b>label that splits the API</b>. <code>Request&lt;Nfs&gt;</code> and <code>Request&lt;Bootp&gt;</code> are two different types, so each can have its own methods.</p>
<p><b>Why.</b> The weak way is one struct with an <code>Option</code> field that is only meaningful for one case. Every caller must check for <code>None</code> at run time, even when this code path can only ever see one case. With a type parameter the check moves to the compiler: a method that does not apply simply does not exist.</p>
<p><b>When not.</b> If the case is only known at run time (it comes from a file or the network), you need an enum anyway. The type label works when the caller already knows the case in the code.</p>`,
    blocks: [
      { label: 'The weak way: one struct, a run-time check', expect: { stdout: 'boot.img via Bootp: no mount point\ndata.bin via Nfs mounted at /srv\n' },
        say: 'It works, but <code>mount_point()</code> exists for Bootp too and always answers <code>None</code>.',
        code: r`#[derive(Debug)]
enum Proto { Nfs, Bootp }

struct Request {
    file: String,
    proto: Proto,
    mount_point: Option<String>, // only meaningful for Nfs
}

impl Request {
    fn mount_point(&self) -> Option<&str> {
        self.mount_point.as_deref()
    }
}

fn main() {
    let a = Request { file: "boot.img".to_string(), proto: Proto::Bootp, mount_point: None };
    let b = Request { file: "data.bin".to_string(), proto: Proto::Nfs, mount_point: Some("/srv".to_string()) };
    for r in [&a, &b] {
        match r.mount_point() {
            Some(m) => println!("{} via {:?} mounted at {}", r.file, r.proto, m),
            None => println!("{} via {:?}: no mount point", r.file, r.proto),
        }
    }
}
` },
      { label: 'The pattern: the type parameter splits the API', expect: { stdout: 'boot.img has no mount point to ask for\ndata.bin mounted at /srv\n' },
        say: '<code>file()</code> is in the block for every <code>P</code>. <code>mount_point()</code> is only in the block for <code>Request&lt;Nfs&gt;</code>.',
        code: r`struct Nfs { mount_point: String }
struct Bootp;

struct Request<P> {
    file: String,
    proto: P,
}

impl<P> Request<P> {
    fn file(&self) -> &str {
        &self.file // works for every protocol
    }
}

impl Request<Nfs> {
    fn mount_point(&self) -> &str {
        &self.proto.mount_point // only exists for Nfs
    }
}

fn main() {
    let a = Request { file: "boot.img".to_string(), proto: Bootp };
    let b = Request { file: "data.bin".to_string(), proto: Nfs { mount_point: "/srv".to_string() } };
    println!("{} has no mount point to ask for", a.file());
    println!("{} mounted at {}", b.file(), b.mount_point());
}
` },
      { label: 'What if you ask a Bootp request for a mount point?', expect: 'E0599',
        say: 'The mistake is now a compile error. No test, no <code>None</code> check, no surprise in production.',
        code: r`struct Nfs { mount_point: String }
struct Bootp;

struct Request<P> {
    file: String,
    proto: P,
}

impl Request<Nfs> {
    fn mount_point(&self) -> &str {
        &self.proto.mount_point
    }
}

fn main() {
    let a = Request { file: "boot.img".to_string(), proto: Bootp };
    println!("{}", a.mount_point());
}
` },
    ],
    solana: `<p>Anchor does this everywhere. <code>Account&lt;'info, Mint&gt;</code> and <code>Account&lt;'info, TokenAccount&gt;</code> are two different types, so a helper that expects a token account will not take a mint: the mix-up is a compile error, not a bug found on devnet. <code>Program&lt;'info, System&gt;</code> and <code>Program&lt;'info, Token&gt;</code> work the same way. When you design your own helper types, ask: "is there a case here that the caller already knows?" If yes, make it a type parameter.</p>`,
    question: 'In the second program, why can `Request<Nfs>` call `mount_point()` but `Request<Bootp>` cannot? What did we gain compared with the `Option<String>` field in the first program?',
    hint: 'Look at the two `impl` blocks. One says `impl<P>`, the other says `impl Request<Nfs>`. When is the mistake found in each version?',
    ref: 'Request<Nfs> and Request<Bootp> are different types, and `mount_point()` is written only in `impl Request<Nfs>`, so the method does not exist for Bootp. The case (which protocol) is now part of the type, so the compiler knows it. With the Option field the case was a run-time value: every caller had to check for None, and a wrong call was only found at run time (or never). With the type parameter the wrong call is a compile error (E0599) and there is no Option to handle. Limit: this only works when the caller knows the case in the code; if it comes from run-time data you still need an enum.',
    points: ['the two types are different and the method is only in the Nfs impl block', 'the mistake moves from run time to compile time (E0599)', 'no Option / None check is needed for callers that know the case'],
  },

  {
    id: 'getter', kind: 'Pattern', title: 'A custom trait instead of long bounds', min: 10, src: 'patterns/structural/trait-for-bounds.html',
    text: `
<p><b>The idea.</b> When a type needs bounds like <code>G: FnMut() -&gt; Result&lt;T, Error&gt;</code>, you write them again in every <code>impl</code>, and the closure's output type needs its own type parameter (<code>T</code>). Give the bound a <b>name</b>: a small trait, plus one blanket <code>impl</code> for everything that satisfies the old bound.</p>
<p><b>Why.</b> The parameter <code>T</code> moves into an associated type (<code>G::Output</code>), so the struct goes from 3 type parameters to 2, and the bound is written once. A good trait name also tells the reader what the thing <i>is</i>.</p>
<p><b>Cost.</b> One more item to name and find. A reader may not see at first that a plain closure is already a <code>Getter</code>.</p>`,
    blocks: [
      { label: 'Before: three parameters, bounds repeated', expect: { stdout: '40 (ok)\n120 (bad)\n' },
        say: 'Count how many times <code>FnMut() -&gt; Result&lt;T, String&gt;</code> is written.',
        code: r`use std::fmt::Display;

struct Value<G: FnMut() -> Result<T, String>, S: Fn(&T) -> bool, T: Display> {
    last: Option<T>,
    getter: G,
    ok: S,
}

impl<G: FnMut() -> Result<T, String>, S: Fn(&T) -> bool, T: Display> Value<G, S, T> {
    fn update(&mut self) -> Result<(), String> {
        (self.getter)().map(|v| self.last = Some(v))
    }
    fn report(&self) -> String {
        match &self.last {
            Some(v) => format!("{} ({})", v, if (self.ok)(v) { "ok" } else { "bad" }),
            None => "no value".to_string(),
        }
    }
}

fn main() {
    let mut n = 0;
    let mut v = Value { last: None, getter: move || { n += 40; Ok(n) }, ok: |x: &i32| *x < 100 };
    v.update().unwrap();
    println!("{}", v.report());
    v.update().unwrap();
    v.update().unwrap();
    println!("{}", v.report());
}
` },
      { label: 'After: a Getter trait with one blanket impl', expect: { stdout: '40 (ok)\n120 (bad)\n' },
        say: 'Same main, same output. The bound is written once, in the blanket impl. <code>T</code> is now <code>G::Output</code>.',
        code: r`use std::fmt::Display;

trait Getter {
    type Output: Display;
    fn get(&mut self) -> Result<Self::Output, String>;
}

// every closure of the old shape is a Getter
impl<F: FnMut() -> Result<T, String>, T: Display> Getter for F {
    type Output = T;
    fn get(&mut self) -> Result<T, String> {
        self()
    }
}

struct Value<G: Getter, S: Fn(&G::Output) -> bool> {
    last: Option<G::Output>,
    getter: G,
    ok: S,
}

impl<G: Getter, S: Fn(&G::Output) -> bool> Value<G, S> {
    fn update(&mut self) -> Result<(), String> {
        self.getter.get().map(|v| self.last = Some(v))
    }
    fn report(&self) -> String {
        match &self.last {
            Some(v) => format!("{} ({})", v, if (self.ok)(v) { "ok" } else { "bad" }),
            None => "no value".to_string(),
        }
    }
}

fn main() {
    let mut n = 0;
    let mut v = Value { last: None, getter: move || { n += 40; Ok(n) }, ok: |x: &i32| *x < 100 };
    v.update().unwrap();
    println!("{}", v.report());
    v.update().unwrap();
    v.update().unwrap();
    println!("{}", v.report());
}
` },
      { label: 'Bonus of the new name: a plain struct can be a Getter too', expect: { stdout: '7 (ok)\n' },
        say: 'A named type can now be a data source. With the old bound only closures fitted.',
        code: r`use std::fmt::Display;

trait Getter {
    type Output: Display;
    fn get(&mut self) -> Result<Self::Output, String>;
}

impl<F: FnMut() -> Result<T, String>, T: Display> Getter for F {
    type Output = T;
    fn get(&mut self) -> Result<T, String> {
        self()
    }
}

struct Fixed(i32);
impl Getter for Fixed {
    type Output = i32;
    fn get(&mut self) -> Result<i32, String> {
        Ok(self.0)
    }
}

struct Value<G: Getter, S: Fn(&G::Output) -> bool> {
    last: Option<G::Output>,
    getter: G,
    ok: S,
}

impl<G: Getter, S: Fn(&G::Output) -> bool> Value<G, S> {
    fn update(&mut self) -> Result<(), String> {
        self.getter.get().map(|v| self.last = Some(v))
    }
    fn report(&self) -> String {
        match &self.last {
            Some(v) => format!("{} ({})", v, if (self.ok)(v) { "ok" } else { "bad" }),
            None => "no value".to_string(),
        }
    }
}

fn main() {
    let mut v = Value { last: None, getter: Fixed(7), ok: |x: &i32| *x < 100 };
    v.update().unwrap();
    println!("{}", v.report());
}
` },
    ],
    solana: `<p>You have already met this on Solana. Anchor's <code>ZeroCopy</code> trait is a name for a pile of bounds (it needs <code>Pod</code>, <code>Zeroable</code>, <code>Copy</code> and more), so <code>AccountLoader&lt;'info, T&gt;</code> only has to say <code>T: ZeroCopy + Owner</code>. In your own program, if the same three-line bound appears on every helper that handles accounts, make it a trait with a blanket impl. Exact trait definitions change between Anchor versions, so check yours.</p>`,
    question: 'The first program has 3 type parameters (`G`, `S`, `T`) and the second has 2 (`G`, `S`). Where did `T` go, and why can the same closure still be used as `G`?',
    hint: 'Find `type Output` in the trait and the `impl<F: FnMut() -> Result<T, String>, T: Display> Getter for F` line.',
    ref: '`T` became an associated type of the trait: `G::Output`. The bound `FnMut() -> Result<T, String>` is written once, in the blanket impl `impl<F, T> Getter for F`, which makes every closure of that shape a `Getter` with `Output = T`. So the same closure still works as `G`: the compiler finds it satisfies the impl. Value and its impl only need `G: Getter`, so the long bound is not repeated and one type parameter disappears. Cost: one more trait to name and find; a reader may not see that a closure is a Getter.',
    points: ['T moved into the associated type G::Output', 'a blanket impl makes every matching closure a Getter, so the old call still works', 'the long bound is written once instead of in every impl'],
  },

  {
    id: 'default', kind: 'Idiom', title: 'The Default trait', min: 8, src: 'idioms/default.html',
    text: `
<p><b>The idea.</b> Many types have a constructor, but <code>new()</code> is only a habit: the language cannot see "everything that has a <code>new</code>". The <code>Default</code> trait <b>is</b> a promise the compiler can see, so generic code can ask for "a blank value of any <code>T</code>".</p>
<p><b>Use it.</b> <code>#[derive(Default)]</code> works when every field is <code>Default</code>. <code>..Default::default()</code> fills the fields you did not write. Std uses it too: <code>Option::unwrap_or_default()</code>, <code>mem::take</code>.</p>
<p><b>Limit.</b> <code>default()</code> takes no arguments and a type has only one. A constructor that needs input is still a normal <code>new(...)</code>.</p>`,
    blocks: [
      { label: 'Without Default: generic code cannot make a blank T', expect: 'E0599',
        say: '<code>new</code> belongs to each type. A bare <code>T</code> promises no such function.',
        code: r`struct Config { retries: u32, verbose: bool }

impl Config {
    fn new() -> Self {
        Config { retries: 0, verbose: false }
    }
}

fn blank<T>() -> T {
    T::new()
}

fn main() {
    let c: Config = blank();
    println!("{}", c.retries);
}
` },
      { label: 'With Default: derive it, ask for it, fill the rest', expect: { stdout: 'Config { name: None, retries: 0, verbose: false, tags: [] }\nConfig { name: None, retries: 0, verbose: true, tags: [] }\n0\ntrue\n' },
        say: 'One bound, <code>T: Default</code>, and <code>blank</code> works for every type that keeps the promise.',
        code: r`#[derive(Debug, Default)]
struct Config {
    name: Option<String>, // None
    retries: u32,         // 0
    verbose: bool,        // false
    tags: Vec<String>,    // empty
}

fn blank<T: Default>() -> T {
    T::default()
}

fn main() {
    let a: Config = blank();
    let b = Config { verbose: true, ..Default::default() };
    println!("{:?}", a);
    println!("{:?}", b);
    let missing: Option<u32> = None;
    println!("{}", missing.unwrap_or_default());
    println!("{}", blank::<String>().is_empty());
}
` },
      { label: 'The catch: derive needs every field to be Default', expect: 'E0277',
        say: 'One field without <code>Default</code> blocks the derive. Add an <code>impl Default</code> for that field, or write the impl by hand.',
        code: r`struct Connection { port: u16 }

#[derive(Default)]
struct Settings {
    retries: u32,
    conn: Connection,
}

fn main() {
    let s = Settings::default();
    println!("{}", s.retries);
}
` },
    ],
    solana: `<p>A freshly created account is <b>all zero bytes</b>. For a zero-copy (<code>Pod</code>) type, <code>Zeroable::zeroed()</code> is that all-zero value, and a <code>Default</code> impl is the readable way to say "a new empty state" in your own code and in tests. Be careful with the usual trap: an all-zero <code>Pubkey</code> (<code>Pubkey::default()</code>) is a <i>valid</i> key (the System Program id), so "zero" must not silently mean "not set". Use an <code>Option</code> or a separate flag when the difference matters.</p>`,
    question: 'Why can `blank<T: Default>()` call `T::default()`, while the generic `blank<T>()` in the first program cannot call `T::new()`?',
    hint: 'What does a bound promise to the compiler? Is `new` a promise?',
    ref: 'A generic function may only use what its bounds promise. `Default` is a trait, so `T: Default` promises that `T::default()` exists, and the compiler can check it for every type used. `new()` is only a naming habit of each type: no trait says "has a new()", so a bare T promises nothing and `T::new()` fails (E0599). Default has limits: no arguments, and one impl per type; a constructor that needs input is still `new(...)`. `#[derive(Default)]` needs every field to be Default.',
    points: ['a bound is the only promise a generic function can use', 'Default is a trait, new() is only a convention of one type', 'limits: no arguments, one impl per type, derive needs all fields Default'],
  },

  {
    id: 'strategy', kind: 'Pattern', title: 'Strategy', min: 12, src: 'patterns/behavioural/strategy.html',
    text: `
<p><b>The idea.</b> Keep the steps of an algorithm in one place and move the <b>one part that changes</b> behind a trait. The main code asks for "a Formatter" and does not care which one it gets.</p>
<p><b>Why.</b> A new output format becomes a new type with an <code>impl</code>. The code that uses it is not edited. Other people (or other crates) can add strategies without touching yours. Passing it as a generic parameter (<code>F: Formatter</code>) has no lookup at run time: the compiler writes one copy of <code>generate</code> per strategy, so the price is a slightly bigger binary.</p>
<p><b>When not.</b> If the list of cases is small and closed, an <code>enum</code> with a <code>match</code> is simpler, and the compiler tells you every place to update when you add a case. A plain closure can also be a strategy for tiny cases.</p>`,
    blocks: [
      { label: 'Enum + match: fine when the list is closed', expect: { stdout: 'one 1\ntwo 2\n\n[{"one":1},{"two":2}]\n' },
        say: 'Adding a third format means editing <code>generate</code> itself, and every other <code>match</code> on <code>Format</code>.',
        code: r`enum Format { Text, Json }

fn generate(fmt: Format, data: &[(&str, u32)]) -> String {
    match fmt {
        Format::Text => data.iter().map(|(k, v)| format!("{k} {v}\n")).collect(),
        Format::Json => {
            let items: Vec<String> = data.iter().map(|(k, v)| format!("{{\"{k}\":{v}}}")).collect();
            format!("[{}]", items.join(","))
        }
    }
}

fn main() {
    let data = [("one", 1), ("two", 2)];
    println!("{}", generate(Format::Text, &data));
    println!("{}", generate(Format::Json, &data));
}
` },
      { label: 'Strategy: a Formatter trait, generate stays small', expect: { stdout: 'one 1\ntwo 2\n\n[{"one":1},{"two":2}]\n' },
        say: '<code>generate</code> knows only the trait. <code>Text</code> and <code>Json</code> are two strategies.',
        code: r`trait Formatter {
    fn format(&self, data: &[(&str, u32)]) -> String;
}

struct Text;
impl Formatter for Text {
    fn format(&self, data: &[(&str, u32)]) -> String {
        data.iter().map(|(k, v)| format!("{k} {v}\n")).collect()
    }
}

struct Json;
impl Formatter for Json {
    fn format(&self, data: &[(&str, u32)]) -> String {
        let items: Vec<String> = data.iter().map(|(k, v)| format!("{{\"{k}\":{v}}}")).collect();
        format!("[{}]", items.join(","))
    }
}

fn generate<F: Formatter>(f: F) -> String {
    let data = [("one", 1), ("two", 2)]; // pretend this came from a backend
    f.format(&data)
}

fn main() {
    println!("{}", generate(Text));
    println!("{}", generate(Json));
}
` },
      { label: 'A new strategy, and generate is not touched', expect: { stdout: 'one,1\ntwo,2\n' },
        say: 'Only a new type and a new <code>impl</code> were added. The <code>generate</code> function is the same text as before.',
        code: r`trait Formatter {
    fn format(&self, data: &[(&str, u32)]) -> String;
}

struct Csv;
impl Formatter for Csv {
    fn format(&self, data: &[(&str, u32)]) -> String {
        data.iter().map(|(k, v)| format!("{k},{v}\n")).collect()
    }
}

fn generate<F: Formatter>(f: F) -> String {
    let data = [("one", 1), ("two", 2)]; // pretend this came from a backend
    f.format(&data)
}

fn main() {
    print!("{}", generate(Csv));
}
` },
    ],
    solana: `<p>On chain the strategy usually cannot be a closure or a trait object: an <b>account only stores bytes</b>, a <code>Box&lt;dyn Trait&gt;</code> needs the heap, and any trait object needs a vtable. So there are two common shapes. (1) A <b>generic parameter</b> chosen in code, for example a <code>FeeModel</code> trait with <code>Flat</code> and <code>Bps</code> types: static dispatch, so no vtable lookup. (2) An <b>enum stored in the account</b> (<code>FeeKind::Flat</code>, <code>FeeKind::Bps(u16)</code>) with a <code>match</code>: the choice is data, so it can change after deploy without changing the code. Pick (2) when the owner of the account must be able to switch the strategy.</p>`,
    question: 'In the Strategy version, what can you add later without editing `generate`? And when would the enum + `match` version be the better choice?',
    hint: 'Think about the third program. Then think about who is allowed to add a new case, and how many cases there are.',
    ref: 'You can add a new type that implements `Formatter` (for example Csv) and pass it to `generate`; `generate` is not edited because it only knows the trait (dependency inversion). Passing it as a generic parameter is static dispatch, so there is no lookup at run time (the cost is one copy of `generate` per strategy, a slightly bigger binary). The enum + match version is better when the set of cases is small and closed: it is simpler, and the compiler points to every `match` you must update when a case is added (exhaustiveness). Strategy wins when new cases come later or from other code or crates.',
    points: ['a new type with an impl of the trait, generate stays unchanged', 'generic parameter means static dispatch: no lookup at run time (cost: one copy per strategy)', 'enum + match is better for a small closed set (and the compiler checks every match)'],
  },

  {
    id: 'fold', kind: 'Pattern', title: 'Fold', min: 12, src: 'patterns/creational/fold.html',
    text: `
<p><b>The idea.</b> Walk a data structure and build a <b>new</b> one, changing some nodes on the way. The trait has one method per kind of node. The <b>default</b> methods rebuild the node from its folded children (the walking). You override only the node kinds you care about.</p>
<p><b>Why.</b> Without it, every job (rename, simplify, number the variables) repeats the same recursion, and each copy can have its own bug. With it, the walk is written once. A folder can keep state in <code>&amp;mut self</code>, so an earlier node can affect later ones.</p>
<p><b>Do not mix up.</b> This is not <code>Iterator::fold</code> (which turns a collection into one value). It is closer to <code>map</code> over a tree. A <i>visitor</i> only looks; a fold <b>builds a new tree</b>. Here the nodes are owned <code>Box</code>es, so the old tree is used up. With borrowed nodes you could keep it, but unchanged nodes must be cloned.</p>`,
    blocks: [
      { label: 'Without it: every job repeats the recursion', expect: { stdout: 'Add(Var("x"), Add(Num(1), Var("x")))\nAdd(Var("a"), Add(Num(2), Var("b")))\n' },
        say: 'Two jobs, two copies of the same walk. A third job means a third copy.',
        code: r`#[derive(Debug)]
enum Expr {
    Num(i64),
    Var(String),
    Add(Box<Expr>, Box<Expr>),
}
use Expr::*;

fn rename_all(e: Expr) -> Expr {
    match e {
        Add(a, b) => Add(Box::new(rename_all(*a)), Box::new(rename_all(*b))),
        Var(_) => Var("x".to_string()),
        n => n,
    }
}

fn double_nums(e: Expr) -> Expr {
    match e {
        Add(a, b) => Add(Box::new(double_nums(*a)), Box::new(double_nums(*b))),
        Num(n) => Num(n * 2),
        v => v,
    }
}

fn tree() -> Expr {
    Add(Box::new(Var("a".to_string())), Box::new(Add(Box::new(Num(1)), Box::new(Var("b".to_string())))))
}

fn main() {
    println!("{:?}", rename_all(tree()));
    println!("{:?}", double_nums(Add(Box::new(Var("a".to_string())), Box::new(Add(Box::new(Num(1)), Box::new(Var("b".to_string())))))));
}
` },
      { label: 'Fold: the walk once, a small override per job', expect: { stdout: 'Add(Var("x"), Add(Num(1), Var("x")))\nAdd(Var("a"), Add(Num(2), Var("b")))\n' },
        say: 'The default <code>fold_expr</code> is the walk. Each job overrides only what it changes.',
        code: r`#[derive(Debug)]
enum Expr {
    Num(i64),
    Var(String),
    Add(Box<Expr>, Box<Expr>),
}
use Expr::*;

trait Folder {
    // the walk: rebuild an Add from its folded children
    fn fold_expr(&mut self, e: Expr) -> Expr {
        match e {
            Add(a, b) => Add(Box::new(self.fold_expr(*a)), Box::new(self.fold_expr(*b))),
            Num(n) => self.fold_num(n),
            Var(v) => self.fold_var(v),
        }
    }
    // leaves: by default they stay as they are
    fn fold_num(&mut self, n: i64) -> Expr { Num(n) }
    fn fold_var(&mut self, v: String) -> Expr { Var(v) }
}

struct RenameAll;
impl Folder for RenameAll {
    fn fold_var(&mut self, _v: String) -> Expr { Var("x".to_string()) }
}

struct DoubleNums;
impl Folder for DoubleNums {
    fn fold_num(&mut self, n: i64) -> Expr { Num(n * 2) }
}

fn tree() -> Expr {
    Add(Box::new(Var("a".to_string())), Box::new(Add(Box::new(Num(1)), Box::new(Var("b".to_string())))))
}

fn main() {
    println!("{:?}", RenameAll.fold_expr(tree()));
    println!("{:?}", DoubleNums.fold_expr(tree()));
}
` },
      { label: 'State: an earlier node changes what a later node gets', expect: { stdout: 'Add(Var("v0"), Add(Num(1), Var("v1")))\nfolder saw 2 variables\n' },
        say: 'The folder counts as it walks, so each variable gets the next number. A plain <code>map</code> cannot do this easily.',
        code: r`#[derive(Debug)]
enum Expr {
    Num(i64),
    Var(String),
    Add(Box<Expr>, Box<Expr>),
}
use Expr::*;

trait Folder {
    fn fold_expr(&mut self, e: Expr) -> Expr {
        match e {
            Add(a, b) => Add(Box::new(self.fold_expr(*a)), Box::new(self.fold_expr(*b))),
            Num(n) => self.fold_num(n),
            Var(v) => self.fold_var(v),
        }
    }
    fn fold_num(&mut self, n: i64) -> Expr { Num(n) }
    fn fold_var(&mut self, v: String) -> Expr { Var(v) }
}

struct Numberer { next: u32 }
impl Folder for Numberer {
    fn fold_var(&mut self, _v: String) -> Expr {
        let name = format!("v{}", self.next);
        self.next += 1;
        Var(name)
    }
}

fn main() {
    let tree = Add(Box::new(Var("a".to_string())), Box::new(Add(Box::new(Num(1)), Box::new(Var("b".to_string())))));
    let mut n = Numberer { next: 0 };
    let out = n.fold_expr(tree);
    println!("{:?}", out);
    println!("folder saw {} variables", n.next);
}
` },
    ],
    solana: `<p>Fold and its sibling, the visitor, are mostly <b>tooling</b> patterns. The <code>syn</code> crate (Anchor's macro code is built on it) has exactly this, as optional features: <code>syn::fold::Fold</code> to rebuild a syntax tree and <code>syn::visit::Visit</code> to only look at one. When you write or read a derive macro, this is the shape you meet. <b>On chain, be careful:</b> a fold builds a new tree, so every node is a new <code>Box</code> on a 32 KiB bump heap that never frees. For account data, prefer plain loops and iterator <code>map</code> over fixed arrays; do the tree rewriting off chain (in the client, in a build step, or in tests).</p>`,
    question: 'In the fold version, which part is written only once, and which part does each job write? What is the difference between this fold and a visitor?',
    hint: 'Look at the default `fold_expr`, and at what `RenameAll` and `DoubleNums` override. Does the function return a value?',
    ref: 'The walk is written once: the default `fold_expr` matches on the node and rebuilds an Add from its folded children. Each job overrides only the leaf methods it cares about (`fold_var`, `fold_num`), so there is no repeated recursion and no copy of the walk to get wrong. A folder can also keep state in `&mut self` (Numberer), so earlier nodes affect later ones. A fold builds a NEW tree (in the Box version of the example it consumes the old one; with borrowed references the old tree can be reused, at the cost of cloning unchanged nodes); a visitor only looks at the nodes and builds nothing. It is not `Iterator::fold`, which reduces a collection to one value; it is closer to `map` over a tree.',
    points: ['the walk (default fold_expr) is written once; each job overrides only the leaf methods', 'the folder can keep state in &mut self', 'a fold builds and returns a new tree, a visitor only looks'],
  },
];

module.exports = { m1, m2: require('./patterns-traits.js'), m3: require('./patterns-lifetimes.js') };
