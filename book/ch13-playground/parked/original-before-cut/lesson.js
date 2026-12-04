// Chapter 13 "Closures and iterators" (Brown 13.1-13.4). Plan: the chapter plan (private). Shape: see build.js. Hard chapter: 3 predict cards per part, each with a twin.
// Rules: only taught Rust (check-taught.js, map mode, chapter 13), hints are questions, code has no backticks (JS template strings).
const r = String.raw;

module.exports = [
  // ------------------------------------------------------------------ p1  closure syntax, a closure sees the variables around it
  {
    id: 'p1', brown: '13.1', title: 'Closures: a function that sees the variables around it',
    focus: 'A closure is a small function without a name, written as |input| body. Unlike a fn, it can use the variables of the code around it. unwrap_or_else runs a closure only when the Option is None.',
    hook: {
      id: 'h1', expect: { stdout: 'true false\n' },
      code: r`fn main() {
    let limit = 10;

    fn over_limit(n: i32, limit: i32) -> bool {
        n > limit
    }

    println!("{} {}", over_limit(12, limit), over_limit(8, limit));
}
`,
      ask: 'The variable limit sits in main, right above the function, yet every call has to hand it over again. What would you want to write instead? And what do you think the compiler says if the function simply used limit without the parameter?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'true\n' },
        code: r`fn main() {
    let x = 4;

    let equal_to_x = |z| z == x;

    let y = 4;
    println!("{}", equal_to_x(y));
}
`,
        read: [
          '`|z| z == x` is a closure: a small function with no name. The input goes between the two bars. The body comes after them.',
          'Unlike a `fn`, a closure can use a variable from the code around it. This one reads `x` from `main`.',
          'The closure is stored in `equal_to_x`. You run it like a function: `equal_to_x(y)`.',
        ],
        words: [
          ['closure', 'A small function with no name, written `|input| body`. It can use the variables around it.'],
          ['|z|', 'The bars hold the inputs of a closure, like the round brackets of a `fn`. Two bars with nothing between them, `||`, mean no inputs.'],
        ] },
      { id: 'w2', expect: { stdout: 'fallback runs\nAna guest\n' },
        code: r`fn main() {
    let some = Some(String::from("Ana"));
    let none: Option<String> = None;

    let a = some.unwrap_or_else(|| {
        println!("fallback runs");
        String::from("guest")
    });
    let b = none.unwrap_or_else(|| {
        println!("fallback runs");
        String::from("guest")
    });

    println!("{} {}", a, b);
}
`,
        read: [
          '`unwrap_or_else` takes an `Option`. For `Some` you get the value inside. For `None` it calls the closure you give it and returns what the closure returns.',
          '`|| { ... }` is a closure with no inputs. The two bars have nothing between them.',
          'The closure runs only for `None`. For `Some` it is never called, so "fallback runs" prints once, not twice.',
        ],
        words: [['unwrap_or_else', 'Gives back the value inside `Some`. For `None` it runs your closure and gives back the result of the closure.']] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '12\n15\n' },
        code: r`fn main() {
    let rate = 3;
    let times = |n| n * rate;

    println!("{}", times(4));
    println!("{}", times(5));
}
`,
        ask: 'What does this program print?',
        options: ['12 and then 15', '4 and then 5', '12 and then 12', 'It does not compile'], answer: 0,
        say: 'The closure multiplies its input by `rate`, which is 3. So 4 * 3 is 12 and 5 * 3 is 15. A closure can be called as many times as you like.',
        twin: {
          id: 'q1t', expect: { stdout: '107\n120\n' },
          code: r`fn main() {
    let bonus = 100;
    let with_bonus = |score| score + bonus;

    println!("{}", with_bonus(7));
    println!("{}", with_bonus(20));
}
`,
          ask: 'What does this program print?',
          options: ['107 and then 207', '107 and then 120', '7 and then 20', 'It does not compile'], answer: 1,
          say: 'Each call adds 100 to its own input: 7 + 100 and 20 + 100. The closure does not remember the earlier call.' } },
      { id: 'q2', expect: { stdout: '12 15\n' },
        code: r`fn main() {
    let tax = 2;
    let with_tax = |price| price + tax;

    fn add_five(price: i32) -> i32 {
        price + 5
    }

    println!("{} {}", with_tax(10), add_five(10));
}
`,
        ask: 'What happens when this program is built and run?',
        options: ['It prints 12 15', 'It prints 12 12', 'It does not compile: with_tax uses tax', 'It does not compile: add_five is written after with_tax'], answer: 0,
        say: 'The closure may use `tax` from `main`. `add_five` only uses its own input `price`, so it is fine as a `fn`. The order of the two does not matter.',
        twin: {
          id: 'q2t', expect: { stdout: '13 8\n' },
          code: r`fn main() {
    let step = 3;
    let forward = |pos| pos + step;

    fn back_two(pos: i32) -> i32 {
        pos - 2
    }

    println!("{} {}", forward(10), back_two(10));
}
`,
          ask: 'What happens when this program is built and run?',
          options: ['It does not compile: forward uses step', '13 7', '13 8', 'It does not compile: back_two is written after forward'], answer: 2,
          say: '`forward` is a closure, so it may read `step`: 10 + 3 is 13. `back_two` only uses its own input: 10 - 2 is 8.' } },
      { id: 'q3', expect: { stdout: '7\n' },
        code: r`fn main() {
    let found: Option<i32> = Some(7);

    let n = found.unwrap_or_else(|| {
        println!("computing default");
        0
    });

    println!("{}", n);
}
`,
        ask: 'What does this program print?',
        options: ['computing default, then 7', 'Just 7', 'computing default, then 0', 'It does not compile'], answer: 1,
        say: '`found` is `Some(7)`, so `unwrap_or_else` gives back 7 and never calls the closure. "computing default" does not print.',
        twin: {
          id: 'q3t', expect: { stdout: 'none b\n' },
          code: r`fn main() {
    let first: Option<&str> = None;
    let second: Option<&str> = Some("b");

    let a = first.unwrap_or_else(|| "none");
    let b = second.unwrap_or_else(|| {
        println!("never");
        "x"
    });

    println!("{} {}", a, b);
}
`,
          ask: 'What does this program print?',
          options: ['never, then none b', 'none x', 'none b', 'It does not compile'], answer: 2,
          say: '`first` is `None`, so the closure runs and gives "none". `second` is `Some("b")`, so its closure is never called: "never" does not print, and `b` is "b".' } },
    ],
    rules: [
      '`|x| body` is a closure: a function with no name, written in place.',
      'A closure can use the variables around it. A `fn` cannot.',
      'The closure is built where you write it and runs when you call it: `name(input)`.',
      '`unwrap_or_else(|| ...)` runs its closure only when the value is `None`.',
    ],
    codes: ['`E0434` = a `fn` inside another function cannot use that function\'s local variables. Use a closure.'],
    bug: {
      id: 'b1', title: 'The fn that cannot see limit', expect: 'E0434',
      brief: 'over_limit should read limit from main. The compiler stops the build. Read the error first, then pick the fix.',
      code: r`fn main() {
    let limit = 10;

    fn over_limit(n: i32) -> bool {
        n > limit
    }

    println!("{} {}", over_limit(12), over_limit(8));
}
`,
      options: [
        { label: 'Write `let mut limit = 10;`', patch: [['let limit = 10;', 'let mut limit = 10;']], expect: 'E0434',
          why: '`mut` lets a variable change. It does not let a `fn` see the variable. The error is about who may use `limit`, not about changing it.' },
        { label: 'Write `let over_limit = |n| n > limit;` in place of the fn', patch: [['    fn over_limit(n: i32) -> bool {\n        n > limit\n    }\n', '    let over_limit = |n| n > limit;\n']], expect: { stdout: 'true false\n' }, correct: true,
          why: 'A closure may use `limit` from `main`. The calls `over_limit(12)` stay the same.' },
        { label: 'Write `pub fn over_limit`', patch: [['fn over_limit(n: i32)', 'pub fn over_limit(n: i32)']], expect: 'E0434',
          why: '`pub` decides who may call the function. It does not give the function the variables of `main`.' },
        { label: 'Call it with the extra value: `over_limit(12, limit)`', patch: [['over_limit(12)', 'over_limit(12, limit)']], expect: 'E0434',
          why: 'The `fn` still reads `limit` inside its body, and that is what the compiler rejects first. Passing a value at the call does not change the body.' },
      ],
    },
    sum: {
      ask: 'In your own words: a nested fn could not use a variable of main. What is a closure, how is it different from a fn, and when does unwrap_or_else run the closure you give it?',
      ref: 'A closure is a small function with no name, written `|input| body`. Unlike a `fn`, it can use the variables of the code around it. It is built where it is written and runs when you call it. `unwrap_or_else` runs its closure only when the value is `None`. For `Some` the closure is never called.',
      points: ['a closure is a function without a name: |input| body', 'a closure can use variables around it, a fn cannot', 'unwrap_or_else runs the closure only for None'],
    },
  },
  // ------------------------------------------------------------------ p2  closure types: optional, fixed by the first call
  {
    id: 'p2', brown: '13.1', title: 'Closure types: optional, and fixed by the first call',
    focus: 'A closure may name the types of its inputs and result, but usually does not have to. Without them the compiler reads the first call and keeps those types for every later call.',
    hook: {
      id: 'h1', expect: { stdout: '5 -3\n' },
      code: r`fn add_one_v1(x: u32) -> u32 {
    x + 1
}

fn add_one_v2(x: i32) -> i32 {
    x + 1
}

fn main() {
    println!("{} {}", add_one_v1(4), add_one_v2(-4));
}
`,
      ask: 'The two functions are the same except for the type. Every fn has to name its types. When you write a short closure like |x| x + 1 you do not have to. How do you think Rust still knows what x is?',
    },
    worked: [
      { id: 'w1', expect: { stdout: '5 5\n' },
        code: r`fn main() {
    let add_one_v3 = |x: u32| -> u32 { x + 1 };
    let add_one_v4 = |x| x + 1;

    println!("{} {}", add_one_v3(4), add_one_v4(4));
}
`,
        read: [
          '`add_one_v3` names the type of its input and of its result, like a `fn` does. The body needs a block `{ }` when you write `-> u32`.',
          '`add_one_v4` names nothing. It still works, because the compiler looks at how the closure is used.',
          'Both closures do the same job. The short form is what you will write most of the time.',
        ],
        words: [['annotation', 'A type you write by hand, like `: u32` after an input or `-> u32` after the bars.']] },
      { id: 'w2', expect: { stdout: 'hi\n' },
        code: r`fn main() {
    let same = |x| x;

    let s = same(String::from("hi"));

    println!("{}", s);
}
`,
        read: [
          '`same` has no annotations. The first call, `same(String::from("hi"))`, gives it a `String`.',
          'From then on, `x` is a `String` and the result is a `String`. The compiler does not change its mind.',
          'So one closure takes one set of types. A second call with a number would be an error.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: 'E0308',
        code: r`fn main() {
    let double = |x| x * 2;

    println!("{}", double(3));
    println!("{}", double(2.5));
}
`,
        ask: 'What happens when this program is built?',
        options: ['It prints 6 and then 5', 'It prints 6 and then 5.0', 'It does not compile: the first call made x an integer', 'It does not compile: a closure may be called only once'], answer: 2,
        say: 'The first call, `double(3)`, makes `x` an integer. The second call passes a decimal number, which is a different type. The compiler reports a type mismatch.',
        twin: {
          id: 'q1t', expect: 'E0308',
          code: r`fn main() {
    let shout = |s| s;

    let a = shout("hi");
    let b = shout(String::from("hi"));

    println!("{} {}", a, b);
}
`,
          ask: 'What happens when this program is built?',
          options: ['It prints hi hi', 'It does not compile: the first call made s a &str, and the second passes a String', 'It does not compile: a closure cannot return its input', 'It prints hi and then a copy of hi'], answer: 1,
          say: 'The first call gives the closure a `&str`. The second call passes a `String`, which is another type. One closure keeps the types of its first call.' } },
      { id: 'q2', expect: { stdout: '30\n' },
        code: r`fn main() {
    let add = |a: i32, b: i32| -> i32 { a + b };
    let scale = |v: i32| v * 10;

    println!("{}", scale(add(1, 2)));
}
`,
        ask: 'What does this program print?',
        options: ['12', '3', '30', 'It does not compile: every closure needs a result type'], answer: 2,
        say: '`add(1, 2)` is 3. `scale(3)` is 30. A result type is optional: `scale` has none and works. The block `{ }` is only needed when you write `-> i32`.',
        twin: {
          id: 'q2t', expect: { stdout: '10\n' },
          code: r`fn main() {
    let sub = |a: i64, b: i64| -> i64 { a - b };
    let twice = |v| v * 2;

    println!("{}", twice(sub(9, 4)));
}
`,
          ask: 'What does this program print?',
          options: ['It does not compile: twice has no types', '5', '18', '10'], answer: 3,
          say: '`sub(9, 4)` is 5, and `twice(5)` is 10. `twice` has no annotations, so the call `twice(...)` gives it its type: an `i64`.' } },
      { id: 'q3', expect: { stdout: '2 3\n' },
        code: r`fn main() {
    let a = |x: u32| -> u32 { x + 1 };
    let b = |x| x + 1;

    println!("{} {}", a(1), b(2));
}
`,
        ask: 'The program compiles. Closure b has no annotations. What fixes the type of x in b?',
        options: ['The name b', 'The type that a uses', 'The println! line', 'The first call of b: b(2) passes an integer'], answer: 3,
        say: '`b` is checked from how it is called. `b(2)` hands it an integer, so `x` is an integer from then on. `a` has nothing to do with it, and the name never matters.',
        twin: {
          id: 'q3t', expect: { stdout: 'x\n' },
          code: r`fn main() {
    let pass_on = |s| s;
    let t = pass_on(String::from("x"));

    println!("{}", t);
}
`,
          ask: 'The program compiles. pass_on has no annotations. What fixes the type of s?',
          options: ['The call pass_on(String::from("x")): it passes a String', 'The let t line, because t has no type', 'The println! line', 'Nothing: s has any type'], answer: 0,
          say: 'The call is the only place that shows a type for `s`. It passes a `String`, so `s` is a `String` for good. `t` gets its type from the result, not the other way round.' } },
    ],
    rules: [
      'A closure may name its input types and its result type. Usually you leave them out.',
      'With the types left out, the first call fixes them for every later call.',
      'One closure takes one set of types. Two types need two closures.',
      'The long form `|x: u32| -> u32 { ... }` needs the block `{ }`.',
    ],
    codes: ['`E0308` = a value has the wrong type. Here a later call used a different type than the first call.'],
    bug: {
      id: 'b1', title: 'One closure, two types', expect: 'E0308',
      brief: 'example_closure is called with a String and then with a number. The compiler stops the build. Read the error first, then pick the fix.',
      code: r`fn main() {
    let example_closure = |x| x;

    let s = example_closure(String::from("hello"));
    let n = example_closure(5);

    println!("{} {}", s, n);
}
`,
      options: [
        { label: 'Write the closure as `|x: String| x`', patch: [['|x| x;', '|x: String| x;']], expect: 'E0308',
          why: 'Now the type is written down, and it is still `String`. The call `example_closure(5)` still passes a number.' },
        { label: 'Swap the two lines: call with 5 first, then with the String', patch: [['    let s = example_closure(String::from("hello"));\n    let n = example_closure(5);', '    let n = example_closure(5);\n    let s = example_closure(String::from("hello"));']], expect: 'E0308',
          why: 'Now the first call makes `x` a number and the String call fails. Whichever call comes first wins.' },
        { label: 'Make a second closure for the number and call that one for 5', patch: [['    let n = example_closure(5);', '    let for_numbers = |x| x;\n    let n = for_numbers(5);']], expect: { stdout: 'hello 5\n' }, correct: true,
          why: 'Each closure gets its own first call, so each has its own type: `example_closure` takes a `String` and `for_numbers` takes a number.' },
        { label: 'Write `let mut example_closure`', patch: [['let example_closure', 'let mut example_closure']], expect: 'E0308',
          why: '`mut` lets a variable change. It does not make a closure accept a second type.' },
      ],
    },
    sum: {
      ask: 'In your own words: do closure inputs need types? How does the compiler decide the types when you leave them out, and what goes wrong if you call the same closure with two different types?',
      ref: 'A closure may name its input and result types, but usually does not have to. When the types are left out, the compiler reads the first call and keeps those types. A later call with another type is a type mismatch (E0308). One closure takes one set of types, so two types need two closures.',
      points: ['types are optional on a closure', 'the first call fixes the types', 'a second call with another type is an error, so use another closure'],
    },
  },
  // ------------------------------------------------------------------ p3  how a closure holds a variable: borrow, mutable borrow, move
  {
    id: 'p3', brown: '13.1', title: 'How a closure holds a variable: borrow, change or move',
    focus: 'A closure holds each variable it uses in the lightest way that works: a shared borrow if it only reads, a mutable borrow if it changes, ownership if it must. The word move forces ownership.',
    hook: {
      id: 'h1', expect: { stdout: 'before: [1, 2, 3]\nafter: [1, 2, 3, 4]\n' },
      code: r`fn main() {
    let mut list = vec![1, 2, 3];
    println!("before: {:?}", list);

    list.push(4);

    println!("after: {:?}", list);
}
`,
      ask: 'Imagine the line list.push(4) were wrapped in a closure that is built now and called later. From the moment the closure exists until it is called, who may use list: only the closure, only main, or both? Make a guess and say why.',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'Before defining closure: [1, 2, 3]\nBefore calling closure: [1, 2, 3]\nFrom closure: [1, 2, 3]\nAfter calling closure: [1, 2, 3]\n' },
        code: r`fn main() {
    let list = vec![1, 2, 3];
    // main owns the vec
    println!("Before defining closure: {:?}", list);

    let only_borrows = || println!("From closure: {:?}", list);
    // the closure only reads list, so it holds a shared borrow; main still owns the vec

    println!("Before calling closure: {:?}", list);
    // main may read too: many readers are fine
    only_borrows();
    println!("After calling closure: {:?}", list);
}
`,
        read: [
          'The closure only prints `list`. Reading needs the least, so the closure holds a shared borrow of `list`.',
          'A shared borrow lets other code read at the same time. That is why `main` can print `list` while the closure exists.',
          'The vec still belongs to `main` the whole time. The closure just looks at it.',
        ],
        words: [['capture', 'How a closure holds a variable from around it. There are three ways: a shared borrow, a mutable borrow, or ownership.']] },
      { id: 'w2', expect: { stdout: 'After calling closure: [1, 2, 3, 7]\n' },
        code: r`fn main() {
    let mut list = vec![1, 2, 3];
    // main owns the vec

    let mut borrows_mutably = || list.push(7);
    // the closure changes list, so it holds a mutable borrow
    // until its last call, main must not touch list

    borrows_mutably();
    // last call: the mutable borrow ends here
    println!("After calling closure: {:?}", list);
}
`,
        read: [
          'The closure changes `list`, so it holds a mutable borrow. There can be only one mutable borrow, and nobody else may look while it lives.',
          'A closure that changes something must be stored with `let mut`, because calling it changes what it holds.',
          'The borrow lasts until the last call of the closure. After that, `main` may use `list` again.',
        ],
        words: [] },
      { id: 'w3', expect: { stdout: 'From closure: [1, 2, 3]\n' },
        code: r`fn main() {
    let list = vec![1, 2, 3];
    // main owns the vec

    let owns_it = move || println!("From closure: {:?}", list);
    // move: the closure now owns the vec; main's list is empty

    owns_it();
    // main cannot print list here any more
}
`,
        read: [
          '`move` in front of the bars forces the closure to take ownership of the variables it uses, even if reading would be enough.',
          '`move` moves the value in. For a `Vec` or a `String` that means `main` loses it, the same as passing it to a function.',
          'A number or a bool is copied, not moved, so `main` can still use it after `move`.',
        ],
        words: [['move', 'A word before the bars: `move || ...`. The closure takes ownership of what it uses.']] },
    ],
    predict: [
      { id: 'q1', expect: 'E0502',
        code: r`fn main() {
    let mut list = vec![1, 2, 3];
    let mut add_seven = || list.push(7);

    println!("{:?}", list);
    add_seven();
}
`,
        ask: 'What happens when this program is built?',
        options: ['It prints [1, 2, 3]', 'It prints [1, 2, 3, 7]', 'It does not compile: list is read while the closure holds a mutable borrow', 'It does not compile: add_seven must not be called'], answer: 2,
        say: '`add_seven` changes `list`, so it holds a mutable borrow from the line where it is built until its last call. The `println!` in between reads `list` and breaks that. Calling `add_seven()` before the `println!` would be fine.',
        twin: {
          id: 'q1t', expect: { stdout: '[1, 2, 3, 5]\n' },
          code: r`fn main() {
    let mut nums = vec![1, 2, 3];
    let mut add_five = || nums.push(5);

    add_five();
    println!("{:?}", nums);
}
`,
          ask: 'What happens when this program is built and run?',
          options: ['It does not compile: nums is read while the closure holds a mutable borrow', 'It prints [1, 2, 3]', 'It does not compile: a closure cannot push', 'It prints [1, 2, 3, 5]'], answer: 3,
          say: 'The `println!` comes after the last call of `add_five`, so the mutable borrow is over by then. The program prints the changed vec.' } },
      { id: 'q2', expect: { stdout: '6 5\n' },
        code: r`fn main() {
    let n = 5;
    let plus_one = move || n + 1;

    println!("{} {}", plus_one(), n);
}
`,
        ask: 'The closure is written with move. What happens when this program is built and run?',
        options: ['It prints 6 5', 'It does not compile: n was moved into the closure', 'It prints 6 6', 'It prints 6 0'], answer: 0,
        say: '`move` gives the closure its own value of `n`. A number is copied, not taken away, so `main` still has its `n`. A `Vec` or `String` would be gone.',
        twin: {
          id: 'q2t', expect: { stdout: 'false true\n' },
          code: r`fn main() {
    let flag = true;
    let negate = move || !flag;

    println!("{} {}", negate(), flag);
}
`,
          ask: 'The closure is written with move. What happens when this program is built and run?',
          options: ['It prints false false', 'It does not compile: flag was moved into the closure', 'It prints false true', 'It prints true true'], answer: 2,
          say: 'A `bool` is a copied value, so `move` copies it into the closure and `main` keeps its `flag`. The closure gives `false`, and `flag` is still `true`.' } },
      { id: 'q3', expect: { stdout: '2\n' },
        code: r`fn main() {
    let mut count = 0;
    let mut bump = || count += 1;

    bump();
    bump();
    println!("{}", count);
}
`,
        ask: 'It prints 2. How does the closure bump hold count?',
        options: ['It only reads count: a shared borrow', 'It changes count: a mutable borrow, so it needs let mut', 'It owns count: main cannot print it', 'It has its own copy: main would print 0'], answer: 1,
        say: '`count += 1` changes `count`, so the closure holds a mutable borrow. That is also why `bump` is written with `let mut`. `main` prints 2 because the closure changed the real `count`.',
        twin: {
          id: 'q3t', expect: { stdout: 'hi Ana\nAna\n' },
          code: r`fn main() {
    let name = String::from("Ana");
    let hello = || println!("hi {}", name);

    hello();
    println!("{}", name);
}
`,
          ask: 'It prints hi Ana and then Ana. How does the closure hello hold name?',
          options: ['It owns name: main cannot print it', 'It changes name: a mutable borrow', 'It has its own copy of name', 'It only reads name: a shared borrow'], answer: 3,
          say: 'The closure only reads `name` to print it, so it holds a shared borrow. `main` can read `name` again after the call.' } },
    ],
    rules: [
      'A closure holds each variable in the lightest way that works: reading = shared borrow, changing = mutable borrow, moving out = ownership.',
      'A closure that changes something is stored with `let mut`. While it lives, nobody else may use that variable.',
      '`move` before the bars forces ownership. A `Vec` or a `String` is gone from the outer code. A number is copied.',
    ],
    codes: [
      '`E0502` = a variable is borrowed as mutable and used at the same time. Use it before the closure, or after its last call.',
      '`E0382` = a value was used after it moved. Here `move` gave it to the closure.',
    ],
    bug: {
      id: 'b1', title: 'The list that moved into the closure', expect: 'E0382',
      brief: 'The closure is written with move and main prints list afterwards. The compiler stops the build. Read the error first, then pick the fix.',
      code: r`fn main() {
    let list = vec![1, 2, 3];
    let only_prints = move || println!("From closure: {:?}", list);

    only_prints();
    println!("After: {:?}", list);
}
`,
      options: [
        { label: 'Write `let mut list`', patch: [['let list =', 'let mut list =']], expect: 'E0382',
          why: '`mut` lets a variable change. It does not give the vec back after `move` took it.' },
        { label: 'Remove the word `move` in front of the bars', patch: [['= move ||', '= ||']], expect: { stdout: 'From closure: [1, 2, 3]\nAfter: [1, 2, 3]\n' }, correct: true,
          why: 'The closure only reads `list`, so without `move` it only holds a shared borrow. `main` keeps the vec and can print it afterwards.' },
        { label: 'Call `only_prints()` after the last println!', patch: [['    only_prints();\n    println!("After: {:?}", list);', '    println!("After: {:?}", list);\n    only_prints();']], expect: 'E0382',
          why: 'The vec moves into the closure on the line where the closure is built, not when it is called. Moving the call does not undo that.' },
        { label: 'Print `&list` in the last line', patch: [['println!("After: {:?}", list);', 'println!("After: {:?}", &list);']], expect: 'E0382',
          why: 'Borrowing a value that is already gone does not bring it back. The vec belongs to the closure.' },
      ],
    },
    sum: {
      ask: 'In your own words: in what three ways can a closure hold a variable it uses, what decides which way it is, and what does the word move change?',
      ref: 'A closure holds a variable in the lightest way that works. If it only reads, it holds a shared borrow. If it changes the variable, it holds a mutable borrow, so nobody else may use the variable until the closure is last called. If the closure must own the value, it takes ownership. `move` in front of the bars forces ownership: a Vec or String is moved out of the outer code, while a number is copied.',
      points: ['reading = shared borrow, changing = mutable borrow, owning = move', 'the closure body decides the way, move forces ownership', 'after move, a Vec or String is no longer usable outside; a number is copied'],
    },
  },
  // ------------------------------------------------------------------ p4  Fn, FnMut, FnOnce
  {
    id: 'p4', brown: '13.1', title: 'Fn, FnMut and FnOnce: what a closure does with what it holds',
    focus: 'Every closure gets one or more of three traits, named after what it does with the values it holds: FnOnce (called once, may move a value out), FnMut (may change a value), Fn (only reads). A function that takes a closure names the trait it needs.',
    hook: {
      id: 'h1', expect: { stdout: '["fig", "pear", "banana"]\n' },
      code: r`fn main() {
    let mut words = vec!["pear", "fig", "banana"];

    words.sort_by_key(|w| w.len());

    println!("{:?}", words);
}
`,
      ask: 'sort_by_key calls your closure many times, once for each item it looks at. Suppose the closure also added 1 to a counter variable on every call. Would sort_by_key accept that closure? Make a guess and say why.',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'name is Ana\nname is Ana\nAna 2\n' },
        code: r`fn main() {
    let name = String::from("Ana");
    let mut count = 0;

    let read_only = || println!("name is {}", name);
    // only reads name: can be called again and again -> Fn
    read_only();
    read_only();

    let mut changes = || count += 1;
    // changes count: can be called again and again, but needs let mut -> FnMut
    changes();
    changes();

    let gives_away = move || name;
    // returns name, so the String leaves the closure: only one call -> FnOnce
    let back = gives_away();

    println!("{} {}", back, count);
}
`,
        read: [
          'Rust gives each closure these traits on its own. It looks at what the body does with the values the closure holds.',
          '`read_only` only reads, so it is an `Fn`. `changes` changes `count`, so it is an `FnMut`. `gives_away` returns `name` and so moves it out: it is an `FnOnce`, which may be called only once.',
          'A closure that only reads can be used wherever a more demanding closure is not required. The reverse does not hold: an `FnOnce` closure cannot be used where `Fn` is asked.',
        ],
        words: [
          ['Fn', 'The closure only reads what it holds. It can be called any number of times.'],
          ['FnMut', 'The closure may change what it holds. It can be called any number of times. Store it with `let mut`.'],
          ['FnOnce', 'The closure may move a value out of itself. It can be called only once. Every closure can be called at least once.'],
        ] },
      { id: 'w2', expect: { stdout: '["fig", "pear", "banana"] true\n' },
        code: r`fn main() {
    let mut words = vec!["pear", "fig", "banana"];
    let mut calls = 0;

    words.sort_by_key(|w| {
        calls += 1;
        w.len()
    });

    println!("{:?} {}", words, calls > 0);
}
`,
        read: [
          '`sort_by_key` asks for an `FnMut` closure. It calls the closure many times, once per item it compares.',
          'This closure changes `calls`, so it is an `FnMut`. That is allowed here, so the program builds.',
          'A closure that moved a value out of itself would be an `FnOnce` and would not be accepted: it could not be called again.',
        ],
        words: [] },
      { id: 'w3', expect: { stdout: 'hi Ana\nhi Ana\n' },
        code: r`fn call_it<F: Fn()>(f: F) {
    f();
    f();
}

fn main() {
    let name = String::from("Ana");

    call_it(|| println!("hi {}", name));
}
`,
        read: [
          '`F: Fn()` is a bound, as in chapter 10: the function accepts any closure F that is an `Fn`. The `()` means it takes no inputs.',
          'The function calls `f` twice, so the closure must be callable twice without changing anything.',
          'Write the loosest trait the function needs. `FnOnce` accepts every closure, `FnMut` more than `Fn`, and `Fn` the fewest.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: 'E0382',
        code: r`fn main() {
    let s = String::from("hi");
    let eat = move || s;

    let first = eat();
    let second = eat();
}
`,
        ask: 'What happens when this program is built?',
        options: ['It builds: both calls return hi', 'It does not compile: the first call used eat up', 'It does not compile: a closure cannot return a variable', 'It builds: the second call returns an empty String'], answer: 1,
        say: 'The closure returns `s`, so `s` moves out of the closure and it is an `FnOnce`. Calling an `FnOnce` uses it up, so the second `eat()` has nothing left to call.',
        twin: {
          id: 'q1t', expect: { stdout: 'hi\nhi\n' },
          code: r`fn main() {
    let s = String::from("hi");
    let show = move || println!("{}", s);

    show();
    show();
}
`,
          ask: 'What happens when this program is built and run?',
          options: ['It does not compile: show was used up by the first call', 'It prints hi twice', 'It prints hi once', 'It does not compile: s was moved into the closure and then printed'], answer: 1,
          say: '`show` owns `s` because of `move`, but it only reads it. Reading does not use the closure up, so it is an `Fn` and may be called twice.' } },
      { id: 'q2', expect: { stdout: 'tree\ntree\n' },
        code: r`fn main() {
    let word = String::from("tree");
    let shows = || println!("{}", word);

    shows();
    shows();
}
`,
        ask: 'Which of the three traits does the closure shows implement?',
        options: ['Fn, FnMut and FnOnce', 'Only FnOnce', 'Only FnMut', 'Only Fn'], answer: 0,
        say: 'A closure that only reads is an `Fn`. Every `Fn` closure can also be used as an `FnMut` and as an `FnOnce`, because those ask for less.',
        twin: {
          id: 'q2t', expect: { stdout: '2\n' },
          code: r`fn main() {
    let mut n = 0;
    let mut bump = || n += 1;

    bump();
    bump();
    println!("{}", n);
}
`,
          ask: 'Which of the three traits does the closure bump implement?',
          options: ['Only Fn', 'Fn, FnMut and FnOnce', 'Only FnOnce', 'FnMut and FnOnce, but not Fn'], answer: 3,
          say: '`bump` changes `n`, so it is not an `Fn`. It can be called again and again, so it is an `FnMut`. Every closure is an `FnOnce`, so it is that too.' } },
      { id: 'q3', expect: 'E0594',
        code: r`fn call_twice<F: Fn()>(f: F) {
    f();
    f();
}

fn main() {
    let mut n = 0;
    call_twice(|| n += 1);
    println!("{}", n);
}
`,
        ask: 'What happens when this program is built?',
        options: ['It prints 2', 'It does not compile: the bound says Fn, and this closure changes n', 'It does not compile: a closure cannot change a variable', 'It prints 0'], answer: 1,
        say: 'The bound says `Fn`, so the function may rely on a closure that only reads. This closure changes `n`, so it is an `FnMut`, and an `FnMut` does not fit where `Fn` is asked. The bound would have to say `FnMut`.',
        twin: {
          id: 'q3t', expect: { stdout: '2\n' },
          code: r`fn run_twice<F: FnMut()>(mut f: F) {
    f();
    f();
}

fn main() {
    let mut n = 0;
    run_twice(|| n += 1);
    println!("{}", n);
}
`,
          ask: 'What happens when this program is built and run?',
          options: ['It does not compile: n changes inside a closure', 'It prints 0', 'It prints 2', 'It does not compile: FnMut may be called only once'], answer: 2,
          say: '`FnMut` may be called again and again. Each call adds 1 to `n`, so it prints 2. `mut f` is needed because calling an `FnMut` changes it.' } },
    ],
    rules: [
      'Rust gives a closure `Fn`, `FnMut` and `FnOnce` by what its body does with the values it holds.',
      '`FnOnce`: may move a value out, so it can be called once. Every closure is at least this.',
      '`FnMut`: may change a value, can be called many times. `Fn`: only reads, can be called many times.',
      'A function that takes a closure names the loosest trait it needs: `F: FnOnce()`, `F: FnMut()` or `F: Fn()`.',
    ],
    codes: [
      '`E0525` = the closure does less than the function asks for. It moves a value out, but the bound says `Fn` or `FnMut`.',
      '`E0382` = a value was used after it was used up. Here the first call of an `FnOnce` closure used it up.',
      '`E0594` = the bound says `Fn`, but the closure changes a variable. Write `FnMut` in the bound.',
    ],
    bug: {
      id: 'b1', title: 'A closure that gives a value away, passed as Fn', expect: 'E0525',
      brief: 'call_it asks for an Fn closure but eat gives s away. The compiler stops the build. Read the error first, then pick the fix.',
      code: r`fn call_it<F: Fn() -> String>(f: F) -> String {
    f()
}

fn main() {
    let s = String::from("hi");
    let eat = move || s;

    println!("{}", call_it(eat));
}
`,
      options: [
        { label: 'Write `F: FnMut() -> String` in the bound', patch: [['F: Fn() -> String', 'F: FnMut() -> String']], expect: 'E0525',
          why: '`FnMut` is closer, but a closure that moves a value out is still not an `FnMut`: it cannot be called again and again.' },
        { label: 'Write `let mut eat`', patch: [['let eat', 'let mut eat']], expect: 'E0525',
          why: '`mut` on the variable does not change what the closure body does. It still gives `s` away.' },
        { label: 'Write `F: FnOnce() -> String` in the bound', patch: [['F: Fn() -> String', 'F: FnOnce() -> String']], expect: { stdout: 'hi\n' }, correct: true,
          why: '`call_it` calls `f` once, so `FnOnce` is all it needs. An `FnOnce` bound accepts every closure, including one that moves a value out.' },
        { label: 'Pass `&eat` instead of `eat`', patch: [['call_it(eat)', 'call_it(&eat)']], expect: 'E0525',
          why: 'A borrow of the closure is only as good as the closure. `eat` is still not an `Fn`.' },
      ],
    },
    sum: {
      ask: 'In your own words: what do Fn, FnMut and FnOnce say about a closure, what decides which ones a closure gets, and which trait should a function ask for?',
      ref: 'The three traits say what a closure does with the values it holds. `FnOnce` closures may move a value out, so they can be called only once, and every closure is at least this. `FnMut` closures may change a value and can be called many times. `Fn` closures only read and can be called many times. Rust picks them from the closure body. A function should ask for the loosest trait it needs, for example `FnOnce` when it calls the closure once.',
      points: ['Fn = only reads, FnMut = may change, FnOnce = may move out', 'the body of the closure decides, every closure is at least FnOnce', 'a function asks for the loosest trait it needs'],
    },
  },
  // ------------------------------------------------------------------ p5  the Iterator trait and next
  {
    id: 'p5', brown: '13.2', title: 'An iterator is something with next',
    focus: 'An iterator hands out items one at a time through next. next returns Some(item) while items remain and None at the end. It changes the iterator, so the variable is mut. To make your own, write type Item and fn next.',
    hook: {
      id: 'h1', expect: { stdout: '10\n20\n30\n' },
      code: r`fn main() {
    let v = vec![10, 20, 30];

    for x in v.iter() {
        println!("{}", x);
    }
}
`,
      ask: 'A for loop gets one item per turn, and stops by itself when the items run out. What do you think the loop asks v.iter() for on every turn, and what does it get back when there are no more items?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'Some(1)\nSome(2)\nSome(3)\nNone\n' },
        code: r`fn main() {
    let v = vec![1, 2, 3];

    let mut it = v.iter();
    // it points before the first item

    println!("{:?}", it.next()); // hands out 1, moves on
    println!("{:?}", it.next()); // hands out 2, moves on
    println!("{:?}", it.next()); // hands out 3, moves on
    println!("{:?}", it.next()); // nothing is left
}
`,
        read: [
          '`v.iter()` builds an iterator: something that hands out the items one at a time. Its one important method is `next`.',
          '`next` returns an `Option`: `Some(item)` while there is an item, and `None` after the last one. That `None` is how a `for` loop knows to stop.',
          'Each call to `next` moves the iterator along, so it changes the iterator itself. That is why `it` is written `let mut`.',
        ],
        words: [
          ['iterator', 'Something that hands out items one at a time. Its method `next` gives the next item as `Some(item)`, or `None` when there are none left.'],
          ['next', 'The method of an iterator. Each call hands out one item and moves the iterator along.'],
        ] },
      { id: 'w2', expect: { stdout: 'Some(1) Some(2)\n1\n2\n3\n' },
        code: r`struct Counter {
    count: u32,
}

impl Counter {
    fn new() -> Counter {
        Counter { count: 0 }
    }
}

impl Iterator for Counter {
    type Item = u32;

    fn next(&mut self) -> Option<Self::Item> {
        if self.count < 3 {
            self.count += 1;
            Some(self.count)
        } else {
            None
        }
    }
}

fn main() {
    let mut c = Counter::new();
    println!("{:?} {:?}", c.next(), c.next());

    for n in Counter::new() {
        println!("{}", n);
    }
}
`,
        read: [
          '`impl Iterator for Counter` makes `Counter` an iterator. You write two things: `type Item`, and `fn next`.',
          '`type Item = u32;` says what `next` hands out. `next` returns `Option<Self::Item>`, which here is `Option<u32>`.',
          'Once `next` exists, a `for` loop works on `Counter` for free: it calls `next` until it gets `None`.',
        ],
        words: [['type Item', 'An associated type: a type name that belongs to the trait. It tells what the iterator hands out. You fill it in once in the `impl`.']] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: 'Some("a")\nSome("b")\nNone\n' },
        code: r`fn main() {
    let v = vec!["a", "b"];
    let mut it = v.iter();

    println!("{:?}", it.next());
    println!("{:?}", it.next());
    println!("{:?}", it.next());
}
`,
        ask: 'What does this program print?',
        options: ['Some("a"), Some("b"), and then None', 'Some("a"), Some("b"), and then a panic', '"a" and "b", and nothing for the third call', 'Some("b"), Some("a"), and then None'], answer: 0,
        say: '`next` hands out the items in order. After "b" there is nothing left, so the third call returns `None`. It does not panic: `None` is the normal end signal.',
        twin: {
          id: 'q1t', expect: { stdout: 'Some(5) None\n' },
          code: r`fn main() {
    let v = vec![5];
    let mut it = v.iter();

    let first = it.next();
    let second = it.next();

    println!("{:?} {:?}", first, second);
}
`,
          ask: 'What does this program print?',
          options: ['Some(5) Some(5)', 'It does not compile: v has only one item', 'Some(5) and then a panic', 'Some(5) None'], answer: 3,
          say: 'The first call hands out 5. The second call finds nothing left and returns `None`.' } },
      { id: 'q2', expect: 'E0596',
        code: r`fn main() {
    let v = vec![1, 2, 3];
    let it = v.iter();

    println!("{:?}", it.next());
}
`,
        ask: 'What happens when this program is built?',
        options: ['It prints Some(1)', 'It prints None', 'It does not compile: next changes the iterator, so it must be let mut', 'It does not compile: v must be let mut'], answer: 2,
        say: '`next` moves the iterator along, so it needs a mutable borrow of `it`. `it` is not `let mut`, so the compiler stops. `v` is not changed, so it stays as it is.',
        twin: {
          id: 'q2t', expect: { stdout: 'None\n' },
          code: r`fn main() {
    let names = vec![String::from("a")];
    let mut it = names.iter();

    it.next();
    println!("{:?}", it.next());
}
`,
          ask: 'What happens when this program is built and run?',
          options: ['It prints Some("a")', 'It does not compile: names must be let mut', 'It does not compile: the result of the first next is not used', 'It prints None'], answer: 3,
          say: 'The first `next` hands out "a" and the result is simply not kept. The second `next` finds nothing left. `it` is `let mut`, so it builds.' } },
      { id: 'q3', expect: { stdout: 'None\n' },
        code: r`struct Counter {
    count: u32,
}

impl Iterator for Counter {
    type Item = u32;

    fn next(&mut self) -> Option<Self::Item> {
        if self.count < 5 {
            self.count += 1;
            Some(self.count)
        } else {
            None
        }
    }
}

fn main() {
    let mut c = Counter { count: 0 };
    let mut last = None;

    for _ in 0..6 {
        last = c.next();
    }

    println!("{:?}", last);
}
`,
        ask: 'What does the last call of next return, and what does this program print?',
        options: ['Some(6)', 'None', 'It panics: there are no more items', 'Some(5)'], answer: 1,
        say: 'The first five calls hand out 1 to 5. The sixth call has `count` at 5, so the `else` branch returns `None`, and `last` ends as `None`.',
        twin: {
          id: 'q3t', expect: { stdout: 'Some(20)\n' },
          code: r`struct Evens {
    now: u32,
}

impl Iterator for Evens {
    type Item = u32;

    fn next(&mut self) -> Option<Self::Item> {
        if self.now < 20 {
            self.now += 2;
            Some(self.now)
        } else {
            None
        }
    }
}

fn main() {
    let mut e = Evens { now: 0 };
    let mut last = None;

    for _ in 0..10 {
        last = e.next();
    }

    println!("{:?}", last);
}
`,
          ask: 'What does the last call of next return, and what does this program print?',
          options: ['None', 'Some(22)', 'Some(20)', 'Some(18)'], answer: 2,
          say: 'The tenth call starts with `now` at 18, which is below 20. It adds 2 and returns `Some(20)`. An eleventh call would be the first to return `None`.' } },
    ],
    rules: [
      'An iterator has `next`. It returns `Some(item)` while items remain, then `None`.',
      '`next` changes the iterator, so a variable that you call `next` on is `let mut`.',
      'A `for` loop calls `next` on every turn and stops at `None`.',
      '`impl Iterator for X` needs `type Item = ...;` and `fn next(&mut self) -> Option<Self::Item>`.',
    ],
    codes: [
      '`E0596` = something that must change was not declared `mut`. Here the iterator, because `next` changes it.',
      '`E0046` = the `impl` leaves out a required item. Here `type Item`.',
      '`E0053` = a method in the `impl` has a different signature than the trait asks for. Here `next` gives `Option<u32>` but `Item` says `String`.',
    ],
    bug: {
      id: 'b1', title: 'The iterator without an Item', expect: 'E0046',
      brief: 'Counter should be an iterator of numbers, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`struct Counter {
    count: u32,
}

