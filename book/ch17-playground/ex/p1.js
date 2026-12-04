// p1 ladder: async fn + .await. Tests are deterministic (every future is awaited before a value is used). The frame trpl::run carries the early note in the goal.
const r = String.raw;
module.exports = {
  p1: {
    easy: {
      name: 'await_double', want: '1 passed',
      goal: 'Fix `answer`: it should give back 42, but the block returns a future instead of a number. Add the missing piece. {{early:future-runtime}}',
      hint: 'What does calling `double(21)` give back? Which word, written after it, starts the future and hands back its result?',
      starter: r`use std::time::Duration;

async fn double(n: i32) -> i32 {
    trpl::sleep(Duration::from_millis(10)).await;
    n * 2
}

fn answer() -> i32 {
    trpl::run(async {
        let n = double(21);
        n
    })
}

fn main() {
    println!("{}", answer());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_forty_two() {
        assert_eq!(answer(), 42);
    }
}
`,
      patch: [['double(21);', 'double(21).await;']],
    },
    hard: {
      name: 'sum_mixed', want: '3 passed',
      goal: 'Write the async function `sum_mixed(n)`: for each number `i` from 1 up to and including `n`, add `double(i)` when `i` is odd and `triple(i)` when `i` is even. Wait for each call in turn, and give back the total. {{early:future-runtime}}',
      hint: 'Where does the total live while the loop runs? What must happen to each future before you can add its number?',
      starter: r`use std::time::Duration;

async fn double(n: i32) -> i32 {
    trpl::sleep(Duration::from_millis(10)).await;
    n * 2
}

async fn triple(n: i32) -> i32 {
    trpl::sleep(Duration::from_millis(10)).await;
    n * 3
}

async fn sum_mixed(n: i32) -> i32 {
    todo!()
}

fn main() {
    trpl::run(async {
        println!("{}", sum_mixed(4).await);
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn up_to_four() {
        let got = trpl::run(async { sum_mixed(4).await });
        assert_eq!(got, 26);
    }

    #[test]
    fn only_one() {
        let got = trpl::run(async { sum_mixed(1).await });
        assert_eq!(got, 2);
    }

    #[test]
    fn nothing() {
        let got = trpl::run(async { sum_mixed(0).await });
        assert_eq!(got, 0);
    }
}
`,
      patch: [['    todo!()\n}\n\nfn main', '    let mut total = 0;\n    for i in 1..=n {\n        if i % 2 == 1 {\n            total += double(i).await;\n        } else {\n            total += triple(i).await;\n        }\n    }\n    total\n}\n\nfn main']],
    },
  },
};
