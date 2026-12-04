// p4 ladder: spawn_task. Every handle is awaited before a value is used, so every test is deterministic.
const r = String.raw;
module.exports = {
  p4: {
    easy: {
      name: 'task_answer', want: '1 passed',
      goal: 'Write the last line of `answer`: wait for the task and give back what it produced. Replace the `todo!()` line.',
      hint: 'What does `spawn_task` give back? What do you write after a handle to wait for it? What does that give you, and how do you get the number out?',
      starter: r`fn answer() -> i32 {
    trpl::run(async {
        let handle = trpl::spawn_task(async { 6 * 7 });

        todo!()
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
      patch: [['todo!()', 'handle.await.unwrap()']],
    },
    hard: {
      name: 'sum_chunks', want: '2 passed',
      goal: 'Write `sum_chunks`: start one task for every chunk. Each task adds up its own chunk. Then wait for the tasks in order and add their results.',
      hint: 'What must each task own? How do you keep the handles until later? In what order do you wait for them?',
      starter: r`fn sum_chunks(chunks: Vec<Vec<i32>>) -> i32 {
    todo!()
}

fn main() {
    println!("{}", sum_chunks(vec![vec![1, 2], vec![3, 4, 5]]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_every_chunk() {
        assert_eq!(sum_chunks(vec![vec![1, 2], vec![3, 4, 5]]), 15);
    }

    #[test]
    fn no_chunks_gives_zero() {
        assert_eq!(sum_chunks(Vec::new()), 0);
    }
}
`,
      patch: [['todo!()', 'trpl::run(async {\n        let mut handles = Vec::new();\n        for chunk in chunks {\n            handles.push(trpl::spawn_task(async move {\n                let mut sum = 0;\n                for n in chunk {\n                    sum += n;\n                }\n                sum\n            }));\n        }\n\n        let mut total = 0;\n        for handle in handles {\n            total += handle.await.unwrap();\n        }\n        total\n    })']],
    },
  },
};
