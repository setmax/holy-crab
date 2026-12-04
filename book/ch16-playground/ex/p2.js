// p2 ladder: move. Every thread is joined before its value is used, so tests are deterministic.
const r = String.raw;
module.exports = {
  p2: {
    easy: {
      name: 'add_the_move', want: '1 passed',
      goal: 'The program does not compile, so the test cannot run. Fix the one line so the test passes.',
      hint: 'Who owns `v` while the thread runs? What may a closure that a thread runs not do with a local value?',
      starter: r`use std::thread;

fn length_in_thread(v: Vec<i32>) -> usize {
    let handle = thread::spawn(|| v.len());
    handle.join().unwrap()
}

fn main() {
    println!("{}", length_in_thread(vec![1, 2, 3]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_three() {
        assert_eq!(length_in_thread(vec![1, 2, 3]), 3);
    }
}
`,
      patch: [['spawn(|| v.len())', 'spawn(move || v.len())']],
    },
    medium: {
      name: 'sum_in_thread', want: '2 passed',
      goal: 'Write `sum_in_thread`: add up the numbers of `v` on a new thread and give back the total. The empty list sums to 0.',
      hint: 'What must the closure own? Which loop gives you each number? What does the closure return at its end?',
      starter: r`use std::thread;

fn sum_in_thread(v: Vec<i32>) -> i32 {
    todo!()
}

fn main() {
    println!("{}", sum_in_thread(vec![1, 2, 3]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sums_numbers() {
        assert_eq!(sum_in_thread(vec![1, 2, 3, 4]), 10);
    }

    #[test]
    fn empty_is_zero() {
        assert_eq!(sum_in_thread(vec![]), 0);
    }
}
`,
      patch: [['todo!()', 'let handle = thread::spawn(move || {\n        let mut total = 0;\n        for n in v {\n            total += n;\n        }\n        total\n    });\n    handle.join().unwrap()']],
    },
    hard: {
      name: 'longest_in_thread', want: '2 passed',
      goal: 'Write `longest`: find the length of the longest word, computed on a new thread. An empty list gives 0.',
      hint: 'What must the closure own? How do you look at each word without taking it out of the list? What does the thread keep track of while it loops?',
      starter: r`use std::thread;

fn longest(words: Vec<String>) -> usize {
    todo!()
}

fn main() {
    println!("{}", longest(vec![String::from("a"), String::from("abc")]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_longest() {
        let words = vec![String::from("a"), String::from("abc"), String::from("ab")];
        assert_eq!(longest(words), 3);
    }

    #[test]
    fn empty_is_zero() {
        assert_eq!(longest(Vec::new()), 0);
    }
}
`,
      patch: [['todo!()', 'let handle = thread::spawn(move || {\n        let mut best = 0;\n        for w in &words {\n            if w.len() > best {\n                best = w.len();\n            }\n        }\n        best\n    });\n    handle.join().unwrap()']],
    },
  },
};
