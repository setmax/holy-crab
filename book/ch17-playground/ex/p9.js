// p9 ladder: streams from a list. No timing in any test.
const r = String.raw;
module.exports = {
  p9: {
    easy: {
      name: 'sum_stream', want: '1 passed',
      goal: 'Finish `sum_stream`: read the stream until it ends and add every item to `total`. Replace the `todo!()` line.',
      hint: 'What do you write to ask a stream for its next item? What are the two cases you must handle, and which one stops the loop?',
      starter: r`use trpl::StreamExt;

fn sum_stream(values: Vec<i32>) -> i32 {
    trpl::run(async {
        let mut stream = trpl::stream_from_iter(values);
        let mut total = 0;

        todo!()
    })
}

fn main() {
    println!("{}", sum_stream(vec![1, 2, 3]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_items() {
        assert_eq!(sum_stream(vec![1, 2, 3]), 6);
    }
}
`,
      patch: [['todo!()', 'loop {\n            match stream.next().await {\n                Some(n) => total += n,\n                None => break,\n            }\n        }\n        total']],
    },
    hard: {
      name: 'evens_doubled', want: '2 passed',
      goal: 'Write `evens_doubled`: read a stream of the numbers and collect the doubled value of every even number, in the order they arrive.',
      hint: 'Where do the doubled numbers go while you read? What decides whether an item is kept? How do you know the stream is over?',
      starter: r`use trpl::StreamExt;

fn evens_doubled(values: Vec<i32>) -> Vec<i32> {
    todo!()
}

fn main() {
    println!("{:?}", evens_doubled(vec![1, 2, 3, 4]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_and_doubles_evens() {
        assert_eq!(evens_doubled(vec![1, 2, 3, 4]), vec![4, 8]);
    }

    #[test]
    fn no_evens_gives_nothing() {
        assert_eq!(evens_doubled(vec![1, 3]), Vec::<i32>::new());
    }
}
`,
      patch: [['todo!()', 'trpl::run(async {\n        let mut stream = trpl::stream_from_iter(values);\n        let mut out = Vec::new();\n\n        loop {\n            match stream.next().await {\n                Some(n) => {\n                    if n % 2 == 0 {\n                        out.push(n * 2);\n                    }\n                }\n                None => break,\n            }\n        }\n        out\n    })']],
    },
  },
};