impl Iterator for Counter {
    fn next(&mut self) -> Option<u32> {
        if self.count < 3 {
            self.count += 1;
            Some(self.count)
        } else {
            None
        }
    }
}

fn main() {
    let mut c = Counter { count: 0 };
    println!("{:?} {:?}", c.next(), c.next());
}
`,
      options: [
        { label: 'Write `Option<Self::Item>` as the result of next', patch: [['-> Option<u32>', '-> Option<Self::Item>']], expect: 'E0046',
          why: '`Self::Item` points at the missing type, but it is never defined. The `impl` still has no `type Item`.' },
        { label: 'Write `type Item = String;` at the top of the impl', patch: [['impl Iterator for Counter {\n', 'impl Iterator for Counter {\n    type Item = String;\n\n']], expect: 'E0053',
          why: 'Now `Item` exists, but `next` returns `Option<u32>`, not `Option<String>`. The two must agree.' },
        { label: 'Write `type Item = u32;` at the top of the impl', patch: [['impl Iterator for Counter {\n', 'impl Iterator for Counter {\n    type Item = u32;\n\n']], expect: { stdout: 'Some(1) Some(2)\n' }, correct: true,
          why: '`type Item` says what the iterator hands out, and it matches the `u32` inside the `Option` that `next` returns.' },
        { label: 'Write `impl Iterator<Item = u32> for Counter`', patch: [['impl Iterator for Counter', 'impl Iterator<Item = u32> for Counter']], expect: 'E0046',
          why: 'That form is for a function argument or result. In an `impl` you write the line `type Item = u32;` inside the braces.' },
      ],
    },
    sum: {
      ask: 'In your own words: what is an iterator, what does next return and when does it stop, and what do you have to write to make your own struct an iterator?',
      ref: 'An iterator hands out items one at a time. Its method `next` returns `Some(item)` while there are items and `None` after the last one. `next` changes the iterator, so the variable is `let mut`. A `for` loop calls `next` until `None`. To make your own struct an iterator you write `impl Iterator for X` with `type Item = ...;` and `fn next(&mut self) -> Option<Self::Item>`.',
      points: ['next gives Some(item), then None at the end', 'next changes the iterator, so it needs mut; a for loop calls it for you', 'own iterator = type Item plus fn next in impl Iterator for'],
    },
  },
  // ------------------------------------------------------------------ p6  methods that use up the iterator: sum, count, max, min
  {
    id: 'p6', brown: '13.2', title: 'sum, count, max and min: methods that use up the iterator',
    focus: 'Some iterator methods keep calling next until the end and give back one answer: sum, count, max, min. They take the iterator itself, so it is gone afterwards. max and min give an Option, because an empty iterator has no biggest item.',
    hook: {
      id: 'h1', expect: { stdout: '16\n' },
      code: r`fn main() {
    let v = vec![3, 9, 4];

    let mut total = 0;
    for x in v.iter() {
        total += x;
    }

    println!("{}", total);
}
`,
      ask: 'Every "add all the numbers" loop looks like this one. Which parts would be the same in any such loop, and which part is the only one that changes? Could the iterator do the whole loop for you if you just ask?',
    },
    worked: [
      { id: 'w1', expect: { stdout: '16 3 Some(9) Some(3)\n' },
        code: r`fn main() {
    let v = vec![3, 9, 4];

    let total: i32 = v.iter().sum();
    let how_many = v.iter().count();
    let biggest = v.iter().max();
    let smallest = v.iter().min();

    println!("{} {} {:?} {:?}", total, how_many, biggest, smallest);
}
`,
        read: [
          'Each of these four methods calls `next` again and again until it gets `None`, and then gives back one answer: the total, the number of items, the biggest, the smallest.',
          '`sum` needs to know what kind of number to make, so the variable has a type: `let total: i32`. `count` always gives a `usize`.',
          '`max` and `min` give an `Option`. An iterator with no items has no biggest one, so the answer can be `None`.',
        ],
        words: [
          ['sum', 'Adds up all the items the iterator hands out. You say the result type with `let total: i32`.'],
          ['count', 'Counts the items. The answer is a `usize`.'],
          ['max / min', 'Give the biggest or the smallest item inside a `Some`, or `None` when there are no items.'],
        ] },
      { id: 'w2', expect: { stdout: '12\n12\n' },
        code: r`fn main() {
    let v = vec![2, 4, 6];

    let it = v.iter();
    let total: i32 = it.sum();
    println!("{}", total);
    // it is gone here: sum took it away

    let again: i32 = v.iter().sum();
    println!("{}", again);
}
`,
        read: [
          '`sum` takes the iterator itself, not a borrow of it. After the call `it` is used up, like a `String` that was moved into a function.',
          '`v` is not used up. Only the iterator was. So `v.iter()` builds a fresh iterator, and you can sum again.',
          'The same is true for `count`, `max` and `min`: one iterator, one use.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '35 3\n' },
        code: r`fn main() {
    let scores = vec![5, 10, 20];

    let total: i32 = scores.iter().sum();
    let n = scores.iter().count();

    println!("{} {}", total, n);
}
`,
        ask: 'What does this program print?',
        options: ['35 3', '35 35', '3 35', 'It does not compile'], answer: 0,
        say: '`sum` adds the items: 5 + 10 + 20 is 35. `count` says how many items there are: 3. Each line builds its own iterator from `scores`, so both calls are fine.',
        twin: {
          id: 'q1t', expect: { stdout: '20 4\n' },
          code: r`fn main() {
    let prices = vec![4, 6, 10, 0];

    let n = prices.iter().count();
    let total: i32 = prices.iter().sum();

    println!("{} {}", total, n);
}
`,
          ask: 'What does this program print?',
          options: ['4 20', '20 3', '20 4', '24 4'], answer: 2,
          say: 'The total is 4 + 6 + 10 + 0 = 20. `count` counts every item, also the 0, so it is 4. The print shows the total first, then the count.' } },
      { id: 'q2', expect: 'E0308',
        code: r`fn main() {
    let v = vec![3, 9, 4];

    let biggest: i32 = v.iter().max();

    println!("{}", biggest);
}
`,
        ask: 'What happens when this program is built and run?',
        options: ['It prints 9', 'It does not compile: max gives an Option, not a number', 'It does not compile: max needs the type like sum does', 'It prints Some(9)'], answer: 1,
        say: '`max` gives `Option<&i32>`: a `Some` with the biggest item, or `None`. A variable typed `i32` cannot hold that, so the compiler says mismatched types. The fix is to keep the `Option`, or to open it with `unwrap`.',
        twin: {
          id: 'q2t', expect: 'E0308',
          code: r`fn main() {
    let temps = vec![21, 17, 25];

    let coldest: i32 = temps.iter().min();

    println!("The coldest is {}", coldest);
}
`,
          ask: 'What happens when this program is built and run?',
          options: ['It prints: The coldest is 17', 'It prints: The coldest is Some(17)', 'It does not compile: min needs the type like sum does', 'It does not compile: min gives an Option, not a number'], answer: 3,
          say: '`min` gives a `Some` with the smallest item, or `None`. It is an `Option`, and `let coldest: i32` expects a plain number, so the types do not match.' } },
      { id: 'q3', expect: { stdout: '0 0 None\n' },
        code: r`fn main() {
    let v: Vec<i32> = Vec::new();

    let total: i32 = v.iter().sum();
    let how_many = v.iter().count();
    let biggest = v.iter().max();

    println!("{} {} {:?}", total, how_many, biggest);
}
`,
        ask: 'The vec has no items. What does this program print?',
        options: ['0 0 None', 'It stops with a panic', '0 0 Some(0)', 'It does not compile: the vec is empty'], answer: 0,
        say: 'With no items, `next` gives `None` at once. The sum of nothing is 0, the count is 0, and there is no biggest item, so `max` gives `None`. No panic: an empty iterator is fine.',
        twin: {
          id: 'q3t', expect: { stdout: 'None None 0\n' },
          code: r`fn main() {
    let empty: Vec<u32> = Vec::new();

    let low = empty.iter().min();
    let high = empty.iter().max();
    let n = empty.iter().count();

    println!("{:?} {:?} {}", low, high, n);
}
`,
          ask: 'The vec has no items. What does this program print?',
          options: ['0 0 0', 'None None 0', 'Some(0) Some(0) 0', 'It stops with a panic'], answer: 1,
          say: 'An empty iterator has no smallest and no biggest item, so `min` and `max` both give `None`. `count` is 0. Nothing panics.' } },
    ],
    rules: [
      '`sum`, `count`, `max` and `min` call `next` until `None` and give back one answer.',
      '`sum` needs a result type: `let total: i32 = v.iter().sum();`. `count` gives a `usize`.',
      '`max` and `min` give an `Option`: `None` when there are no items.',
      'These methods take the iterator itself. It cannot be used again. Build a new one from the vec.',
    ],
    codes: [
      '`E0382` = a value that was moved was used again. Here the iterator, which `sum` took away.',
      '`E0308` = the types do not match. Here `max` gives an `Option` but the variable is a plain number.',
    ],
    bug: {
      id: 'b1', title: 'The iterator that was used up', expect: 'E0382',
      brief: 'The program should print the total and the count, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`fn main() {
    let v = vec![4, 8, 15];
    let it = v.iter();

    let total: i32 = it.sum();
    let how_many = it.count();

    println!("{} {}", total, how_many);
}
`,
      options: [
        { label: 'Write `let mut it = v.iter();`', patch: [['let it = v.iter();', 'let mut it = v.iter();']], expect: 'E0382',
          why: '`mut` lets a variable change. It does not give the iterator back after `sum` took it. The second call still finds `it` moved.' },
        { label: 'Leave out `it` and write `v.iter()` in each line', patch: [['    let it = v.iter();\n', ''], ['it.sum()', 'v.iter().sum()'], ['it.count()', 'v.iter().count()']], expect: { stdout: '27 3\n' }, correct: true,
          why: 'Each call gets its own fresh iterator from `v`. `v` itself was never used up, only the iterators were.' },
        { label: 'Swap the two lines: call `count` first', patch: [['    let total: i32 = it.sum();\n    let how_many = it.count();\n', '    let how_many = it.count();\n    let total: i32 = it.sum();\n']], expect: 'E0382',
          why: 'The order does not matter. Whichever method runs first takes `it` away, and the second one finds it gone.' },
        { label: 'Write `let mut v = vec![4, 8, 15];`', patch: [['let v = vec![4, 8, 15];', 'let mut v = vec![4, 8, 15];']], expect: 'E0382',
          why: 'The vec is not the problem. The iterator `it` is the value that was moved, and `mut` on `v` does not change that.' },
      ],
    },
    sum: {
      ask: 'In your own words: what do sum, count, max and min have in common, why does max give an Option, and why can you not use the same iterator again after sum?',
      ref: '`sum`, `count`, `max` and `min` call `next` until the end and give back one answer. `max` and `min` give an `Option` because an empty iterator has no biggest or smallest item: they give `None`. These methods take the iterator itself, so it is used up, like a moved value. To go over the items again you build a new iterator from the vec.',
      points: ['they run next until None and give one answer', 'max and min give an Option because there may be no items', 'they take the iterator itself, so it is used up; build a new one'],
    },
  },
  // ------------------------------------------------------------------ p7  map, collect, lazy, turbofish
  {
    id: 'p7', brown: '13.2', title: 'map and collect: build a new collection from an iterator',
    focus: 'map gives an iterator that changes every item with a closure. It is lazy: nothing runs until something asks for the items. collect asks for them and gathers them into a collection, and it needs to be told which one: a type on the variable, or ::<Type> after the name.',
    hook: {
      id: 'h1', expect: { stdout: '[2, 4, 6]\n' },
      code: r`fn main() {
    let v = vec![1, 2, 3];

    let mut doubled = Vec::new();
    for x in v.iter() {
        doubled.push(x * 2);
    }

    println!("{:?}", doubled);
}
`,
      ask: 'This loop makes a new vec from an old one: it takes every item, does one thing to it, and puts the result in a new vec. Which part is "do one thing to every item", and which part is "put it in a new vec"? What would you write if you only wanted to name the first part?',
    },
    worked: [
      { id: 'w1', expect: { stdout: '[2, 4, 6]\n' },
        code: r`fn main() {
    let v = vec![1, 2, 3];

    let doubled: Vec<i32> = v.iter().map(|x| x * 2).collect();

    println!("{:?}", doubled);
}
`,
        read: [
          '`map` takes a closure. It gives back a new iterator whose items are the old items changed by the closure: `|x| x * 2` doubles each one. A method like this, which gives back another iterator, is called an adapter.',
          '`collect` asks the iterator for all its items and gathers them into a collection, here a `Vec`.',
          '`collect` can build many kinds of collection, so it must be told which one. Here the type of the variable does it: `Vec<i32>`.',
        ],
        words: [
          ['map', 'An iterator method that takes a closure and gives a new iterator with every item changed by the closure.'],
          ['adapter', 'An iterator method that gives back another iterator, like `map`. It changes how the items come out.'],
          ['collect', 'Asks the iterator for all its items and gathers them into a collection. You say which one with a type.'],
        ] },
      { id: 'w2', expect: { stdout: 'before collect\ndoubling 1\ndoubling 2\ndoubling 3\n[2, 4, 6]\n' },
        code: r`fn main() {
    let v = vec![1, 2, 3];

    let doubled = v.iter().map(|x| {
        println!("doubling {}", x);
        x * 2
    });
    // nothing has printed yet: map did not run the closure

    println!("before collect");
    let out: Vec<i32> = doubled.collect();
    // collect calls next, and every next runs the closure once

    println!("{:?}", out);
}
`,
        read: [
          'An adapter is lazy: calling `map` only sets things up. The closure does not run, so "doubling" has not printed when "before collect" prints.',
          'The closure runs when something asks for the items. `collect` calls `next` until `None`, and each `next` runs the closure once.',
          'A method that asks for the items, like `collect`, `sum` or `count`, is what makes the work happen. An adapter alone does nothing.',
        ],
        words: [['lazy', 'Does nothing until something asks for the result. `map` alone runs no closure; `collect` makes it run.']] },
      { id: 'w3', expect: { stdout: '[2, 3, 4]\n' },
        code: r`fn main() {
    let v = vec![1, 2, 3];

    let plus_one = v.iter().map(|x| x + 1).collect::<Vec<_>>();

    println!("{:?}", plus_one);
}
`,
        read: [
          'There is no type on the variable here. The type is written after the method name instead: `collect::<Vec<_>>()`. That is the same information in another place.',
          'The `::<` form after a method name is nicknamed the turbofish. It fills in a type for the method.',
          'The `_` inside `Vec<_>` means "you work that one out". The compiler sees that the items are numbers, so only the kind of collection had to be said.',
        ],
        words: [['turbofish', 'The `::<Type>` written after a method name, as in `collect::<Vec<_>>()`. It tells the method which type to use.']] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: 'done\n' },
        code: r`fn main() {
    let v = vec![1, 2, 3];

    let _later = v.iter().map(|x| {
        println!("saw {}", x);
        x + 1
    });

    println!("done");
}
`,
        ask: 'What does this program print?',
        options: ['done', 'saw 1, saw 2, saw 3, and then done', 'done, and then saw 1, saw 2, saw 3', 'It does not compile'], answer: 0,
        say: '`map` is lazy and nothing asks for the items: there is no `collect`, `sum` or loop. The closure never runs, so only "done" prints.',
        twin: {
          id: 'q1t', expect: { stdout: 'ready\n' },
          code: r`fn main() {
    let names = vec![String::from("Ana"), String::from("Bo")];

    let _lens = names.iter().map(|n| {
        println!("looking at {}", n);
        n.len()
    });

    println!("ready");
}
`,
          ask: 'What does this program print?',
          options: ['looking at Ana, looking at Bo, and then ready', 'ready, and then looking at Ana, looking at Bo', 'It does not compile', 'ready'], answer: 3,
          say: 'The `map` is never asked for its items, so the closure never runs and nothing is looked at. Only "ready" prints.' } },
      { id: 'q2', expect: { stdout: '[1, 4, 9] 14\n' },
        code: r`fn main() {
    let v = vec![1, 2, 3];

    let squares: Vec<i32> = v.iter().map(|x| x * x).collect();
    let total: i32 = squares.iter().sum();

    println!("{:?} {}", squares, total);
}
`,
        ask: 'What does this program print?',
        options: ['[1, 4, 9] 14', '[1, 4, 9] 9', '[1, 2, 3] 14', '[1, 4, 9] 6'], answer: 0,
        say: '`map` squares each item: 1, 4, 9. `collect` gathers them into `squares`. The `sum` is over the new vec: 1 + 4 + 9 is 14.',
        twin: {
          id: 'q2t', expect: { stdout: '[11, 12, 13] 3\n' },
          code: r`fn main() {
    let v = vec![1, 2, 3];

    let plus: Vec<i32> = v.iter().map(|x| x + 10).collect();
    let n = plus.iter().count();

    println!("{:?} {}", plus, n);
}
`,
          ask: 'What does this program print?',
          options: ['[11, 12, 13] 36', '[1, 2, 3] 3', '[11, 12, 13] 3', '[10, 10, 10] 3'], answer: 2,
          say: 'Each item gets 10 added: 11, 12, 13. `map` does not change the number of items, so `count` over the new vec is 3.' } },
      { id: 'q3', expect: { stdout: '[2, 4, 6]\n' },
        code: r`fn main() {
    let v = vec![1, 2, 3];

    let a: Vec<i32> = v.iter().map(|x| x * 2).collect();

    println!("{:?}", a);
}
`,
        ask: 'In this program, what does the type `Vec<i32>` on the variable `a` tell `collect`?',
        options: ['Which kind of collection to build', 'How many items to keep', 'Which closure to run first', 'Whether the iterator is lazy'], answer: 0,
        say: '`collect` can gather items into a `Vec` or into other collections. The type on `a` says which one it must build. Without it the compiler has to guess, and it refuses to.',
        twin: {
          id: 'q3t', expect: { stdout: '[3, 6, 9]\n' },
          code: r`fn main() {
    let v = vec![1, 2, 3];

    let a = v.iter().map(|x| x * 3).collect::<Vec<i32>>();

    println!("{:?}", a);
}
`,
          ask: 'The variable `a` has no type here. Where does `collect` learn which collection to build?',
          options: ['From the closure `|x| x * 3`', 'From the name `a`', 'From `::<Vec<i32>>` written after `collect`', 'It does not learn it: the program does not compile'], answer: 2,
          say: 'The turbofish `::<Vec<i32>>` is the type, written after the method name instead of on the variable. It says to build a `Vec` of `i32`.' } },
    ],
    rules: [
      '`map(|x| ...)` gives a new iterator with every item changed. It is lazy: alone it runs nothing.',
      'The work happens when something asks for the items: `collect`, `sum`, `count` or a `for` loop.',
      '`collect` must be told what to build: `let a: Vec<i32> = ...collect();` or `collect::<Vec<_>>()`.',
      '`::<Type>` after a method name is called the turbofish. `_` inside it means "work this one out".',
    ],
    codes: [
      '`E0283` = the compiler cannot work out a type. Here: what `collect` should build.',
      '`E0277` = a type does not have what the code asks of it. Here `collect` asked to build an `i32`, which a row of items cannot make.',
    ],
    bug: {
      id: 'b1', title: 'collect without a type', expect: 'E0283',
      brief: 'doubled should hold the doubled numbers, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`fn main() {
    let v = vec![1, 2, 3];

    let doubled = v.iter().map(|x| x * 2).collect();

    println!("{:?}", doubled);
}
`,
      options: [
        { label: 'Write `let mut doubled = ...`', patch: [['let doubled =', 'let mut doubled =']], expect: 'E0283',
          why: '`mut` lets a variable change. It does not say what `collect` must build. The compiler still cannot tell.' },
        { label: 'Write `let doubled: Vec<i32> = ...`', patch: [['let doubled =', 'let doubled: Vec<i32> =']], expect: { stdout: '[2, 4, 6]\n' }, correct: true,
          why: 'The type on the variable says what `collect` builds: a `Vec` of `i32`. Now the compiler knows.' },
        { label: 'Write `collect::<i32>()`', patch: [['.collect();', '.collect::<i32>();']], expect: 'E0277',
          why: 'Now `collect` has a type, but an `i32` cannot be built from a row of items. It must be a collection such as a `Vec`.' },
        { label: 'Write the closure with a type: `|x: &i32| x * 2`', patch: [['|x| x * 2', '|x: &i32| x * 2']], expect: 'E0283',
          why: 'The closure was never the problem. Its input and result are clear. What `collect` should build is still missing.' },
      ],
    },
    sum: {
      ask: 'In your own words: what does map do, why does a map with nothing after it run nothing, and why does collect need a type?',
      ref: '`map` gives a new iterator whose items are the old items changed by a closure. It is lazy: it only sets things up, and the closure runs when something asks for the items, such as `collect`, `sum` or a `for` loop. `collect` gathers the items into a collection, and many collections are possible, so it needs a type: on the variable, or written after `collect` with `::<Vec<_>>`.',
      points: ['map changes every item with a closure and gives a new iterator', 'it is lazy: nothing runs until collect, sum, count or a loop asks for items', 'collect can build many kinds of collection, so it needs a type on the variable or a turbofish'],
    },
  },
  // ------------------------------------------------------------------ p8  filter with a captured variable, fold, enumerate
  {
    id: 'p8', brown: '13.2', title: 'filter and fold: closures that use the variables around them',
    focus: 'filter keeps the items for which its closure says true. The closure may use a variable from the code around it, such as a limit. fold carries one running answer through all the items. enumerate hands out a counter with each item.',
    hook: {
      id: 'h1', expect: { stdout: '[8, 12]\n' },
      code: r`fn main() {
    let v = vec![3, 8, 5, 12];
    let limit = 5;

    let mut big = Vec::new();
    for x in v.iter() {
        if *x > limit {
            big.push(*x);
        }
    }

    println!("{:?}", big);
}
`,
      ask: 'This loop keeps only the items that pass a test. Which part is the test, and which variable does the test use that is not an item? If you passed the test to a method as a closure, what would the closure have to be able to see?',
    },
    worked: [
      { id: 'w1', expect: { stdout: '[8, 12]\n' },
        code: r`fn main() {
    let v = vec![3, 8, 5, 12];
    let limit = 5;

    let big: Vec<i32> = v.into_iter().filter(|x| *x > limit).collect();

    println!("{:?}", big);
}
`,
        read: [
          '`filter` takes a closure that answers `true` or `false` for each item. It keeps the items where the answer is `true` and drops the others. Like `map`, it is an adapter, so `collect` is what makes it run.',
          'The closure uses `limit`, a variable of `main`. It can see it, just as the closures in the first part could.',
          '`into_iter` hands out the items themselves and uses up the vec. `x` in the closure is a borrow of the current item, so `*x` is the number.',
        ],
        words: [
          ['filter', 'An iterator method that takes a closure returning `true` or `false` and keeps only the items for which it said `true`.'],
          ['into_iter', 'Like `iter`, but it hands out the items themselves and uses up the vec.'],
        ] },
      { id: 'w2', expect: { stdout: '16\n' },
        code: r`fn main() {
    let v = vec![3, 9, 4];

    let total = v.iter().fold(0, |acc, x| acc + x);
    // acc starts at 0, then 0 + 3, then 3 + 9, then 12 + 4

    println!("{}", total);
}
`,
        read: [
          '`fold` carries one running answer through all the items. You give it the starting value, here `0`, and a closure with two inputs.',
          'The first input of the closure, `acc`, is the answer so far. The second, `x`, is the next item. What the closure returns becomes the new `acc`.',
          'When the items run out, `fold` gives back the last `acc`. Here it adds the numbers, like `sum` does, but you decide what each step does.',
        ],
        words: [['fold', 'Carries a running answer through the items: a start value, and a closure that turns the answer so far plus the next item into the new answer.']] },
      { id: 'w3', expect: { stdout: '0: a\n1: b\n2: c\n' },
        code: r`fn main() {
    let letters = vec!["a", "b", "c"];

    for (i, l) in letters.iter().enumerate() {
        println!("{}: {}", i, l);
    }
}
`,
        read: [
          '`enumerate` is an adapter that hands out each item together with its position, counting from 0.',
          'Each item now comes as a pair, like `(0, "a")`. The `for` takes the pair apart into `i` and `l`.',
          'It saves you from keeping a counter variable by hand.',
        ],
        words: [['enumerate', 'An adapter that pairs every item with its position: `(0, first)`, `(1, second)`, and so on.']] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: '[25, 30]\n' },
        code: r`fn main() {
    let v = vec![10, 25, 30, 5];
    let min = 20;

    let big: Vec<i32> = v.into_iter().filter(|x| *x >= min).collect();

    println!("{:?}", big);
}
`,
        ask: 'What does this program print?',
        options: ['[25, 30]', '[10, 5]', '[20, 25, 30]', 'It does not compile'], answer: 0,
        say: 'The closure keeps an item when it is 20 or more: 25 and 30. The 10 and the 5 give `false` and are dropped. The closure reads `min` from `main`.',
        twin: {
          id: 'q1t', expect: { stdout: '[1, 4]\n' },
          code: r`fn main() {
    let v = vec![1, 7, 4, 9];
    let limit = 5;

    let small: Vec<i32> = v.into_iter().filter(|x| *x < limit).collect();

    println!("{:?}", small);
}
`,
          ask: 'What does this program print?',
          options: ['[7, 9]', '[1, 4, 5]', '[1, 4]', 'It does not compile'], answer: 2,
          say: 'The closure keeps an item when it is below 5: 1 and 4. The items stay in their old order.' } },
      { id: 'q2', expect: { stdout: 'ab ["abc", "abcd"]\n' },
        code: r`fn main() {
    let prefix = String::from("ab");
    let words = vec![String::from("abc"), String::from("x"), String::from("abcd")];

    let long: Vec<String> = words.into_iter().filter(|w| w.len() > prefix.len()).collect();

    println!("{} {:?}", prefix, long);
}
`,
        ask: 'What happens when this program is built and run?',
        options: ['It prints: ab ["abc", "abcd"]', 'It does not compile: prefix was moved into the closure', 'It prints: ab ["x"]', 'It does not compile: filter needs move'], answer: 0,
        say: 'The closure only reads `prefix`, so it borrows it and does not move it. When the closure is finished, `prefix` can be used again. Without the word `move`, a closure takes the least it needs.',
        twin: {
          id: 'q2t', expect: { stdout: 'no ["yes", "maybe"]\n' },
          code: r`fn main() {
    let banned = String::from("no");
    let answers = vec![String::from("yes"), String::from("no"), String::from("maybe")];

    let ok: Vec<String> = answers.into_iter().filter(|a| *a != banned).collect();

    println!("{} {:?}", banned, ok);
}
`,
          ask: 'What happens when this program is built and run?',
          options: ['It does not compile: banned was moved into the closure', 'It prints: no ["no"]', 'It does not compile: filter needs move', 'It prints: no ["yes", "maybe"]'], answer: 3,
          say: 'The closure only compares with `banned`, so it borrows it. After the filter is done, `banned` can still be printed. "no" is dropped from the answers.' } },
      { id: 'q3', expect: { stdout: '4 [3, 4]\n' },
        code: r`fn main() {
    let v = vec![1, 2, 3, 4];
    let mut calls = 0;

    let big: Vec<i32> = v.into_iter().filter(|x| {
        calls += 1;
        *x > 2
    }).collect();

    println!("{} {:?}", calls, big);
}
`,
        ask: 'What does this program print?',
        options: ['4 [3, 4]', '2 [3, 4]', '1 [3, 4]', 'It does not compile'], answer: 0,
        say: '`filter` runs the closure once for every item, also for the ones it drops. There are 4 items, so `calls` ends at 4, and 3 and 4 stay.',
        twin: {
          id: 'q3t', expect: { stdout: '5 [2, 4]\n' },
          code: r`fn main() {
    let v = vec![1, 2, 3, 4, 5];
    let mut seen = 0;

    let even: Vec<i32> = v.into_iter().filter(|x| {
        seen += 1;
        *x % 2 == 0
    }).collect();

    println!("{} {:?}", seen, even);
}
`,
          ask: 'What does this program print?',
          options: ['2 [2, 4]', '5 [2, 4]', '5 [1, 3, 5]', 'It does not compile'], answer: 1,
          say: 'The closure runs for all 5 items, so `seen` is 5. It keeps the items where the remainder after dividing by 2 is 0: 2 and 4.' } },
    ],
    rules: [
      '`filter(|x| ...)` keeps the items for which the closure gives `true`. The closure may use variables around it.',
      '`fold(start, |acc, x| ...)` carries a running answer: the closure gives the new `acc`.',
      '`enumerate()` hands out `(position, item)` pairs, counting from 0.',
      'Without `move`, a closure takes only what its body needs: a borrow, or the value itself if the body moves it out. With `move` it always takes the values, and the old variable is gone.',
    ],
    codes: ['`E0382` = a value that was moved was used again. Here a `String` that a `move` closure took.'],
    bug: {
      id: 'b1', title: 'The word that the closure took', expect: 'E0382',
      brief: 'The program should count the words equal to the given word and then print the word, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`fn main() {
    let word = String::from("hi");
    let all = vec!["hi", "yo", "hi"];

    let same: Vec<&str> = all.into_iter().filter(move |w| *w == word).collect();

    println!("{} of {}", same.len(), word);
}
`,
      options: [
        { label: 'Write `let mut word = ...`', patch: [['let word =', 'let mut word =']], expect: 'E0382',
          why: '`mut` lets a variable change. It does not undo the move: the closure still takes `word`, and `word` is gone when it is printed.' },
        { label: 'Leave out `move` in front of the closure', patch: [['filter(move |w|', 'filter(|w|']], expect: { stdout: '2 of hi\n' }, correct: true,
          why: 'The closure only compares with `word`, so it can just borrow it. `move` is what took the `String` away. Without it, `word` is still there to print.' },
        { label: 'Write `*w == word.clone()` in the closure', patch: [['*w == word', '*w == word.clone()']], expect: 'E0382',
          why: 'The clone is made inside the closure, so the closure still has to take `word` first, because of `move`. The original is gone after the filter.' },
        { label: 'Write `let all = vec!["hi", "yo", "hi"];` before `word`', patch: [['    let word = String::from("hi");\n    let all = vec!["hi", "yo", "hi"];\n', '    let all = vec!["hi", "yo", "hi"];\n    let word = String::from("hi");\n']], expect: 'E0382',
          why: 'The order of the two lines does not matter. The `move` closure takes `word` either way.' },
      ],
    },
    sum: {
      ask: 'In your own words: what does filter do with its closure, how can that closure use a variable like a limit from main, and what does fold do?',
      ref: '`filter` runs its closure on each item and keeps the items for which it gives `true`. The closure can use variables around it, like a limit, because it is a closure. Without `move` it only takes what it needs, here a borrow, so the variable is still usable afterwards. `fold` takes a start value and a closure with two inputs, the answer so far and the next item, and returns the final answer.',
      points: ['filter keeps the items for which the closure gives true', 'the closure can see and borrow variables around it; move would take them', 'fold carries a running answer: start value plus a closure of (answer so far, next item)'],
    },
  },
  // ------------------------------------------------------------------ p9  minigrep, iterator edition (the project part: build, search, search_case_insensitive)
  {
    id: 'p9', brown: '13.3', title: 'minigrep again: build and search with iterators',
    focus: 'The ch12 minigrep copies two words out of a Vec with clone. Taking the words from an iterator with next hands you the Strings themselves, so nothing is copied. search gets shorter too: lines, filter, collect.',
    hook: {
      id: 'h1', expect: { stdout: 'frog poem.txt\n' },
      code: r`fn main() {
    let args: Vec<String> = vec![
        String::from("minigrep"),
        String::from("frog"),
        String::from("poem.txt"),
    ];

    let query = args[1].clone();
    let file_path = args[2].clone();

    println!("{} {}", query, file_path);
}
`,
      ask: 'This is how the ch12 build took the words out of the list. Why was clone needed here, and what does it cost? If someone handed you the Strings one at a time with next, and you kept them, would you still have to copy?',
    },
    worked: [
      { id: 'w1', expect: { stdout: 'frog in poem.txt\n' },
        code: r`struct Config {
    query: String,
    file_path: String,
}

