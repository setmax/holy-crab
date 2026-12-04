// Chapter 13 cuts, 2026-11-12 (size cut to 160, quota 13 per part). Nothing here is built. Originals: parked/original-before-cut/.
// Each entry: { part, kind, id, card } where card is the removed card source (predict cards include their twin).
const r = String.raw;
module.exports = [
  { part: 'p1', kind: 'twin', id: 'q2t', card: {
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
          say: '`forward` is a closure, so it may read `step`: 10 + 3 is 13. `back_two` only uses its own input: 10 - 2 is 8.' }  },
  { part: 'p1', kind: 'predict+twin', id: 'q3', card: { id: 'q3', expect: { stdout: '7\n' },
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
          say: '`first` is `None`, so the closure runs and gives "none". `second` is `Some("b")`, so its closure is never called: "never" does not print, and `b` is "b".' } } },
  { part: 'p1', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `let mut limit = 10;`' -> expect 'E0434'" },
  { part: 'p1', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `pub fn over_limit`' -> expect 'E0434'" },
  { part: 'p1', kind: 'bug-option-expect', id: 'b1', note: "label: 'Call it with the extra value: `over_limit(12, limit)`' -> expect 'E0434'" },
  { part: 'p2', kind: 'twin', id: 'q2t', card: {
          id: 'q2t', expect: { stdout: '10\n' },
          code: r`fn main() {
    let sub = |a: i64, b: i64| -> i64 { a - b };
    let twice = |v| v * 2;

    println!("{}", twice(sub(9, 4)));
}
`,
          ask: 'What does this program print?',
          options: ['It does not compile: twice has no types', '5', '18', '10'], answer: 3,
          say: '`sub(9, 4)` is 5, and `twice(5)` is 10. `twice` has no annotations, so the call `twice(...)` gives it its type: an `i64`.' }  },
  { part: 'p2', kind: 'predict+twin', id: 'q3', card: { id: 'q3', expect: { stdout: '2 3\n' },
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
          say: 'The call is the only place that shows a type for `s`. It passes a `String`, so `s` is a `String` for good. `t` gets its type from the result, not the other way round.' } } },
  { part: 'p2', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write the closure as `|x: String| x`' -> expect 'E0308'" },
  { part: 'p2', kind: 'bug-option-expect', id: 'b1', note: "label: 'Swap the two lines: call with 5 first, then with the String' -> expect 'E0308'" },
  { part: 'p2', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `let mut example_closure`' -> expect 'E0308'" },
  { part: 'p3', kind: 'twin', id: 'q2t', card: {
          id: 'q2t', expect: { stdout: 'false true\n' },
          code: r`fn main() {
    let flag = true;
    let negate = move || !flag;

    println!("{} {}", negate(), flag);
}
`,
          ask: 'The closure is written with move. What happens when this program is built and run?',
          options: ['It prints false false', 'It does not compile: flag was moved into the closure', 'It prints false true', 'It prints true true'], answer: 2,
          say: 'A `bool` is a copied value, so `move` copies it into the closure and `main` keeps its `flag`. The closure gives `false`, and `flag` is still `true`.' }  },
  { part: 'p3', kind: 'predict+twin', id: 'q3', card: { id: 'q3', expect: { stdout: '2\n' },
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
          say: 'The closure only reads `name` to print it, so it holds a shared borrow. `main` can read `name` again after the call.' } } },
  { part: 'p3', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `let mut list`' -> expect 'E0382'" },
  { part: 'p3', kind: 'bug-option-expect', id: 'b1', note: "label: 'Call `only_prints()` after the last println!' -> expect 'E0382'" },
  { part: 'p3', kind: 'bug-option-expect', id: 'b1', note: "label: 'Print `&list` in the last line' -> expect 'E0382'" },
  { part: 'p4', kind: 'twin', id: 'q2t', card: {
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
          say: '`bump` changes `n`, so it is not an `Fn`. It can be called again and again, so it is an `FnMut`. Every closure is an `FnOnce`, so it is that too.' }  },
  { part: 'p4', kind: 'predict+twin', id: 'q3', card: { id: 'q3', expect: 'E0594',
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
          say: '`FnMut` may be called again and again. Each call adds 1 to `n`, so it prints 2. `mut f` is needed because calling an `FnMut` changes it.' } } },
  { part: 'p4', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `F: FnMut() -> String` in the bound' -> expect 'E0525'" },
  { part: 'p4', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `let mut eat`' -> expect 'E0525'" },
  { part: 'p4', kind: 'bug-option-expect', id: 'b1', note: "label: 'Pass `&eat` instead of `eat`' -> expect 'E0525'" },
  { part: 'p5', kind: 'twin', id: 'q2t', card: {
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
          say: 'The first `next` hands out "a" and the result is simply not kept. The second `next` finds nothing left. `it` is `let mut`, so it builds.' }  },
  { part: 'p5', kind: 'predict+twin', id: 'q3', card: { id: 'q3', expect: { stdout: 'None\n' },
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
          say: 'The tenth call starts with `now` at 18, which is below 20. It adds 2 and returns `Some(20)`. An eleventh call would be the first to return `None`.' } } },
  { part: 'p5', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `Option<Self::Item>` as the result of next' -> expect 'E0046'" },
  { part: 'p5', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `type Item = String;` at the top of the impl' -> expect 'E0053'" },
  { part: 'p5', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `impl Iterator<Item = u32> for Counter`' -> expect 'E0046'" },
  { part: 'p6', kind: 'twin', id: 'q2t', card: {
          id: 'q2t', expect: 'E0308',
          code: r`fn main() {
    let temps = vec![21, 17, 25];

    let coldest: i32 = temps.iter().min();

    println!("The coldest is {}", coldest);
}
`,
          ask: 'What happens when this program is built and run?',
          options: ['It prints: The coldest is 17', 'It prints: The coldest is Some(17)', 'It does not compile: min needs the type like sum does', 'It does not compile: min gives an Option, not a number'], answer: 3,
          say: '`min` gives a `Some` with the smallest item, or `None`. It is an `Option`, and `let coldest: i32` expects a plain number, so the types do not match.' }  },
  { part: 'p6', kind: 'predict+twin', id: 'q3', card: { id: 'q3', expect: { stdout: '0 0 None\n' },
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
          say: 'An empty iterator has no smallest and no biggest item, so `min` and `max` both give `None`. `count` is 0. Nothing panics.' } } },
  { part: 'p6', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `let mut it = v.iter();`' -> expect 'E0382'" },
  { part: 'p6', kind: 'bug-option-expect', id: 'b1', note: "label: 'Swap the two lines: call `count` first' -> expect 'E0382'" },
  { part: 'p6', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `let mut v = vec![4, 8, 15];`' -> expect 'E0382'" },
  { part: 'p7', kind: 'predict+twin', id: 'q2', card: { id: 'q2', expect: { stdout: '[1, 4, 9] 14\n' },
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
          say: 'Each item gets 10 added: 11, 12, 13. `map` does not change the number of items, so `count` over the new vec is 3.' } } },
  { part: 'p7', kind: 'twin', id: 'q3t', card: {
          id: 'q3t', expect: { stdout: '[3, 6, 9]\n' },
          code: r`fn main() {
    let v = vec![1, 2, 3];

    let a = v.iter().map(|x| x * 3).collect::<Vec<i32>>();

    println!("{:?}", a);
}
`,
          ask: 'The variable `a` has no type here. Where does `collect` learn which collection to build?',
          options: ['From the closure `|x| x * 3`', 'From the name `a`', 'From `::<Vec<i32>>` written after `collect`', 'It does not learn it: the program does not compile'], answer: 2,
          say: 'The turbofish `::<Vec<i32>>` is the type, written after the method name instead of on the variable. It says to build a `Vec` of `i32`.' }  },
  { part: 'p7', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `let mut doubled = ...`' -> expect 'E0283'" },
  { part: 'p7', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `collect::<i32>()`' -> expect 'E0277'" },
  { part: 'p7', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write the closure with a type: `|x: &i32| x * 2`' -> expect 'E0283'" },
  { part: 'p8', kind: 'twin', id: 'q2t', card: {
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
          say: 'The closure only compares with `banned`, so it borrows it. After the filter is done, `banned` can still be printed. "no" is dropped from the answers.' }  },
  { part: 'p8', kind: 'predict+twin', id: 'q3', card: { id: 'q3', expect: { stdout: '4 [3, 4]\n' },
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
          say: 'The closure runs for all 5 items, so `seen` is 5. It keeps the items where the remainder after dividing by 2 is 0: 2 and 4.' } } },
  { part: 'p8', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `let mut word = ...`' -> expect 'E0382'" },
  { part: 'p8', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `*w == word.clone()` in the closure' -> expect 'E0382'" },
  { part: 'p8', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `let all = vec![\"hi\", \"yo\", \"hi\"];` before `word`' -> expect 'E0382'" },
  { part: 'p9', kind: 'predict+twin', id: 'q2', card: { id: 'q2', expect: { stdout: '["frog on a log", "frog song"]\n' },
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
          say: 'The closure keeps a line when it contains "tw": "two" and "twenty". "three" starts with "th", so it does not match.' } } },
  { part: 'p9', kind: 'twin', id: 'q3t', card: {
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
          say: 'The second `next` gives the `String` itself. It is moved out to the caller, so there is no second copy of the word. It can still fail: `unwrap` stops the program if there is no word.' }  },
  { part: 'p9', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `let mut args = vec![...]`' -> expect 'E0382'" },
  { part: 'p9', kind: 'bug-option-expect', id: 'b1', note: "label: 'Pass the vec directly: `build(args)`' -> expect 'E0277'" },
  { part: 'p9', kind: 'bug-option-expect', id: 'b1', note: "label: 'Use `build(args.iter())`' -> expect 'E0271'" },
  { part: 'p10', kind: 'twin', id: 'q2t', card: {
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
          say: '`filter` and `map` do not build a vec. They hand items on one at a time, and only `collect` makes a collection. The compiler turns the chain into the same kind of steps as the loop, so neither is slower.' }  },
  { part: 'p10', kind: 'predict+twin', id: 'q3', card: { id: 'q3', expect: { stdout: 'checking 4\nchecking 9\nstopped at 9\n' },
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
          say: 'Keep, change, add up is exactly what `filter`, `map` and `sum` say. The loop would give the same answer at the same cost, but with a `mut` total and an `if` to read through.' } } },
  { part: 'p10', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `let mut v = vec![3, 8, 5];`' -> expect 'E0382'" },
  { part: 'p10', kind: 'bug-option-expect', id: 'b1', note: "label: 'Loop over the length: `for x in v.len()`' -> expect 'E0277'" },
  { part: 'p10', kind: 'bug-option-expect', id: 'b1', note: "label: 'Write `for x in v.into_iter()`' -> expect 'E0382'" },
  { part: 'p1', kind: 'exercise-easy', id: 'easy', card: {
      name: 'triple',
      want: '1 passed',
      goal: 'triple should give 3 times its input. The closure `mul` is not written yet. Write it so that it uses `times`, then the test passes.',
      hint: 'What goes between the two bars to name the input? What does the body do with the input and with times?',
      starter: `fn triple(n: i32) -> i32 {
    let times = 3;
    let mul = todo!();
    mul(n)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn triples_four() {
        assert_eq!(triple(4), 12);
    }
}
`,
      patch: [['todo!()', '|x| x * times']],
    } },
  { part: 'p2', kind: 'exercise-easy', id: 'easy', card: {
      name: 'count_letters',
      want: '1 passed',
      goal: 'count_letters should give the length of the word. The closure len does not know what its input s is, so the build stops. Add a type to the input.',
      hint: 'The body calls a method on s. What does the compiler need to know about s to find that method?',
      starter: `fn count_letters(word: &str) -> usize {
    let len = |s| s.len();
    len(word)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_hello() {
        assert_eq!(count_letters("hello"), 5);
    }
}
`,
      patch: [['|s| s.len()', '|s: &str| s.len()']],
    } },
  { part: 'p3', kind: 'exercise-easy', id: 'easy', card: {
      name: 'total_len',
      want: '1 passed',
      goal: 'total_len should add the number of words twice: once through the closure count and once directly. The build stops because the closure takes the vec away. The closure only needs to look at words. Change the code so that it builds and the test passes.',
      hint: 'What can you write before the closure to make it own what it uses? Is that needed just to read the length?',
      starter: `fn total_len(words: Vec<String>) -> usize {
    let count = move || words.len();
    let n = count();
    n + words.len()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_both() {
        assert_eq!(total_len(vec![String::from("a"), String::from("bb")]), 4);
    }
}
`,
      patch: [['let count = move ||', 'let count = ||']],
    } },
  { part: 'p4', kind: 'exercise-easy', id: 'easy', card: {
      name: 'run_once',
      want: '1 passed',
      goal: 'run_once calls a closure one time. The test hands it a closure that gives a String away, and the build stops. Change the bound so that the function accepts that closure.',
      hint: 'How often does run_once call f? Which trait asks for the least?',
      starter: `fn run_once<F: Fn() -> String>(f: F) -> String {
    f()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_a_closure_that_gives_a_string_away() {
        let s = String::from("x");
        assert_eq!(run_once(move || s), "x");
    }
}
`,
      patch: [['F: Fn() -> String', 'F: FnOnce() -> String']],
    } },
  { part: 'p5', kind: 'exercise-easy', id: 'easy', card: {
      name: 'item_type',
      want: '1 passed',
      goal: 'Countdown hands out numbers, but the build stops because the impl lacks a required line. Add the missing line so the test passes.',
      hint: 'What does the impl say about the kind of thing that next hands out?',
      starter: `struct Countdown {
    left: u32,
}

impl Iterator for Countdown {
    fn next(&mut self) -> Option<u32> {
        if self.left > 0 {
            self.left -= 1;
            Some(self.left + 1)
        } else {
            None
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hands_out_three_two_one() {
        let mut c = Countdown { left: 3 };
        assert_eq!(c.next(), Some(3));
        assert_eq!(c.next(), Some(2));
        assert_eq!(c.next(), Some(1));
        assert_eq!(c.next(), None);
    }
}
`,
      patch: [['impl Iterator for Countdown {\n', 'impl Iterator for Countdown {\n    type Item = u32;\n\n']],
    } },
  { part: 'p6', kind: 'exercise-easy', id: 'easy', card: {
      name: 'total',
      want: '1 passed',
      goal: 'total should give the sum of the numbers in the vec. The body is not written yet. Ask the iterator for the total in one line.',
      hint: 'Which method of an iterator adds up all the items? What type does the function promise to return?',
      starter: `fn total(v: &Vec<i32>) -> i32 {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_everything() {
        assert_eq!(total(&vec![1, 2, 3, 4]), 10);
        assert_eq!(total(&Vec::new()), 0);
    }
}
`,
      patch: [['    todo!()\n', '    v.iter().sum()\n']],
    } },
  { part: 'p7', kind: 'exercise-easy', id: 'easy', card: {
      name: 'doubled',
      want: '1 passed',
      goal: 'doubled should return the numbers of the vec, each times 2, as a new Vec. The map is written, but the build stops because nothing gathers the items. Add the missing call.',
      hint: 'The iterator after map still has to be turned into a Vec. Which method does that? Where does the function tell it what to build?',
      starter: `fn doubled(v: &Vec<i32>) -> Vec<i32> {
    v.iter().map(|x| x * 2)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles_each_item() {
        assert_eq!(doubled(&vec![1, 2, 3]), vec![2, 4, 6]);
    }
}
`,
      patch: [['v.iter().map(|x| x * 2)\n', 'v.iter().map(|x| x * 2).collect()\n']],
    } },
  { part: 'p8', kind: 'exercise-easy', id: 'easy', card: {
      name: 'above',
      want: '1 passed',
      goal: 'above keeps only the numbers that are bigger than limit. The closure for filter is not written yet. Fill it in so that it uses limit.',
      hint: 'What does the closure get as its input, and is it a number or a borrow of one? What must it answer for the items you want to keep?',
      starter: `fn above(v: Vec<i32>, limit: i32) -> Vec<i32> {
    v.into_iter().filter(|x| todo!()).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_bigger_ones() {
        assert_eq!(above(vec![3, 8, 5, 12], 5), vec![8, 12]);
    }
}
`,
      patch: [['|x| todo!()', '|x| *x > limit']],
    } },
  { part: 'p9', kind: 'exercise-easy', id: 'easy', card: {
      name: 'build',
      want: '2 passed',
      goal: 'Step 1 of 3. Write the body of Config::build. It gets the program arguments as an iterator of Strings. The first item is the program name, then comes the query, then the file path. If a word is missing it gives back Err("not enough arguments"). No clone anywhere.',
      hint: 'How many times must you call next, and what does each call give? What do you give back when a call gives None?',
      starter: `struct Config {
    query: String,
    file_path: String,
}

impl Config {
    fn build(mut args: impl Iterator<Item = String>) -> Result<Config, &'static str> {
        args.next(); // skip the program name
        todo!()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(list: &[&str]) -> Vec<String> {
        let mut all = Vec::new();
        for item in list {
            all.push(item.to_string());
        }
        all
    }

    #[test]
    fn builds_from_two_words() {
        let config = Config::build(args(&["minigrep", "frog", "poem.txt"]).into_iter()).unwrap();
        assert_eq!("frog", config.query);
        assert_eq!("poem.txt", config.file_path);
    }

    #[test]
    fn too_few_is_an_error() {
        let result = Config::build(args(&["minigrep", "frog"]).into_iter());
        assert!(result.is_err());
    }
}
`,
      patch: [['        todo!()\n', `        let query = match args.next() {
            Some(q) => q,
            None => return Err("not enough arguments"),
        };
        let file_path = match args.next() {
            Some(f) => f,
            None => return Err("not enough arguments"),
        };
        Ok(Config { query, file_path })
`]],
    } },
  { part: 'p10', kind: 'exercise-easy', id: 'easy', card: {
      name: 'total_over',
      want: '2 passed',
      goal: 'Rewrite a for loop as a chain. The loop version is in the comment. Write total_over with filter and sum, so that it gives the same answers. Make the 2 tests pass.',
      hint: 'Which method keeps only some of the items? Which method adds the rest up? Where does the closure get limit from?',
      starter: `// The loop version:
//   let mut total = 0;
//   for n in numbers {
//       if n > limit {
//           total += n;
//       }
//   }
//   total
fn total_over(numbers: Vec<i32>, limit: i32) -> i32 {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_big_ones() {
        assert_eq!(23, total_over(vec![3, 8, 5, 10], 4));
    }

    #[test]
    fn nothing_over_the_limit() {
        assert_eq!(0, total_over(vec![1, 2], 5));
    }
}
`,
      patch: [['    todo!()\n', '    numbers.into_iter().filter(|n| *n > limit).sum()\n']],
    } },
];
