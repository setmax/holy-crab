// p5 ladder: trpl::channel. Receivers read until None, and every sender is moved into a task, so no test can hang.
const r = String.raw;
module.exports = {
  p5: {
    easy: {
      name: 'first_value', want: '1 passed',
      goal: 'Write the last line of `first`: wait for the value that was sent, and give it back. Replace the `todo!()` line.',
      hint: 'Which call on the receiver waits for the next value? What comes back from it, and what do you do to get the number out?',
      starter: r`fn first() -> i32 {
    trpl::run(async {
        let (tx, mut rx) = trpl::channel();
        tx.send(10).unwrap();

        todo!()
    })
}

fn main() {
    println!("{}", first());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_ten() {
        assert_eq!(first(), 10);
    }
}
`,
      patch: [['todo!()', 'rx.recv().await.unwrap()']],
    },
    hard: {
      name: 'collect_two', want: '2 passed',
      goal: 'Write `collect_two`: two tasks each send the numbers of one list, using clones of one sender. Read until the channel is finished and give back all numbers, sorted.',
      hint: 'How many senders do you need? What must each task own? What ends the receiving loop? Does the arrival order stay the same on every run?',
      starter: r`fn collect_two(a: Vec<i32>, b: Vec<i32>) -> Vec<i32> {
    todo!()
}

fn main() {
    println!("{:?}", collect_two(vec![3, 1], vec![2]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_all_numbers_sorted() {
        assert_eq!(collect_two(vec![3, 1], vec![2]), vec![1, 2, 3]);
    }

    #[test]
    fn works_with_an_empty_list() {
        assert_eq!(collect_two(Vec::new(), vec![5, 4]), vec![4, 5]);
    }
}
`,
      patch: [['todo!()', 'trpl::run(async {\n        let (tx, mut rx) = trpl::channel();\n        let tx2 = tx.clone();\n\n        trpl::spawn_task(async move {\n            for n in a {\n                tx.send(n).unwrap();\n            }\n        });\n        trpl::spawn_task(async move {\n            for n in b {\n                tx2.send(n).unwrap();\n            }\n        });\n\n        let mut got = Vec::new();\n        loop {\n            match rx.recv().await {\n                Some(n) => got.push(n),\n                None => break,\n            }\n        }\n        got.sort();\n        got\n    })']],
    },
  },
};
