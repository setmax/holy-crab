// p8 ladder: timeout. Every wait differs from its limit by 100 ms or more.
const r = String.raw;
module.exports = {
  p8: {
    easy: {
      name: 'use_timeout', want: '2 passed',
      goal: 'Finish `try_fetch`: call `timeout` with `fetch(ms)` and a limit of 200 milliseconds, and give back its answer. `timeout` is given.',
      hint: 'What does `timeout` take, and in which order? Does calling it give the answer at once, or a future?',
      starter: r`use std::future::Future;
use std::time::Duration;
use trpl::Either;

async fn timeout<T>(future: impl Future<Output = T>, ms: u64) -> Result<T, ()> {
    match trpl::race(future, trpl::sleep(Duration::from_millis(ms))).await {
        Either::Left(value) => Ok(value),
        Either::Right(()) => Err(()),
    }
}

async fn fetch(ms: u64) -> u64 {
    trpl::sleep(Duration::from_millis(ms)).await;
    ms
}

fn try_fetch(ms: u64) -> Result<u64, ()> {
    trpl::run(async {
        todo!()
    })
}

fn main() {
    println!("{:?}", try_fetch(20));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quick_fetch_is_ok() {
        assert_eq!(try_fetch(20), Ok(20));
    }

    #[test]
    fn slow_fetch_is_an_error() {
        assert_eq!(try_fetch(400), Err(()));
    }
}
`,
      patch: [['todo!()', 'timeout(fetch(ms), 200).await']],
    },
    hard: {
      name: 'first_in_time', want: '2 passed',
      goal: 'Write `first_in_time`: try the first wait with a limit of 200 ms. If that is in time, give back its number. If not, try the second wait with the same limit. If that fails too, give back `Err(())`. `timeout` is given.',
      hint: 'What does the first `timeout` give back when it fails? How do you keep the second try from running when the first one worked? What is the order of the two waits?',
      starter: r`use std::future::Future;
use std::time::Duration;
use trpl::Either;

async fn timeout<T>(future: impl Future<Output = T>, ms: u64) -> Result<T, ()> {
    match trpl::race(future, trpl::sleep(Duration::from_millis(ms))).await {
        Either::Left(value) => Ok(value),
        Either::Right(()) => Err(()),
    }
}

async fn fetch(ms: u64) -> u64 {
    trpl::sleep(Duration::from_millis(ms)).await;
    ms
}

fn first_in_time(a: u64, b: u64) -> Result<u64, ()> {
    todo!()
}

fn main() {
    println!("{:?}", first_in_time(400, 20));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn second_try_saves_it() {
        assert_eq!(first_in_time(400, 20), Ok(20));
    }

    #[test]
    fn both_too_slow() {
        assert_eq!(first_in_time(400, 500), Err(()));
    }
}
`,
      patch: [['todo!()', 'trpl::run(async {\n        match timeout(fetch(a), 200).await {\n            Ok(ms) => Ok(ms),\n            Err(()) => timeout(fetch(b), 200).await,\n        }\n    })']],
    },
  },
};