fn build(mut args: impl Iterator<Item = String>) -> Result<Config, &'static str> {
    args.next(); // the program name: skip it

    let query = match args.next() {
        Some(q) => q,
        None => return Err("no query"),
    };
    let file_path = match args.next() {
        Some(f) => f,
        None => return Err("no file"),
    };

    Ok(Config { query, file_path })
}

fn main() {
    let words = vec![
        String::from("minigrep"),
        String::from("frog"),
        String::from("poem.txt"),
    ];

    match build(words.into_iter()) {
        Ok(c) => println!("{} in {}", c.query, c.file_path),
        Err(e) => println!("problem: {}", e),
    }
}
`,
        read: [
          '`impl Iterator<Item = String>` as a parameter type means: any iterator that hands out `String`s. The `Item = String` part says what each `next` gives inside its `Some`. `main` hands it `words.into_iter()`.',
          '`args` is `mut` because `next` changes it. The first `next` throws the program name away. The next two give the query and the file, and `None` means the word was missing.',
          'Each `next` hands out the `String` itself, not a borrow. `build` keeps it in the `Config` and needs no `clone`.',
        ],
        words: [['Item = String', 'Written after `Iterator` in angle brackets. It says what type the iterator hands out inside `Some` each time you call `next`.']] },
      { id: 'w2', expect: { stdout: '["frog on a log", "frog song"]\n' },
        code: r`fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    contents
        .lines()
        .filter(|line| line.contains(query))
        .collect()
}

