// p11 ladder: easy + medium + hard (the type Vec<Pin<Box<dyn Future<Output = i32>>>> is always given). No timing in any test.
const r = String.raw;
module.exports = {
  p11: {
    easy: {
      name: 'pin_the_second', want: '1 passed',
      goal: 'The first future in the list is pinned, the second one is not, and the compiler rejects the list. Fix the second one. The type of the list is given. {{early:dyn-trait-object}} {{early:vec-box-dyn}}',
      hint: 'Which call did the first future get that the second one did not? What does the list type say each element must be?',
      starter: r`use std::future::Future;
use std::pin::Pin;

async fn seven() -> i32 {
    7
}

fn total() -> i32 {
    trpl::run(async {
        let a = async { 10 };
        let futures: Vec<Pin<Box<dyn Future<Output = i32>>>> = vec![Box::pin(a), Box::new(seven())];

        let results = trpl::join_all(futures).await;
        let mut sum = 0;
        for n in results {
            sum += n;
        }
        sum
    })
}

fn main() {
    println!("{}", total());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_both_futures() {
        assert_eq!(total(), 17);
    }
}
`,
      patch: [['Box::new(seven())', 'Box::pin(seven())']],
    },
    medium: {
      name: 'pin_three', want: '2 passed',
      goal: 'Write `sum_all`: it gets a list of numbers. Make one future for each number that gives back the number times ten (`times_ten` is given), pin each one in a box, run them all with `join_all` and add up the results. The type of the list is given. {{early:dyn-trait-object}} {{early:vec-box-dyn}}',
      hint: 'What goes into the list for each number? Which call turns a future into the element type? What does `join_all` give back?',
      starter: r`use std::future::Future;
use std::pin::Pin;

async fn times_ten(n: i32) -> i32 {
    n * 10
}

fn sum_all(numbers: Vec<i32>) -> i32 {
    trpl::run(async {
        let mut futures: Vec<Pin<Box<dyn Future<Output = i32>>>> = Vec::new();

        todo!()
    })
}

fn main() {
    println!("{}", sum_all(vec![1, 2, 3]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_tens() {
        assert_eq!(sum_all(vec![1, 2, 3]), 60);
    }

    #[test]
    fn empty_list_is_zero() {
        assert_eq!(sum_all(Vec::new()), 0);
    }
}
`,
      patch: [['todo!()', 'for n in numbers {\n            futures.push(Box::pin(times_ten(n)));\n        }\n\n        let results = trpl::join_all(futures).await;\n        let mut sum = 0;\n        for r in results {\n            sum += r;\n        }\n        sum']],
    },
    hard: {
      name: 'pin_mixed', want: '2 passed',
      goal: 'Write `sum_mixed`: it gets a list of numbers and a yes-or-no flag. For each number, add one `double` future (`double` is an `async fn` and is given). If the flag is true, also add one `async` block for each number that gives back the number plus one. Pin each future in a box, run them all with `join_all` and add up the results. The type of the list is given. {{early:dyn-trait-object}} {{early:vec-box-dyn}}',
      hint: 'Two kinds of future go in one list: how does the `async` block become the same type as `double(n)`? Where should the `if` go, inside or outside the loop?',
      starter: r`use std::future::Future;
use std::pin::Pin;

async fn double(n: i32) -> i32 {
    n * 2
}

fn sum_mixed(numbers: Vec<i32>, extra: bool) -> i32 {
    trpl::run(async {
        let mut futures: Vec<Pin<Box<dyn Future<Output = i32>>>> = Vec::new();

        0
    })
}

fn main() {
    println!("{}", sum_mixed(vec![1, 2, 3], true));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles_only() {
        assert_eq!(sum_mixed(vec![1, 2, 3], false), 12);
    }

    #[test]
    fn doubles_and_plus_one() {
        assert_eq!(sum_mixed(vec![1, 2, 3], true), 21);
    }
}
`,
      patch: [['Vec::new();\n\n        0', 'Vec::new();\n\n        for n in numbers {\n            futures.push(Box::pin(double(n)));\n            if extra {\n                futures.push(Box::pin(async move { n + 1 }));\n            }\n        }\n\n        let results = trpl::join_all(futures).await;\n        let mut sum = 0;\n        for r in results {\n            sum += r;\n        }\n        sum']],
    },
  },
};
