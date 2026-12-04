// Build ladder per part: easy (fix or fill) + hard (write from a spec). Tests FAIL on the starter, PASS on the solution.
// Write-tests exercises carry `mutants`: the solution tests must fail on every mutant. `want` = text the test output must contain.
module.exports = {
  p1: {
    easy: {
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
    },
    hard: {
      name: 'catch_the_edge',
      want: 'test result: ok',
      goal: 'The function `is_adult` says who may enter. Write two tests inside `mod tests`: one that proves 18 is an adult, and one that proves 17 is not. The page also runs your tests on buggy copies of the function. Your tests must pass on the real one and fail on every buggy copy.',
      hint: 'Which two ages sit right on the edge of the rule? What does a wrong `>` or a wrong number do to them?',
      starter: `fn is_adult(age: u32) -> bool {
    age >= 18
}

#[cfg(test)]
mod tests {
    use super::*;

    // TODO: write the two tests here
}
`,
      patch: [['    // TODO: write the two tests here\n', `    #[test]
    fn eighteen_is_adult() {
        assert_eq!(is_adult(18), true);
    }

    #[test]
    fn seventeen_is_not_adult() {
        assert_eq!(is_adult(17), false);
    }
`]],
      mutants: [
        [['age >= 18', 'age > 18']],
        [['age >= 18', 'age >= 17']],
        [['age >= 18', 'true']],
      ],
    },
  },
  p2: {
    easy: {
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
    },
    hard: {
      name: 'clamp_tests',
      want: 'test result: ok',
      goal: 'The function `clamp` keeps a number between `lo` and `hi`. Write tests inside `mod tests` that check the three places the input can be: below the range, inside it, and above it. The page also runs your tests on buggy copies of `clamp`. Your tests must pass on the real one and fail on every buggy copy.',
      hint: 'Which input lies just below the range, and which lies just above it? What should come back for a value inside?',
      starter: `fn clamp(x: i32, lo: i32, hi: i32) -> i32 {
    if x < lo {
        lo
    } else if x > hi {
        hi
    } else {
        x
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // TODO: write your tests here
}
`,
      patch: [['    // TODO: write your tests here\n', `    #[test]
    fn inside_stays() {
        assert_eq!(clamp(5, 0, 10), 5);
    }

    #[test]
    fn below_goes_up_to_lo() {
        assert_eq!(clamp(-1, 0, 10), 0);
    }

    #[test]
    fn above_comes_down_to_hi() {
        assert_eq!(clamp(11, 0, 10), 10);
    }
`]],
      mutants: [
        [['if x < lo {\n        lo', 'if x < lo {\n        hi']],
        [['x < lo', 'x < lo - 1']],
        [['x > hi', 'x > hi + 1']],
        [['} else {\n        x', '} else {\n        lo']],
      ],
    },
  },
  p3: {
    easy: {
      name: 'label_the_case',
      want: '1 passed',
      goal: 'The test checks three numbers in a loop, but the test build stops with an error. Fix the message so that the test compiles and passes. When a number fails, the message should say which number it was.',
      hint: 'What must the first extra argument of an assert be, and where does the number go?',
      starter: `fn is_even(n: u32) -> bool {
    n % 2 == 0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn evens() {
        for n in [2, 4, 6] {
            assert!(is_even(n), n);
        }
    }
}
`,
      patch: [['assert!(is_even(n), n);', 'assert!(is_even(n), "{} is not even", n);']],
    },
    hard: {
      name: 'read_the_label',
      want: 'test result: ok',
      goal: 'The function `normalize` should clean a user name: remove the spaces at both ends and make every letter small. The test has four cases and each one is labelled. Run it, read which input fails first, and fix the function until all four pass.',
      hint: 'Which input does the report name, and what is different between what you got and what you wanted?',
      starter: `fn normalize(s: &str) -> String {
    s.to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cleans_names() {
        let cases = [("Ana", "ana"), ("  bob", "bob"), ("CARL ", "carl"), ("dina", "dina")];
        for (input, want) in cases {
            assert_eq!(normalize(input), want, "input was '{}'", input);
        }
    }
}
`,
      patch: [['    s.to_string()\n', '    s.trim().to_lowercase()\n']],
    },
  },
  p4: {
    easy: {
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
    },
    hard: {
      name: 'withdraw_tests',
      want: 'test result: ok',
      goal: 'The function `withdraw` takes money out of a balance. It must panic with `insufficient funds` when the amount is more than the balance. Write tests inside `mod tests`: normal withdrawals, and a strict test for the panic. The page also runs your tests on buggy copies of `withdraw`. Your tests must pass on the real one and fail on every buggy copy.',
      hint: 'What happens at the exact edge, when the amount equals the balance? And if the function panics for the wrong reason, how would your test know?',
      starter: `fn withdraw(balance: u64, amount: u64) -> u64 {
    if amount > balance {
        panic!("insufficient funds: have {}, need {}", balance, amount);
    }
    balance - amount
}

#[cfg(test)]
mod tests {
    use super::*;

    // TODO: write your tests here
}
`,
      patch: [['    // TODO: write your tests here\n', `    #[test]
    fn takes_part() {
        assert_eq!(withdraw(100, 30), 70);
    }

    #[test]
    fn takes_all() {
        assert_eq!(withdraw(50, 50), 0);
    }

    #[test]
    #[should_panic(expected = "insufficient funds")]
    fn refuses_too_much() {
        withdraw(10, 20);
    }
`]],
      mutants: [
        [['amount > balance', 'amount >= balance']],
        [['amount > balance', 'amount > balance * 2']],
        [['insufficient funds', 'not enough money']],
        [['balance - amount', 'balance + amount']],
      ],
    },
  },
  p5: {
    easy: {
      name: 'let_the_question_mark_in',
      want: '1 passed',
      goal: 'The test uses `?`, and the test build stops with an error. Give the test what `?` needs so that it compiles and passes.',
      hint: 'What does a function with `?` inside need in its signature, and what must its last line give back?',
      starter: `fn parse_port(s: &str) -> Result<u16, std::num::ParseIntError> {
    s.parse()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_80() {
        let p = parse_port("80")?;
        assert_eq!(p, 80);
        Ok(())
    }
}
`,
      patch: [['fn parses_80() {', 'fn parses_80() -> Result<(), std::num::ParseIntError> {']],
    },
    hard: {
      name: 'parse_port',
      want: 'test result: ok',
      goal: 'The function `parse_port` should turn text into a port number, or give an `Err` with a message. The three tests are ready: one good port with `?`, and two bad inputs. Fill in the function so that all three pass.',
      hint: 'What does `parse` give back for "abc", and for a number that is too big for the type? What must the function return in that case?',
      starter: `fn parse_port(s: &str) -> Result<u16, String> {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn good_port() -> Result<(), String> {
        let p = parse_port("8080")?;
        assert_eq!(p, 8080);
        Ok(())
    }

    #[test]
    fn too_big() {
        assert!(parse_port("70000").is_err());
    }

    #[test]
    fn not_a_number() {
        assert!(parse_port("abc").is_err());
    }
}
`,
      patch: [['    todo!()\n', `    match s.parse() {
        Ok(p) => Ok(p),
        Err(_) => Err(format!("bad port: {}", s)),
    }
`]],
    },
  },
  p6: {
    easy: {
      name: 'own_counter',
      want: '2 passed',
      goal: '{{early:static-item}} Both tests use one shared counter, so one of them fails when the tests run at the same time. Change the code so that each test has its own counter and both pass.',
      hint: 'If a function must not reach for one shared value, what can you hand to it instead? Who should make that value?',
      starter: `use std::sync::atomic::{AtomicU32, Ordering};

static COUNTER: AtomicU32 = AtomicU32::new(0);

fn next_id() -> u32 {
    COUNTER.fetch_add(1, Ordering::SeqCst) + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_gets_one() {
        assert_eq!(next_id(), 1);
    }

    #[test]
    fn second_gets_one() {
        assert_eq!(next_id(), 1);
    }
}
`,
      patch: [
        ['static COUNTER: AtomicU32 = AtomicU32::new(0);\n\nfn next_id() -> u32 {\n    COUNTER.fetch_add', 'fn next_id(counter: &AtomicU32) -> u32 {\n    counter.fetch_add'],
        ['fn first_gets_one() {\n        assert_eq!(next_id(), 1);', 'fn first_gets_one() {\n        let counter = AtomicU32::new(0);\n        assert_eq!(next_id(&counter), 1);'],
        ['fn second_gets_one() {\n        assert_eq!(next_id(), 1);', 'fn second_gets_one() {\n        let counter = AtomicU32::new(0);\n        assert_eq!(next_id(&counter), 1);'],
      ],
    },
    hard: {
      name: 'id_gen',
      want: '2 passed',
      goal: '{{early:static-item}} The id generator keeps its numbers in one shared counter, so the two tests disturb each other. Give `IdGen` its own number inside the struct, so that every generator starts at 1 and both tests pass.',
      hint: 'Where should the next number live, if two generators must not share it? What must the method take so that it can change that number?',
      starter: `use std::sync::atomic::{AtomicU32, Ordering};

static NEXT: AtomicU32 = AtomicU32::new(1);

struct IdGen;

impl IdGen {
    fn give(&self) -> u32 {
        NEXT.fetch_add(1, Ordering::SeqCst)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_one_then_two() {
        let g = IdGen;
        assert_eq!(g.give(), 1);
        assert_eq!(g.give(), 2);
    }

    #[test]
    fn starts_at_one() {
        let g = IdGen;
        assert_eq!(g.give(), 1);
    }
}
`,
      patch: [
        ['use std::sync::atomic::{AtomicU32, Ordering};\n\nstatic NEXT: AtomicU32 = AtomicU32::new(1);\n\nstruct IdGen;\n\nimpl IdGen {\n    fn give(&self) -> u32 {\n        NEXT.fetch_add(1, Ordering::SeqCst)\n    }\n}',
          'struct IdGen {\n    next: u32,\n}\n\nimpl IdGen {\n    fn new() -> IdGen {\n        IdGen { next: 1 }\n    }\n\n    fn give(&mut self) -> u32 {\n        let id = self.next;\n        self.next += 1;\n        id\n    }\n}'],
        ['fn gives_one_then_two() {\n        let g = IdGen;', 'fn gives_one_then_two() {\n        let mut g = IdGen::new();'],
        ['fn starts_at_one() {\n        let g = IdGen;', 'fn starts_at_one() {\n        let mut g = IdGen::new();'],
      ],
    },
  },
  p7: {
    easy: {
      name: 'slow_check',
      want: '0 failed; 1 ignored',
      goal: 'The test `sums_to_one_million` is slow and known to be wrong for now. Park it so that a plain run skips it: the run must show 1 passed and 1 ignored. Give it the reason "slow".',
      hint: 'Which attribute makes a plain run skip a test? How do you write a reason into it?',
      starter: `fn double(x: u64) -> u64 {
    x * 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles_small() {
        assert_eq!(8, double(4));
    }

    #[test]
    fn sums_to_one_million() {
        let mut total: u64 = 0;
        for i in 0..1_000_000 {
            total += double(i);
        }
        assert_eq!(1, total);
    }
}
`,
      patch: [
        ['    #[test]\n    fn sums_to_one_million', '    #[test]\n    #[ignore = "slow"]\n    fn sums_to_one_million'],
      ],
    },
    hard: {
      name: 'fee_tier',
      want: '2 passed; 0 failed; 1 ignored',
      goal: 'Write `fee_tier` so that the two tests pass: a volume under 1000 is tier 1, and 1000 or more is tier 2. Leave the ignored test alone: it waits for the next price list.',
      hint: 'What does the function return for 999, and what for 1000? Which comparison gives exactly that edge?',
      starter: `fn fee_tier(volume: u64) -> u8 {
    todo!()
}

#[cfg(test)]
mod tier_bronze {
    use super::*;

    #[test]
    fn small_volume() {
        assert_eq!(1, fee_tier(999));
    }
}

#[cfg(test)]
mod tier_gold {
    use super::*;

    #[test]
    fn exactly_one_thousand() {
        assert_eq!(2, fee_tier(1000));
    }

    #[test]
    #[ignore = "waiting for the new price list"]
    fn tier_three_for_a_million() {
        assert_eq!(3, fee_tier(1_000_000));
    }
}
`,
      patch: [
        ['    todo!()', '    if volume < 1000 {\n        1\n    } else {\n        2\n    }'],
      ],
    },
  },
  p8: {
    easy: {
      name: 'describe_shape',
      want: '2 passed',
      goal: 'The function `describe` should return the text `area is 9` for a side of 3. It must use the private helper `square_area`. Write `describe` so both tests pass.',
      hint: 'What does `square_area(3)` give? Which macro builds a `String` from a number?',
      starter: `fn square_area(side: u32) -> u32 {
    side * side
}

fn describe(side: u32) -> String {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn helper_works() {
        assert_eq!(9, square_area(3));
    }

    #[test]
    fn describes_the_area() {
        assert_eq!("area is 9", describe(3));
    }
}
`,
      patch: [['    todo!()', '    format!("area is {}", square_area(side))']],
    },
    hard: {
      name: 'fake_clock',
      want: '2 passed',
      goal: 'The function `now_secs` stands for a real clock: it always gives a huge number, so the test `not_expired_yet` fails. Keep the real one for plain builds only, and add a test-only copy that gives 1000. Then both tests pass.',
      hint: 'Which attribute keeps a function out of a plain build? Which one keeps it out of a test build?',
      starter: `fn now_secs() -> u64 {
    1_900_000_000
}

fn is_expired(deadline: u64) -> bool {
    now_secs() >= deadline
}

fn main() {
    println!("{}", is_expired(1000));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn expired_at_the_deadline() {
        assert!(is_expired(1000));
    }

    #[test]
    fn not_expired_yet() {
        assert!(!is_expired(1001));
    }
}
`,
      patch: [['fn now_secs() -> u64 {\n    1_900_000_000\n}', '#[cfg(not(test))]\nfn now_secs() -> u64 {\n    1_900_000_000\n}\n\n#[cfg(test)]\nfn now_secs() -> u64 {\n    1000\n}']],
    },
  },
  p9: {
    easy: {
      name: 'discount',
      want: '2 passed',
      goal: 'The module `outside` stands for a file in the `tests` folder: it may use only the `pub` items of `api`. Write `apply_discount` so that it takes `percent` off `price`: 200 with 50 gives 100, and 200 with 0 gives 200.',
      hint: 'How much is taken off? What is left after that?',
      starter: `mod api {
    pub fn apply_discount(price: u32, percent: u32) -> u32 {
        todo!()
    }
}

#[cfg(test)]
mod outside {
    use super::api;

    #[test]
    fn half_off() {
        assert_eq!(100, api::apply_discount(200, 50));
    }

    #[test]
    fn no_discount() {
        assert_eq!(200, api::apply_discount(200, 0));
    }
}
`,
      patch: [['        todo!()', '        price - price * percent / 100']],
    },
    hard: {
      name: 'public_door',
      want: '2 passed',
      goal: 'The module `outside` stands for a file in the `tests` folder: it sees only `pub` items, and `tax` is private, so the first test does not build. Change that test to check `api::total_with_tax(50)`, which must give 60. Then write `total_with_tax`: the amount plus its tax.',
      hint: 'Which function may `outside` call? What does it need from the private helper `tax`? Can `total_with_tax` call `tax`?',
      starter: `mod api {
    fn tax(amount: u32) -> u32 {
        amount / 5
    }

    pub fn total_with_tax(amount: u32) -> u32 {
        todo!()
    }
}

#[cfg(test)]
mod outside {
    use super::api;

    #[test]
    fn tax_on_fifty() {
        assert_eq!(10, api::tax(50));
    }

    #[test]
    fn total_for_hundred() {
        assert_eq!(120, api::total_with_tax(100));
    }
}
`,
      patch: [['        todo!()', '        amount + tax(amount)'], ['fn tax_on_fifty() {\n        assert_eq!(10, api::tax(50));', 'fn total_on_fifty() {\n        assert_eq!(60, api::total_with_tax(50));']],
    },
  },
  p10: {
    easy: {
      name: 'refuse_empty',
      want: '2 passed',
      goal: 'Tests can check `greet` directly, and `main` only calls it. Write `greet` so that a name gives `Ok("hello Ada")`, and an empty name gives `Err("no name")`.',
      hint: 'How do you test for an empty `&str`? What type does each branch return: `Ok(...)` or `Err(...)`, both with a `String` inside?',
      starter: `fn greet(name: &str) -> Result<String, String> {
    todo!()
}

fn main() {
    match greet("Ada") {
        Ok(text) => println!("{text}"),
        Err(why) => println!("error: {why}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greets_a_name() {
        assert_eq!(Ok("hello Ada".to_string()), greet("Ada"));
    }

    #[test]
    fn refuses_an_empty_name() {
        assert_eq!(Err("no name".to_string()), greet(""));
    }
}
`,
      patch: [['    todo!()', '    if name.is_empty() {\n        Err("no name".to_string())\n    } else {\n        Ok(format!("hello {name}"))\n    }']],
    },
    hard: {
      name: 'shared_fixture',
      want: '2 passed',
      goal: 'The module `common` stands for `tests/common/mod.rs`: shared test data. The module `outside` stands for a test file that uses it. Write `total` so that it adds up every balance in the slice: the shared sample gives 60, and an empty slice gives 0.',
      hint: 'Which loop visits every item of a slice? Where do you keep the running sum, and what do you return at the end?',
      starter: `pub fn total(balances: &[u64]) -> u64 {
    todo!()
}

mod common {
    pub fn sample_balances() -> [u64; 3] {
        [10, 20, 30]
    }
}

#[cfg(test)]
mod outside {
    use super::common;
    use super::total;

    #[test]
    fn totals_the_sample() {
        assert_eq!(60, total(&common::sample_balances()));
    }

    #[test]
    fn totals_nothing() {
        assert_eq!(0, total(&[]));
    }
}
`,
      patch: [['    todo!()', '    let mut sum = 0;\n    for b in balances {\n        sum += b;\n    }\n    sum']],
    },
  },
};
