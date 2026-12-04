// Design patterns for module 2 (Traits). Same shape as patterns.js (see the header there).
// Ideas from https://rust-unofficial.github.io/patterns/ (MPL-2.0). All text and programs are our own.
const r = String.raw;

module.exports = [
  {
    id: 'newtype', kind: 'Pattern', title: 'Newtype', min: 10, src: 'patterns/behavioural/newtype.html',
    text: `
<p><b>The idea.</b> Wrap one value in a tuple struct with a single field: <code>struct Miles(f64);</code>. It looks like the value, but it is a <b>new type</b> the compiler will not mix up with the old one. A <code>type</code> alias, in contrast, is only another name.</p>
<p><b>Why.</b> (1) <b>Units and meaning</b>: miles are not kilometres, a user id is not an order id. (2) <b>Your own trait impls</b> on a type you do not own: you may not implement <code>Display</code> for <code>String</code>, but you may for <code>Password(String)</code> (this is the orphan rule from the Traits module). (3) <b>Hiding</b> what is inside, because the field is private by default.</p>
<p><b>Cost.</b> No run-time cost. The cost is typing: the wrapper has none of the inner type's methods or traits, so you add each one you want (or derive it).</p>`,
    blocks: [
      { label: 'A type alias does not protect you', expect: { stdout: '0.50\n' },
        say: 'The function wants miles, we give it kilometres, and the compiler is happy. The price is wrong and nobody is told.',
        code: r`type Miles = f64;
type Km = f64;

fn price_per_mile(total: f64, distance: Miles) -> f64 {
    total / distance
}

fn main() {
    let d: Km = 100.0;
    println!("{:.2}", price_per_mile(50.0, d));
}
` },
      { label: 'A newtype turns the mix-up into a compile error', expect: 'E0308',
        say: '<code>Miles</code> and <code>Km</code> are two different types now, so passing one for the other does not compile.',
        code: r`struct Miles(f64);
struct Km(f64);

fn price_per_mile(total: f64, distance: Miles) -> f64 {
    total / distance.0
}

fn main() {
    let d = Km(100.0);
    println!("{:.2}", price_per_mile(50.0, d));
}
` },
      { label: 'Your own trait impl on a wrapped String, at no cost', expect: { stdout: 'login with *******\nsame size as String: true\n' },
        say: '<code>Display</code> is ours to write for <code>Password</code>. The wrapper takes exactly the same space as the <code>String</code>.',
        code: r`use std::fmt;

struct Password(String);

impl fmt::Display for Password {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", "*".repeat(self.0.len()))
    }
}

fn main() {
    let p = Password("hunter2".to_string());
    println!("login with {}", p);
    println!("same size as String: {}", std::mem::size_of::<Password>() == std::mem::size_of::<String>());
}
` },
    ],
    solana: `<p>Newtypes are everywhere on Solana. <code>Pubkey</code> itself is a newtype over <code>[u8; 32]</code>, so a raw byte array can never be passed where a key is expected. A very good habit for your own code: <code>struct Lamports(u64);</code> and <code>struct TokenAmount(u64);</code> instead of bare <code>u64</code>, so "amount in lamports" and "amount in token units (with decimals)" cannot be added by mistake. For zero-copy accounts a newtype needs <code>#[repr(transparent)]</code>, which promises the same layout as the field inside.</p>`,
    question: 'Why does the alias version compile when we pass kilometres to a function that wants miles, but the newtype version does not? What does the newtype cost at run time, and what does it cost the programmer?',
    hint: 'Is `type Miles = f64` a new type or a second name? Look at the size check in the third program.',
    ref: 'A type alias is only another name for the same type, so Km and Miles are both just f64 and the compiler cannot tell them apart. A newtype (tuple struct with one field) is a real new type: Miles and Km are different, so passing one for the other is a compile error (E0308). The wrapper has no run-time cost: it has the same size as the inner value. The cost is for the programmer: the wrapper has none of the inner type methods or trait impls, so you write or derive each one you need (boilerplate).',
    points: ['an alias is the same type under another name; a newtype is a distinct type', 'no run-time cost (same size and layout as the inner value)', 'the cost is boilerplate: pass-through methods and trait impls you must add'],
  },

  {
    id: 'deref', kind: 'Idiom', title: 'Deref to a borrowed view', min: 10, src: 'idioms/deref.html',
    text: `
<p><b>The idea.</b> A collection that owns its data (<code>Vec&lt;T&gt;</code>, <code>String</code>) can implement <code>Deref</code> to its <b>borrowed view</b> (<code>[T]</code>, <code>str</code>). Then you write the methods once, for the view, and the owner gets them all for free. This is exactly how <code>Vec</code> and slices work.</p>
<p><b>Why.</b> Callers choose: pass <code>&amp;Stack</code> where a <code>&amp;[i32]</code> is expected and the compiler converts it (deref coercion). Functions that take the view accept every owner, plus arrays and sub-slices.</p>
<p><b>Limit.</b> Methods that exist only through <code>Deref</code> are invisible to <b>trait bounds</b>. A generic function asking for <code>T: AsRef&lt;[i32]&gt;</code> will not accept your type until you implement that trait too.</p>`,
    blocks: [
      { label: 'Without Deref: a pass-through method for every wish', expect: { stdout: '3 Some(3) 6\n' },
        say: 'Three methods, three copies of the same one-liner. The slice has dozens more.',
        code: r`struct Stack {
    items: Vec<i32>,
}

impl Stack {
    fn len(&self) -> usize { self.items.len() }
    fn first(&self) -> Option<&i32> { self.items.first() }
    fn iter(&self) -> std::slice::Iter<'_, i32> { self.items.iter() }
    // ... and one more pass-through for every method you want to offer
}

fn main() {
    let s = Stack { items: vec![3, 1, 2] };
    println!("{} {:?} {}", s.len(), s.first(), s.iter().sum::<i32>());
}
` },
      { label: 'With Deref: every slice method, and a function that takes &[i32]', expect: { stdout: '3 Some(3) true 6\n' },
        say: '<code>Stack</code> has no <code>len</code>, <code>first</code> or <code>contains</code>, but the dot finds them on the slice. <code>total(&amp;s)</code> works through deref coercion.',
        code: r`use std::ops::Deref;

struct Stack {
    items: Vec<i32>,
}

impl Deref for Stack {
    type Target = [i32];
    fn deref(&self) -> &[i32] {
        &self.items
    }
}

fn total(xs: &[i32]) -> i32 {
    xs.iter().sum()
}

fn main() {
    let s = Stack { items: vec![3, 1, 2] };
    println!("{} {:?} {} {}", s.len(), s.first(), s.contains(&2), total(&s));
}
` },
      { label: 'The limit: trait bounds do not see through Deref', expect: 'E0277',
        say: 'The dot operator and coercions use <code>Deref</code>. A bound like <code>AsRef</code> does not. You would add <code>impl AsRef&lt;[i32]&gt; for Stack</code> yourself.',
        code: r`use std::ops::Deref;

struct Stack {
    items: Vec<i32>,
}

impl Deref for Stack {
    type Target = [i32];
    fn deref(&self) -> &[i32] {
        &self.items
    }
}

fn count<T: AsRef<[i32]>>(x: &T) -> usize {
    x.as_ref().len()
}

fn main() {
    let s = Stack { items: vec![3, 1, 2] };
    println!("{}", count(&s));
}
` },
    ],
    solana: `<p>You use this on every account. <code>account.try_borrow_data()?</code> gives a <code>Ref</code> guard, and the guard derefs to the bytes, so <code>data[0]</code> and <code>&amp;data[8..40]</code> just work. Anchor's <code>Account&lt;'info, T&gt;</code> derefs to your <code>T</code>, so <code>ctx.accounts.vault.balance</code> reads like a plain struct field. When you write your own helper, take <code>&amp;[u8]</code> and not <code>&amp;Vec&lt;u8&gt;</code>: it accepts account data, arrays and slices alike.</p>`,
    question: 'In the second program, `Stack` has no `len()` or `contains()`, yet `s.len()` and `s.contains(&2)` work. How? And what stops the same idea from working with a trait bound such as `T: AsRef<[i32]>`?',
    hint: 'What does the dot operator do when it cannot find a method on `Stack`? Then think: is a bound a method call?',
    ref: 'Stack implements Deref with Target = [i32]. When a method is not found on Stack, the dot operator derefs (auto-deref) and looks on the slice, where len and contains live; also a &Stack coerces to &[i32] (deref coercion). Trait bounds are different: they ask whether the type itself implements the trait, and they do not look through Deref. Stack does not implement AsRef<[i32]>, so the bound fails (E0277) until you implement it. So generic code with such bounds needs extra impls (AsRef, Borrow).',
    points: ['the dot operator auto-derefs to the slice, so methods written once for the view work on the owner', 'deref coercion turns &Stack into &[i32] for function arguments', 'trait bounds do not see through Deref, so the bound fails unless you also implement the trait'],
  },

  {
    id: 'derefpoly', kind: 'Anti-pattern', title: 'Deref polymorphism', min: 10, src: 'anti_patterns/deref.html',
    text: `
<p><b>The trap.</b> You come from Java or C++ and miss inheritance. Someone shows you that <code>impl Deref for Dog { type Target = Animal; ... }</code> lets <code>dog.name()</code> call the method of <code>Animal</code>. It looks like <code>Dog extends Animal</code>. It is not.</p>
<p><b>Why it is a trap.</b> <code>Deref</code> is meant for smart pointers and views of the <i>same</i> data (the last pattern). Here it is used to fake an "is-a" link, and it breaks the moment generic code is involved: <code>Dog</code> is <b>not</b> a subtype of <code>Animal</code>, and the traits of <code>Animal</code> are not the traits of <code>Dog</code>. It is also implicit, so the next reader will not expect it.</p>
<p><b>Instead.</b> Use composition and say what you mean: write the few delegating methods, or implement the trait for the outer type. A little more typing, and no surprise.</p>`,
    blocks: [
      { label: 'The temptation: Dog "inherits" name()', expect: { stdout: 'Rex\n' },
        say: 'It runs and it looks tidy. That is why people do it.',
        code: r`use std::ops::Deref;

struct Animal { name: String }
impl Animal {
    fn name(&self) -> &str { &self.name }
}

struct Dog { animal: Animal }
impl Deref for Dog {
    type Target = Animal;
    fn deref(&self) -> &Animal { &self.animal }
}

fn main() {
    let d = Dog { animal: Animal { name: "Rex".to_string() } };
    println!("{}", d.name());
}
` },
      { label: 'The wall: a trait bound does not see through Deref', expect: 'E0277',
        say: '<code>Animal</code> implements <code>Speak</code>, and <code>dog.speak()</code> would even work. But <code>greet</code> asks for a type that <i>is</i> <code>Speak</code>, and <code>Dog</code> is not.',
        code: r`use std::ops::Deref;

trait Speak { fn speak(&self) -> String; }

struct Animal { name: String }
impl Speak for Animal {
    fn speak(&self) -> String { format!("{} makes a sound", self.name) }
}

struct Dog { animal: Animal }
impl Deref for Dog {
    type Target = Animal;
    fn deref(&self) -> &Animal { &self.animal }
}

fn greet<T: Speak>(t: &T) {
    println!("{}", t.speak());
}

fn main() {
    let d = Dog { animal: Animal { name: "Rex".to_string() } };
    greet(&d);
}
` },
      { label: 'Better: composition, and say what you mean', expect: { stdout: 'Rex barks\nRex makes a sound\n' },
        say: '<code>Dog</code> implements <code>Speak</code> itself, so it works with <code>greet</code>, and it can even do something different from <code>Animal</code>.',
        code: r`trait Speak { fn speak(&self) -> String; }

struct Animal { name: String }
impl Speak for Animal {
    fn speak(&self) -> String { format!("{} makes a sound", self.name) }
}

struct Dog { animal: Animal }
impl Speak for Dog {
    fn speak(&self) -> String { format!("{} barks", self.animal.name) }
}

fn greet<T: Speak>(t: &T) {
    println!("{}", t.speak());
}

fn main() {
    let d = Dog { animal: Animal { name: "Rex".to_string() } };
    greet(&d);
    greet(&d.animal);
}
` },
    ],
    solana: `<p>Be careful with the difference. Anchor's <code>Account&lt;'info, T&gt;</code> derefs to <code>T</code> on purpose: it is a <i>wrapper around</i> your data (a smart pointer, the good use of <code>Deref</code>). That is not a reason to make <code>PoolConfig</code> deref to <code>AdminConfig</code> "to reuse fields". In a program, surprises are expensive: a reader auditing your accounts must see what each type really is. Write the one-line accessors or a small trait.</p>`,
    question: 'In the second program `greet(&d)` does not compile. Why does the `Deref` trick fail there, and what do you do instead? Give one more reason this is called an anti-pattern.',
    hint: 'Does a bound like `T: Speak` ask about `Dog`, or about what `Dog` derefs to?',
    ref: 'Deref makes method calls (the dot operator) and some coercions look inside, and an explicit * gives the inner type. It does not make Dog an Animal: there is no subtyping, and traits implemented by Animal are not implemented by Dog. greet needs T: Speak, and T is Dog, which does not implement Speak, so it fails (E0277). Instead use composition and be explicit: implement the trait for Dog (delegating or overriding), or write the few forwarding methods. Other reasons: it is implicit and surprising (Deref is meant for smart pointers and views of the same data), self in a forwarded method is the inner type not the outer, it has no real inheritance features (single only, no interfaces or privacy rules).',
    points: ['Deref makes the dot operator and some coercions look inside, but it adds no subtyping and no trait inheritance, so the bound T: Speak fails for Dog', 'fix: composition, implement the trait for the outer type or write explicit forwarding methods', 'it is implicit and surprising: Deref is for smart pointers and views of the same data, not for fake inheritance'],
  },

  {
    id: 'ondyn', kind: 'Idiom', title: 'On-stack dynamic dispatch', min: 10, src: 'idioms/on-stack-dyn-dispatch.html',
    text: `
<p><b>The problem.</b> You want to pick, at run time, one of two <i>different</i> types that share a trait, for example "read from a fixed text or from a repeating byte". An <code>if</code> and an <code>else</code> must give the <b>same type</b>, so the plain version does not compile.</p>
<p><b>Common answer.</b> <code>Box&lt;dyn Trait&gt;</code>: it works, but it puts the value on the <b>heap</b>. <b>The idiom:</b> take a <code>&amp;mut dyn Trait</code> to a value that lives in the current scope. Since Rust 1.79 the compiler keeps the temporary values alive long enough, so there is no heap and no extra variable.</p>
<p><b>Cost and gain.</b> A call goes through a vtable (a small lookup). You save the heap allocation, and you do not compile the whole code after it twice (once per type), which keeps the binary smaller.</p>`,
    blocks: [
      { label: 'Two types in one if/else: does not compile', expect: 'E0308',
        say: 'The two branches have different types, so the compiler cannot give <code>reader</code> a single type.',
        code: r`use std::io::Read;

fn main() {
    let use_fixed = true;
    let mut reader = if use_fixed {
        &b"hello"[..]
    } else {
        std::io::repeat(b'x').take(3)
    };
    let mut s = String::new();
    reader.read_to_string(&mut s).unwrap();
    println!("{}", s);
}
` },
      { label: 'The usual fix: Box<dyn Read> (works, uses the heap)', expect: { stdout: 'hello\n' },
        say: 'Fine on a laptop. Each <code>Box</code> is an allocation.',
        code: r`use std::io::Read;

fn main() {
    let use_fixed = true;
    let mut reader: Box<dyn Read> = if use_fixed {
        Box::new(&b"hello"[..])
    } else {
        Box::new(std::io::repeat(b'x').take(3))
    };
    let mut s = String::new();
    reader.read_to_string(&mut s).unwrap();
    println!("{}", s);
}
` },
      { label: 'The idiom: &mut dyn Read pointing at a stack temporary', expect: { stdout: 'hello\n' },
        say: 'Same result, no <code>Box</code>. Each branch makes a temporary that the compiler keeps alive for the whole function (Rust 1.79 or newer).',
        code: r`use std::io::Read;

fn main() {
    let use_fixed = true;
    let reader: &mut dyn Read = if use_fixed {
        &mut &b"hello"[..]
    } else {
        &mut std::io::repeat(b'x').take(3)
    };
    let mut s = String::new();
    reader.read_to_string(&mut s).unwrap();
    println!("{}", s);
}
` },
    ],
    solana: `<p>On Solana the heap is a tiny <b>bump allocator</b> (32 KiB by default) that never frees. Every <code>Box::new</code> uses a slice of it for the rest of that program run, so <code>Box&lt;dyn Trait&gt;</code> inside a hot path is a bad habit. A <code>&amp;mut dyn Trait</code> to a stack value uses no heap at all. The stack is small too (4 KiB per frame), so keep the values behind it small. Often an <code>enum</code> with a <code>match</code> is even cheaper, because it has no vtable.</p>`,
    question: 'Why does the first program fail, and how does the third program fix it without a `Box`? Why does that matter on Solana?',
    hint: 'What type does `reader` get from each branch? Where does the value behind a `&mut dyn Read` live?',
    ref: 'The if and the else branch have different types (&[u8] and Take<Repeat>), and a let binding needs one type, so E0308. The idiom gives the binding the single type &mut dyn Read: each branch creates a temporary value in the current scope and borrows it, and since Rust 1.79 the compiler extends the life of such temporaries to the end of the function, so no Box and no separate let bindings are needed. Calls go through a vtable (dynamic dispatch), and the code after it is not compiled once per type. On Solana the heap is a 32 KiB bump allocator that never frees, so avoiding Box (a heap allocation) saves the scarce heap; the stack value costs no heap.',
    points: ['the branches have different types, so one binding cannot hold both (E0308)', '&mut dyn Trait to a temporary kept alive by the compiler: dynamic dispatch with no heap', 'on Solana the 32 KiB bump heap never frees, so avoiding Box saves it'],
  },

  {
    id: 'command', kind: 'Pattern', title: 'Command', min: 12, src: 'patterns/behavioural/command.html',
    text: `
<p><b>The idea.</b> Turn an action into a <b>value</b>. Instead of calling <code>create_table()</code> right now, you build a <code>CreateTable</code> object that knows how to run (<code>execute</code>) and how to undo itself (<code>rollback</code>). Objects can be stored, put in a list, run later, run in reverse, logged.</p>
<p><b>Why.</b> The code that decides <i>what</i> to do is separated from the code that <i>runs</i> it. A migration tool, an editor with undo, or a job queue is a list of commands plus a loop. Because undo lives next to execute, the compiler makes you write both, and they are much harder to let drift apart.</p>
<p><b>Shapes in Rust.</b> A trait with <code>Box&lt;dyn Command&gt;</code> (open: anyone can add a command). An <code>enum</code> with one variant per command (closed: no heap, no vtable, and the compiler checks every <code>match</code>). For very small commands a plain function or closure is enough.</p>`,
    blocks: [
      { label: 'Without commands: two lists to keep in sync by hand', expect: { stdout: '["create table users", "add users.email", "add users.age"]\n["remove users.email", "drop table users"]\n' },
        say: 'Somebody added a step to <code>up</code> and forgot <code>down</code>. Nothing warns you: undo silently leaves <code>users.age</code> behind.',
        code: r`fn up() -> Vec<&'static str> {
    vec!["create table users", "add users.email", "add users.age"]
}

fn down() -> Vec<&'static str> {
    vec!["remove users.email", "drop table users"]
}

fn main() {
    println!("{:?}", up());
    println!("{:?}", down());
}
` },
      { label: 'The pattern: a Migration trait, execute and rollback together', expect: { stdout: '["create table users", "add users.email"]\n["remove users.email", "drop table users"]\n' },
        say: 'Each step carries its own undo. <code>undo</code> just walks the list backwards.',
        code: r`trait Migration {
    fn execute(&self) -> String;
    fn rollback(&self) -> String;
}

struct CreateTable(String);
impl Migration for CreateTable {
    fn execute(&self) -> String { format!("create table {}", self.0) }
    fn rollback(&self) -> String { format!("drop table {}", self.0) }
}

struct AddField { table: String, field: String }
impl Migration for AddField {
    fn execute(&self) -> String { format!("add {}.{}", self.table, self.field) }
    fn rollback(&self) -> String { format!("remove {}.{}", self.table, self.field) }
}

struct Schema {
    steps: Vec<Box<dyn Migration>>,
}

impl Schema {
    fn run(&self) -> Vec<String> {
        self.steps.iter().map(|m| m.execute()).collect()
    }
    fn undo(&self) -> Vec<String> {
        self.steps.iter().rev().map(|m| m.rollback()).collect()
    }
}

fn main() {
    let schema = Schema {
        steps: vec![
            Box::new(CreateTable("users".to_string())),
            Box::new(AddField { table: "users".to_string(), field: "email".to_string() }),
        ],
    };
    println!("{:?}", schema.run());
    println!("{:?}", schema.undo());
}
` },
      { label: 'Same idea as an enum: closed set, no heap', expect: { stdout: '["create table users", "add users.email"]\n["remove users.email", "drop table users"]\n' },
        say: 'Same output. Add a variant and the compiler shows every <code>match</code> that needs an arm.',
        code: r`enum Cmd {
    CreateTable(&'static str),
    AddField(&'static str, &'static str),
}

impl Cmd {
    fn execute(&self) -> String {
        match self {
            Cmd::CreateTable(t) => format!("create table {t}"),
            Cmd::AddField(t, f) => format!("add {t}.{f}"),
        }
    }
    fn rollback(&self) -> String {
        match self {
            Cmd::CreateTable(t) => format!("drop table {t}"),
            Cmd::AddField(t, f) => format!("remove {t}.{f}"),
        }
    }
}

fn main() {
    let steps = [Cmd::CreateTable("users"), Cmd::AddField("users", "email")];
    let run: Vec<String> = steps.iter().map(|c| c.execute()).collect();
    let undo: Vec<String> = steps.iter().rev().map(|c| c.rollback()).collect();
    println!("{:?}", run);
    println!("{:?}", undo);
}
` },
    ],
    solana: `<p>A Solana <b>instruction</b> is a command: a program id, a list of accounts and a block of data that says what to do. A transaction is a list of them, run in order, and if one fails the runtime throws away all the changes of the transaction (so you rarely write a <code>rollback</code> yourself). Inside your program the usual shape is the <b>enum form</b>: <code>enum Instruction { Deposit { amount: u64 }, Withdraw { amount: u64 } }</code>, decoded from the instruction data and handled with one <code>match</code>. A <code>Box&lt;dyn Command&gt;</code> cannot travel in a transaction (it is only bytes), and the heap is tiny, so the enum is the natural fit.</p>`,
    question: 'Why is it better that `rollback` lives next to `execute` in the same command, compared with the two lists in the first program? When would you pick the enum version over `Box<dyn Migration>`?',
    hint: 'What happens in the first program when somebody adds a third step? Then think about who may add new commands and whether the set is closed.',
    ref: 'When each command carries both execute and rollback, a new step cannot be added without writing its undo (the compiler asks for both methods), and undo is just the same list run in reverse, so the two are much harder to let drift apart. In the first program up and down are separate lists: a step added to one and forgotten in the other gives a silent wrong undo. The enum version is better for a closed, known set of commands: no heap and no vtable, and the compiler checks every match when a variant is added. The trait-object version is better when other code or crates must be able to add commands. On Solana the instruction is bytes, so the enum is the natural fit.',
    points: ['execute and rollback together: the compiler asks for both, undo is the reverse list', 'the two-list version can silently drift apart', 'enum for a closed set (no heap, compiler checks matches), trait objects when others must add commands'],
  },

  {
    id: 'visitor', kind: 'Pattern', title: 'Visitor', min: 12, src: 'patterns/behavioural/visitor.html',
    text: `
<p><b>The idea.</b> You have a data structure with several kinds of nodes (a tree of expressions). A <b>visitor</b> is an object with one method per kind of node. The walk goes through the data; the visitor decides what to do at each node. Many different jobs (evaluate, print, count) can be written over the same data <b>without changing it</b>.</p>
<p><b>Why.</b> Without it, every new job is another method on the data type, and the type grows and grows. A visitor can also keep <b>state</b> while it walks (a counter, a total), which a plain function cannot do easily. The walking code (<code>walk</code>) can be shared, so each visitor only overrides what it cares about.</p>
<p><b>Not the same as fold.</b> A visitor only <i>looks</i>: it returns a value or collects state, and builds no new tree. A fold returns a new tree. If your data is a flat list, an iterator is simpler.</p>`,
    blocks: [
      { label: 'Methods on the data type: fine for one or two jobs', expect: { stdout: '(2 + (3 * 4))\n14\n' },
        say: 'Each new job (count, optimise, type-check…) means editing <code>Expr</code> and its impl block again.',
        code: r`enum Expr {
    Num(i64),
    Add(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
}
use Expr::*;

impl Expr {
    fn show(&self) -> String {
        match self {
            Num(n) => n.to_string(),
            Add(a, b) => format!("({} + {})", a.show(), b.show()),
            Mul(a, b) => format!("({} * {})", a.show(), b.show()),
        }
    }
    fn eval(&self) -> i64 {
        match self {
            Num(n) => *n,
            Add(a, b) => a.eval() + b.eval(),
            Mul(a, b) => a.eval() * b.eval(),
        }
    }
}

fn tree() -> Expr {
    Add(Box::new(Num(2)), Box::new(Mul(Box::new(Num(3)), Box::new(Num(4)))))
}

fn main() {
    println!("{}", tree().show());
    println!("{}", tree().eval());
}
` },
      { label: 'The pattern: one Visitor trait, a struct per job, data untouched', expect: { stdout: '(2 + (3 * 4))\n14\n' },
        say: 'Same output. <code>Expr</code> has no methods now. <code>Show</code> returns a <code>String</code>, <code>Eval</code> returns an <code>i64</code>: the type parameter <code>T</code> is the result.',
        code: r`enum Expr {
    Num(i64),
    Add(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
}
use Expr::*;

trait Visitor<T> {
    fn visit(&mut self, e: &Expr) -> T;
}

struct Show;
impl Visitor<String> for Show {
    fn visit(&mut self, e: &Expr) -> String {
        match e {
            Num(n) => n.to_string(),
            Add(a, b) => format!("({} + {})", self.visit(a), self.visit(b)),
            Mul(a, b) => format!("({} * {})", self.visit(a), self.visit(b)),
        }
    }
}

struct Eval;
impl Visitor<i64> for Eval {
    fn visit(&mut self, e: &Expr) -> i64 {
        match e {
            Num(n) => *n,
            Add(a, b) => self.visit(a) + self.visit(b),
            Mul(a, b) => self.visit(a) * self.visit(b),
        }
    }
}

fn tree() -> Expr {
    Add(Box::new(Num(2)), Box::new(Mul(Box::new(Num(3)), Box::new(Num(4)))))
}

fn main() {
    println!("{}", Show.visit(&tree()));
    println!("{}", Eval.visit(&tree()));
}
` },
      { label: 'Shared walk and state: the visitor counts as it goes', expect: { stdout: '3 numbers, sum 9\n' },
        say: '<code>walk</code> is written once. <code>SumNums</code> overrides only <code>num</code> and keeps a running total in its own fields.',
        code: r`enum Expr {
    Num(i64),
    Add(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
}
use Expr::*;

trait Visit {
    fn visit(&mut self, e: &Expr) {
        walk(self, e)
    }
    fn num(&mut self, _n: i64) {}
}

// the shared traversal
fn walk<V: Visit + ?Sized>(v: &mut V, e: &Expr) {
    match e {
        Num(n) => v.num(*n),
        Add(a, b) | Mul(a, b) => {
            v.visit(a);
            v.visit(b);
        }
    }
}

struct SumNums { total: i64, count: u32 }
impl Visit for SumNums {
    fn num(&mut self, n: i64) {
        self.total += n;
        self.count += 1;
    }
}

fn main() {
    let tree = Add(Box::new(Num(2)), Box::new(Mul(Box::new(Num(3)), Box::new(Num(4)))));
    let mut v = SumNums { total: 0, count: 0 };
    v.visit(&tree);
    println!("{} numbers, sum {}", v.count, v.total);
}
` },
    ],
    solana: `<p>The visitor is mostly a tooling pattern: the <code>syn</code> crate (Anchor's macro code is built on it) offers <code>visit</code>, <code>visit_mut</code> and <code>fold</code> for walking Rust source; Anchor itself uses <code>VisitMut</code> in <code>declare_program!</code>. The <i>idea</i> is useful inside a program too: one pass over the accounts (<code>ctx.remaining_accounts</code>) that carries state, for example "add up the lamports and count the signers", is a visitor written as a loop. Keep it a loop on chain: a recursive walk over a boxed tree uses the stack (4 KiB per frame) and the heap, and both are small.</p>`,
    question: 'What does the visitor version let you do that the first program (methods on `Expr`) does not? Why can a visitor keep state while a plain recursive function cannot easily do it, and what is the difference from a fold?',
    hint: 'Look at `SumNums` in the third program. What does it hold in its fields? Does it return a new `Expr`?',
    ref: 'The visitor moves each job out of the data type: you can add Show, Eval, SumNums and more without touching Expr, so the data type does not grow with every job, and the walk (walk) can be shared. A visitor is a struct, so it can keep state in its own fields (a running total, a count) as the walk goes through the nodes; a plain function would need extra arguments or return values to carry that. A visitor only looks at the nodes and returns a value or collects state; a fold builds and returns a NEW tree. For flat, same-kind data an iterator is simpler.',
    points: ['jobs are added without changing the data type; the walk can be shared', 'the visitor is a struct, so it keeps state in its fields between nodes', 'a visitor looks and collects; a fold builds a new tree'],
  },
];
