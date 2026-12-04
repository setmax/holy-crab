// p5 ladder: for x in rx, tx.clone(), fan-in. Every starter panics at todo!() (no hang).
const r = String.raw;
module.exports = {
  p5: {
    easy: {
      name: 'sum_from_loop', want: '1 passed',
      goal: 'The thread sends the numbers 1 to 4. Write the receiving side: loop over `rx`, add up what arrives and give back the sum.',
      hint: 'What can you put in a `for` loop to take values from the receiver? When does that loop end?',
      starter: r`use std::sync::mpsc;
use std::thread;

fn total() -> i32 {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        for n in 1..=4 {
            tx.send(n).unwrap();
        }
    });

    todo!()
}

fn main() {
    println!("{}", total());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sums_to_ten() {
        assert_eq!(total(), 10);
    }
}
`,
      patch: [['todo!()', 'let mut sum = 0;\n    for n in rx {\n        sum += n;\n    }\n    sum']],
    },
    medium: {
      name: 'two_producers', want: '2 passed',
      goal: 'Write `two_producers`: one thread sends 1 and 3, another thread sends 2 and 4. Give back all four numbers as a `Vec`, sorted. Make sure the loop over `rx` can end.',
      hint: 'How does the second thread get a sender? Where does each sender go? What can you do, since the numbers arrive in any order, to make the result fixed?',
      starter: r`use std::sync::mpsc;
use std::thread;

fn two_producers() -> Vec<i32> {
    let (tx, rx) = mpsc::channel();

    todo!()
}

fn main() {
    println!("{:?}", two_producers());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn all_four_sorted() {
        assert_eq!(two_producers(), vec![1, 2, 3, 4]);
    }

    #[test]
    fn same_every_time() {
        assert_eq!(two_producers(), two_producers());
    }
}
`,
      patch: [['todo!()', 'let tx2 = tx.clone();\n\n    thread::spawn(move || {\n        tx.send(1).unwrap();\n        tx.send(3).unwrap();\n    });\n\n    thread::spawn(move || {\n        tx2.send(2).unwrap();\n        tx2.send(4).unwrap();\n    });\n\n    let mut got = Vec::new();\n    for n in rx {\n        got.push(n);\n    }\n    got.sort();\n    got']],
    },
    hard: {
      name: 'fan_in', want: '2 passed',
      goal: 'Write `fan_in`: start one thread for each part of `parts`. Each thread adds up its part and sends the sum. Main adds all the sums and gives back the total. No parts means 0.',
      hint: 'What does each thread need of its own? Which sender is left in main when the loop starts, and what do you do with it?',
      starter: r`use std::sync::mpsc;
use std::thread;

fn fan_in(parts: Vec<Vec<i32>>) -> i32 {
    let (tx, rx) = mpsc::channel();

    todo!()
}

fn main() {
    println!("{}", fan_in(vec![vec![1, 2], vec![3]]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_every_part() {
        let parts = vec![vec![1, 2], vec![3], vec![4, 5, 6]];
        assert_eq!(fan_in(parts), 21);
    }

    #[test]
    fn no_parts_is_zero() {
        assert_eq!(fan_in(Vec::new()), 0);
    }
}
`,
      patch: [['todo!()', 'for part in parts {\n        let tx = tx.clone();\n        thread::spawn(move || {\n            let mut sum = 0;\n            for n in part {\n                sum += n;\n            }\n            tx.send(sum).unwrap();\n        });\n    }\n\n    drop(tx);\n\n    let mut total = 0;\n    for sum in rx {\n        total += sum;\n    }\n    total']],
    },
  },
};
