// p3 ladder: many threads, handles in a Vec, joined in order.
const r = String.raw;
module.exports = {
  p3: {
    easy: {
      name: 'join_the_first', want: '1 passed',
      goal: 'Three threads are started and their handles are in a `Vec`. Take out the first handle, wait for it, and give back its result.',
      hint: 'Which `Vec` call takes one item out by its place? What do you call on a handle to get the thread\'s result?',
      starter: r`use std::thread;

fn first_square() -> i32 {
    let mut handles = Vec::new();

    for n in 1..=3 {
        handles.push(thread::spawn(move || n * n));
    }

    todo!()
}

fn main() {
    println!("{}", first_square());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_is_one() {
        assert_eq!(first_square(), 1);
    }
}
`,
      patch: [['todo!()', 'let first = handles.remove(0);\n    first.join().unwrap()']],
    },
    medium: {
      name: 'squares_in_threads', want: '2 passed',
      goal: 'Write `squares`: one thread for each number from 1 to `n`, each returning its square. Give back the squares as a `Vec`, in the order 1, then 2, then 3, up to n.',
      hint: 'Where do the handles go while the threads run? In which order do you join them? What does 0 mean for `1..=n`?',
      starter: r`use std::thread;

fn squares(n: i32) -> Vec<i32> {
    todo!()
}

fn main() {
    println!("{:?}", squares(4));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn four_squares() {
        assert_eq!(squares(4), vec![1, 4, 9, 16]);
    }

    #[test]
    fn zero_is_empty() {
        assert_eq!(squares(0), Vec::<i32>::new());
    }
}
`,
      patch: [['todo!()', 'let mut handles = Vec::new();\n    for i in 1..=n {\n        handles.push(thread::spawn(move || i * i));\n    }\n\n    let mut results = Vec::new();\n    for h in handles {\n        results.push(h.join().unwrap());\n    }\n    results']],
    },
    hard: {
      name: 'sum_rows', want: '2 passed',
      goal: 'Write `sum_rows`: one thread for each row, which adds up the numbers of its row. Give back the sum of all the row sums.',
      hint: 'How do you give each thread its own row? What does the closure own, and what does it return? Where do you add the row sums together?',
      starter: r`use std::thread;

fn sum_rows(rows: Vec<Vec<i32>>) -> i32 {
    todo!()
}

fn main() {
    println!("{}", sum_rows(vec![vec![1, 2], vec![3]]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_all_rows() {
        let rows = vec![vec![1, 2], vec![3], vec![4, 5, 6]];
        assert_eq!(sum_rows(rows), 21);
    }

    #[test]
    fn no_rows_is_zero() {
        assert_eq!(sum_rows(Vec::new()), 0);
    }
}
`,
      patch: [['todo!()', 'let mut handles = Vec::new();\n    for row in rows {\n        handles.push(thread::spawn(move || {\n            let mut sum = 0;\n            for n in row {\n                sum += n;\n            }\n            sum\n        }));\n    }\n\n    let mut total = 0;\n    for h in handles {\n        total += h.join().unwrap();\n    }\n    total']],
    },
  },
};