fn main() {
    let text = "frog on a log\ntoad\nfrog song";

    println!("{:?}", search("frog", text));
}
`,
        read: [
          'The ch12 `search` made a `results` vec, looped over the lines, and pushed the ones that matched. This version says the same in one chain.',
          '`lines()` is the iterator of lines. `filter` keeps a line when the closure says it contains the query. `collect` gathers the kept lines into the `Vec`.',
          'The closure uses `query`, a variable from the function around it. That is what the first part of this chapter was about.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: 'Some("frog")\n' },
        code: r`fn second_word(mut words: impl Iterator<Item = String>) -> Option<String> {
    words.next();
    words.next()
}

fn main() {
    let list = vec![String::from("minigrep"), String::from("frog")];

    println!("{:?}", second_word(list.into_iter()));
}
`,
        ask: 'What does this program print?',
        options: ['Some("frog")', 'Some("minigrep")', 'None', 'It does not compile'], answer: 0,
        say: 'The first `next` takes "minigrep" and drops it. The second `next` gives "frog", which is the answer. `Option<String>` holds it as `Some("frog")`.',
        twin: {
          id: 'q1t', expect: { stdout: 'None\n' },
          code: r`fn third_word(mut words: impl Iterator<Item = String>) -> Option<String> {
    words.next();
    words.next();
    words.next()
}

