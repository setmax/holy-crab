// p6 ladder: join! and join_all. Results are totals or sorted lists, never an order that depends on timing.
const r = String.raw;
module.exports = {
  p6: {
    easy: {
      name: 'join_two', want: '2 passed',
      goal: 'Fix `total`: it waits for the two futures one after the other. Run them together with `join!`, take the two results out of what comes back, and add them. The test under it uses a stopwatch (`Instant::now()` and `.elapsed()`) to check the two futures ran together: it is given, you do not write it.',
      hint: 'What does `join!` give back for two futures? How do you take that apart into two numbers?',
      starter: r`use std::time::Duration;

async fn slow_ten() -> i32 {
    trpl::sleep(Duration::from_millis(100)).await;
    10
}

async fn slow_five() -> i32 {
    trpl::sleep(Duration::from_millis(100)).await;
    5
}

fn total() -> i32 {
    trpl::run(async {
        let a = slow_ten().await;
        let b = slow_five().await;
        a + b
    })
}

fn main() {
    println!("{}", total());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_both() {
        assert_eq!(total(), 15);
    }

    #[test]
    fn runs_them_together() {
        let start = std::time::Instant::now();
        total();
        assert!(start.elapsed() < Duration::from_millis(180));
    }
}
`,
      patch: [['let a = slow_ten().await;\n        let b = slow_five().await;', 'let (a, b) = trpl::join!(slow_ten(), slow_five());']],
    },
    hard: {
      name: 'squares_sorted', want: '2 passed',
      goal: 'Write `squares`: make one future for every number of the list (use `square`), run them all together with `join_all`, and give back the squares sorted from small to large.',
      hint: 'How do you make a list of futures from a list of numbers? What does `join_all` give back? Which order do the results come back in?',
      starter: r`use std::time::Duration;

async fn square(n: i32) -> i32 {
    trpl::sleep(Duration::from_millis(10)).await;
    n * n
}

fn squares(numbers: Vec<i32>) -> Vec<i32> {
    todo!()
}

fn main() {
    println!("{:?}", squares(vec![3, 1, 2]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_sorted_squares() {
        assert_eq!(squares(vec![3, 1, 2]), vec![1, 4, 9]);
    }

    #[test]
    fn no_numbers_no_squares() {
        assert_eq!(squares(Vec::new()), Vec::<i32>::new());
    }
}
`,
      patch: [['todo!()', 'trpl::run(async {\n        let mut futures = Vec::new();\n        for n in numbers {\n            futures.push(square(n));\n        }\n\n        let mut results = trpl::join_all(futures).await;\n        results.sort();\n        results\n    })']],
    },
  },
};
