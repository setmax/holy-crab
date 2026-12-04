// Chapter 11 "Testing" (Brown 11.0-11.3). Plan: the chapter plan (private). Shape: see build.js (test: true = compiled with rustc --test).
// Rules: only taught Rust (check-taught.js, map mode, chapter 11), hints are questions, code has no backticks (JS template strings).
const r = String.raw;

// One fixed file for the filter and ignore cards of p7 (plan: "use ONE fixed file"). 9 tests: 2 are ignored, 7 run.
const FL = r`fn add_two(a: i32) -> i32 {
    a + 2
}

fn reach_server() -> bool {
    false
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn add_two_and_two() {
        assert_eq!(4, add_two(2));
    }

    #[test]
    fn add_three_and_two() {
        assert_eq!(5, add_two(3));
    }

    #[test]
    fn one_hundred() {
        assert_eq!(102, add_two(100));
    }

    #[test]
    #[ignore]
    fn expensive_test() {
        assert_eq!(1002, add_two(1000));
    }

    #[test]
    #[ignore = "needs network"]
    fn net_test() {
        assert!(reach_server());
    }
}

#[cfg(test)]
mod network {
    use super::*;

    #[test]
    fn ping() {
        assert_eq!(3, add_two(1));
    }

    #[test]
    fn connect() {
        assert_eq!(4, add_two(2));
    }
}

#[cfg(test)]
mod disk {
    use super::*;

    #[test]
    fn read() {
        assert_eq!(5, add_two(3));
    }

    #[test]
    fn network_cache() {
        assert_eq!(6, add_two(4));
    }
}
`;

// Same shape as FL with other names (the twins use it).
const FL2 = r`fn double(n: i32) -> i32 {
    n * 2
}

fn load_remote() -> bool {
    false
}

#[cfg(test)]
mod checks {
    use super::*;

    #[test]
    fn double_two() {
        assert_eq!(4, double(2));
    }

    #[test]
    fn double_five() {
        assert_eq!(10, double(5));
    }

    #[test]
    fn zero_stays_zero() {
        assert_eq!(0, double(0));
    }

    #[test]
    #[ignore]
    fn double_million() {
        assert_eq!(2000000, double(1000000));
    }

    #[test]
    #[ignore = "needs the remote server"]
    fn remote_test() {
        assert!(load_remote());
    }
}

#[cfg(test)]
mod parse {
    use super::*;

    #[test]
    fn double_one() {
        assert_eq!(2, double(1));
    }

    #[test]
    fn double_ten() {
        assert_eq!(20, double(10));
    }
}

#[cfg(test)]
mod store {
    use super::*;

    #[test]
    fn save() {
        assert_eq!(6, double(3));
    }

    #[test]
    fn double_cache() {
        assert_eq!(8, double(4));
    }
}
`;

