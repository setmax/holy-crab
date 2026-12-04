// Build ladder per part: easy (fix or fill) + hard (write from a spec). Tests FAIL on the starter, PASS on the solution.
// Write-tests exercises carry `mutants`: the solution tests must fail on every mutant. `want` = text the test output must contain.
module.exports = {
  p1: {
    hard: {
      name: 'catch_the_edge',
      want: 'test result: ok',
      goal: 'The function `is_adult` says who may enter. Write two tests inside `mod tests`: one that proves 18 is an adult, and one that proves 17 is not. The page also runs your tests on buggy copies of the function. There are 3 buggy copies: one is too strict at the edge, one is too loose at the edge, and one lets everyone in. You never see their code. Your tests must pass on the real one and fail on every buggy copy.',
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
        { label: 'edge too strict', swap: [['age >= 18', 'age > 18']] },
        { label: 'edge too loose', swap: [['age >= 18', 'age >= 17']] },
        { label: 'says yes to everyone', swap: [['age >= 18', 'true']] },
      ],
    },
  },
  p2: {
    hard: {
      name: 'clamp_tests',
      want: 'test result: ok',
      goal: 'The function `clamp` keeps a number between `lo` and `hi`. Write tests inside `mod tests` that check the three places the input can be: below the range, inside it, and above it. The page also runs your tests on buggy copies of `clamp`. There are 3 buggy copies: one returns the wrong value below the range, one moves the upper edge by one, and one returns the wrong value inside the range. You never see their code. Your tests must pass on the real one and fail on every buggy copy.',
      hint: 'Which input lies just below the range, and which lies just above it? What should come back for a value inside? Also test a value just one above `hi`.',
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
        { label: 'wrong value below the range', swap: [['if x < lo {\n        lo', 'if x < lo {\n        hi']] },
        { label: 'upper edge moved by one', swap: [['x > hi', 'x > hi + 1']] },
        { label: 'wrong value inside the range', swap: [['} else {\n        x', '} else {\n        lo']] },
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
      name: 'grade_table',
      want: '1 passed',
      goal: 'parse_grade turns a score into a letter: 90 or more is A, 80 or more is B, 60 or more is C, anything else F. One score is wrong today. Write one test that checks 95, 80, 60 and 59 in a loop, and put the score in the message so a failure names it. The test will fail on one score: fix the function, then all cases pass.',
      hint: 'Which comparison is one off? What goes into the third argument of assert_eq! so the report says which score failed?',
      starter: `fn parse_grade(score: i32) -> &'static str {
    if score >= 90 {
        "A"
    } else if score > 80 {
        "B"
    } else if score >= 60 {
        "C"
    } else {
        "F"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // TODO: one test, four cases in a loop, the score in the message
}
`,
      patch: [['if score > 80 {', 'if score >= 80 {'], ['    // TODO: one test, four cases in a loop, the score in the message\n', `    #[test]
    fn all_four_letters() {
        let cases = [(95, "A"), (80, "B"), (60, "C"), (59, "F")];
        for (score, want) in cases {
            assert_eq!(parse_grade(score), want, "score was {}", score);
        }
    }
`]],
    },
  },
  p4: {
    hard: {
      name: 'withdraw_tests',
      want: 'test result: ok',
      goal: '`withdraw` takes money out of a balance, so a bug in it means money goes missing. The rules are written above the function. Write tests inside `mod tests`: at least one test for each rule. For rule 3, check the panic message too, so a panic for a different reason does not pass. The page then checks how strict your tests are: it secretly breaks `withdraw` in 4 ways, one at a time. Your tests must pass on the real function and fail on every broken version. If one slips through, the page tells you which rule your tests did not check well enough.',
      hint: 'Rules 2 and 3 are about edges. What is the biggest amount that must NOT panic, and the smallest that must? `#[should_panic(expected = "...")]` also checks the message. Do not put `#[should_panic]` on the normal tests.',
      starter: `// Rules of withdraw:
// 1. Taking part of the balance returns what is left.
// 2. Taking exactly the whole balance is allowed and returns 0.
// 3. Taking even one more than the balance panics, and the panic message says why.
fn withdraw(balance: u64, amount: u64) -> u64 {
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
        withdraw(10, 11);
    }
`]],
      mutants: [
        { label: 'rule 2: the whole balance is allowed', swap: [['amount > balance', 'amount >= balance']] },
        { label: 'rule 3: one more than the balance must panic', swap: [['amount > balance', 'amount > balance * 2']] },
        { label: 'rule 3: the panic message', swap: [['insufficient funds', 'not enough money']] },
        { label: 'rule 1: the subtraction', swap: [['balance - amount', 'balance + amount']] },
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
      goal: 'The module `outside` stands for a file in the tests folder: it sees only `pub` items. Write two integration tests for the public API: 50 with its tax gives 60, and 0 gives 0. Do not call `tax`: it is private. Fix the starter test and make both pass.',
      hint: 'Which function may `outside` call? Which two values show the boundary and the smallest amount?',
      starter: `mod api {
    fn tax(amount: u32) -> u32 {
        amount / 5
    }

    pub fn total_with_tax(amount: u32) -> u32 {
        amount + tax(amount)
    }
}

#[cfg(test)]
mod outside {
    use super::api;

    #[test]
    fn boundary_is_sixty() {
        assert_eq!(61, api::total_with_tax(50));
    }
}
`,
      patch: [['        assert_eq!(61, api::total_with_tax(50));', '        assert_eq!(60, api::total_with_tax(50));\n    }\n\n    #[test]\n    fn zero_stays_zero() {\n        assert_eq!(0, api::total_with_tax(0));']],
    }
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
