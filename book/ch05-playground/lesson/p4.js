// p4 (5.3): impl block, methods with &self and &mut self, getters. E0594 (&self method writes a field), E0596 (&mut self method on a non-mut binding).
const r = String.raw;
const RECT = r`struct Rectangle {
    width: u32,
    height: u32,
}
`;
module.exports = {
  id: 'p4', brown: '5.3', title: 'methods: functions that live with the struct',
  focus: 'A function that works on a struct can sit inside an [[impl block]]. Then the struct gives the call its start: `r.area()`. Two words decide what the function may do with the struct.',
  hook: {
    id: 'h1', expect: { stdout: '12\n12\n' },
    code: RECT + r`
fn area(r: &Rectangle) -> u32 {
    r.width * r.height
}

fn main() {
    let r = Rectangle { width: 3, height: 4 };
    println!("{}", area(&r));
    println!("{}", area(&r));
}
`,
    ask: 'Every call has to pass `&r` in. The function works on one rectangle only. Is there a way for the function to belong to the struct, so the call starts from `r`?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '12\n5 20\n' },
      code: RECT + r`
impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn widen(&mut self, by: u32) {
        self.width += by;
    }
}

fn main() {
    let mut r = Rectangle { width: 3, height: 4 };
    println!("{}", r.area());
    r.widen(2);
    println!("{} {}", r.width, r.area());
}
`,
      read: [
        'The `impl Rectangle { ... }` block holds the functions that belong to `Rectangle`. A function inside an [[impl block]] whose first parameter is `self` is a [[method]]. You call it with a dot: `r.area()`.',
        '`&self` is the first parameter. It means the method only reads the rectangle, so the caller keeps it. `self.width` is the field of the rectangle the method was called on.',
        '`&mut self` lets the method change a field. Then the call needs a `mut` variable: that is why `let mut r` is written, before `r.widen(2)`.',
      ],
      words: [
        ['impl block', 'The `impl Name { ... }` part. The functions inside belong to that struct.'],
        ['method', 'A function inside an `impl` block that has `self` as its first parameter. You call it with a dot: `r.area()`.'],
        ['&self', 'The method reads the instance. Any variable can call it.'],
        ['&mut self', 'The method can change the fields. The variable that calls it must be `mut`.'],
      ] },
    { id: 'w2', text: true,
      code: r`impl Rectangle {
    fn width(&self) -> u32 {          a getter: it only reads a field and gives it back
        self.width
    }
}

r.width()     the method call: a dot, the name, brackets
r.width       the field itself, no brackets
`,
      read: [
        'Inside a method, `self.width` is the field of the rectangle the method was called on. In `r.width()`, that is the `r`.',
        'You call a getter with brackets: `r.width()`. The field on its own, `r.width`, has no brackets, and both give the same number.',
        'A getter takes `&self`, so it cannot change the field. A method that must write a field takes `&mut self`.',
      ],
      words: [
        ['getter', 'A method that only reads one field and gives it back, such as `width()` above.'],
      ] },
  ],
  predict: [
    { id: 'q1', expect: 'E0596',
      code: RECT + r`
impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn widen(&mut self, by: u32) {
        self.width += by;
    }
}

fn main() {
    let r = Rectangle { width: 3, height: 4 };
    println!("{}", r.area());
    r.widen(2);
    println!("{} {}", r.width, r.area());
}
`,
      ask: 'This is the worked example with one change: `let mut r` is now `let r`. What happens?',
      options: ['`12` and then `5 20`', 'It does not compile: `r` is not `mut`, so `widen` cannot change it', '`12` and then `3 20`', 'It does not compile: `area` needs `mut self`'], answer: 1,
      say: '`widen` takes `&mut self`, so the call needs a variable that is `mut`. The `let r` has no `mut`, so the build stops with `E0596`. `area` takes `&self`, so it needs no `mut` at all.',
      twin: {
        id: 'q1t', expect: 'E0596',
        code: r`struct Counter {
    count: u32,
}

impl Counter {
    fn show(&self) -> u32 {
        self.count
    }

    fn bump(&mut self) {
        self.count += 1;
    }
}

fn main() {
    let c = Counter { count: 0 };
    println!("{}", c.show());
    c.bump();
    println!("{}", c.show());
}
`,
        ask: 'Different struct, same rule. `show` only reads and `bump` changes the count. What happens?',
        options: ['`0` and then `0`', 'It does not compile: `show` needs a `mut` variable', '`0` and then `1`', 'It does not compile: `bump` needs a `mut` variable'], answer: 3,
        say: '`bump` takes `&mut self`, so the variable that calls it must be `mut`. `let c` is not, so the build stops with `E0596`. `show` takes `&self` and would be fine on its own.' } },
    { id: 'q2', text: true,
      code: r`impl Rectangle {
    fn grow(PICK THE FIRST LINE) {        the first line is the one to pick
        self.width += by;
    }
}
`,
      ask: 'Which first line lets `grow` change `self.width`?',
      options: ['`fn grow(&self, by: u32) {`', '`fn grow(width: u32, by: u32) {`', '`fn grow(&mut self, by: u32) {`', '`fn grow(r: &Rectangle, by: u32) {`'], answer: 2,
      say: 'Only `&mut self` lets a method write a field. `&self` only reads. A plain function with `width: u32` or `r: &Rectangle` is not a method, so it cannot write `self.width` at all.' },
  ],
  rules: [
    'A function inside `impl Name { ... }` with `&self`, `&mut self` or `self` as its first parameter is a method: you call it with a dot, `r.area()`.',
    '`&self` reads the instance. `&mut self` can change its fields, and the variable that calls it must be `mut`.',
    'A getter is a method with `&self` that gives back one field.',
    'A `&self` method cannot write a field: the compiler says `E0594`.',
    '`E0596` = a `&mut self` method is called on a variable that is not `mut`.',
  ],
  codes: [
    '`E0594` = a `&self` method writes a field, so the method has to take `&mut self`.',
    '`E0596` = a `&mut self` method is called on a variable that is not `mut`.',
  ],
  bug: {
    id: 'b1', title: 'A &self method that writes a field', expect: 'E0594',
    brief: 'The program should print `5 4`. The compiler stops the build. Read the error first, then pick the fix.',
    code: RECT + r`
impl Rectangle {
    fn grow(&self, by: u32) {
        self.width += by;
    }
}

fn main() {
    let mut r = Rectangle { width: 3, height: 4 };
    r.grow(2);
    println!("{} {}", r.width, r.height);
}
`,
    options: [
      { label: 'Write `mut width: u32,` inside the struct', patch: [['    width: u32,', '    mut width: u32,']],
        why: 'Rust has no `mut` on one field. The method still has no permission to write `self.width`.' },
      { label: 'Change `let mut r` to `let r`', patch: [['let mut r = Rectangle', 'let r = Rectangle']],
        why: 'This does not touch the method. The `&self` method still cannot write `self.width`.' },
      { label: 'Change `self.width += by;` to `let width = self.width + by;`', patch: [['        self.width += by;', '        let width = self.width + by;']],
        why: 'This makes a new local number called `width`. The field `self.width` does not change.' },
      { label: 'Change `&self` to `&mut self` in `grow`', patch: [['fn grow(&self, by: u32)', 'fn grow(&mut self, by: u32)']], expect: { stdout: '5 4\n' }, correct: true,
        why: 'Only a [[&mut self]] method may write a field. The variable `r` is already `mut`, so the call is allowed.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is the difference between `&self` and `&mut self`, and what does the caller need for each?',
    ref: '`&self` only reads the instance, so any variable can call it. `&mut self` can change the fields, so the method must be `&mut self`, and the variable that calls it must be `mut`. A `&self` method cannot write a field.',
    points: ['&self reads the instance, &mut self can change its fields', 'a &mut self call needs a mut variable', 'a &self method that writes a field is E0594'],
  },
};
