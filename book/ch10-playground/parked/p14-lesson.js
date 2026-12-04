// PARKED 2026-11-09 (rewritten the same day; when loaded, give it the next free part number, the 10.3 parts are now p14-p23): rewritten 2026-11-09, ready for the trait-objects chapter (Rust Book ch17), still not loaded by build.js.
// Move it back after the trait-objects chapter and add it to the part list. Its exercises are in p14-exercises.js (same folder).
// Teaching order: static dispatch (one copy per type), dyn (one copy), vtable (how the one copy finds the method),
// one Vec of different shapes, and why a generic method breaks dyn. No closures, no iterators: loops only.
const r = String.raw;

module.exports = [
  // ------------------------------------------------------------------ extra: generics vs dyn
  {
    id: 'p14', brown: 'Extra', title: 'Static vs dynamic dispatch (generics vs dyn)',
    focus: 'Generics: one compiled copy per type, the call is fixed when you compile. <code>dyn Trait</code>: one copy, the method is looked up when the program runs, and different types can share one Vec.',
    pre: [
      { id: 'a1', expect: { stdout: '3\n4\n' }, code: r`trait Shape {
    fn sides(&self) -> u32;
}

struct Tri;
struct Quad;

impl Shape for Tri {
    fn sides(&self) -> u32 {
        3
    }
}

impl Shape for Quad {
    fn sides(&self) -> u32 {
        4
    }
}

fn show<S: Shape>(s: &S) {
    println!("{}", s.sides());
}

fn main() {
    show(&Tri);
    show(&Quad);
}
` },
      { id: 'a2', expect: 'E0308', code: r`struct Tri;
struct Quad;

fn main() {
    let shapes = vec![Tri, Quad];
    println!("{}", shapes.len());
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: '3\n4\n3\n4\n' }, symCheck: ['show_static', 2],
        code: r`trait Shape {
    fn sides(&self) -> u32;
}

struct Tri;
struct Quad;

impl Shape for Tri {
    fn sides(&self) -> u32 {
        3
    }
}

impl Shape for Quad {
    fn sides(&self) -> u32 {
        4
    }
}

// "Dispatch" means: how the program picks which method to run.
// Generic version: the compiler picks while it compiles. This is static dispatch.
fn show_static<S: Shape>(s: &S) {
    println!("{}", s.sides());
}

// "dyn Shape" means: any value that has Shape. There is no T here,
// so this is one normal function. This is dynamic dispatch.
fn show_dyn(s: &dyn Shape) {
    println!("{}", s.sides());
}

fn main() {
    show_static(&Tri);
    show_static(&Quad);
    show_dyn(&Tri);
    show_dyn(&Quad);
}
`,
        ask: 'How many compiled copies exist of `show_static`, and of `show_dyn`?',
        options: ['2 and 1: one copy of show_static per type, one copy of show_dyn.', '2 and 2: one copy of each function per type.', '1 and 1: both are shared.'], answer: 0,
        say: 'You know the first part from monomorphization: <code>show_static</code> gets one copy for <code>Tri</code> and one for <code>Quad</code>, and each call goes straight to its own copy. <code>show_dyn</code> has no <code>T</code>, so it is one function for every shape. Both give the same output. The open question: with one copy, how does <code>s.sides()</code> know whether to run the code of <code>Tri</code> or <code>Quad</code>? That is the next card.' },
      { id: 'c2', expect: { stdout: '8 16\n' },
        code: r`use std::mem::size_of;

trait Shape {
    fn sides(&self) -> u32;
}

struct Tri;

impl Shape for Tri {
    fn sides(&self) -> u32 {
        3
    }
}

// A vtable is a small table of function addresses.
// It has one slot for each method of the trait, made for one type:
// Tri has its own vtable, and so does every other type with Shape.
//
// A normal reference is one address (8 bytes on this Mac).
// A &dyn Shape carries two addresses: the value, and the vtable of its type.
// A call like s.sides() reads the slot in the vtable and jumps to it,
// while the program runs.
fn main() {
    println!("{} {}", size_of::<&Tri>(), size_of::<&dyn Shape>());
}
`,
        ask: 'A plain `&Tri` is 8 bytes. How big is a `&dyn Shape`?',
        options: ['16 bytes: the address of the value plus the address of its vtable.', '8 bytes: the same as any reference.', '24 bytes: one address per method.'], answer: 0,
        say: 'Now the open question has an answer. Inside the one copy of <code>show_dyn</code>, the call <code>s.sides()</code> reads the slot in the vtable that came with <code>s</code>, and jumps to the code of <code>Tri</code> or <code>Quad</code>. That is dynamic dispatch: one copy, plus one small lookup on every call. The price is that lookup. The gain is that one function accepts every type with <code>Shape</code>, even types that do not exist yet.' },
      { id: 'c3', expect: { stdout: '3\n4\n' },
        code: r`trait Shape {
    fn sides(&self) -> u32;
}

struct Tri;
struct Quad;

impl Shape for Tri {
    fn sides(&self) -> u32 {
        3
    }
}

impl Shape for Quad {
    fn sides(&self) -> u32 {
        4
    }
}

fn main() {
    // Box<dyn Shape>: a Box that holds any value with Shape.
    let shapes: Vec<Box<dyn Shape>> = vec![Box::new(Tri), Box::new(Quad)];
    for s in &shapes {
        println!("{}", s.sides());
    }
}
`,
        ask: 'The Vec holds a `Tri` and a `Quad`. Why does the compiler accept it?',
        options: ['Every item has the same type, Box<dyn Shape>. Only the shape inside the box differs.', 'A Vec may hold different types when they share a trait.', 'Box changes Tri and Quad into one struct.'], answer: 0,
        say: 'Earlier, <code>vec![Tri, Quad]</code> failed (E0308) because a Vec holds one type. <code>Box&lt;dyn Shape&gt;</code> is one type, so the Vec is fine. The box is needed because a <code>Tri</code> and a <code>Quad</code> may have different sizes, while every box is the same size: a pointer plus a vtable pointer. Generics cannot do this job, because <code>T</code> is one type for the whole Vec. Use <code>dyn</code> when you must keep different types together. Otherwise prefer generics: no lookup, no heap.' },
      { id: 'c4', expect: 'E0038',
        code: r`use std::fmt::Display;

trait Printer {
    fn show<T: Display>(&self, item: T);
}

fn use_it(p: &dyn Printer) {
    let _ = p;
}

fn main() {}
`,
        say: 'A vtable is a fixed list of slots, one per method. A generic method like <code>show&lt;T&gt;</code> is compiled once for each <code>T</code> that is used. But a <code>dyn Printer</code> hides its type, so the compiler cannot know which <code>T</code> copies to put in the table. No vtable can be built, so rustc says the trait is not <b>dyn compatible</b> (E0038). That means: a trait with a method like this cannot be used behind <code>dyn</code>. Fix: make the parameter a plain type, for example <code>item: &amp;dyn Display</code>.' },
    ],
    rules: [
      'Static dispatch (generics, <code>impl Trait</code>): one compiled copy per type, the method is chosen when you compile. Fastest. One type per container.',
      'Dynamic dispatch (<code>dyn Trait</code>): one copy. The value carries a vtable, a small table of function addresses, and each call looks the method up in it while the program runs.',
      'A <code>dyn</code> value sits behind a pointer: <code>&amp;dyn Shape</code> or <code>Box&lt;dyn Shape&gt;</code>. That is what lets <code>Vec&lt;Box&lt;dyn Shape&gt;&gt;</code> hold different shapes.',
      'A trait is dyn compatible only if every method fits in a vtable. A generic method does not (E0038).',
      'Default to generics. Use <code>dyn</code> when different types must live together.',
    ],
    interview: 'Generics or trait objects? Generics: one copy per type, chosen at compile time, fastest, one type per container. dyn: one copy, a vtable lookup on each call, different types in one Vec. Name one thing that stops a trait from being dyn: a generic method (E0038).',
    bug: {
      id: 'b14', title: 'Bug · A trait that cannot be a dyn trait',
      brief: 'The program keeps a <code>Box&lt;dyn Greeter&gt;</code>, but the generic method <code>greet</code> stops <code>Greeter</code> from being dyn compatible. Which fix is correct? (Keep the <code>Box&lt;dyn Greeter&gt;</code>.)',
      code: r`use std::fmt::Display;

trait Greeter {
    fn name(&self) -> String;

    fn greet<T: Display>(&self, extra: T) -> String {
        format!("{} {}", self.name(), extra)
    }
}

struct English;

impl Greeter for English {
    fn name(&self) -> String {
        String::from("hello")
    }
}

fn main() {
    let g: Box<dyn Greeter> = Box::new(English);
    println!("{}", g.greet(3));
}
`,
      expect: 'E0038',
      options: [
        { label: 'Make the parameter a trait object: <code>extra: &amp;dyn Display</code>, and pass <code>&amp;3</code>', patch: [['fn greet<T: Display>(&self, extra: T) -> String {', 'fn greet(&self, extra: &dyn Display) -> String {'], ['g.greet(3)', 'g.greet(&3)']], correct: true, expect: { stdout: 'hello 3\n' }, why: '<code>greet</code> is not generic any more, so it fits in the vtable with one slot. A <code>&amp;dyn Display</code> carries its own vtable for printing.' },
        { label: 'Take <code>&amp;mut self</code> in <code>greet</code> instead of <code>&amp;self</code>', patch: [['fn greet<T: Display>(&self, extra: T)', 'fn greet<T: Display>(&mut self, extra: T)']], expect: 'E0038', why: 'Whether <code>self</code> is shared or mutable is not the problem. The method is still generic, so it still cannot have one slot in the vtable.' },
        { label: 'Take <code>self</code> by value in <code>greet</code> instead of <code>&amp;self</code>', patch: [['fn greet<T: Display>(&self, extra: T)', 'fn greet<T: Display>(self, extra: T)']], expect: 'E0038', why: 'How <code>self</code> is taken is not the problem. The method is still generic, so no vtable slot can be made for it.' },
        { label: 'Drop the word <code>dyn</code>: <code>Box&lt;Greeter&gt;</code>', patch: [['let g: Box<dyn Greeter> =', 'let g: Box<Greeter> =']], expect: 'err', why: 'A trait object must be written with <code>dyn</code>. Without it, rustc rejects the type, and removing the word would not make the trait dyn compatible anyway.' },
      ],
    },
    ex: {
      name: 'dyn_shapes', goal: 'Write `total_sides` and `names` for a slice of boxed shapes.',
      hint: 'Use a `for` loop over the slice.',
      starter: r`trait Shape {
    fn sides(&self) -> u32;
    fn name(&self) -> String;
}

struct Tri;

struct Quad;

impl Shape for Tri {
    fn sides(&self) -> u32 {
        3
    }
    fn name(&self) -> String {
        String::from("tri")
    }
}

impl Shape for Quad {
    fn sides(&self) -> u32 {
        4
    }
    fn name(&self) -> String {
        String::from("quad")
    }
}

fn total_sides(shapes: &[Box<dyn Shape>]) -> u32 {
    todo!()
}

fn names(shapes: &[Box<dyn Shape>]) -> Vec<String> {
    todo!()
}

fn main() {
    let shapes: Vec<Box<dyn Shape>> = vec![Box::new(Tri), Box::new(Quad)];
    println!("{}", total_sides(&shapes));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mixed_total() {
        let shapes: Vec<Box<dyn Shape>> = vec![Box::new(Tri), Box::new(Quad), Box::new(Quad)];
        assert_eq!(total_sides(&shapes), 11);
    }

    #[test]
    fn empty_total() {
        let shapes: Vec<Box<dyn Shape>> = vec![];
        assert_eq!(total_sides(&shapes), 0);
    }

    #[test]
    fn mixed_names() {
        let shapes: Vec<Box<dyn Shape>> = vec![Box::new(Quad), Box::new(Tri)];
        assert_eq!(names(&shapes), vec!["quad", "tri"]);
    }
}
`,
      patch: [
        [r`fn total_sides(shapes: &[Box<dyn Shape>]) -> u32 {
    todo!()
}`, r`fn total_sides(shapes: &[Box<dyn Shape>]) -> u32 {
    let mut total = 0;
    for s in shapes {
        total += s.sides();
    }
    total
}`],
        [r`fn names(shapes: &[Box<dyn Shape>]) -> Vec<String> {
    todo!()
}`, r`fn names(shapes: &[Box<dyn Shape>]) -> Vec<String> {
    let mut out = Vec::new();
    for s in shapes {
        out.push(s.name());
    }
    out
}`],
      ],
    },
    sum: {
      ask: 'When would you choose generics and when `dyn Trait`? Name two trade-offs, say what a vtable is, and name one thing that stops a trait from being used as dyn.',
      ref: 'Generics (static dispatch) are compiled once per type: the method is chosen at compile time, it is fastest, and there is no pointer, but the code grows and a container holds one type. dyn Trait (dynamic dispatch) is one copy: the value carries a vtable, a small table of function addresses, and each call looks the method up in it at run time. That costs a little per call and needs a pointer (&dyn or Box<dyn>), but different types can share one Vec. A trait cannot be a dyn trait (E0038) if it has a generic method, because a vtable cannot have a slot for every possible T.',
      points: ['generics: one copy per type, fixed at compile time, fast; dyn: one copy, looked up at run time, mixed types', 'a vtable is a small table of function addresses that a dyn value carries', 'a generic method makes a trait not dyn compatible (E0038)'],
    },
  },
];
