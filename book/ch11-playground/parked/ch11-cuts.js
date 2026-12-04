// Chapter 11 cuts, 2026-11-12 (size cut to 160, quota 13 per part). Nothing here is built. Originals: parked/original-before-cut/.
// Each entry: { part, kind, id, card } where card is the removed source (predict cards include their twin; bug-option-expect entries are notes only).
const r = String.raw;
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
  { part: 'p2', kind: 'twin', id: 'q3t', card: {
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
  { part: 'p6', kind: 'twin', id: 'q8t', card: {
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
  { part: 'p7', kind: 'twin', id: 'q12t', card: {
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
  { part: 'p8', kind: 'twin', id: 'q14t', card: {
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
  { part: 'p9', kind: 'twin', id: 'q18t', card: {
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
  { part: 'p10', kind: 'twin', id: 'q20t', card: {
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
  { part: 'p7', kind: 'predict+twin', id: 'q10', card: { id: 'q10', test: true, args: ['--test-threads=1', '--skip', 'add'], expect: { test: { summary: '5 passed; 0 failed; 2 ignored; 0 measured; 2 filtered out' } },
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
          say: 'Six names contain `double`, and one of them is the ignored `double_million`. A test that is skipped is filtered out, so it is not counted as ignored. That leaves 2 tests that run and 1 ignored test.' } } },
  { part: 'p7', kind: 'predict+twin', id: 'q11', card: { id: 'q11', test: true, args: ['--test-threads=1', '--include-ignored'], expect: { test: { summary: '8 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out', contains: ['tests::net_test ... FAILED'] } },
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
          say: 'With `--ignored` only the 2 ignored tests run. `double_million` passes and `remote_test` fails. The 7 normal tests are filtered out.' } } },
  { part: 'p8', kind: 'predict+twin', id: 'q15', card: { id: 'q15', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['attempt to add with overflow'] } },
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
          say: 'The check belongs to the debug build, not to tests. The plain debug run panics too.' } } },
  { part: 'p9', kind: 'predict+twin', id: 'q17', card: { id: 'q17', test: true, libName: 'adder', expect: { test: { summary: '2 passed; 0 failed', contains: ['adds_two ... ok', 'adds_zero ... ok'] } },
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
          say: '`fee(100)` is 10, not 20, so `big_fee` fails. Both tests run, as they would in a unit test module.' } } },
  { part: 'p1', kind: 'bug-option-expect', id: 'b1', note: "label: \"Rename the test `adds_two` to `test_add_two`\" -> expect: 'E0425'" },
  { part: 'p1', kind: 'bug-option-expect', id: 'b1', note: "label: \"Put a second `#[cfg(test)]` above `fn adds_two`\" -> expect: 'E0425'" },
  { part: 'p1', kind: 'bug-option-expect', id: 'b1', note: "label: \"Put `pub` in front of `fn add_two`\" -> expect: 'E0425'" },
  { part: 'p2', kind: 'bug-option-expect', id: 'b2', note: "label: \"Add `#[derive(Debug)]` above the struct\" -> expect: 'E0369'" },
  { part: 'p2', kind: 'bug-option-expect', id: 'b2', note: "label: \"Use `assert!(make_order() == ...)` instead of `assert_eq!`\" -> expect: 'E0369'" },
  { part: 'p2', kind: 'bug-option-expect', id: 'b2', note: "label: \"Add `#[derive(Clone)]` above the struct\" -> expect: 'E0369'" },
  { part: 'p3', kind: 'bug-option-expect', id: 'b3', note: "label: \"Call `result.to_string()` as the message\" -> expect: 'err:format argument must be a string literal'" },
  { part: 'p3', kind: 'bug-option-expect', id: 'b3', note: "label: \"Put the name in quotes: `\\\"result\\\"`\" -> expect: { test: { summary: '1 passed' } }" },
  { part: 'p3', kind: 'bug-option-expect', id: 'b3', note: "label: \"Wrap the value: `format!(\\\"{}\\\", result)`\" -> expect: 'err:format argument must be a string literal'" },
  { part: 'p4', kind: 'bug-option-expect', id: 'b4', note: "label: \"Leave out the name: `should_panic(\\\"percent\\\")`\" -> expect: { test: { summary: '1 passed' } }" },
  { part: 'p4', kind: 'bug-option-expect', id: 'b4', note: "label: \"Use single quotes: `expected = 'percent'`\" -> expect: 'err:character literal'" },
  { part: 'p4', kind: 'bug-option-expect', id: 'b4', note: "label: \"Use a colon: `expected: \\\"percent\\\"`\" -> expect: 'err:expected one of'" },
  { part: 'p5', kind: 'bug-option-expect', id: 'b5', note: "label: \"Change the return type to `Result<(), i32>`\" -> expect: 'err:must return'" },
  { part: 'p5', kind: 'bug-option-expect', id: 'b5', note: "label: \"Delete `#[should_panic]` and keep the `?`\" -> expect: { test: { summary: '0 passed; 1 failed', contains: ['Error: \"zero\"'] } }" },
  { part: 'p5', kind: 'bug-option-expect', id: 'b5', note: "label: \"Add the text: `#[should_panic(expected = \\\"zero\\\")]`\" -> expect: 'err:must return'" },
  { part: 'p6', kind: 'bug-option-expect', id: 'b6', note: "label: \"Use `const COUNTER: u32 = 0;` instead of `static`\" -> expect: 'E0067'" },
  { part: 'p6', kind: 'bug-option-expect', id: 'b6', note: "label: \"Use an `AtomicU32` for the counter and keep it `static`\" -> expect: { test: { summary: '1 passed; 1 failed' } }" },
  { part: 'p6', kind: 'bug-option-expect', id: 'b6', note: "label: \"Make the counter changeable: `static mut COUNTER`\" -> expect: 'E0133'" },
  { part: 'p7', kind: 'bug-option-expect', id: 'b7', note: "label: \"Rename the test to `price_check_later`\" -> expect: 'E0308'" },
  { part: 'p7', kind: 'bug-option-expect', id: 'b7', note: "label: \"Run it with `--include-ignored`\" -> expect: 'E0308'" },
  { part: 'p7', kind: 'bug-option-expect', id: 'b7', note: "label: \"Add a reason: `#[ignore = \\\"ten is not a number yet\\\"]`\" -> expect: 'E0308'" },
  { part: 'p8', kind: 'bug-option-expect', id: 'b8', note: "label: \"Run it with `cargo test` and not `cargo run`\" -> expect: 'E0425'" },
  { part: 'p8', kind: 'bug-option-expect', id: 'b8', note: "label: \"Add `#[test]` above `delivery_fee`\" -> expect: 'E0425'" },
  { part: 'p8', kind: 'bug-option-expect', id: 'b8', note: "label: \"Make it `pub`: `pub fn delivery_fee`\" -> expect: 'E0425'" },
  { part: 'p9', kind: 'bug-option-expect', id: 'b9', note: "label: \"Add `use super::*;` to the test file\" -> expect: 'err'" },
  { part: 'p9', kind: 'bug-option-expect', id: 'b9', note: "label: \"Add `#[cfg(test)]` above the `use` line\" -> expect: 'E0603'" },
  { part: 'p9', kind: 'bug-option-expect', id: 'b9', note: "label: \"Import everything: `use adder::*;`\" -> expect: 'E0425'" },
  { part: 'p10', kind: 'bug-option-expect', id: 'b10', note: "label: \"Mark the module `#[cfg(test)]`\" -> expect: 'E0603'" },
  { part: 'p10', kind: 'bug-option-expect', id: 'b10', note: "label: \"Import the name: `use common::*;`\" -> expect: 'E0603'" },
  { part: 'p10', kind: 'bug-option-expect', id: 'b10', note: "label: \"Make the module public: `pub mod common`\" -> expect: 'E0603'" },
  { part: 'p1', kind: 'exercise-easy', id: 'easy', card: {
      name: 'make_it_run',
      want: '1 passed',
      goal: 'The report says 0 tests ran, so the wrong answer hides. Make the test run. When it runs it should pass.',
      hint: 'What does the runner look for above a function before it calls it?',
      starter: `fn triple(x: i32) -> i32 {
    x * 3
}

#[cfg(test)]
mod tests {
    use super::*;

    fn triples_four() {
        assert_eq!(triple(4), 12);
    }
}
`,
      patch: [['    fn triples_four', '    #[test]\n    fn triples_four']],
    } },
  { part: 'p2', kind: 'exercise-easy', id: 'easy', card: {
      name: 'status_derive',
      want: '2 passed',
      goal: 'The two tests compare `Status` values, but the test build stops with an error. Fix the starter so that both tests compile and pass.',
      hint: 'What two abilities does `assert_eq!` need from a type, and which line gives them to `Status`?',
      starter: `enum Status {
    Open,
    Closed(u8),
}

fn close(code: u8) -> Status {
    Status::Closed(code)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn closes_with_code() {
        assert_eq!(close(3), Status::Closed(3));
    }

    #[test]
    fn closed_is_not_open() {
        assert_ne!(close(3), Status::Open);
    }
}
`,
      patch: [['enum Status {', '#[derive(Debug, PartialEq)]\nenum Status {']],
    } },
  { part: 'p4', kind: 'exercise-easy', id: 'easy', card: {
      name: 'expect_the_panic',
      want: '1 passed',
      goal: 'The function `percent` panics on purpose when the number is above 100. The test is red because it panics, but panicking is what it should do. Mark the test so that it passes when the panic message contains `at most 100`.',
      hint: 'Which attribute turns a test around, and what must you add so that only the right panic counts?',
      starter: `fn percent(n: u32) -> u32 {
    if n > 100 {
        panic!("percent must be at most 100, got {}", n);
    }
    n
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_150() {
        percent(150);
    }
}
`,
      patch: [['    #[test]\n    fn rejects_150', '    #[test]\n    #[should_panic(expected = "at most 100")]\n    fn rejects_150']],
    } },
  { part: 'p2', kind: 'mutant', id: 'hard/mutant 1', card: [['x < lo', 'x < lo - 1']] },
];
