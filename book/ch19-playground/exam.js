// Chapter 19 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Code questions are compiled (and checked by their expect) by build.js;
// `text: true` questions show a description that is not compiled and make no claim rustc would check.
const r = String.raw;

module.exports = [
  { id: 'e1', text: true,
    code: `A pattern is written in code like Some(x), (a, b) or 1 | 2.
The same idea is used in match, if let, while let and let.`,
    ask: 'What is a pattern in Rust?',
    options: ['A type that must match the type of the value', 'A function that checks a value and returns true or false', 'A shape that a value is tested against; if it fits, the names in it get the matching parts', 'A keyword that copies a value before a match'], answer: 2,
    say: 'A pattern is a shape. A value is tested against it. If the value fits, the names in the pattern get the matching parts. The same rule works in match, if let, while let and let.' },
  { id: 'e2', expect: { stdout: '1\n2\n' },
    code: r`fn main() {
    let v = vec![Some(1), Some(2), None, Some(4)];
    let mut it = v.into_iter();
    while let Some(Some(n)) = it.next() {
        println!("{}", n);
    }
}
`,
    ask: 'What does this program print?',
    options: ['1, then 2', '1, 2, 4', '1 only', '1, 2, then it panics on the None'], answer: 0,
    say: 'The loop stops at the first value that does not fit: the None on the third step. The 4 after it is never reached, because the loop has already ended. There is no panic.' },
  { id: 'e3', expect: 'E0308',
    code: r`fn total(&(a, b): &(i32, i32)) -> i32 {
    a + b
}

fn main() {
    let p = (2, 5);
    println!("{}", total(p));
}
`,
    ask: 'Why does this program not compile?',
    options: ['`a` and `b` need `mut` in the pattern', 'Tuples cannot be passed to a function at all', '`total` takes a reference, so the call must pass `&p`, not `p`', 'A pattern can take only one name, so `(a, b)` is not allowed'], answer: 2,
    say: 'The pattern `&(a, b)` takes a reference apart. So `total` wants a reference, but `p` is a plain tuple. The `&` in a pattern does not make a reference. The fix is `total(&p)`.' },
  { id: 'e4', text: true,
    code: `Function parameters and closure parameters can hold a pattern, such as (a, b) or &(x, y).
A for loop and a let can hold one too.`,
    ask: 'Which places can take a pattern?',
    options: ['Function parameters, closure parameters, for loops and let: all of them', 'Only match arms and if let: function parameters must be single names', 'Only let statements', 'Closure parameters only, because they use the | | bars'], answer: 0,
    say: 'A pattern is a shape, so every place that takes a value can take one: function and closure parameters, for loops and let. Only the names in the pattern change.' },
  { id: 'e5', expect: 'E0005',
    code: r`enum Dir {
    North,
    South,
}

fn main() {
    let d = Dir::North;
    let Dir::North = d;
    println!("ok");
}
`,
    ask: 'Does this program compile? If not, why?',
    options: ['It compiles and prints ok', 'It does not compile: `d` must be declared `mut`', 'It does not compile: `Dir::North` fits only one of the two values, so this `let` can fail', 'It does not compile: a `let` cannot take a pattern with a path like `Dir::North`'], answer: 2,
    say: 'A plain let needs a pattern that always fits (irrefutable). `Dir::North` does not fit `Dir::South`, so the pattern is refutable and the compiler stops with E0005. A path pattern is allowed in a let.' },
  { id: 'e6', expect: 'E0005',
    code: r`fn main() {
    let o: Option<i32> = Some(7);
    let Some(x) = o;
    println!("{}", x);
}
`,
    ask: 'The program above does not compile (E0005). Which edit does NOT fix it?',
    options: ['`let Some(x) = o else { return; };`', '`let Some(mut x) = o;`', '`if let Some(x) = o { println!("{}", x); }`', '`match o { Some(x) => println!("{}", x), None => {} }`'], answer: 1,
    say: 'There are three fixes: let else, if let and match. Each gives the case where the value is None a path. `mut` only lets x change later. The pattern `Some(mut x)` still has no path for None, so E0005 stays.' },
  { id: 'e7', expect: 'E0308',
    code: r`fn main() {
    let v = vec![1, 2, 3];
    let Some(first) = v.first() else {
        println!("empty");
    };
    println!("{}", first);
}
`,
    ask: 'Why does this program not compile?',
    options: ['`first` needs `mut` before the name', 'The `else` block must leave (return, break, continue or panic); this one only prints', '`v.first()` gives a number, and a `let` cannot take a number', '`println!` cannot be used inside a `let ... else`'], answer: 1,
    say: 'In `let ... else`, the else block must leave the function, the loop or the program. Here it only prints and goes on, so the compiler stops with a type error (E0308). Add `return;` after the print.' },
  { id: 'e8', expect: { stdout: 'low\nmid\nhigh\nhigh\n' },
    code: r`fn main() {
    for n in [1, 4, 7, 12] {
        let s = match n {
            1 | 2 => "low",
            3..=6 => "mid",
            _ => "high",
        };
        println!("{}", s);
    }
}
`,
    ask: 'What does this program print?',
    options: ['low, mid, mid, high', 'low, low, mid, high', 'low, mid, high, high', 'low, mid, high, then it stops'], answer: 2,
    say: '1 fits `1 | 2`, so it is low. 4 fits `3..=6`, so it is mid. 7 and 12 fit no range before the `_` arm, so both are high. The `_` arm runs last for any value left over.' },
  { id: 'e9', expect: { stdout: 'not five: 9\n' },
    code: r`fn main() {
    let value = 9;
    match value {
        5 => println!("at five"),
        n => println!("not five: {}", n),
    }
}
`,
    ask: 'What does this program print?',
    options: ['at five', 'not five: 9', 'at five, then not five: 9', 'It does not compile: the name `n` is not defined'], answer: 1,
    say: 'The literal `5` compares: 9 is not 5, so the first arm does not fit. The plain name `n` is a new variable that fits any value, so the second arm runs and `n` holds 9. To compare you write the value; a name never compares.' },
  { id: 'e10', expect: 'E0027',
    code: r`struct Point {
    x: i32,
    y: i32,
    z: i32,
}

fn main() {
    let p = Point { x: 1, y: 2, z: 3 };
    let Point { x, y } = p;
    println!("{} {}", x, y);
}
`,
    ask: 'Why does this program not compile?',
    options: ['Points cannot be taken apart with `let`', 'The pattern does not name field `z`: add `z` or `..` to it', 'The fields `x` and `y` need `mut` in the pattern', 'The pattern must list the fields in a different order'], answer: 1,
    say: 'A struct pattern must name every field, or end with `..` to skip the rest. Here `z` is missing, so the compiler stops with E0027. Writing `Point { x, y, .. }` fixes it.' },
  { id: 'e11', expect: 'E0382',
    code: r`fn main() {
    let opt: Option<String> = Some(String::from("hi"));
    match opt {
        Some(s) => println!("{}", s),
        None => println!("none"),
    }
    println!("{:?}", opt);
}
`,
    ask: 'Why does this program not compile?',
    options: ['The match moved the String out of `opt`, so `opt` cannot be used after it', 'Option<String> cannot be printed with `{:?}`', 'The `None` arm is not allowed after `Some`', 'The `s` in `Some(s)` needs `mut`'], answer: 0,
    say: '`match opt` with `Some(s)` takes the String by value, so it moves out of `opt`. The last line then borrows a value that is partly moved (E0382). Write `match &opt` to borrow instead.' },
  { id: 'e12', expect: 'E0382',
    code: r`fn main() {
    let s = Some(String::from("hi"));
    if let Some(_) = s { println!("a"); }
    if let Some(_t) = s { println!("b"); }
    println!("{:?}", s);
}
`,
    ask: 'Why does this program not compile?',
    options: ['The first `if let Some(_)` moves `s`', 'Names that start with `_` are not allowed in a pattern', 'The `_t` in the second `if let` moves the String out of `s`, so `s` cannot be used at the last line', 'println! cannot print `s` after an `if let`'], answer: 2,
    say: '`_` never binds, so the first `if let` moves nothing. `_t` is a real name, so it binds the String by value and moves it out of `s`. The last line then fails with E0382.' },
  { id: 'e13', expect: 'err:can only be used once',
    code: r`fn main() {
    let t = (1, 2, 3, 4);
    let (a, .., b, ..) = t;
    println!("{} {}", a, b);
}
`,
    ask: 'Does this program compile? If not, why?',
    options: ['It does not compile: `..` may appear only once in a tuple pattern', 'It prints 1 3', 'It does not compile: `..` only works in slice patterns', 'It does not compile: a `let` cannot skip items'], answer: 0,
    say: 'A tuple or slice pattern may use `..` once. With two, the compiler could not tell how many items each one skips. `..` works in tuple and slice patterns, and `let` can use it.' },
  { id: 'e14', text: true,
    code: `A match arm can have a guard: an if after the pattern, such as x if x > 0.
Here is a match where every arm has a guard:
    match n { x if x > 0 => ..., x if x <= 0 => ... }`,
    ask: 'Which statement about this match is true?',
    options: ['It is fine: the two guards together cover every number, so no other arm is needed', 'It needs `mut` before each `x`', 'It needs an arm with no guard at the end, such as `_`, because a guarded arm does not count as covering its values', 'It is an error only at run time, when a number fits no guard'], answer: 2,
    say: 'The pattern fits first, then the guard runs. The compiler does not reason about guards, so a guarded arm does not count as covering its values. The match needs an arm without a guard, such as `_`, to cover the rest.' },
  { id: 'e15', expect: { stdout: 'small 2\nbig 5\nbig 9\n' },
    code: r`fn main() {
    for n in [2, 5, 9] {
        match n {
            small @ 1..=4 => println!("small {}", small),
            big @ 5..=9 => println!("big {}", big),
            other => println!("other {}", other),
        }
    }
}
`,
    ask: 'What does this program print?',
    options: ['small 2, big 5, other 9', 'small 2, big 5, big 9', 'small 2, other 5, other 9', 'It does not compile: `@` cannot be used with a range'], answer: 1,
    say: '`small @ 1..=4` tests that the value is in the range, and binds it to `small`. 2 fits, so it is small. 5 and 9 fit `5..=9`, so both are big. The `other` arm is never reached.' },
];
