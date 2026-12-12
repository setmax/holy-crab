// Chapter 11 exam: 15 questions, one per topic of the chapter plan (private) (Exam). Every program is compiled by build.js (test: true = rustc --test).
const r = String.raw;

module.exports = [
  { id: 'e1', test: true, expect: { test: { summary: '1 passed; 0 failed', contains: ['tests::checks_four ... ok'], notContains: ['checks_five'] } },
    ask: 'The tests run with `cargo test`. How many tests run, and which one is left out?',
    code: r`fn add_two(a: i32) -> i32 {
    a + 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn checks_four() {
        assert_eq!(4, add_two(2));
    }

    fn checks_five() {
        assert_eq!(5, add_two(3));
    }
}
`,
    options: ['Both run: 2 passed', '1 passed: `checks_five` has no `#[test]`, so it is never called', '1 passed: `checks_five` is ignored and counted in the summary', 'It does not build'], answer: 1,
    say: 'Only a function marked `#[test]` [[is run]]. `checks_five` is just a normal function that nobody calls, and the report does not mention it.' },
  { id: 'e2', test: true, expect: { test: { summary: '1 passed; 0 failed' } },
    ask: 'The function gives a wrong answer for 3. Does this test pass?',
    code: r`fn add_two(a: i32) -> i32 {
    a + 5
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn looks_at_the_result() {
        let result = add_two(3);
        println!("the result is {result}");
    }
}
`,
    options: ['No: 3 + 2 is 5, and the function gives 8', 'Yes: nothing in the test panics', 'It does not build: the test has no assert', 'No: the test must return a value'], answer: 1,
    say: 'A test [[fails when it panics]]. This one never checks the value, so it passes even though the function is wrong.' },
  { id: 'e3', test: true, expect: { test: { summary: '2 passed; 1 failed', contains: ['tests::second ... FAILED'] } },
    ask: 'One of three tests fails. What is the summary of the run?',
    code: r`fn double(a: i32) -> i32 {
    a * 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first() {
        assert_eq!(4, double(2));
    }

    #[test]
    fn second() {
        assert_eq!(7, double(3));
    }

    #[test]
    fn third() {
        assert_eq!(10, double(5));
    }
}
`,
    options: ['0 passed; 3 failed', '1 passed; 1 failed; the third test does not run', '2 passed; 1 failed', '2 passed; 0 failed; 1 ignored'], answer: 2,
    say: 'A failing test [[does not stop the others]]. `second` fails because `double(3)` is 6, and the other two pass.' },
  { id: 'e4', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['assertion failed: add_two(3) == 6'], notContains: ['left:'] } },
    ask: 'The test fails. What does the failure report show?',
    code: r`fn add_two(a: i32) -> i32 {
    a + 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_to_six() {
        assert!(add_two(3) == 6);
    }
}
`,
    options: ['`left: 5` and `right: 6`', 'The text of the condition: `assertion failed: add_two(3) == 6`, and no values', 'Only the word FAILED', 'The value 5, in the message'], answer: 1,
    say: 'A plain `assert!` [[b:only knows true or false]], so the report prints the condition as text. `assert_eq!` would print both values.' },
  { id: 'e5', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['left: 10', 'right: 8'] } },
    ask: 'The test fails. Which values does the report show for `left` and `right`?',
    code: r`fn quadruple(a: i32) -> i32 {
    a * 4
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quadruples_two() {
        assert_eq!(10, quadruple(2));
    }
}
`,
    options: ['`left: 8` and `right: 10`', '`left: 10` and `right: 8`', '`left: 2` and `right: 8`', '`left: 10` and `right: 2`'], answer: 1,
    say: '`left` is [[the first argument]] of `assert_eq!`, which is 10. `right` is the second, which is `quadruple(2)`, 8.' },
  { id: 'e6', test: true, expect: 'E0369',
    ask: 'What happens when you build this test with `cargo test`?',
    code: r`struct Point {
    x: i32,
    y: i32,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn same_point() {
        let a = Point { x: 1, y: 2 };
        let b = Point { x: 1, y: 2 };
        assert_eq!(a, b);
    }
}
`,
    options: ['The test passes: both points hold the same numbers', 'It does not build: `Point` does not implement `PartialEq`, so `==` is not allowed (E0369)', 'The test fails: structs are never equal', 'It does not build: `x` and `y` must be `pub`'], answer: 1,
    say: '`assert_eq!` compares with `==`, so the type needs `PartialEq`. It also [[needs Debug to print]] the values. `#[derive(PartialEq, Debug)]` adds both.' },
  { id: 'e7', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['the price was 3, we wanted 5'] } },
    ask: 'The test fails. Which text is in the failure report?',
    code: r`fn price() -> i32 {
    3
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn price_is_five() {
        let p = price();
        assert!(p == 5, "the price was {}, we wanted 5", p);
    }
}
`,
    options: ['`assertion failed: p == 5` and nothing else', 'The custom text `the price was 3, we wanted 5`', 'It does not build: `assert!` takes only one argument', '`left: 3` and `right: 5`'], answer: 1,
    say: 'The first argument after the condition is [[a format string]], like in `println!`. When the assert fails, the report shows that text with the values filled in.' },
  { id: 'e8', test: true, expect: { test: { summary: '1 passed; 0 failed' } },
    ask: 'The function panics, but not because of a bad amount. Does this test pass?',
    code: r`fn withdraw(balance: u32, amount: u32) -> u32 {
    if balance == 0 {
        panic!("the account is closed");
    }
    balance - amount
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic]
    fn too_much_is_refused() {
        withdraw(0, 50);
    }
}
`,
    options: ['No: the panic message says `closed`, not `too much`', 'Yes: any panic satisfies a plain `#[should_panic]`', 'It does not build: `should_panic` needs `expected`', 'No: the test needs `assert!` as well'], answer: 1,
    say: 'A plain `#[should_panic]` passes on [[any panic]], even for the wrong reason. This is the green-but-wrong test that `expected =` prevents.' },
  { id: 'e9', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['did not contain expected string'] } },
    ask: 'The test has `expected =` and the function panics with another text. What is the result?',
    code: r`fn withdraw(balance: u32, amount: u32) -> u32 {
    if balance == 0 {
        panic!("the account is closed");
    }
    balance - amount
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic(expected = "insufficient funds")]
    fn too_much_is_refused() {
        withdraw(0, 50);
    }
}
`,
    options: ['It passes: a panic happened', 'It fails: the panic message does not contain `insufficient funds`', 'It does not build: `expected` must be a number', 'It passes with a warning'], answer: 1,
    say: 'With `expected =`, [[the panic message must contain that text]]. Here it does not, so the test fails and tells you the panic was for another reason.' },
  { id: 'e10', test: true, expect: { test: { summary: '0 passed; 1 failed', contains: ['Error: "bad input"'] } },
    ask: 'This test returns a `Result` and uses `?`. What happens?',
    code: r`fn check() -> Result<(), String> {
    Err("bad input".to_string())
}

#[cfg(test)]
mod tests {
    #[test]
    fn it_checks() -> Result<(), String> {
        super::check()?;
        Ok(())
    }
}
`,
    options: ['It passes: `?` hides the error', 'It does not build: a test cannot return a `Result`', 'It fails, and the report shows `Error: "bad input"`', 'It panics with `unwrap on an Err`'], answer: 2,
    say: 'A test that returns `Err` [[fails]]. The `?` passes the error up, and the report prints it as `Error: "bad input"`.' },
  { id: 'e11', test: true, expect: { test: { summary: '1 passed; 1 failed', contains: ['left: 2'] } },
    ask: '{{early:static-item}} Two tests use the same counter, and the run is `cargo test -- --test-threads=1`: one test at a time, in the order of their names. What is the summary?',
    code: r`use std::sync::atomic::{AtomicU32, Ordering};

static COUNTER: AtomicU32 = AtomicU32::new(0);

fn next_id() -> u32 {
    COUNTER.fetch_add(1, Ordering::SeqCst) + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_first_id() {
        assert_eq!(next_id(), 1);
    }

    #[test]
    fn b_first_id_again() {
        assert_eq!(next_id(), 1);
    }
}
`,
    options: ['2 passed; 0 failed: each test has its own counter', '1 passed; 1 failed: the counter is shared, so the second test sees 2', '0 passed; 2 failed', 'It does not build: a `static` cannot be used in tests'], answer: 1,
    say: 'A `static` is [[b:one value for the whole program]]. The first test makes it 1, and the second gets 2. In the default run, all tests at the same time, the winner is not fixed, so the failure is flaky.' },
  { id: 'e12', test: true, args: ['--test-threads=1', 'math'], expect: { test: { summary: '2 passed; 0 failed; 0 ignored; 0 measured; 1 filtered out' } },
    ask: 'The run is `cargo test math`. What is the summary?',
    code: r`#[cfg(test)]
mod math {
    #[test]
    fn adds() {
        assert_eq!(4, 2 + 2);
    }

    #[test]
    fn multiplies() {
        assert_eq!(6, 2 * 3);
    }
}

#[cfg(test)]
mod text {
    #[test]
    fn joins() {
        assert_eq!("ab", format!("{}{}", "a", "b"));
    }
}
`,
    options: ['3 passed; 0 failed', '2 passed; 0 failed; 1 filtered out', '0 passed; 0 failed; 3 filtered out', '1 passed; 0 failed; 2 filtered out'], answer: 1,
    say: 'A filter is [[a piece of the full name]]. `math::adds` and `math::multiplies` contain `math`. `text::joins` does not, so it is filtered out.' },
  { id: 'e13', test: true, args: ['--test-threads=1', '--exact', 'tests::adds_one'], expect: { test: { summary: '1 passed; 0 failed; 0 ignored; 0 measured; 1 filtered out' } },
    ask: 'The run is `cargo test -- --exact tests::adds_one`. What is the summary?',
    code: r`fn add_one(a: i32) -> i32 {
    a + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_one() {
        assert_eq!(3, add_one(2));
    }

    #[test]
    fn adds_one_again() {
        assert_eq!(4, add_one(3));
    }
}
`,
    options: ['2 passed: both names start with `tests::adds_one`', '1 passed; 1 filtered out', '0 passed; 2 filtered out', '1 passed; 1 ignored'], answer: 1,
    say: '`--exact` [[needs the whole name]] to match, so only `tests::adds_one` runs. `tests::adds_one_again` is filtered out.' },
  { id: 'e14', test: true, args: ['--test-threads=1', '--include-ignored'], expect: { test: { summary: '2 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out' } },
    ask: 'The run is `cargo test -- --include-ignored`. What is the summary?',
    code: r`fn total(a: u32, b: u32) -> u32 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn small() {
        assert_eq!(3, total(1, 2));
    }

    #[test]
    #[ignore]
    fn huge() {
        assert_eq!(2_000_000, total(1_000_000, 1_000_000));
    }
}
`,
    options: ['1 passed; 0 failed; 1 ignored', '2 passed; 0 failed; 0 ignored', '1 passed; 0 failed; 1 filtered out', '0 passed; 0 failed; 2 filtered out'], answer: 1,
    say: '`--include-ignored` runs [[the normal tests and the ignored ones]] together. Both pass, so nothing is ignored in this run.' },
  { id: 'e15', test: true, libName: 'safe', libFile: 'src/lib.rs', codeFile: 'tests/safe_test.rs', expect: 'E0603',
    ask: 'The test file in the `tests` folder calls a function of the library by its full path. What happens?',
    lib: r`pub fn open_door() -> bool {
    check_key()
}

fn check_key() -> bool {
    true
}
`,
    code: r`#[test]
fn key_is_checked() {
    assert!(safe::check_key());
}
`,
    options: ['It passes: the file may call any function of the library', 'It does not build: `check_key` is private, and a `tests` file sees only `pub` items (E0603)', 'It does not build: `safe` needs a `use` line (E0425)', 'It runs, and 0 tests are found'], answer: 1,
    say: 'A file in the `tests` folder is a separate crate. It can reach [[only pub items]], so the private `check_key` gives E0603. A unit test inside the library could call it.' },
];