fn main() {
    let list = vec![String::from("run"), String::from("fast")];

    println!("{:?}", third_word(list.into_iter()));
}
`,
          ask: 'What does this program print?',
          options: ['Some("fast")', 'It stops with a panic', 'None', 'Some("run")'], answer: 2,
          say: 'The list has two words. The first two `next` calls use them up, so the third `next` gives `None`. It does not panic: running out is what `None` is for.' } },
      { id: 'q2', expect: { stdout: '["frog on a log", "frog song"]\n' },
        code: r`fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    contents.lines().filter(|line| line.contains(query)).collect()
}

fn main() {
    let text = "frog on a log\ntoad\nfrog song";

    println!("{:?}", search("frog", text));
}
`,
        ask: 'What does this program print?',
        options: ['["frog on a log", "frog song"]', '["toad"]', '["frog", "frog"]', 'It does not compile'], answer: 0,
        say: '`lines` gives three lines. `filter` keeps the ones that contain "frog": the first and the third. `collect` puts them in a `Vec` of the original lines.',
        twin: {
          id: 'q2t', expect: { stdout: '["two", "twenty"]\n' },
          code: r`fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    contents.lines().filter(|line| line.contains(query)).collect()
}

fn main() {
    let text = "one\ntwo\nthree\ntwenty";

    println!("{:?}", search("tw", text));
}
`,
          ask: 'What does this program print?',
          options: ['["two"]', '["two", "twenty"]', '["tw", "tw"]', '["three"]'], answer: 1,
          say: 'The closure keeps a line when it contains "tw": "two" and "twenty". "three" starts with "th", so it does not match.' } },
      { id: 'q3', expect: { stdout: 'a\n' },
        code: r`fn first_word(mut words: impl Iterator<Item = String>) -> String {
    words.next().unwrap()
}

