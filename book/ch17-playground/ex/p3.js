// p3 ladder: trpl::race. Every wait pair differs by 100 ms or more, so each test is deterministic.
const r = String.raw;
module.exports = {
  p3: {
    easy: {
      name: 'first_text', want: '1 passed',
      goal: 'Write the race inside `winner`: it must give back the text of whichever future finishes first. Replace the `todo!()` line.',
      hint: 'Which function runs two futures together? What comes back from it, and what must you do with that answer to get the text out?',
      starter: r`use std::time::Duration;
use trpl::Either;

fn winner() -> &'static str {
    trpl::run(async {
        let slow = async {
            trpl::sleep(Duration::from_millis(300)).await;
            "slow"
        };
        let fast = async {
            trpl::sleep(Duration::from_millis(30)).await;
            "fast"
        };

        todo!()
    })
}

fn main() {
    println!("{}", winner());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_fast_one_wins() {
        assert_eq!(winner(), "fast");
    }
}
`,
      patch: [['todo!()', 'match trpl::race(slow, fast).await {\n            Either::Left(text) => text,\n            Either::Right(text) => text,\n        }']],
    },
    hard: {
      name: 'fastest_of_three', want: '2 passed',
      goal: 'Write `fastest`: three waits start together, and the function gives back the length in milliseconds of the shortest one. `wait` is given. Build it from `trpl::race` calls; two races are enough.',
      hint: 'A race has two futures. How can the winner of one race be used as one of the two futures of the next race? What type comes out of a race?',
      starter: r`use std::time::Duration;
use trpl::Either;

async fn wait(ms: u64) -> u64 {
    trpl::sleep(Duration::from_millis(ms)).await;
    ms
}

fn fastest(a: u64, b: u64, c: u64) -> u64 {
    todo!()
}

fn main() {
    println!("{}", fastest(300, 100, 500));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn middle_is_fastest() {
        assert_eq!(fastest(300, 100, 500), 100);
    }

    #[test]
    fn last_is_fastest() {
        assert_eq!(fastest(500, 300, 100), 100);
    }
}
`,
      patch: [['todo!()', 'async fn first_two(a: u64, b: u64) -> u64 {\n        match trpl::race(wait(a), wait(b)).await {\n            Either::Left(ms) => ms,\n            Either::Right(ms) => ms,\n        }\n    }\n\n    trpl::run(async {\n        match trpl::race(first_two(a, b), wait(c)).await {\n            Either::Left(ms) => ms,\n            Either::Right(ms) => ms,\n        }\n    })']],
    },
  },
};
