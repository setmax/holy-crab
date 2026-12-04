// p7 ladder: Arc (read-only sharing). Tests join every thread before they look at a value.
const r = String.raw;
module.exports = {
  p7: {
    easy: {
      name: 'count_two_owners', want: '1 passed',
      goal: 'Return how many owners the `Arc` has after one clone. Fill the missing call.',
      hint: 'Which `Arc` function gives the number of owners? What do you pass to it: the `Arc` or a reference to it?',
      starter: r`use std::sync::Arc;

fn owners() -> usize {
    let a = Arc::new(5);
    let b = Arc::clone(&a);

    todo!()
}

fn main() {
    println!("{}", owners());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_owners() {
        assert_eq!(owners(), 2);
    }
}
`,
      patch: [['todo!()', 'Arc::strong_count(&a)']],
    },
    medium: {
      name: 'sum_shared', want: '2 passed',
      goal: 'Write `sum_shared`: put `data` in an `Arc`, and let two threads each add up one half. The first thread takes the numbers before the middle, the second takes the rest. Give back the sum of both halves.',
      hint: 'How many `Arc` owners do the two threads need? Where is the middle: what is `len() / 2`? What does each thread return?',
      starter: r`use std::sync::Arc;
use std::thread;

fn sum_shared(data: Vec<i32>) -> i32 {
    todo!()
}

fn main() {
    println!("{}", sum_shared(vec![1, 2, 3, 4, 5]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sums_five_numbers() {
        assert_eq!(sum_shared(vec![1, 2, 3, 4, 5]), 15);
    }

    #[test]
    fn empty_is_zero() {
        assert_eq!(sum_shared(Vec::new()), 0);
    }
}
`,
      patch: [['todo!()', 'let data = Arc::new(data);\n    let mid = data.len() / 2;\n\n    let first = Arc::clone(&data);\n    let h1 = thread::spawn(move || {\n        let mut sum = 0;\n        for i in 0..mid {\n            sum += first[i];\n        }\n        sum\n    });\n\n    let second = Arc::clone(&data);\n    let h2 = thread::spawn(move || {\n        let mut sum = 0;\n        for i in mid..second.len() {\n            sum += second[i];\n        }\n        sum\n    });\n\n    h1.join().unwrap() + h2.join().unwrap()']],
    },
    hard: {
      name: 'count_after_join', want: '2 passed',
      goal: 'Write `final_count`: put a number in an `Arc`, start three threads that each own a clone and read the number, join all three, and give back `Arc::strong_count` of your own `Arc`.',
      hint: 'What does each thread need of its own? When does a thread give up its owner? At which moment is it safe to ask for the count?',
      starter: r`use std::sync::Arc;
use std::thread;

fn final_count() -> usize {
    todo!()
}

fn main() {
    println!("{}", final_count());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn back_to_one() {
        assert_eq!(final_count(), 1);
    }

    #[test]
    fn same_every_time() {
        assert_eq!(final_count(), final_count());
    }
}
`,
      patch: [['todo!()', 'let a = Arc::new(7);\n    let mut handles = Vec::new();\n\n    for i in 0..3 {\n        let a = Arc::clone(&a);\n        handles.push(thread::spawn(move || *a + i));\n    }\n\n    for h in handles {\n        h.join().unwrap();\n    }\n\n    Arc::strong_count(&a)']],
    },
  },
};