fn main() {
    let list = vec![String::from("a"), String::from("b")];

    println!("{}", first_word(list.into_iter()));
}
`,
        ask: 'The ch12 build used `args[1].clone()`. Why does this version keep the String without any clone?',
        options: ['`next` hands out the `String` itself, so it can be kept', 'Strings are always copied for free', '`unwrap` makes a copy', 'The compiler adds the clone on its own'], answer: 0,
        say: '`into_iter` gave away the items of the vec, and `next` hands out each `String` itself, not a borrow. Whoever receives it owns it. Nothing is copied.',
        twin: {
          id: 'q3t', expect: { stdout: 'frog\n' },
          code: r`fn take_query(mut args: impl Iterator<Item = String>) -> String {
    args.next();
    args.next().unwrap()
}

fn main() {
    let list = vec![String::from("minigrep"), String::from("frog")];

    println!("{}", take_query(list.into_iter()));
}
`,
          ask: 'Compared with `args[1].clone()` from ch12, what does `take_query` gain?',
          options: ['It no longer has to skip the program name', 'It takes the String out of the list, so no copy is made', 'It can never fail when a word is missing', 'It runs the closure once instead of twice'], answer: 1,
          say: 'The second `next` gives the `String` itself. It is moved out to the caller, so there is no second copy of the word. It can still fail: `unwrap` stops the program if there is no word.' } },
    ],
    rules: [
      '`impl Iterator<Item = String>` as a parameter: any iterator that hands out `String`s.',
      '`next` hands out the item itself. Keep it and you need no `clone`.',
      'The first `next` of the program arguments is the program name: skip it.',
      '`lines().filter(|line| ...).collect()` replaces a loop that pushes into a result vec.',
    ],
    codes: [
      '`E0382` = a value that was moved was used again. Here a vec that `into_iter` used up.',
      '`E0271` = the item type of an iterator is not the one the function asks for. Here borrows instead of `String`s.',
    ],
    bug: {
      id: 'b1', title: 'The vec that build used up', expect: 'E0382',
      brief: 'The program should build the Config and then print how many words there were, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`struct Config {
    query: String,
    file_path: String,
}

