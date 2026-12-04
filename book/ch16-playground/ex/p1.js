// p1 ladder: spawn + join. Tests are deterministic (every thread is joined before a value is used).
const r = String.raw;
module.exports = {
  p1: {
    easy: {
      name: 'spawn_answer', want: '1 passed',
      goal: 'Write `answer`: start a thread that returns `21 * 2`, wait for it, and give back its result.',
      hint: 'What does `spawn` give back? Which call waits for the thread and returns what it returned? What is that call\'s type?',
      starter: r`use std::thread;

fn answer() -> i32 {
    todo!()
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
      patch: [['todo!()', 'let handle = thread::spawn(|| 21 * 2);\n    handle.join().unwrap()']],
    },
    medium: {
      name: 'double_in_thread', want: '2 passed',
      goal: 'Write `double`: run `n * 2` on a new thread and give back the result. Keep the word `move` in the closure: the next part says why.',
      hint: 'Which closure does the thread run? What does `join` give back, and what must you do with it before you return it?',
      starter: r`use std::thread;

fn double(n: i32) -> i32 {
    todo!()
}

fn main() {
    println!("{}", double(4));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles_four() {
        assert_eq!(double(4), 8);
    }

    #[test]
    fn doubles_negative() {
        assert_eq!(double(-5), -10);
    }
}
`,
      patch: [['todo!()', 'let handle = thread::spawn(move || n * 2);\n    handle.join().unwrap()']],
    },
    hard: {
      name: 'sum_of_squares', want: '3 passed',
      goal: 'Write `sum_of_squares`: for each number in the list, start one thread that returns the square of that number. Start all the threads before you wait for any of them. Give back the sum of the results.',
      hint: 'Where can you keep many handles? What must each closure own, so that it can still use its number after the loop turn has ended?',
      starter: r`use std::thread;

fn sum_of_squares(nums: Vec<i32>) -> i32 {
    todo!()
}

fn main() {
    println!("{}", sum_of_squares(vec![1, 2, 3]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_two_three() {
        assert_eq!(sum_of_squares(vec![1, 2, 3]), 14);
    }

    #[test]
    fn one_number() {
        assert_eq!(sum_of_squares(vec![5]), 25);
    }

    #[test]
    fn no_numbers() {
        assert_eq!(sum_of_squares(Vec::new()), 0);
    }
}
`,
      patch: [['    todo!()\n}', '    let mut handles = Vec::new();\n    for n in nums {\n        handles.push(thread::spawn(move || n * n));\n    }\n    let mut total = 0;\n    for handle in handles {\n        total += handle.join().unwrap();\n    }\n    total\n}']],
    },
  },
};