module.exports = [
  // ------------------------------------------------------------------ p1  why tests, #[test]
  {
    id: 'p1', brown: '11.0, 11.1', title: 'Why tests, and what #[test] does',
    focus: 'The compiler checks types, not meaning. A test is a function marked #[test]: it fails when it panics. One failing test does not stop the others.',
    hook: {
      id: 'h1', expect: { stdout: '13\n' },
      code: r`fn add_two(x: i32) -> i32 {
    x + 10
}

fn main() {
    println!("{}", add_two(3));
}
`,
      ask: 'The function is called add_two and the compiler accepts it. Read the body. What does the program print, and which tool in Rust would notice that the answer is wrong?',
    },
    worked: [
      { id: 'w1', test: true, expect: { test: { summary: '1 passed; 1 failed', contains: ['tests::adds_two ... ok', 'tests::fails_on_purpose ... FAILED', 'This test fails'] } },
        code: r`fn add_two(x: i32) -> i32 {
    x + 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_two() {
        assert_eq!(add_two(2), 4);
    }

    #[test]
    fn fails_on_purpose() {
        panic!("This test fails");
    }
}
`,
        read: [
          '`#[test]` above a function marks it as a test. The test runner finds every marked function and calls it.',
          'A test passes when it finishes and fails when it panics. `assert_eq!(a, b)` panics when `a` and `b` are different.',
          'One failing test does not stop the others. The report lists each test, then the counts. If any test failed, the whole run counts as failed.',
        ],
        words: [
          ['test', 'A function with `#[test]` above it. The runner calls it and checks that it does not panic.'],
          ['mod tests', 'A module that is only built when you run tests. `use super::*;` lets it see the functions above it.'],
          ['assert_eq!', 'Panics if its two values are not equal. That panic is how a test fails.'],
        ] },
      { id: 'w2', test: true, expect: { test: { summary: '1 passed', notContains: ['main ran'] } },
        code: r`fn main() {
    println!("main ran");
}

#[cfg(test)]
mod tests {
    #[test]
    fn it_runs() {
        assert_eq!(2 + 2, 4);
    }
}
`,
        read: [
          'In a real project you type `cargo test`. It builds a special test program and runs it. On this page the Run tests button does the same.',
          'The test program has its own start: it runs the tests. Your `fn main` is not called, so "main ran" never prints.',
          'The report ends with a line of counts. Here it says 1 passed.',
        ],
        words: [['cargo test', 'The command that builds the test program and runs every test in the project.']] },
    ],
    predict: [
      { id: 'q1', test: true, expect: { test: { summary: '1 passed; 1 failed' } },
        code: r`fn double(x: i32) -> i32 {
    x * 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles_two() {
        assert_eq!(double(2), 4);
    }

    #[test]
    fn doubles_three() {
        assert_eq!(double(3), 7);
    }

    fn doubles_zero() {
        assert_eq!(double(0), 1);
    }
}
`,
        ask: 'This file is run with the test runner. What does the report say?',
        options: ['3 tests ran: 1 passed, 2 failed', '2 tests ran: 1 passed, 1 failed', '3 tests ran: 2 passed, 1 failed', 'It does not compile'], answer: 1,
        say: '`doubles_zero` has no `#[test]` above it, so the runner never calls it. That leaves two tests: `doubles_two` passes and `doubles_three` fails, because 3 * 2 is 6, not 7.',
        twin: {
          id: 'q1t', test: true, expect: { test: { summary: '2 passed; 0 failed' } },
          code: r`fn is_even(n: u32) -> bool {
    n % 2 == 0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn four_is_even() {
        assert_eq!(is_even(4), true);
    }

    #[test]
    fn five_is_odd() {
        assert_eq!(is_even(5), false);
    }

    fn seven_is_even() {
        assert_eq!(is_even(7), true);
    }
}
`,
          ask: 'This file is run with the test runner. What does the report say?',
          options: ['3 tests ran: 2 passed, 1 failed', '2 tests ran: 2 passed, 0 failed', '3 tests ran: 3 passed, 0 failed', '2 tests ran: 1 passed, 1 failed'], answer: 1,
          say: '`seven_is_even` has no `#[test]`, so it is never run. That is why the wrong check inside it cannot fail anything. The two real tests both pass.' } },
    ],
    rules: [
      '`#[test]` marks a test. The name of the function does not matter.',
      'A test fails only by panicking. One failure does not stop the other tests.',
      '`cargo test` builds a test program. Your `fn main` is not run.',
      'A function without `#[test]` is never run, even if it holds a wrong check.',
      '`E0425` = the tests module cannot see a name. Add `use super::*;` inside it.',
    ],
    bug: {
      id: 'b1', title: 'The test that cannot see the function', test: true, expect: 'E0425',
      brief: 'The tests module should check add_two. The compiler stops the test build. Read the error first, then pick the fix.',
      code: r`fn add_two(x: i32) -> i32 {
    x + 2
}

#[cfg(test)]
mod tests {
    #[test]
    fn adds_two() {
        assert_eq!(add_two(2), 4);
    }
}
`,
      options: [
        { label: 'Put `pub` in front of `fn add_two`', patch: [['fn add_two(x', 'pub fn add_two(x']], expect: 'E0425',
          why: '`pub` decides who may look at a name. It does not bring the name into the tests module. The module still has to ask for it.' },
        { label: 'Add `use super::*;` as the first line inside `mod tests`', patch: [['mod tests {\n', 'mod tests {\n    use super::*;\n\n']], expect: { test: { summary: '1 passed' } }, correct: true,
          why: '`mod tests` is a new module, so it starts with no names. `use super::*;` brings in everything from the module above, including `add_two`.' },
        { label: 'Put a second `#[cfg(test)]` above `fn adds_two`', patch: [['    #[test]\n', '    #[cfg(test)]\n    #[test]\n']], expect: 'E0425',
          why: 'The module is already built only for tests. The error is about the name `add_two`, not about when the code is built.' },
        { label: 'Rename the test `adds_two` to `test_add_two`', patch: [['fn adds_two()', 'fn test_add_two()']], expect: 'E0425',
          why: 'The name of a test does not matter. The compiler is complaining about `add_two` inside it.' },
      ],
    },
    sum: {
      ask: 'In your own words: the compiler accepted a wrong function. What does a test add, how does a test fail, and what happens to the other tests when one fails?',
      ref: 'The compiler checks types and borrows, not what the code means, so a wrong answer can compile. A test is a function marked `#[test]` that checks a result. It fails when it panics, for example through `assert_eq!`. The other tests still run, and the report counts passed and failed.',
      points: ['the compiler checks types, a test checks the answer', 'a test fails only by panicking (`#[test]` marks it)', 'one failure does not stop the other tests'],
    },
  },

  // ------------------------------------------------------------------ p2  assert!, assert_eq!, assert_ne!
  {
    id: 'p2', brown: '11.1', title: 'assert!, assert_eq! and assert_ne!',
    focus: 'assert! checks a true/false condition. assert_eq! and assert_ne! compare two values and print both when they fail. They need the type to be comparable and printable.',
    hook: {
      id: 'h2', expect: { panic: 'wrong answer: got 5' },
      code: r`fn add_two(x: i32) -> i32 {
    x + 3
}

fn main() {
    let got = add_two(2);
    if got != 4 {
        panic!("wrong answer: got {}", got);
    }
    println!("ok");
}
`,
      ask: 'This check is written by hand: compare, then panic if it is wrong. What happens when it runs? And how many lines would 50 checks like this need?',
    },
    worked: [
      { id: 'w3', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['left == right', 'left: 5', 'right: 4'] } },
        code: r`fn add_two(x: i32) -> i32 {
    x + 3
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_two() {
        assert_eq!(add_two(2), 4);
    }
}
`,
        read: [
          '`assert_eq!(a, b)` is the whole hand-written check from the hook in one line: it panics when `a` and `b` are not equal.',
          'The report prints both values. `left` is the first one and `right` is the second one. Here the function gave 5, so `left` is 5.',
          'Rust does not use the words "expected" and "actual". The two values can be written in either order.',
        ],
        words: [['left / right', 'The first and the second value you gave to `assert_eq!`, in the order you wrote them.']] },
      { id: 'w4', test: true, expect: { test: { summary: '1 passed; 1 failed', contains: ['assertion failed: is_big(50)'], notContains: ['left:'] } },
        code: r`fn is_big(n: u32) -> bool {
    n > 100
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fifty_is_big() {
        assert!(is_big(50));
    }

    #[test]
    fn five_hundred_is_not_false() {
        assert_ne!(is_big(500), false);
    }
}
`,
        read: [
          '`assert!(condition)` panics when the condition is false. The report only shows the text of the condition, not the values inside it.',
          '`assert_ne!(a, b)` is the opposite of `assert_eq!`: it panics when `a` and `b` ARE equal. Use it when you only know what the answer must not be.',
          'To check that something is false, put `!` in front: `assert!(!is_big(5))`.',
        ],
        words: [['assert!', 'Panics when the condition you give it is false.'], ['assert_ne!', 'Panics when its two values are equal.']] },
    ],
    predict: [
      { id: 'q2', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['left: 4', 'right: 5'] } },
        code: r`fn add_two(x: i32) -> i32 {
    x + 3
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn swapped() {
        assert_eq!(4, add_two(2));
    }
}
`,
        ask: 'The function gives 5. This test lists the 4 first. What does the failure report show?',
        options: ['left: 5 and right: 4', 'left: 4 and right: 5', 'expected: 4 and actual: 5', 'The test passes'], answer: 1,
        say: '`left` is the first value you wrote and `right` is the second. Here the first is 4 and the second is what the function gave, 5. The test still fails; only the order in the report changes.',
        twin: {
          id: 'q2t', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['left: 3', 'right: 4'] } },
          code: r`fn third(x: i32) -> i32 {
    x / 3
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn thirds_nine() {
        assert_eq!(third(9), 4);
    }
}
`,
          ask: 'The function gives 3. This test writes the function call first. What does the failure report show?',
          options: ['left: 4 and right: 3', 'left: 3 and right: 4', 'expected: 4 and actual: 3', 'The test passes'], answer: 1,
          say: 'The function call is written first, so `left` is what it gave, 3. `right` is the 4 written second. The values are different, so the test fails.' } },
      { id: 'q3', test: true, expect: 'E0277',
        code: r`#[derive(PartialEq)]
struct Point {
    x: i32,
    y: i32,
}

fn origin() -> Point {
    Point { x: 0, y: 0 }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn starts_at_origin() {
        assert_eq!(origin(), Point { x: 0, y: 0 });
    }
}
`,
        ask: 'Point can be compared with `==`. Will this test file compile?',
        options: ['It compiles and the test passes', 'It does not compile: Point cannot be printed', 'It does not compile: Point cannot be compared', 'It compiles but the test fails'], answer: 1,
        say: '`assert_eq!` has to print `left` and `right` when they differ. `PartialEq` gives the `==`, but printing with `{:?}` needs `Debug` too. The error is E0277.',
        twin: {
          id: 'q3t', test: true, expect: 'E0369',
          code: r`#[derive(Debug)]
struct Size {
    w: u32,
    h: u32,
}

fn unit() -> Size {
    Size { w: 1, h: 1 }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn is_one_by_one() {
        assert_eq!(unit(), Size { w: 1, h: 1 });
    }
}
`,
          ask: 'Size can be printed. Will this test file compile?',
          options: ['It compiles and the test passes', 'It does not compile: Size cannot be printed', 'It does not compile: Size cannot be compared', 'It compiles but the test fails'], answer: 2,
          say: 'This time `Debug` is there, so printing works. `assert_eq!` still needs `==`, and `Size` has no `PartialEq`. The error is E0369.' } },
    ],
    rules: [
      '`assert!(c)` panics when `c` is false. The report only shows the text of `c`.',
      '`assert_eq!(a, b)` prints `left` (first) and `right` (second). `assert_ne!` panics when they are equal.',
      'Your own types need `#[derive(Debug, PartialEq)]` before `assert_eq!` and `assert_ne!` can use them.',
      '`E0369` = you used `==` on a type with no `PartialEq`.',
      '`E0277` = a type cannot be printed because it has no `Debug`.',
    ],
    bug: {
      id: 'b2', title: 'The order that cannot be compared', test: true, expect: 'E0369',
      brief: 'The test should check the order. The compiler stops the test build. Read the error first, then pick the fix.',
      code: r`struct Order {
    id: u32,
    qty: u32,
}

fn make_order() -> Order {
    Order { id: 1, qty: 2 }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn makes_order() {
        assert_eq!(make_order(), Order { id: 1, qty: 2 });
    }
}
`,
      options: [
        { label: 'Add `#[derive(Clone)]` above the struct', patch: [['struct Order {', '#[derive(Clone)]\nstruct Order {']], expect: 'E0369',
          why: '`Clone` lets you copy a value. It adds neither `==` nor printing, so `assert_eq!` is still stuck.' },
        { label: 'Add `#[derive(Debug, PartialEq)]` above the struct', patch: [['struct Order {', '#[derive(Debug, PartialEq)]\nstruct Order {']], expect: { test: { summary: '1 passed' } }, correct: true,
          why: '`PartialEq` gives `==` and `Debug` lets the report print `left` and `right`. `assert_eq!` needs both.' },
        { label: 'Use `assert!(make_order() == ...)` instead of `assert_eq!`', patch: [['assert_eq!(make_order(), Order { id: 1, qty: 2 });', 'assert!(make_order() == Order { id: 1, qty: 2 });']], expect: 'E0369',
          why: '`assert!` still needs `==`, and the struct has no `PartialEq`. Only the macro name changed.' },
        { label: 'Add `#[derive(Debug)]` above the struct', patch: [['struct Order {', '#[derive(Debug)]\nstruct Order {']], expect: 'E0369',
          why: '`Debug` fixes the printing. The comparison with `==` is still missing, so the error stays.' },
      ],
    },
    sum: {
      ask: 'In your own words: when would you pick assert!, assert_eq! or assert_ne!, and what two things must your own type have for assert_eq! to compile?',
      ref: '`assert!` takes a true/false condition and only shows the condition text when it fails. `assert_eq!` compares two values and prints `left` and `right`, so it gives a better report. `assert_ne!` checks that two values are not equal. A type used in `assert_eq!` needs `PartialEq` for `==` and `Debug` to be printed.',
      points: ['`assert!` = a condition; `assert_eq!`/`assert_ne!` = compare two values and show both', 'the report shows `left` and `right`, in the order written', 'the type needs `PartialEq` (compare) and `Debug` (print)'],
    },
  },
  // ------------------------------------------------------------------ p3  custom failure messages
  {
    id: 'p3', brown: '11.1', title: 'Custom failure messages',
    focus: 'A failing assert! shows only the text of the condition. You can add your own message after the condition, written like println!, to show the value. With assert_eq! the message is added to the report; left and right stay.',
    hook: {
      id: 'h3', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['assertion failed: result.contains("Carol")'], notContains: ['Hello!'] } },
      code: r`fn greeting(name: &str) -> String {
    String::from("Hello!")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greets_carol() {
        let result = greeting("Carol");
        assert!(result.contains("Carol"));
    }
}
`,
      ask: 'The test fails and the report shows the line above. Can you tell from the report what greeting gave back? What would you want the report to show?',
    },
    worked: [
      { id: 'w5', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ["Greeting did not contain the name, value was 'Hello!'"] } },
        code: r`fn greeting(name: &str) -> String {
    String::from("Hello!")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greets_carol() {
        let result = greeting("Carol");
        assert!(
            result.contains("Carol"),
            "Greeting did not contain the name, value was '{}'",
            result
        );
    }
}
`,
        read: [
          'Everything after the condition is the message. It works like `println!`: a text in quotes, with `{}` where a value goes, then the values.',
          'The message is only built when the check fails. A passing test pays nothing for it.',
          'Now the report shows the real value, `Hello!`, and the bug is easy to see: the name is missing.',
        ],
        words: [['failure message', 'Text you add after the condition. It is printed in the report when the check fails.']] },
      { id: 'w6', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['failed: input was 2', 'left: 5', 'right: 4'] } },
        code: r`fn add_two(x: i32) -> i32 {
    x + 3
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_two() {
        assert_eq!(add_two(2), 4, "input was {}", 2);
    }
}
`,
        read: [
          'In `assert_eq!` the message goes after the two values: `assert_eq!(a, b, "text {}", x)`.',
          'The message does not replace anything. It is added after the word `failed:`, and `left` and `right` are still printed.',
          'Use the message for what the report cannot know: the input, the case, the reason you wrote the check.',
        ] },
    ],
    predict: [
      { id: 'q4', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['failed: input 4', 'left: 16', 'right: 15'] } },
        code: r`fn square(n: i32) -> i32 {
    n * n
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn squares() {
        let cases = [(2, 4), (3, 9), (4, 15)];
        for (n, want) in cases {
            assert_eq!(square(n), want, "input {}", n);
        }
    }
}
`,
        ask: 'The loop checks three cases. The last one is wrong on purpose: 4 squared is 16, not 15. What does the failure report show?',
        options: [
          'failed: input 4, then left: 16 and right: 15',
          'Only the text input 4, and no left or right',
          'failed: input 3, then left: 9 and right: 9',
          'The test passes, because two of the three cases are right',
        ], answer: 0,
        say: 'The loop stops at the first case that fails. That is the third one, so the message says input 4. `left` is 16 and `right` is 15. The message is added to the report; it does not replace `left` and `right`.',
        twin: {
          id: 'q4t', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['failed: input 5', 'left: 10', 'right: 11'] } },
          code: r`fn double(n: i32) -> i32 {
    n * 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles() {
        let cases = [(1, 2), (5, 11), (6, 12)];
        for (n, want) in cases {
            assert_eq!(double(n), want, "input {}", n);
        }
    }
}
`,
          ask: 'The loop checks three cases and one of them is wrong on purpose. What does the failure report show?',
          options: [
            'failed: input 5, then left: 10 and right: 11',
            'failed: input 6, then left: 12 and right: 12',
            'Only the text input 5, and no left or right',
            'The test passes, because the last case is right',
          ], answer: 0,
          say: 'The first case is right. The second one, input 5, gives 10 but the table says 11, so the loop stops there. The message shows the input and the report keeps `left: 10` and `right: 11`. The third case is never reached.' } },
    ],
    rules: [
      'After the condition, extra arguments work like `println!`: a text in quotes, then the values for the `{}` holes.',
      'The first extra argument must be quoted text. A variable on its own is an error.',
      'In `assert_eq!` the message comes after the two values and is added after `failed:`; `left` and `right` stay.',
      'In a loop, put the case in the message. The loop stops at the first failure, and you must know which case it was.',
      '`format argument must be a string literal` = the first extra argument was a variable, not quoted text.',
    ],
    bug: {
      id: 'b3', title: 'The message that is not text', test: true, expect: 'err:format argument must be a string literal',
      brief: 'The test should print the value when it fails. The compiler stops the test build. Read the error first, then pick the fix.',
      code: r`fn greeting(name: &str) -> String {
    format!("Hello, {}!", name)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greets_carol() {
        let result = greeting("Carol");
        assert!(result.contains("Carol"), result);
    }
}
`,
      options: [
        { label: 'Wrap the value: `format!("{}", result)`', patch: [['assert!(result.contains("Carol"), result);', 'assert!(result.contains("Carol"), format!("{}", result));']], expect: 'err:format argument must be a string literal',
          why: '`format!` gives back a `String`, and the message still has to be quoted text written in the source. The error stays.' },
        { label: 'Quote the text and pass the value: `"{}", result`', patch: [['assert!(result.contains("Carol"), result);', 'assert!(result.contains("Carol"), "{}", result);']], expect: { test: { summary: '1 passed' } }, correct: true,
          why: 'The first extra argument is now quoted text with a `{}` hole, and `result` fills the hole. If the check fails, the report shows the value.' },
        { label: 'Put the name in quotes: `"result"`', patch: [['assert!(result.contains("Carol"), result);', 'assert!(result.contains("Carol"), "result");']], expect: { test: { summary: '1 passed' } },
          why: 'It compiles, but the report would print the word result, not the value inside it. There is no `{}` hole to fill.' },
        { label: 'Call `result.to_string()` as the message', patch: [['assert!(result.contains("Carol"), result);', 'assert!(result.contains("Carol"), result.to_string());']], expect: 'err:format argument must be a string literal',
          why: 'A method call is not quoted text either. The first extra argument must be written as a string literal.' },
      ],
    },
    sum: {
      ask: 'In your own words: how do you add a message to an assert, and what should a good message tell the reader?',
      ref: 'After the condition (or after the two values in `assert_eq!`) you add quoted text with `{}` holes and then the values, like `println!`. The first extra argument must be quoted text. The message is added to the report, and `left` and `right` are still printed. A good message gives the input or the case, and the value the code produced, so you know what went wrong without running it again.',
      points: ['extra arguments work like `println!`: quoted text with `{}`, then values', 'the first extra argument must be quoted text, not a variable', 'the message is added; `left` and `right` are still shown', 'say the input or the case, so a failure in a loop can be found'],
    },
  },
  // ------------------------------------------------------------------ p4  should_panic
  {
    id: 'p4', brown: '11.1', title: 'Checking for panics with should_panic',
    focus: 'Some functions must panic on bad input. A test marked #[should_panic] passes only when the code panics. A plain #[should_panic] passes on any panic, so add expected = "text" to match the right one.',
    hook: {
      id: 'h4', expect: { panic: 'percent must be at most 100, got 150' },
      code: r`fn percent(n: u32) -> u32 {
    if n > 100 {
        panic!("percent must be at most 100, got {}", n);
    }
    n
}

fn main() {
    println!("{}", percent(50));
    println!("{}", percent(150));
}
`,
      ask: 'This function refuses a number above 100 by panicking. What does the program print before it stops? A test fails when the code panics, so how could a test check that the function panics when it should?',
    },
    worked: [
      { id: 'w7', test: true, expect: { test: { summary: '1 passed; 1 failed', contains: ['tests::rejects_150 - should panic ... ok', 'tests::accepts_50 - should panic ... FAILED', 'test did not panic as expected'] } },
        code: r`fn percent(n: u32) -> u32 {
    if n > 100 {
        panic!("percent must be at most 100, got {}", n);
    }
    n
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic]
    fn rejects_150() {
        percent(150);
    }

    #[test]
    #[should_panic]
    fn accepts_50() {
        percent(50);
    }
}
`,
        read: [
          '`#[should_panic]` goes next to `#[test]`. It turns the test around: the test now passes when the code panics.',
          '`rejects_150` panics, so it passes. The report marks it `should panic`.',
          '`accepts_50` does not panic, so it fails with `test did not panic as expected`. No panic is a failure.',
        ],
        words: [['should_panic', 'An attribute that makes a test pass when the code panics, and fail when it does not.']] },
      { id: 'w8', test: true, expect: { test: { summary: '1 passed; 1 failed', contains: ['tests::right_text - should panic ... ok', 'tests::wrong_case - should panic ... FAILED', 'panic did not contain expected string'] } },
        code: r`fn percent(n: u32) -> u32 {
    if n > 100 {
        panic!("percent must be at most 100, got {}", n);
    }
    n
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic(expected = "got 150")]
    fn right_text() {
        percent(150);
    }

    #[test]
    #[should_panic(expected = "Percent")]
    fn wrong_case() {
        percent(150);
    }
}
`,
        read: [
          '`expected = "text"` checks the panic message. The test passes only if the message contains that text.',
          'The text is a part of the message, and it can include a value like `got 150`. Capital letters count: `Percent` is not in the message.',
          'Without `expected`, any panic passes. With it, only the panic you meant to test can pass.',
        ],
        words: [['expected', 'The text the panic message must contain. It is a substring, and capital letters matter.']] },
    ],
    predict: [
      { id: 'q5', test: true, expect: { test: { summary: '1 passed', contains: ['tests::rejects_bad_input - should panic ... ok'] } },
        code: r`fn percent(n: u32) -> u32 {
    if n > 100 {
        panic!("percent must be at most 100, got {}", n);
    }
    n
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic]
    fn rejects_bad_input() {
        let v: Vec<u32> = Vec::new();
        percent(v[0]);
    }
}
`,
        ask: 'This test is meant to check that percent rejects a bad number. But the vector is empty. What does the report show?',
        options: [
          'The test passes: it panicked, and a plain should_panic accepts any panic',
          'The test fails: the panic did not come from percent',
          'The test fails: the test did not panic as expected',
          'The test file does not compile',
        ], answer: 0,
        say: '`v[0]` panics first, with an index error, and percent is never called. A plain `#[should_panic]` only asks for some panic, so the test passes for the wrong reason. `expected = "..."` would catch this.',
        twin: {
          id: 'q5t', test: true, expect: { test: { summary: '1 passed', contains: ['tests::odd_is_rejected - should panic ... ok'] } },
          code: r`fn half(n: u32) -> u32 {
    if n % 2 == 1 {
        panic!("odd number: {}", n);
    }
    n / 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic]
    fn odd_is_rejected() {
        let items: Vec<u32> = Vec::new();
        half(items[2]);
    }
}
`,
          ask: 'This test is meant to check that half rejects an odd number. What does the report show?',
          options: [
            'The test fails: the panic message is not odd number',
            'The test passes: it panicked, and the test only asks for some panic',
            'The test fails: half was never called',
            'The test file does not compile: items has no element 2',
          ], answer: 1,
          say: '`items[2]` panics before half is called. The test never reaches the code it is about, but a plain `#[should_panic]` is happy with any panic, so it passes.' } },
    ],
    rules: [
      '`#[should_panic]` goes next to `#[test]`. The test passes only when the code panics.',
      'No panic means the test fails: `test did not panic as expected`.',
      'A plain `#[should_panic]` passes on any panic, even one from a different bug.',
      '`expected = "text"` must be a part of the panic message. Capital letters count.',
      'Pick a part of the message that only the right panic has.',
    ],
    bug: {
      id: 'b4', title: 'The expected text without quotes', test: true, expect: 'err:expected unsuffixed literal',
      brief: 'The test should only pass when the message mentions percent. The compiler stops the test build. Read the error first, then pick the fix.',
      code: r`fn percent(n: u32) -> u32 {
    if n > 100 {
        panic!("percent must be at most 100, got {}", n);
    }
    n
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic(expected = percent)]
    fn rejects_150() {
        percent(150);
    }
}
`,
      options: [
        { label: 'Use a colon: `expected: "percent"`', patch: [['expected = percent', 'expected: "percent"']], expect: 'err:expected one of',
          why: 'The attribute wants `=` between the name and the text. A colon is a different error.' },
        { label: 'Put the text in double quotes: `expected = "percent"`', patch: [['expected = percent', 'expected = "percent"']], expect: { test: { summary: '1 passed' } }, correct: true,
          why: 'The text is a string now, written in double quotes. The message contains `percent`, so the test passes.' },
        { label: 'Use single quotes: `expected = \'percent\'`', patch: [['expected = percent', "expected = 'percent'"]], expect: 'err:character literal',
          why: 'Single quotes are for one character. A word needs double quotes.' },
        { label: 'Leave out the name: `should_panic("percent")`', patch: [['expected = percent', '"percent"']], expect: { test: { summary: '1 passed' } },
          why: 'It builds, but without `expected =` the text is not used. Rust only warns, and the test passes on any panic.' },
      ],
    },
    sum: {
      ask: 'In your own words: why is a plain #[should_panic] weak, and how do you make it strict?',
      ref: 'A plain `#[should_panic]` passes when the code panics for any reason, so a different bug can make it pass. `expected = "text"` makes it strict: the panic message must contain that text, with the same capital letters. If the code does not panic at all, the test fails. Pick a part of the message that only the right panic has.',
      points: ['a plain `#[should_panic]` passes on any panic', 'the test fails when there is no panic', '`expected = "text"` must be a part of the message, with the same capitals', 'choose text that only the right panic has'],
    },
  },
  // ------------------------------------------------------------------ p5  tests that return Result
  {
    id: 'p5', brown: '11.1', title: 'Tests that return Result',
    focus: 'A test can return Result<(), E> instead of (). Then it can use ? , it passes on Ok(()) and fails on Err. The error type must be printable. A test that returns Result cannot use should_panic.',
    hook: {
      id: 'h5', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['ParseIntError { kind: InvalidDigit }'] } },
      code: r`fn parse_number(s: &str) -> Result<i32, std::num::ParseIntError> {
    s.parse()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_word() {
        let n = parse_number("forty-two").unwrap();
        assert_eq!(n, 42);
    }
}
`,
      ask: 'In a normal function you would write `?` after a call that gives a Result. This test uses `.unwrap()` instead. When the parse fails, does the report help you? What would you like the test to do instead?',
    },
    worked: [
      { id: 'w9', test: true, expect: { test: { summary: '1 passed; 1 failed', contains: ['tests::parses_number ... ok', 'tests::parses_word ... FAILED', 'Error: ParseIntError { kind: InvalidDigit }'], notContains: ['panicked at'] } },
        code: r`fn parse_number(s: &str) -> Result<i32, std::num::ParseIntError> {
    s.parse()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_number() -> Result<(), std::num::ParseIntError> {
        let n = parse_number("42")?;
        assert_eq!(n, 42);
        Ok(())
    }

    #[test]
    fn parses_word() -> Result<(), std::num::ParseIntError> {
        let n = parse_number("forty-two")?;
        assert_eq!(n, 42);
        Ok(())
    }
}
`,
        read: [
          'A test can return `Result<(), E>`. Now `?` works inside it, as in any function that returns a Result.',
          'The test passes when it returns `Ok(())` and fails when it returns an `Err`. `parses_word` fails here: the `?` returns the `Err` early.',
          'The report prints `Error:` and the error value. It does not say `panicked at`, because nothing panicked.',
        ],
        words: [['Result test', 'A test whose return type is `Result<(), E>`. `Ok(())` means pass and `Err` means fail.']] },
      { id: 'w10', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['Error: "add_two(2) did not give 4"'] } },
        code: r`fn add_two(x: i32) -> i32 {
    x + 3
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_two() -> Result<(), String> {
        if add_two(2) == 4 {
            Ok(())
        } else {
            Err(String::from("add_two(2) did not give 4"))
        }
    }
}
`,
        read: [
          'The error type can be any type you like. Here it is a `String`, and you choose the text.',
          'A failing test prints the error with `{:?}`. That is why the text has quotes in the report.',
          'So the error type needs `Debug`. `String` and the error types of the standard library already have it.',
        ] },
    ],
    predict: [
      { id: 'q6', test: true, expect: 'E0277',
        code: r`fn parse_number(s: &str) -> Result<i32, std::num::ParseIntError> {
    s.parse()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_forty_two() {
        let n = parse_number("42")?;
        assert_eq!(n, 42);
    }
}
`,
        ask: 'This test uses `?`, but it has no return type. Will this test file compile?',
        options: [
          'It compiles and the test passes',
          'It does not compile: `?` needs a function that returns a Result',
          'It compiles, but the test panics when the parse fails',
          'It does not compile: `parse_number` returns the wrong type',
        ], answer: 1,
        say: 'A test with no return type returns `()`. The `?` operator wants to return an `Err` early, and `()` cannot hold one. The error is E0277. Add `-> Result<(), ...>` and `Ok(())` at the end.',
        twin: {
          id: 'q6t', test: true, expect: 'E0277',
          code: r`fn parse_age(s: &str) -> Result<u8, std::num::ParseIntError> {
    s.parse()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn age_is_thirty() {
        assert_eq!(parse_age("30")?, 30);
    }
}
`,
          ask: 'The `?` is inside the assert this time, and the test has no return type. Will this test file compile?',
          options: [
            'It compiles and the test passes',
            'It compiles, but the test fails because of the `?`',
            'It does not compile: `parse_age` returns the wrong type',
            'It does not compile: `?` needs a function that returns a Result',
          ], answer: 3,
          say: 'It does not matter where the `?` sits. The function it is in returns `()`, and `?` needs a `Result` to return into. The error is E0277.' } },
    ],
    rules: [
      'A test may return `Result<(), E>`: `Ok(())` passes, `Err` fails, and the report prints `Error: ...`.',
      '`E0277` = you used `?` in a function that does not return a Result. Give the test a return type.',
      'The error type must have `Debug`, because the report prints it.',
      '`#[should_panic]` does not work on a test that returns a Result.',
      'To check that a call gives an `Err`, do not use `?`. Use `assert!(f(0).is_err())`.',
    ],
    bug: {
      id: 'b5', title: 'A Result test that must panic', test: true, expect: 'err:must return',
      brief: 'The test should check that check(0) is rejected. The compiler stops the test build. Read the error first, then pick the fix.',
      code: r`fn check(n: i32) -> Result<i32, String> {
    if n == 0 {
        Err(String::from("zero"))
    } else {
        Ok(n)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic]
    fn rejects_zero() -> Result<(), String> {
        check(0)?;
        Ok(())
    }
}
`,
      options: [
        { label: 'Add the text: `#[should_panic(expected = "zero")]`', patch: [['#[should_panic]', '#[should_panic(expected = "zero")]']], expect: 'err:must return',
          why: 'The error is about the return type, not about the attribute text. A test with `should_panic` must return `()`.' },
        { label: 'Delete `#[should_panic]` and keep the `?`', patch: [['    #[should_panic]\n', '']], expect: { test: { summary: '0 passed; 1 failed', contains: ['Error: "zero"'] } },
          why: 'It builds, but the `?` returns the `Err`, and an `Err` fails the test. It fails on the very thing you want to see.' },
        { label: 'Delete `should_panic` and the Result, and check with `assert!(check(0).is_err());`', patch: [['    #[should_panic]\n    fn rejects_zero() -> Result<(), String> {\n        check(0)?;\n        Ok(())\n    }', '    fn rejects_zero() {\n        assert!(check(0).is_err());\n    }']], expect: { test: { summary: '1 passed' } }, correct: true,
          why: '`is_err()` gives true when the call returns an `Err`. The test returns `()`, nothing panics, and it passes because the bad input is rejected.' },
        { label: 'Change the return type to `Result<(), i32>`', patch: [['-> Result<(), String> {\n        check(0)?;', '-> Result<(), i32> {\n        check(0)?;']], expect: 'err:must return',
          why: 'The return type was never the problem. `should_panic` accepts only a test that returns `()`, whatever the error type is.' },
      ],
    },
    sum: {
      ask: 'In your own words: when does a test that returns Result fail, what does it let you write, and how do you check that a call returns an Err?',
      ref: 'A test that returns `Result<(), E>` passes on `Ok(())` and fails on `Err`. The report prints the error with Debug, so `E` needs `Debug`. It lets you use `?` inside the test instead of `unwrap`. It cannot be combined with `#[should_panic]`. To check that a call gives an `Err`, do not use `?`; use `assert!(f(x).is_err())`.',
      points: ['an `Err` fails the test and is printed with `Debug`', 'it lets you use `?` in the test', 'no `#[should_panic]` on a test that returns a Result', 'check an `Err` with `is_err()`, not with `?`'],
    },
  },
  // ------------------------------------------------------------------ p6  tests run at the same time, and the `--`
  {
    id: 'p6', brown: '11.2', title: 'Tests run at the same time',
    focus: 'cargo test runs the tests at the same time, in no promised order. Tests that share a value can fail together though each passes alone. --test-threads=1 only hides this. Flags after -- go to the test program.',
    hook: {
      id: 'h6', test: true, expect: { test: { summary: '1 passed; 1 failed', contains: ['tests::reads_first_id ... ok', 'tests::reads_first_id_again ... FAILED', 'left: 2'] } },
      code: r`use std::sync::atomic::{AtomicU32, Ordering};

static COUNTER: AtomicU32 = AtomicU32::new(0);

fn next_id() -> u32 {
    COUNTER.fetch_add(1, Ordering::SeqCst) + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_first_id() {
        assert_eq!(next_id(), 1);
    }

    #[test]
    fn reads_first_id_again() {
        assert_eq!(next_id(), 1);
    }
}
`,
      ask: '{{early:static-item}} Here the counter is a `static`, so both tests use the same counter. Each test asks for the first id. If you ran only one of them, it would pass. Both are in the file, and one of them fails. Why?',
    },
    worked: [
      { id: 'w11', test: true, args: [], expect: { test: { summary: '1 passed; 1 failed' } },
        code: r`use std::sync::atomic::{AtomicU32, Ordering};

static COUNTER: AtomicU32 = AtomicU32::new(0);

fn next_id() -> u32 {
    COUNTER.fetch_add(1, Ordering::SeqCst) + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_first_id() {
        assert_eq!(next_id(), 1);
    }

    #[test]
    fn reads_first_id_again() {
        assert_eq!(next_id(), 1);
    }
}
`,
        read: [
          '{{early:static-item}} This is the same file. This time the tests run the way `cargo test` runs them by default: all at the same time.',
          'The counter gives 1 to one test and 2 to the other. Exactly one test fails, but which one can change from run to run.',
          'The bug is not the order. Both tests use one shared counter. Running them one by one only hides it.',
        ],
        words: [['AtomicU32', 'A whole number that can be changed safely by code that runs at the same time. `fetch_add(1, ...)` adds 1 and gives back the old value.'], ['shared state', 'A value that more than one test reads or changes.']] },
      { id: 'w12', test: true, args: [], expect: { test: { summary: '2 passed' } },
        code: r`use std::sync::atomic::{AtomicU32, Ordering};

fn next_id(counter: &AtomicU32) -> u32 {
    counter.fetch_add(1, Ordering::SeqCst) + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_first_id() {
        let counter = AtomicU32::new(0);
        assert_eq!(next_id(&counter), 1);
    }

    #[test]
    fn reads_first_id_again() {
        let counter = AtomicU32::new(0);
        assert_eq!(next_id(&counter), 1);
    }
}
`,
        read: [
          'The function now gets the counter as a parameter. Each test makes its own counter, so nothing is shared.',
          'Run at the same time, both tests pass, every time. They cannot disturb each other.',
          'This is the real fix: no shared state. The flag `--test-threads=1` would give the same green, but it hides the problem instead of removing it.',
        ] },
    ],
    predict: [
      { id: 'q7', test: true, args: [], expect: { test: { summary: '1 passed; 2 failed' } },
        code: r`use std::sync::atomic::{AtomicU32, Ordering};

static COUNTER: AtomicU32 = AtomicU32::new(0);

fn next_id() -> u32 {
    COUNTER.fetch_add(1, Ordering::SeqCst) + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn user_a() {
        assert_eq!(next_id(), 1);
    }

    #[test]
    fn user_b() {
        assert_eq!(next_id(), 1);
    }

    #[test]
    fn user_c() {
        assert_eq!(next_id(), 1);
    }
}
`,
        ask: '{{early:static-item}} There are three tests, and all of them use the same counter. The file runs the default way, all tests at the same time. How many tests fail?',
        options: [
          'None: each test passes when it runs alone',
          'One: only the first test in the file fails',
          'Two, but which two can change from run to run',
          'All three fail',
        ], answer: 2,
        say: 'The counter gives out 1 only once. One test gets it and passes, and the other two get 2 and 3. The count is always the same, but which test gets the 1 depends on timing.',
        twin: {
          id: 'q7t', test: true, args: [], expect: { test: { summary: '1 passed; 3 failed' } },
          code: r`use std::sync::atomic::{AtomicU32, Ordering};

static NEXT: AtomicU32 = AtomicU32::new(0);

fn ticket() -> u32 {
    NEXT.fetch_add(1, Ordering::SeqCst) + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn t1() {
        assert_eq!(ticket(), 1);
    }

    #[test]
    fn t2() {
        assert_eq!(ticket(), 1);
    }

    #[test]
    fn t3() {
        assert_eq!(ticket(), 1);
    }

    #[test]
    fn t4() {
        assert_eq!(ticket(), 1);
    }
}
`,
          ask: '{{early:static-item}} Now there are four tests and one shared counter. The run is the default one, all tests at the same time. How many tests fail?',
          options: [
            'None: each test passes when it runs alone',
            'One: only the last test in the file fails',
            'Three, but which three can change from run to run',
            'All four fail',
          ], answer: 2,
          say: 'One test gets the 1 and passes. The other three get 2, 3 and 4. The counts stay the same on every run. The names of the failing tests can change.' } },
      { id: 'q8', test: true, args: ['--test-threads=1'], expect: { test: { summary: '1 passed; 1 failed', contains: ['tests::a_is_written_second ... ok', 'tests::b_is_written_first ... FAILED'] } },
        code: r`use std::sync::atomic::{AtomicU32, Ordering};

static COUNTER: AtomicU32 = AtomicU32::new(0);

fn next_id() -> u32 {
    COUNTER.fetch_add(1, Ordering::SeqCst) + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn b_is_written_first() {
        assert_eq!(next_id(), 1);
    }

    #[test]
    fn a_is_written_second() {
        assert_eq!(next_id(), 1);
    }
}
`,
        ask: '{{early:static-item}} The file is run with `cargo test -- --test-threads=1`: one test at a time, in the order of their names. Which test fails?',
        options: [
          '`a_is_written_second`',
          'Both tests',
          'Neither: one at a time, no test can disturb another',
          '`b_is_written_first`',
        ], answer: 3,
        say: 'With one test at a time the order is the order of the names, not the order in the file. `a_is_written_second` runs first and gets the 1. `b_is_written_first` runs next and gets 2, so it fails. One at a time does not remove the shared counter. It only decides who loses.',
        twin: {
          id: 'q8t', test: true, args: ['--test-threads=1'], expect: { test: { summary: '1 passed; 1 failed', contains: ['tests::c_written_second ... ok', 'tests::m_written_first ... FAILED'] } },
          code: r`use std::sync::atomic::{AtomicU32, Ordering};

static TICKETS: AtomicU32 = AtomicU32::new(0);

fn ticket() -> u32 {
    TICKETS.fetch_add(1, Ordering::SeqCst) + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn m_written_first() {
        assert_eq!(ticket(), 1);
    }

    #[test]
    fn c_written_second() {
        assert_eq!(ticket(), 1);
    }
}
`,
          ask: '{{early:static-item}} Same flag: `cargo test -- --test-threads=1`. The test `m_written_first` is above `c_written_second` in the file. Which test fails?',
          options: [
            '`m_written_first`, because it is written first',
            '`c_written_second`',
            'Both tests',
            'Neither test',
          ], answer: 0,
          say: 'The names decide: `c_written_second` comes first in the alphabet, so it runs first and gets the 1. Then `m_written_first` gets 2 and fails. The position in the file does not matter.' } },
    ],
    codes: [
      '`E0594` = you cannot change a `static` that is not `mut`.',
      '`E0133` = a `static mut` may not be changed in ordinary code. {{early:static-item}}',
      '`E0067` = you cannot assign to a `const`.',
    ],
    rules: [
      'Tests run at the same time by default, in no promised order.',
      'A value that tests share (a `static`, a file) can break them. Each test passes alone and they fail together.',
      '`cargo test -- --test-threads=1` runs one test at a time, in the order of the names. It hides the problem. It does not fix it.',
      'In `cargo test add -- --test-threads=1`, cargo reads `add`. The test program reads what comes after `--`.',
      'The real fix: no shared state. Give each test its own value.',
    ],
    bug: {
      id: 'b6', title: 'A counter that the tests share', test: true, args: [], expect: 'E0594',
      brief: '{{early:static-item}} The counter must give 1 to each test, in any order. The build stops at `COUNTER += 1`. Read the error first. Then pick the fix that makes both tests pass when they run at the same time.',
      code: r`static COUNTER: u32 = 0;

fn next_id() -> u32 {
    COUNTER += 1;
    COUNTER
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_user() {
        assert_eq!(next_id(), 1);
    }

    #[test]
    fn second_user() {
        assert_eq!(next_id(), 1);
    }
}
`,
      options: [
        { label: 'Make the counter changeable: `static mut COUNTER`', patch: [['static COUNTER', 'static mut COUNTER']], expect: 'E0133',
          why: 'Rust still stops the build (E0133): a `static mut` may not be changed in ordinary code. And even if it were allowed, the counter would still be shared.' },
        { label: 'Give each test its own counter and pass it in: `next_id(&mut counter)`', patch: [
          ['static COUNTER: u32 = 0;\n\nfn next_id() -> u32 {\n    COUNTER += 1;\n    COUNTER\n}', 'fn next_id(counter: &mut u32) -> u32 {\n    *counter += 1;\n    *counter\n}'],
          ['fn first_user() {\n        assert_eq!(next_id(), 1);', 'fn first_user() {\n        let mut counter = 0;\n        assert_eq!(next_id(&mut counter), 1);'],
          ['fn second_user() {\n        assert_eq!(next_id(), 1);', 'fn second_user() {\n        let mut counter = 0;\n        assert_eq!(next_id(&mut counter), 1);'],
        ], expect: { test: { summary: '2 passed' } }, correct: true,
          why: 'Nothing is shared now. Each test has its own counter, so the tests cannot disturb each other, in any order and at the same time.' },
        { label: 'Use an `AtomicU32` for the counter and keep it `static`', patch: [
          ['static COUNTER: u32 = 0;\n\nfn next_id() -> u32 {\n    COUNTER += 1;\n    COUNTER\n}', 'use std::sync::atomic::{AtomicU32, Ordering};\n\nstatic COUNTER: AtomicU32 = AtomicU32::new(0);\n\nfn next_id() -> u32 {\n    COUNTER.fetch_add(1, Ordering::SeqCst) + 1\n}'],
        ], expect: { test: { summary: '1 passed; 1 failed' } },
          why: 'It builds, but the counter is still shared. One test gets 1 and the other gets 2, so one test still fails. The compiler is happy, the design is not.' },
        { label: 'Use `const COUNTER: u32 = 0;` instead of `static`', patch: [['static COUNTER', 'const COUNTER']], expect: 'E0067',
          why: 'A `const` is a fixed value. You cannot assign to it (E0067), so the build still stops.' },
      ],
    },
    sum: {
      ask: 'In your own words: why can tests that each pass alone fail together, what does `--test-threads=1` do, and what is the real fix?',
      ref: 'Tests run at the same time by default. If they share a value, such as a `static` counter or a file, they can disturb each other, so each test passes alone and they fail together. `--test-threads=1` makes the tests run one at a time, in the order of their names. That hides the problem but does not remove it. The real fix is no shared state: give each test its own value. Flags after `--` go to the test program, not to cargo.',
      points: ['the tests run at the same time by default', 'a shared value (static, file) can make them fail together', '`--test-threads=1` hides the problem, it does not fix it', 'the real fix is no shared state: one value per test'],
    },
  },
  // ------------------------------------------------------------------ p7  output, filters, #[ignore]
  {
    id: 'p7', brown: '11.2', title: 'Output, filters and ignored tests',
    focus: 'The test program hides what passing tests print, runs only the tests whose full name contains your filter, and skips tests marked #[ignore] unless you ask. Each of these is a flag after --.',
    hook: {
      id: 'h7', test: true, expect: { test: { summary: '7 passed; 0 failed; 2 ignored', contains: ['tests::net_test ... ignored, needs network', 'network::ping ... ok'] } },
      code: FL,
      ask: 'This file has 9 tests, and the summary says `7 passed; 0 failed; 2 ignored`. Look at the two attributes `#[ignore]` and `#[ignore = "needs network"]`. Where did those two tests go? And what do you type right after `cargo test` to run only the tests that belong to `network`?',
    },
    worked: [
      { id: 'w13', test: true, args: ['--test-threads=1', '--show-output'], expect: { test: { summary: '1 passed; 1 failed', contains: ['I got the value 4', 'I got the value 8', 'successes:'] } },
        code: r`fn prints_and_returns_10(a: i32) -> i32 {
    println!("I got the value {a}");
    10
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn this_test_will_pass() {
        let value = prints_and_returns_10(4);
        assert_eq!(10, value);
    }

    #[test]
    fn this_test_will_fail() {
        let value = prints_and_returns_10(8);
        assert_eq!(5, value);
    }
}
`,
        read: [
          'The test program catches what the tests print. A test that fails shows its output in the report, so `I got the value 8` is always there.',
          'A test that passes keeps its output hidden. This run used the flag `-- --show-output`, so `I got the value 4` is shown too, in a `successes:` section.',
          'Without the flag you would see only the line of the failing test.',
        ],
        words: [['--show-output', 'A flag for the test program. It also prints what the passing tests printed.'], ['hidden output', 'What a passing test prints is held back by the test program, not sent to the screen.']] },
      { id: 'w14', test: true, args: ['--test-threads=1', 'network'], expect: { test: { summary: '3 passed; 0 failed; 0 ignored; 0 measured; 6 filtered out', contains: ['disk::network_cache ... ok', 'network::ping ... ok'], notContains: ['tests::add_two_and_two'] } },
        code: FL,
        read: [
          'The same file as before. This time the run is `cargo test network`: the word `network` is a filter.',
          'A filter is a piece of the full test name. The full name is the module path and the name together, like `disk::network_cache`.',
          'So 3 tests run, not 2. `disk::network_cache` has `network` in its name too. The other 6 are counted as `filtered out`.',
        ],
        words: [['filter', 'Text after `cargo test`. Only tests whose full name contains it run.'], ['full name', 'The module path, then `::`, then the test name.']] },
      { id: 'w15', test: true, args: ['--test-threads=1', '--ignored'], expect: { test: { summary: '1 passed; 1 failed; 0 ignored; 0 measured; 7 filtered out', contains: ['tests::expensive_test ... ok', 'tests::net_test ... FAILED'] } },
        code: FL,
        read: [
          'Again the same file. The run is `cargo test -- --ignored`: only the tests marked `#[ignore]` run.',
          '`expensive_test` passes. `net_test` fails, because `reach_server()` gives `false` here. The other 7 tests are `filtered out`.',
          'A plain run skips the ignored tests but still builds them. A test marked ignored is a promise: run me when you ask for me.',
        ],
        words: [['#[ignore]', 'Marks a test that a plain run skips. `#[ignore = "why"]` also shows the reason.'], ['--ignored', 'A flag for the test program: run only the ignored tests.']] },
    ],
    predict: [
      { id: 'q9', test: true, args: ['--test-threads=1', '--exact', 'add_two_and_two'], expect: { test: { summary: '0 passed; 0 failed; 0 ignored; 0 measured; 9 filtered out' } },
        code: FL,
        ask: 'The same 9-test file runs as `cargo test -- --exact add_two_and_two`. The flag `--exact` asks for a full name, with no partial matches. What is the summary?',
        options: [
          '1 passed, 8 filtered out',
          '0 passed, 9 filtered out',
          '3 passed, 6 filtered out',
          '0 passed, 1 failed: the test was not found',
        ], answer: 1,
        say: 'The full name is `tests::add_two_and_two`. With `--exact` the text `add_two_and_two` must be the whole name, so nothing matches. The run is green and has run 0 tests, and that is easy to miss.',
        twin: {
          id: 'q9t', test: true, args: ['--test-threads=1', '--exact', 'checks::double_two'], expect: { test: { summary: '1 passed; 0 failed; 0 ignored; 0 measured; 8 filtered out' } },
          code: FL2,
          ask: 'A new file with the same shape. It runs as `cargo test -- --exact checks::double_two`. What is the summary?',
          options: [
            '0 passed, 9 filtered out',
            '2 passed, 7 filtered out',
            '5 passed, 4 filtered out',
            '1 passed, 8 filtered out',
          ], answer: 3,
          say: '`checks::double_two` is the whole full name, so it matches exactly one test. The other 8 are filtered out.' } },
      { id: 'q10', test: true, args: ['--test-threads=1', '--skip', 'add'], expect: { test: { summary: '5 passed; 0 failed; 2 ignored; 0 measured; 2 filtered out' } },
        code: FL,
        ask: 'Same file, run as `cargo test -- --skip add`. The flag `--skip` leaves out every test whose full name contains the text. What is the summary?',
        options: [
          '2 passed, 7 filtered out',
          '7 passed, 2 ignored, 0 filtered out',
          '5 passed, 0 ignored, 4 filtered out',
          '5 passed, 2 ignored, 2 filtered out',
        ], answer: 3,
        say: 'Two names contain `add`: `add_two_and_two` and `add_three_and_two`. They are filtered out. Of the other 7, five run and the two ignored tests are still counted as ignored.',
        twin: {
          id: 'q10t', test: true, args: ['--test-threads=1', '--skip', 'double'], expect: { test: { summary: '2 passed; 0 failed; 1 ignored; 0 measured; 6 filtered out' } },
          code: FL2,
          ask: 'The other file runs as `cargo test -- --skip double`. Think about the ignored test `double_million` too. What is the summary?',
          options: [
            '3 passed, 2 ignored, 4 filtered out',
            '2 passed, 1 ignored, 6 filtered out',
            '2 passed, 2 ignored, 5 filtered out',
            '5 passed, 2 ignored, 2 filtered out',
          ], answer: 1,
          say: 'Six names contain `double`, and one of them is the ignored `double_million`. A test that is skipped is filtered out, so it is not counted as ignored. That leaves 2 tests that run and 1 ignored test.' } },
      { id: 'q11', test: true, args: ['--test-threads=1', '--include-ignored'], expect: { test: { summary: '8 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out', contains: ['tests::net_test ... FAILED'] } },
        code: FL,
        ask: 'Same file, run as `cargo test -- --include-ignored`. What is the summary?',
        options: [
          '8 passed, 1 failed, 0 ignored',
          '1 passed, 1 failed, 7 filtered out',
          '7 passed, 0 failed, 2 ignored',
          '9 passed, 0 failed, 0 ignored',
        ], answer: 0,
        say: 'The flag `--include-ignored` runs the normal tests and the ignored ones together. All 9 run: `net_test` fails because `reach_server()` gives `false`, so you get 8 passed and 1 failed.',
        twin: {
          id: 'q11t', test: true, args: ['--test-threads=1', '--ignored'], expect: { test: { summary: '1 passed; 1 failed; 0 ignored; 0 measured; 7 filtered out', contains: ['checks::remote_test ... FAILED', 'checks::double_million ... ok'] } },
          code: FL2,
          ask: 'The other file runs as `cargo test -- --ignored`. What is the summary?',
          options: [
            '7 passed, 0 failed, 2 ignored',
            '8 passed, 1 failed, 0 ignored',
            '0 passed, 0 failed, 9 filtered out',
            '1 passed, 1 failed, 7 filtered out',
          ], answer: 3,
          say: 'With `--ignored` only the 2 ignored tests run. `double_million` passes and `remote_test` fails. The 7 normal tests are filtered out.' } },
      { id: 'q12', test: true, expect: { test: { summary: '2 passed; 1 failed', contains: ['adding two to 3'], notContains: ['adding two to 2', 'adding two to 6'] } },
        code: r`fn add_two(a: i32) -> i32 {
    println!("adding two to {a}");
    a + 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_to_four() {
        assert_eq!(4, add_two(2));
    }

    #[test]
    fn adds_to_six() {
        assert_eq!(6, add_two(3));
    }

    #[test]
    fn adds_to_eight() {
        assert_eq!(8, add_two(6));
    }
}
`,
        ask: 'A plain `cargo test`, with no extra flags. `add_two` prints a line each time it runs. Which of the three printed lines do you see in the output?',
        options: [
          'None of them',
          'All three',
          'Only `adding two to 3`',
          'Only `adding two to 2` and `adding two to 6`',
        ], answer: 2,
        say: '`adds_to_six` fails, because 2 + 3 is 5, so its output is shown in the report. The two tests that pass keep their output hidden.',
        twin: {
          id: 'q12t', test: true, args: ['--show-output'], expect: { test: { summary: '2 passed; 0 failed', contains: ['hello from greet(1)', 'hello from greet(2)'] } },
          code: r`fn greet(n: u32) -> u32 {
    println!("hello from greet({n})");
    n + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greet_one() {
        assert_eq!(2, greet(1));
    }

    #[test]
    fn greet_two() {
        assert_eq!(3, greet(2));
    }
}
`,
          ask: 'Both tests pass. The run is `cargo test -- --show-output`. Do you see the two `hello` lines?',
          options: [
            'No: passing tests never show output',
            'Only the line of `greet_one`',
            'Yes, both lines',
            'No: the flag only works for failing tests',
          ], answer: 2,
          say: 'With `--show-output` the test program prints the output of passing tests too, so you see both lines.' } },
    ],
    codes: ['`E0308` = a value has the wrong type, for example text where a number goes.'],
    rules: [
      'A plain run skips `#[ignore]` tests, counts them as `ignored`, and still builds them. `-- --ignored` runs only them. `-- --include-ignored` runs everything.',
      'A filter is a piece of the full name, `module::test`. Case matters. `--exact` needs the whole name. `--skip text` leaves matching tests out.',
      'A skipped or filtered test counts as `filtered out`, not as `ignored`.',
      'A passing test keeps its output hidden. A failing test shows it. `-- --show-output` shows all.',
      'Test the value a function returns, not the text it prints.',
    ],
    bug: {
      id: 'b7', title: 'A broken test that is ignored', test: true, expect: 'E0308',
      brief: 'The test `price_check` does not build: a number is expected and the code gives text. You marked it `#[ignore]` so that the run is green, but the build still stops. Read the error. Then pick the fix that makes `cargo test` finish with 1 passed and 1 ignored.',
      code: r`fn add_two(a: i32) -> i32 {
    a + 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds() {
        assert_eq!(4, add_two(2));
    }

    #[test]
    #[ignore]
    fn price_check() {
        let price: i32 = "ten";
        assert_eq!(10, price);
    }
}
`,
      options: [
        { label: 'Add a reason: `#[ignore = "ten is not a number yet"]`', patch: [['#[ignore]', '#[ignore = "ten is not a number yet"]']], expect: 'E0308',
          why: 'A reason only changes the text in the report. The test is still built, so the type error (E0308) is still there.' },
        { label: 'Fix the line: `let price: i32 = 10;`', patch: [['let price: i32 = "ten";', 'let price: i32 = 10;']], expect: { test: { summary: '1 passed; 0 failed; 1 ignored' } }, correct: true,
          why: '`#[ignore]` only skips the run. The test is still built, so it must still be valid Rust. After the fix the build works and the run shows 1 passed and 1 ignored.' },
        { label: 'Run it with `--include-ignored`', patch: [['let price: i32 = "ten";', 'let price: i32 = "ten"; // run with --include-ignored']], expect: 'E0308',
          why: 'A flag is read only when the tests run. The build stops before that, with the same error (E0308).' },
        { label: 'Rename the test to `price_check_later`', patch: [['fn price_check()', 'fn price_check_later()']], expect: 'E0308',
          why: 'A new name changes nothing. The body is still built, and `"ten"` is still not a number (E0308).' },
      ],
    },
    sum: {
      ask: 'In your own words: how do you run only one module, how do you run the ignored tests, and why do you not see a `println!` from a passing test?',
      ref: 'The text after `cargo test` is a filter: only tests whose full name (`module::test`) contains it run, so `network::` runs the `network` module and `--exact` needs the whole name. Tests marked `#[ignore]` are skipped in a plain run but still built; `-- --ignored` runs only them and `-- --include-ignored` runs everything. The test program hides what passing tests print, and shows it only for failing tests, unless you pass `-- --show-output`.',
      points: ['a filter is a piece of the full name; `module::` picks a module', '`--exact` needs the whole name', '`#[ignore]` is skipped but still built; `--ignored` and `--include-ignored` run it', 'passing tests hide their output; failures and `--show-output` show it'],
    },
  },
  {
    id: 'p8', brown: '11.3', title: 'Where unit tests live: #[cfg(test)] and private functions',
    focus: 'A unit test sits in a module named tests, marked #[cfg(test)], so a plain build leaves it out. That module is a child of the code it tests, so it can call private functions. A sibling module cannot.',
    hook: {
      id: 'h8', expect: { stdout: '7\n' },
      code: r`fn internal_adder(a: i32, b: i32) -> i32 {
    a + b
}

fn main() {
    println!("{}", internal_adder(5, 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn internal() {
        assert_eq!(4, internal_adder(2, 2));
    }
}
`,
      ask: 'A plain run of this file prints 7. The test calls `internal_adder`, and that function is not `pub`. Is that allowed? And where is the whole `tests` module in this plain run?',
    },
    worked: [
      { id: 'w16', test: true, expect: { test: { summary: '1 passed; 0 failed', contains: ['tests::internal ... ok'] } },
        code: r`pub fn add_two(a: usize) -> usize {
    internal_adder(a, 2)
}

fn internal_adder(left: usize, right: usize) -> usize {
    left + right
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn internal() {
        let result = internal_adder(2, 2);
        assert_eq!(result, 4);
    }
}
`,
        read: [
          '`internal_adder` has no `pub`, and the test still calls it. The module `tests` is written inside this file, so it is a child of the file\'s module.',
          'A child module can use every item of the modules above it, private ones too. The line `use super::*;` brings those names in.',
          'So a unit test can check a private helper directly. A module next to `tests` could not (see the next cards).',
        ],
        words: [['child module', 'A module written inside another module. It sees the private items of the module above it.'], ['use super::*', 'Brings every name of the parent module into the test module, private ones too.']] },
      { id: 'w17', test: true, expect: { test: { summary: '1 passed; 0 failed', contains: ['tests::doubles_sample ... ok'] } },
        code: r`fn double(a: i32) -> i32 {
    a * 2
}

fn main() {
    println!("{}", double(21));
}

#[cfg(test)]
fn sample() -> i32 {
    4
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles_sample() {
        assert_eq!(8, double(sample()));
    }
}
`,
        read: [
          '`#[cfg(test)]` means: this item exists only in a test build. Here it is on the module `tests` and on the helper `sample`.',
          'A plain build, like `cargo run`, does not contain `sample` or `tests` at all. They cost nothing there, and `main` must not use them.',
          'It is about the build, not about privacy. The test module sees private functions because it is a child, not because of `cfg(test)`.',
        ],
        words: [['#[cfg(test)]', 'Compile the next item only in a test build. A plain build skips it.'], ['test build', 'The build made by `cargo test`, with `--test`. It includes the tests.']] },
    ],
    predict: [
      { id: 'q13', test: true, expect: 'E0603',
        code: r`mod math {
    pub fn add_three(a: i32) -> i32 {
        internal_adder(a, 3)
    }

    fn internal_adder(a: i32, b: i32) -> i32 {
        a + b
    }
}

#[cfg(test)]
mod outside_tests {
    use crate::math::internal_adder;

    #[test]
    fn adds() {
        assert_eq!(4, internal_adder(2, 2));
    }
}
`,
        ask: 'The test is in `outside_tests`, a module next to `math`, not inside it. The file is built with `cargo test`. What happens?',
        options: [
          'It builds and 1 test passes',
          'It does not build: `internal_adder` is private (E0603)',
          'It does not build: `internal_adder` is not found (E0425)',
          'It builds, but the test is ignored',
        ], answer: 1,
        say: 'A module next to `math` is not a child of `math`, so it cannot see the private function. The error is E0603: the function is private.',
        twin: {
          id: 'q13t', test: true, expect: { test: { summary: '2 passed; 0 failed', contains: ['math::tests::doubles ... ok', 'math::tests::quadruples ... ok'] } },
          code: r`mod math {
    fn double(a: i32) -> i32 {
        a * 2
    }

    pub fn quadruple(a: i32) -> i32 {
        double(double(a))
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn doubles() {
            assert_eq!(8, double(4));
        }

        #[test]
        fn quadruples() {
            assert_eq!(16, quadruple(4));
        }
    }
}
`,
          ask: 'Now the test module sits inside `math` and starts with `use super::*;`. The file is built with `cargo test`. What is the summary?',
          options: [
            '0 passed; 2 failed',
            'It does not build: `double` is private (E0603)',
            '2 passed; 0 failed',
            '1 passed; 1 failed',
          ], answer: 2,
          say: 'The `tests` module is a child of `math`, so it sees the private `double`. Both tests pass.' } },
      { id: 'q14', expect: { stdout: 'cfg!(test) is false\n' },
        code: r`fn main() {
    println!("cfg!(test) is {}", cfg!(test));
}
`,
        ask: 'The macro `cfg!(test)` gives a `bool`. This program is run plainly, with `cargo run`. What does it print?',
        options: [
          'cfg!(test) is true',
          'cfg!(test) is false',
          'It does not build',
          'It prints nothing',
        ], answer: 1,
        say: 'A plain run is not a test build, so `cfg!(test)` is `false`.',
        twin: {
          id: 'q14t', test: true, expect: { test: { summary: '1 passed; 0 failed', contains: ['tests::sees_test_build ... ok'] } },
          code: r`fn is_test_build() -> bool {
    cfg!(test)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sees_test_build() {
        assert!(is_test_build());
    }
}
`,
          ask: 'The same macro sits in a function, and a test checks that it gives `true`. The file is built with `cargo test`. Does the test pass?',
          options: [
            'It passes: inside a test build `cfg!(test)` is `true`',
            'It fails: `cfg!(test)` is always `false`',
            'It does not build: `cfg!` is only for `main`',
            'It does not build: a test cannot use `cfg!`',
          ], answer: 0,
          say: 'In a test build `cfg!(test)` is `true`. The same function gives `false` in a plain run.' } },
      { id: 'q15', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['attempt to add with overflow'] } },
        code: r`fn add_small(a: u8, b: u8) -> u8 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wraps_around() {
        assert_eq!(4, add_small(250, 10));
    }
}
`,
        ask: 'A `u8` holds 0 to 255, and 250 + 10 is 260. The file is built with `cargo test`, which makes a debug build. What happens to the test?',
        options: [
          'It passes: 260 wraps around to 4',
          'It fails: the test panics with `attempt to add with overflow`',
          'It does not build: 260 does not fit in a `u8`',
          'It passes, with a warning',
        ], answer: 1,
        say: 'A debug build checks every addition. 250 + 10 does not fit, so the test panics. A `--release` build skips the check and would wrap to 4, so a test can pass there and fail in debug.',
        twin: {
          id: 'q15t', expect: { panic: 'attempt to add with overflow' },
          code: r`fn add_small(a: u8, b: u8) -> u8 {
    a + b
}

fn main() {
    println!("{}", add_small(250, 10));
}
`,
          ask: 'Same idea without tests. This program is run plainly, with `cargo run`, which is also a debug build. What happens?',
          options: [
            'It prints 4',
            'It prints 260',
            'It does not build',
            'It panics with `attempt to add with overflow`',
          ], answer: 3,
          say: 'The check belongs to the debug build, not to tests. The plain debug run panics too.' } },
    ],
    codes: ['`E0425` = the build cannot find that name. Here the function is not in this build.'],
    rules: [
      '`#[cfg(test)]` marks code that exists only in a test build. A plain build leaves it out, so `main` must not use it.',
      'The `tests` module is a child of the code it tests. A child sees private items, and `use super::*;` brings them in.',
      'A module next to the code, not inside it, sees only `pub` items. A private call from there is E0603.',
      '`cfg!(test)` is a `bool`: `false` in a plain run, `true` in a test build.',
      'Tests run as a debug build, so an overflow panics. A `--release` build wraps instead.',
    ],
    bug: {
      id: 'b8', title: 'The plain build cannot find the helper', expect: 'E0425',
      brief: '`cargo test` is fine, but `cargo run` stops: `delivery_fee` is not found. Read the error and the attributes. Then pick the fix that makes `cargo run` print the fee.',
      code: r`#[cfg(test)]
fn delivery_fee() -> u32 {
    5
}

fn main() {
    println!("fee: {}", delivery_fee());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fee_is_five() {
        assert_eq!(5, delivery_fee());
    }
}
`,
      options: [
        { label: 'Make it `pub`: `pub fn delivery_fee`', patch: [['fn delivery_fee() -> u32', 'pub fn delivery_fee() -> u32']], expect: 'E0425',
          why: '`pub` is about who may see a name, not about which build has it. In a plain build the function is still removed, so it is still not found (E0425).' },
        { label: 'Remove the `#[cfg(test)]` above `delivery_fee`', patch: [['#[cfg(test)]\nfn delivery_fee', 'fn delivery_fee']], expect: { stdout: 'fee: 5\n' }, correct: true,
          why: '`main` needs the function in every build, so it must not be marked as test-only. Now the plain run prints `fee: 5`, and the test still works.' },
        { label: 'Add `#[test]` above `delivery_fee`', patch: [['#[cfg(test)]\nfn delivery_fee', '#[cfg(test)]\n#[test]\nfn delivery_fee']], expect: 'E0425',
          why: '`#[test]` makes a test, and it does not change which build has the function. The `#[cfg(test)]` line is still there, so a plain build still drops it (E0425).' },
        { label: 'Run it with `cargo test` and not `cargo run`', patch: [['println!("fee: {}", delivery_fee());', 'println!("fee: {}", delivery_fee()); // run with cargo test']], expect: 'E0425',
          why: 'A comment changes nothing. `cargo run` builds the plain program, and `main` still calls a function that this build does not have (E0425).' },
      ],
    },
    sum: {
      ask: 'In your own words: what does `#[cfg(test)]` do, and why can a unit test call a private function?',
      ref: '`#[cfg(test)]` marks code that is built only in a test build. A plain build leaves it out, so tests and test helpers cost nothing and `main` cannot use them. The `tests` module is written inside the module it tests, so it is a child, and a child sees the private items above it. `use super::*;` brings them in. A module next to it, or another crate, sees only `pub` items.',
      points: ['`#[cfg(test)]` code exists only in a test build', 'it is about the build, not about privacy', 'the `tests` module is a child, so private items are visible', 'a sibling module sees only `pub` items (E0603)'],
    },
  },
  {
    id: 'p9', brown: '11.3', title: 'Integration tests: the tests folder',
    focus: 'A file in the tests folder is a separate crate. It uses your library like an outside user: it must name the crate, and it sees only pub items. It needs no #[cfg(test)].',
    hook: {
      id: 'h9', test: true, libName: 'adder', expect: { test: { summary: '1 passed; 0 failed', contains: ['it_adds_two ... ok'] } },
      lib: r`pub fn add_two(a: usize) -> usize {
    internal_adder(a, 2)
}

fn internal_adder(left: usize, right: usize) -> usize {
    left + right
}
`,
      code: r`use adder::add_two;

#[test]
fn it_adds_two() {
    let result = add_two(2);
    assert_eq!(result, 4);
}
`,
      ask: 'Two files are shown: the library `adder`, and a test file in the `tests` folder. The test starts with `use adder::add_two;`. Why is that line needed? And could this test call `internal_adder` too?',
    },
    worked: [
      { id: 'w18', test: true, libName: 'adder', expect: 'E0425',
        lib: r`pub fn add_two(a: usize) -> usize {
    internal_adder(a, 2)
}

fn internal_adder(left: usize, right: usize) -> usize {
    left + right
}
`,
        code: r`#[test]
fn it_adds_two() {
    let result = add_two(2);
    assert_eq!(result, 4);
}
`,
        read: [
          'The `use adder::add_two;` line is missing, and the compiler says E0425: it cannot find `add_two`.',
          'Each file in the `tests` folder is built as its own crate, next to your library. A new crate starts with nothing in scope.',
          'So you name the library with `use`, like any outside user would. The test is a customer of your code.',
        ],
        words: [['integration test', 'A test in the `tests` folder. It is a separate crate that uses your library from outside.'], ['in scope', 'Names the file can use without a path. A new crate has none of your library\'s names.']] },
      { id: 'w19', test: true, libName: 'adder', expect: 'E0603',
        lib: r`pub fn add_two(a: usize) -> usize {
    internal_adder(a, 2)
}

fn internal_adder(left: usize, right: usize) -> usize {
    left + right
}
`,
        code: r`use adder::internal_adder;

#[test]
fn it_adds() {
    assert_eq!(4, internal_adder(2, 2));
}
`,
        read: [
          'This time the `use` line is there, but the function is private in the library. The error is E0603: the function is private.',
          'Inside `src/lib.rs` the `tests` module was a child, so private was fine. A `tests` folder file is another crate, and another crate sees only `pub` items.',
          'That is the point: an integration test checks what an outside user can really do, and only that.',
        ],
        words: [['private', 'Not marked `pub`. Only the same module and its children can use it.'], ['E0603', 'The error code for using a private item from where you may not.']] },
    ],
    predict: [
      { id: 'q16', test: true, libName: 'adder', expect: 'E0433',
        lib: r`pub fn add_two(a: usize) -> usize {
    a + 2
}

#[cfg(test)]
pub mod test_helpers {
    pub fn four() -> usize {
        4
    }
}
`,
        code: r`use adder::add_two;

#[test]
fn it_adds_two() {
    assert_eq!(adder::test_helpers::four(), add_two(2));
}
`,
        ask: 'The library has a `pub` module `test_helpers`, marked `#[cfg(test)]`. The test file in `tests` uses it. What happens when you run `cargo test`?',
        options: [
          'It builds and the test passes',
          'It does not build: `test_helpers` is private (E0603)',
          'It does not build: `test_helpers` is not found (E0433)',
          'It builds, but the test fails',
        ], answer: 2,
        say: 'The library is built as a normal library for the `tests` folder, so its `#[cfg(test)]` items do not exist. The compiler cannot find `test_helpers` (E0433).',
        twin: {
          id: 'q16t', test: true, libName: 'shapes', expect: { test: { summary: '1 passed; 0 failed', contains: ['square_is_nine ... ok'] } },
          lib: r`pub mod helpers {
    pub fn nine() -> u32 {
        9
    }
}

pub fn square(side: u32) -> u32 {
    side * side
}
`,
          code: r`use shapes::square;

#[test]
fn square_is_nine() {
    assert_eq!(shapes::helpers::nine(), square(3));
}
`,
          ask: 'Now the `pub` module `helpers` has no `#[cfg(test)]`. The test file in `tests` uses it. What is the summary?',
          options: [
            '0 passed; 1 failed',
            '1 passed; 0 failed',
            'It does not build: `helpers` is not found (E0433)',
            'It does not build: `nine` is private (E0603)',
          ], answer: 1,
          say: 'Without `#[cfg(test)]`, `helpers` is part of the normal library, and everything in it is `pub`. The test sees it and passes.' } },
      { id: 'q17', test: true, libName: 'adder', expect: { test: { summary: '2 passed; 0 failed', contains: ['adds_two ... ok', 'adds_zero ... ok'] } },
        lib: r`pub fn add_two(a: usize) -> usize {
    a + 2
}
`,
        code: r`use adder::add_two;

#[test]
fn adds_two() {
    assert_eq!(4, add_two(2));
}

#[test]
fn adds_zero() {
    assert_eq!(2, add_two(0));
}
`,
        ask: 'This file in `tests` has no `#[cfg(test)]` and no `mod tests`: just two `#[test]` functions. Do they run?',
        options: [
          'No: without `#[cfg(test)]` a plain build drops them',
          'No: `0 passed`, because they are not in a `tests` module',
          'Yes: 2 passed',
          'Only the first one runs',
        ], answer: 2,
        say: 'Files in the `tests` folder are built only by `cargo test`, so they do not need `#[cfg(test)]`. Every `#[test]` function in them runs.',
        twin: {
          id: 'q17t', test: true, libName: 'fees', expect: { test: { summary: '1 passed; 1 failed', contains: ['small_fee ... ok', 'big_fee ... FAILED'] } },
          lib: r`pub fn fee(amount: u32) -> u32 {
    amount / 10
}
`,
          code: r`use fees::fee;

#[test]
fn small_fee() {
    assert_eq!(1, fee(10));
}

#[test]
fn big_fee() {
    assert_eq!(20, fee(100));
}
`,
          ask: 'Another file in `tests`, again without `#[cfg(test)]`. One expected value is wrong. What is the summary?',
          options: [
            '2 passed; 0 failed',
            '0 passed; 2 failed',
            '1 passed; 1 failed',
            '0 passed; 0 failed, nothing ran',
          ], answer: 2,
          say: '`fee(100)` is 10, not 20, so `big_fee` fails. Both tests run, as they would in a unit test module.' } },
      { id: 'q18', test: true, libName: 'shop', expect: 'E0603',
        lib: r`mod pricing {
    pub fn with_tax(amount: u32) -> u32 {
        amount + amount / 5
    }
}

pub fn checkout(amount: u32) -> u32 {
    pricing::with_tax(amount)
}
`,
        code: r`use shop::pricing::with_tax;

#[test]
fn tax_on_hundred() {
    assert_eq!(120, with_tax(100));
}
`,
        ask: 'The function `with_tax` is `pub`, but it sits in `mod pricing`, and the module has no `pub`. The test file in `tests` imports it. What happens?',
        options: [
          'It builds and the test passes',
          'It does not build: the module `pricing` is private (E0603)',
          'It does not build: `with_tax` is not found (E0425)',
          'It builds, but the test fails',
        ], answer: 1,
        say: 'A `pub` function is only reachable if every module on the path is reachable. `pricing` is private, so the path stops there (E0603). The test can use `shop::checkout`.',
        twin: {
          id: 'q18t', test: true, libName: 'shop', expect: { test: { summary: '1 passed; 0 failed', contains: ['checkout_adds_tax ... ok'] } },
          lib: r`mod pricing {
    pub fn with_tax(amount: u32) -> u32 {
        amount + amount / 5
    }
}

pub fn checkout(amount: u32) -> u32 {
    pricing::with_tax(amount)
}
`,
          code: r`use shop::checkout;

#[test]
fn checkout_adds_tax() {
    assert_eq!(120, checkout(100));
}
`,
          ask: 'Same library, but the test calls the `pub` function `checkout` of the library root. What is the summary?',
          options: [
            'It does not build: `pricing` is private (E0603)',
            '0 passed; 1 failed',
            '0 passed; 0 failed, nothing ran',
            '1 passed; 0 failed',
          ], answer: 3,
          say: '`checkout` is `pub` in the crate root, so the test can call it. It uses the private `pricing` module inside the library, and that is fine.' } },
    ],
    codes: ['`E0425` = the build cannot find that name. Here `use` is missing.'],
    rules: [
      'Each file in the `tests` folder is its own crate. Name your library with `use libname::...`.',
      'It sees only `pub` items, and every module on the path must be `pub` too. A private call is E0603.',
      'The library is built as a normal library for these tests, so its `#[cfg(test)]` items are not there (E0433).',
      'Files in the `tests` folder are built only by `cargo test`: they need no `#[cfg(test)]` and no `mod tests`.',
      '`cargo test --test name` runs one file of the `tests` folder.',
    ],
    bug: {
      id: 'b9', title: 'An integration test that calls a private function', test: true, libName: 'adder', expect: 'E0603',
      brief: 'The library has the private function `internal_adder` and the public function `add_two`. This test in the `tests` folder does not build. Read the error. Then pick the fix that checks the same result the way an outside user can.',
      lib: r`pub fn add_two(a: usize) -> usize {
    internal_adder(a, 2)
}

fn internal_adder(left: usize, right: usize) -> usize {
    left + right
}
`,
      code: r`use adder::internal_adder;

#[test]
fn it_adds() {
    assert_eq!(4, internal_adder(2, 2));
}
`,
      options: [
        { label: 'Import everything: `use adder::*;`', patch: [['use adder::internal_adder;', 'use adder::*;']], expect: 'E0425',
          why: 'A `*` import brings only the `pub` items. `internal_adder` is still private, so the name does not exist here (E0425).' },
        { label: 'Call the public function: `use adder::add_two;` and `add_two(2)`', patch: [['use adder::internal_adder;', 'use adder::add_two;'], ['internal_adder(2, 2)', 'add_two(2)']], expect: { test: { summary: '1 passed; 0 failed' } }, correct: true,
          why: 'An outside user can call only `add_two`. It uses `internal_adder` inside the library, so the same result is checked through the public door.' },
        { label: 'Add `#[cfg(test)]` above the `use` line', patch: [['use adder::internal_adder;', '#[cfg(test)]\nuse adder::internal_adder;']], expect: 'E0603',
          why: 'The `tests` folder file is already built only by `cargo test`, so the attribute changes nothing. The function is still private (E0603).' },
        { label: 'Add `use super::*;` to the test file', patch: [['use adder::internal_adder;', 'use super::*;\nuse adder::internal_adder;']], expect: 'err',
          why: 'There is no parent module: the file is the top of its own crate, so `super` leads nowhere. And the private function stays private.' },
      ],
    },
    sum: {
      ask: 'In your own words: how is an integration test different from a unit test in what it can see and in how it is built?',
      ref: 'A unit test lives in the same file as the code, in a `tests` module that is a child, so it sees private items. An integration test is a file in the `tests` folder. It is built as a separate crate, so it must name your library with `use`, and it sees only `pub` items on a `pub` path. The library is built normally for it, so its `#[cfg(test)]` items do not exist. The file needs no `#[cfg(test)]` because only `cargo test` builds it.',
      points: ['a separate crate per file, so `use libname::...`', 'only `pub` items on a `pub` path', 'the library\'s `#[cfg(test)]` items are not there', 'no `#[cfg(test)]` needed in the `tests` folder'],
    },
  },
  {
    id: 'p10', brown: '11.3', title: 'Shared helpers and programs with only main.rs',
    focus: 'Every file directly in tests is a crate, so a shared helper file becomes an empty test crate: put it in tests/common/mod.rs. A project with only main.rs has no library for tests to use: move the logic into lib.rs.',
    hook: {
      id: 'h10', test: true, expect: { test: { summary: '0 passed; 0 failed', contains: ['running 0 tests'] } },
      code: r`// tests/common.rs: a file of helpers for the other test files
pub fn setup() {
    // code for your tests would go here
}
`,
      ask: 'You put shared helper code in `tests/common.rs`. Because it is a file in `tests`, it is built as a test crate. The run says `running 0 tests`. Why do you think `cargo test` shows an empty section for it? And what would you change to stop that?',
    },
    worked: [
      { id: 'w20', test: true, libName: 'adder', expect: { test: { summary: '1 passed; 0 failed', contains: ['it_adds_two ... ok'] } },
        lib: r`pub fn add_two(a: usize) -> usize {
    a + 2
}
`,
        code: r`use adder::add_two;

mod common {
    pub fn setup() -> usize {
        2
    }
}

#[test]
fn it_adds_two() {
    assert_eq!(common::setup() + 2, add_two(2));
}
`,
        read: [
          'The helper lives in `mod common`, inside the test file, and it is `pub`. The test calls it as `common::setup()`.',
          'In a real project you write `mod common;` in the test file and put the code in `tests/common/mod.rs`. It is the same module, read from a file.',
          'Real `cargo test` runs this layout with no `common` section: only files directly in `tests` are test crates, and a subfolder is not.',
        ],
        words: [['mod common;', 'With a semicolon, the module body is read from a file: `common.rs` or `common/mod.rs`.'], ['tests/common/mod.rs', 'The name that keeps cargo from building the helper file as its own test crate.']] },
      { id: 'w21', test: true, expect: 'E0432',
        code: r`// tests/it.rs. The project has only src/main.rs (it holds fn main and pub fn add_two). There is no src/lib.rs.
use myproject::add_two;

#[test]
fn it_adds_two() {
    assert_eq!(4, add_two(2));
}
`,
        read: [
          'The test names `myproject`, but the compiler says E0432: it cannot find that crate to import from.',
          'A project with only `src/main.rs` is a binary crate. A binary exports nothing, so a file in `tests` has nothing to `use`, even if the function is `pub`.',
          'Real cargo gives the same error for this layout. The fix is to move the logic into `src/lib.rs`.',
        ],
        words: [['binary crate', 'A crate with `fn main` that you run. Other crates cannot import from it.'], ['library crate', 'A crate in `src/lib.rs`. Other crates, and the `tests` folder, can use its `pub` items.']] },
    ],
    predict: [
      { id: 'q19', test: true, expect: 'E0603',
        code: r`// tests/shared_test.rs, with the helper written inside the file
mod common {
    fn setup() -> usize {
        2
    }
}

#[test]
fn uses_setup() {
    assert_eq!(2, common::setup());
}
`,
        ask: 'The helper module is `common`, and the test calls `common::setup()`. The function `setup` has no `pub`. What happens with `cargo test`?',
        options: [
          'It builds and 1 test passes',
          'It does not build: `setup` is private (E0603)',
          'It does not build: `common` is not found (E0433)',
          'It builds, and 0 tests run',
        ], answer: 1,
        say: 'The test is outside `common`, so it sees only `pub` items of it. Helpers shared this way must be `pub`.',
        twin: {
          id: 'q19t', test: true, expect: { test: { summary: '1 passed; 0 failed', contains: ['uses_balance ... ok'] } },
          code: r`// tests/balance_test.rs
mod common {
    pub fn balance() -> u64 {
        50
    }
}

#[test]
fn uses_balance() {
    assert_eq!(50, common::balance());
}
`,
          ask: 'Another test file, with a helper in `mod common`. This time the function is `pub`. What is the summary?',
          options: [
            'It does not build: `common` is private (E0603)',
            '0 passed; 1 failed',
            '0 passed; 0 failed, nothing ran',
            '1 passed; 0 failed',
          ], answer: 3,
          say: 'The function is `pub`, and `common` is in the same file as the test, so it is reachable. The test passes.' } },
      { id: 'q20', test: true, expect: { test: { summary: '1 passed; 0 failed', contains: ['tests::adds ... ok'] } },
        code: r`// src/main.rs: the whole project, no lib.rs, no tests folder
fn add_two(a: usize) -> usize {
    a + 2
}

fn main() {
    println!("{}", add_two(2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds() {
        assert_eq!(4, add_two(2));
    }
}
`,
        ask: 'This is a project with only `main.rs`, and the unit test is written inside it. Does `cargo test` run that test?',
        options: [
          'No: a binary project cannot have tests',
          'No: only the `tests` folder works for binaries',
          'Yes: 1 passed',
          'Yes, but only with `cargo run`',
        ], answer: 2,
        say: 'Unit tests live inside the code, so they work in `main.rs` too. What a binary project cannot have is integration tests, because it has no library to `use`.',
        twin: {
          id: 'q20t', libName: 'fees', expect: { stdout: '10\n' },
          lib: r`pub fn fee(amount: u32) -> u32 {
    amount / 10
}
`,
          code: r`fn main() {
    println!("{}", fees::fee(100));
}
`,
          codeFile: 'src/main.rs',
          ask: 'Now the logic is in `src/lib.rs`, and `src/main.rs` only calls it. What does `cargo run` print? And can a file in `tests` now use `fees::fee`?',
          options: [
            '100, and no, `tests` still has nothing to use',
            '10, and yes, `tests` can use `fees::fee`',
            '10, but `tests` still cannot use it',
            'It does not build: `main` cannot use a library',
          ], answer: 1,
          say: 'The program prints `10`. The function is in a library crate and it is `pub`, so `main.rs` and every file in `tests` can use it. `main.rs` stays thin: it calls the library and prints.' } },
    ],
    rules: [
      'Every file directly in `tests` is a crate, so `tests/common.rs` shows up as a section with 0 tests.',
      'Put shared helpers in `tests/common/mod.rs` and write `mod common;` in each test file that needs them. A subfolder is not a crate.',
      'Helper functions must be `pub`, or the test file gets E0603.',
      'A project with only `main.rs` has nothing for `tests` to `use` (E0432). Put the logic in `src/lib.rs` and keep `main.rs` thin.',
      'Unit tests written inside `main.rs` still work.',
    ],
    bug: {
      id: 'b10', title: 'A shared helper that tests cannot call', test: true, expect: 'E0603',
      brief: 'This test file keeps its helper in `mod common`, like a file of shared code. The test does not build. Read the error. Then pick the fix that lets the test call the helper.',
      code: r`mod common {
    fn sample_total() -> u64 {
        60
    }
}

#[test]
fn total_is_sixty() {
    assert_eq!(60, common::sample_total());
}
`,
      options: [
        { label: 'Make the module public: `pub mod common`', patch: [['mod common {', 'pub mod common {']], expect: 'E0603',
          why: 'The module is not the problem: the test can already see `common`. The function inside is still private, so the error stays (E0603).' },
        { label: 'Make the function public: `pub fn sample_total`', patch: [['    fn sample_total()', '    pub fn sample_total()']], expect: { test: { summary: '1 passed; 0 failed' } }, correct: true,
          why: 'The test is outside `common`, so it sees only `pub` items. With `pub` on the function, the call works and the test passes.' },
        { label: 'Import the name: `use common::*;`', patch: [['#[test]\nfn total_is_sixty', 'use common::*;\n\n#[test]\nfn total_is_sixty']], expect: 'E0603',
          why: 'An import cannot show a private item. The function is still private, so the call fails the same way (E0603).' },
        { label: 'Mark the module `#[cfg(test)]`', patch: [['mod common {', '#[cfg(test)]\nmod common {']], expect: 'E0603',
          why: 'The attribute only says which build has the module. It does not change who may see what is inside, so the function is still private (E0603).' },
      ],
    },
    sum: {
      ask: 'In your own words: why does `tests/common.rs` show a section with 0 tests, how do you share helpers instead, and why can `tests` not test a project that has only `main.rs`?',
      ref: 'Every file directly in the `tests` folder is built as its own crate, so `tests/common.rs` becomes a test crate with 0 tests. Put the helpers in `tests/common/mod.rs` and write `mod common;` in each test file that needs them: a subfolder is not a crate, and the helper functions must be `pub`. A project with only `main.rs` is a binary crate, and a binary exports nothing, so a test file has nothing to `use`. Put the logic in `src/lib.rs`, keep `main.rs` thin, and `tests` can use the library.',
      points: ['every file directly in `tests` is a crate, so `common.rs` is an empty test crate', '`tests/common/mod.rs` plus `mod common;` shares helpers; the helpers are `pub`', 'a binary crate exports nothing, so `tests` cannot `use` it', 'logic goes in `lib.rs`; `main.rs` stays thin'],
    },
  },
];