fn build(mut args: impl Iterator<Item = String>) -> Result<Config, &'static str> {
    args.next();
    let query = match args.next() {
        Some(q) => q,
        None => return Err("no query"),
    };
    let file_path = match args.next() {
        Some(f) => f,
        None => return Err("no file"),
    };
    Ok(Config { query, file_path })
}

fn main() {
    let args = vec![String::from("minigrep"), String::from("frog"), String::from("poem.txt")];

    match build(args.into_iter()) {
        Ok(c) => println!("{} in {}", c.query, c.file_path),
        Err(e) => println!("problem: {}", e),
    }

    println!("it had {} words", args.len());
}
`,
      options: [
        { label: 'Write `let mut args = vec![...]`', patch: [['let args = vec!', 'let mut args = vec!']], expect: 'E0382',
          why: '`mut` lets a variable change. It does not undo the move: `into_iter` still used the vec up, and `args.len()` comes after.' },
        { label: 'Take the length first: `let n = args.len();` before the match, and print `n`', patch: [['    match build(args.into_iter()) {', '    let n = args.len();\n\n    match build(args.into_iter()) {'], ['args.len());', 'n);']], expect: { stdout: 'frog in poem.txt\nit had 3 words\n' }, correct: true,
          why: 'The length is a plain number, read while the vec still exists. After `into_iter` the vec is gone, but `n` is not.' },
        { label: 'Pass the vec directly: `build(args)`', patch: [['build(args.into_iter())', 'build(args)']], expect: 'E0277',
          why: 'A `Vec` is not an iterator. `build` wants something with `next`, and the vec has no `next`. The call `into_iter` is what makes the iterator.' },
        { label: 'Use `build(args.iter())`', patch: [['build(args.into_iter())', 'build(args.iter())']], expect: 'E0271',
          why: '`iter` hands out borrows of the `String`s, but `build` asks for iterators that hand out `String`s themselves. The types do not match.' },
      ],
    },
    sum: {
      ask: 'In your own words: why can the iterator version of build skip clone, how does it get the query and the file name, and how does search say "keep the lines that contain the query" with an iterator?',
      ref: 'The ch12 build took the words out of a vec by index, so it had to `clone` them. With an iterator, each `next` hands out the `String` itself, so `build` keeps it and nothing is copied. It calls `next` once to skip the program name, then once for the query and once for the file name, and `None` means a word is missing. `search` becomes `contents.lines().filter(|line| line.contains(query)).collect()`: `filter` keeps the matching lines and `collect` gathers them.',
      points: ['next hands out the String itself, so no clone is needed', 'first next skips the program name, then the query, then the file; None means missing', 'search = lines + filter with a closure that uses query + collect'],
    },
  },
  {
    id: 'p10', brown: '13.3', title: 'Loop or chain: the same cost, so pick the one that reads better',
    focus: 'A chain of filter, map and sum does the same work as the for loop you would write by hand, at the same cost. The book calls this zero-cost. So the choice is about reading: a chain for "keep, change, add up", a loop when each step does several different things or must stop early.',
    hook: {
      id: 'h1', expect: { stdout: 'loop: 23\nchain: 23\n' },
      code: r`fn main() {
    let scores = vec![3, 8, 5, 10];

    let mut total = 0;
    for s in &scores {
        if *s > 4 {
            total += *s;
        }
    }
    println!("loop: {}", total);

    let total2: i32 = scores.into_iter().filter(|s| *s > 4).sum();
    println!("chain: {}", total2);
}
`,
      ask: 'Both parts print the same number. One is a for loop, the other is a chain. Before you read on, guess: does one of them run faster, or do they cost the same? Why do you think so?',
    },
    worked: [
      { id: 'w1', expect: { stdout: '56\n56\n' },
        code: r`fn squares_loop(numbers: Vec<i32>) -> i32 {
    let mut total = 0;
    for n in numbers {
        if n % 2 == 0 {
            total += n * n;
        }
    }
    total
}

fn squares_chain(numbers: Vec<i32>) -> i32 {
    numbers
        .into_iter()
        .filter(|n| *n % 2 == 0)
        .map(|n| n * n)
        .sum()
}

fn main() {
    let numbers = vec![1, 2, 3, 4, 5, 6];

    println!("{}", squares_loop(numbers.clone()));
    println!("{}", squares_chain(numbers));
}
`,
        read: [
          'Both functions take the even numbers, square them and add them up. The loop does it with a `mut` total and an `if`. The chain does it with `filter`, `map` and `sum`.',
          'The book says the compiler turns both into about the same steps, so the chain runs as fast as the loop. Nothing extra is made for each method in the chain.',
          'So you do not pick by speed. You pick by what is easier to read and change.',
        ],
        words: [['zero-cost', 'A name for this idea: when the program runs, the chain costs no more than the loop you would write by hand. You pay nothing at run time for choosing the shorter form.']] },
      { id: 'w2', expect: { stdout: 'checking frog\nchecking toad\nchecking dragonfly\nfound dragonfly\n' },
        code: r`fn main() {
    let words = vec!["frog", "toad", "dragonfly", "newt"];

    for word in &words {
        println!("checking {}", word);
        if word.len() > 5 {
            println!("found {}", word);
            break;
        }
    }
}
`,
        read: [
          'This loop does three different jobs on each word: it prints, it tests the length, and it may stop with `break`.',
          'A chain of `filter` and `map` has no natural place for the prints and the early stop. Here the loop says it in order, line by line.',
          'Rule of thumb: keep, change and add up reads well as a chain. Several jobs per item, or stopping early, reads well as a loop.',
        ],
        words: [] },
    ],
    predict: [
      { id: 'q1', expect: { stdout: 'true\n' },
        code: r`fn main() {
    let prices = vec![4, 15, 9, 20];

    let mut a = 0;
    for p in &prices {
        if *p > 8 {
            a += *p;
        }
    }

    let b: i32 = prices.into_iter().filter(|p| *p > 8).sum();

    println!("{}", a == b);
}
`,
        ask: 'What does this program print?',
        options: ['true', 'false', 'It prints 44', 'It does not compile'], answer: 0,
        say: 'Both ways add 15, 9 and 20, so `a` and `b` are both 44. The program does not print 44: it prints the answer to `a == b`, which is `true`.',
        twin: {
          id: 'q1t', expect: { stdout: '12 12\n' },
          code: r`fn main() {
    let nums = vec![1, 2, 3];

    let mut a = 0;
    for n in &nums {
        a += n * 2;
    }

    let b: i32 = nums.into_iter().map(|n| n * 2).sum();

    println!("{} {}", a, b);
}
`,
          ask: 'What does this program print?',
          options: ['12 12', '6 12', '12 6', 'It does not compile'], answer: 0,
          say: 'The loop adds 2, 4 and 6. The chain doubles each number and adds them up. Same work, same answer: 12 and 12.' } },
      { id: 'q2', expect: { stdout: '14\n' },
        code: r`fn main() {
    let v = vec![1, 2, 3, 4];

    let total: i32 = v.into_iter().map(|n| n + 1).sum();

    println!("{}", total);
}
`,
        ask: 'The book calls a chain like this "zero-cost". What does that name say?',
        options: [
          'Running the chain costs no more than running the loop written by hand',
          'The chain uses no memory at all',
          'The chain is faster than any loop could be',
          'The chain can never fail',
        ], answer: 0,
        say: 'It is about the cost when the program runs: the chain takes no more time than the hand-written loop. It does not say the chain is faster, and it does not say anything about memory or failing.',
        twin: {
          id: 'q2t', expect: { stdout: '7\n' },
          code: r`fn main() {
    let v = vec![2, 3, 4];

    let total: i32 = v.into_iter().filter(|n| *n > 2).sum();

    println!("{}", total);
}
`,
          ask: 'A friend says: "Use a for loop here. The chain is slower, because every method makes a new vec." What is the best answer?',
          options: [
            'The methods do not make new vecs, and the chain costs the same as the loop, so choose by reading',
            'He is right: each method in a chain makes a new vec',
            'He is right, but only for short vecs',
            'He is wrong: a chain is always faster than a loop',
          ], answer: 0,
          say: '`filter` and `map` do not build a vec. They hand items on one at a time, and only `collect` makes a collection. The compiler turns the chain into the same kind of steps as the loop, so neither is slower.' } },
      { id: 'q3', expect: { stdout: 'checking 4\nchecking 9\nstopped at 9\n' },
        code: r`fn main() {
    let sizes = vec![4, 9, 2];

    for s in &sizes {
        println!("checking {}", s);
        if *s > 8 {
            println!("stopped at {}", s);
            break;
        }
    }
}
`,
        ask: 'This loop prints for every item and stops early. Why is a for loop the clearer form here?',
        options: [
          'Each step does several different jobs, and the loop shows them in order',
          'A for loop is always faster than a chain',
          'A chain cannot use println',
          'A for loop uses less memory than a chain',
        ], answer: 0,
        say: 'Print, test and stop are three jobs in one step, and the loop reads top to bottom. Speed and memory are the same for both. A chain could print, but it would read worse.',
        twin: {
          id: 'q3t', expect: { stdout: '18\n' },
          code: r`fn main() {
    let v = vec![1, 2, 3, 4, 5];

    let total: i32 = v.into_iter().filter(|n| *n % 2 == 1).map(|n| n * 2).sum();

    println!("{}", total);
}
`,
          ask: 'The job is: keep the odd numbers, double them, add them up. Which form reads better?',
          options: [
            'The chain: each step is one small job with a name',
            'The loop: a chain cannot filter and add up together',
            'The loop: a chain is slower here',
            'Neither: the two give different answers',
          ], answer: 0,
          say: 'Keep, change, add up is exactly what `filter`, `map` and `sum` say. The loop would give the same answer at the same cost, but with a `mut` total and an `if` to read through.' } },
    ],
    rules: [
      'A chain and the loop you would write by hand cost the same. The book calls this zero-cost.',
      'Choose by reading: a chain for keep, change and add up; a loop for several jobs per item or an early stop.',
      '`for x in v` uses the vec up. `for x in &v` only borrows it.',
    ],
    codes: [
      '`E0382` = a value that was moved was used again. Here a vec that a `for` loop used up.',
      '`E0277` = a type does not have what the code asks of it. Here a number where something to loop over was needed.',
    ],
    bug: {
      id: 'b1', title: 'The vec that the for loop used up', expect: 'E0382',
      brief: 'The program should add up the numbers and then say how many there were, but the compiler stops the build. Read the error first, then pick the fix.',
      code: r`fn main() {
    let v = vec![3, 8, 5];

    let mut total = 0;
    for x in v {
        total += x;
    }

    println!("{} items, total {}", v.len(), total);
}
`,
      options: [
        { label: 'Write `let mut v = vec![3, 8, 5];`', patch: [['let v = vec!', 'let mut v = vec!']], expect: 'E0382',
          why: '`mut` lets a variable change. It does not undo the move: the loop still used the vec up before `v.len()`.' },
        { label: 'Loop over the length: `for x in v.len()`', patch: [['for x in v {', 'for x in v.len() {']], expect: 'E0277',
          why: '`v.len()` is one number, not something you can go over. A number has no `next`, so a for loop cannot walk it.' },
        { label: 'Borrow the vec in the loop: `for x in &v` and `total += *x;`', patch: [['for x in v {', 'for x in &v {'], ['total += x;', 'total += *x;']], expect: { stdout: '3 items, total 16\n' }, correct: true,
          why: 'The loop now only borrows the vec, so it is still there for `v.len()`. `x` is a borrow of each number, so `*x` reads the number.' },
        { label: 'Write `for x in v.into_iter()`', patch: [['for x in v {', 'for x in v.into_iter() {']], expect: 'E0382',
          why: '`into_iter` gives the items away, which is the same move that a plain `for x in v` makes. The vec is still gone afterwards.' },
      ],
    },
    sum: {
      ask: 'In your own words: is a chain slower than the same loop? How do you decide which one to write?',
      ref: 'No. The book says the chain and the hand-written loop cost the same, because the compiler turns both into the same kind of steps; this is called zero-cost. So the choice is about reading. A chain reads well for keep, change and add up (filter, map, sum). A loop reads better when each step does several jobs, like printing and testing, or when it must stop early.',
      points: ['the chain and the loop cost the same (zero-cost)', 'choose by what reads better', 'chain for filter/map/sum; loop for several jobs or an early stop'],
    },
  },
];
