// p8 ladder: Arc<Mutex<T>>. Every thread is joined before the value is read.
const r = String.raw;
module.exports = {
  p8: {
    easy: {
      name: 'clone_the_arc', want: '1 passed',
      goal: 'The program does not compile: the thread takes the only `Arc`, so main cannot read the counter. Change one line so each side has its own `Arc`.',
      hint: 'How many owners do you need: one or two? Which call makes another owner without copying the counter?',
      starter: r`use std::sync::{Arc, Mutex};
use std::thread;

fn add_once() -> i32 {
    let c = Arc::new(Mutex::new(0));
    let c2 = c;

    let h = thread::spawn(move || {
        *c2.lock().unwrap() += 1;
    });
    h.join().unwrap();

    let total = *c.lock().unwrap();
    total
}

fn main() {
    println!("{}", add_once());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_one() {
        assert_eq!(add_once(), 1);
    }
}
`,
      patch: [['let c2 = c;', 'let c2 = Arc::clone(&c);']],
    },
    medium: {
      name: 'count_up', want: '3 passed',
      goal: 'Write `count_up`: start `n` threads that each add 1 to one shared counter. Join them all and give back the counter.',
      hint: 'What does each thread need so that it owns the counter? When is it safe to read the total? What does `n = 0` give?',
      starter: r`use std::sync::{Arc, Mutex};
use std::thread;

fn count_up(n: u32) -> u32 {
    todo!()
}

fn main() {
    println!("{}", count_up(10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ten_threads() {
        assert_eq!(count_up(10), 10);
    }

    #[test]
    fn no_threads() {
        assert_eq!(count_up(0), 0);
    }

    #[test]
    fn many_threads() {
        assert_eq!(count_up(50), 50);
    }
}
`,
      patch: [['todo!()', 'let counter = Arc::new(Mutex::new(0));\n    let mut handles = Vec::new();\n\n    for i in 0..n {\n        let counter = Arc::clone(&counter);\n        handles.push(thread::spawn(move || {\n            *counter.lock().unwrap() += 1;\n        }));\n    }\n\n    for h in handles {\n        h.join().unwrap();\n    }\n\n    let total = *counter.lock().unwrap();\n    total']],
    },
    hard: {
      name: 'collect_ids', want: '2 passed',
      goal: 'Write `collect_ids`: start `n` threads, thread number `id` (the numbers 0 up to n minus 1) pushes its `id` into one shared `Vec`. Give back the `Vec`, sorted.',
      hint: 'What type is shared: which two layers wrap the `Vec`? Why must you sort at the end? Where do you take the `Vec` out of the lock?',
      starter: r`use std::sync::{Arc, Mutex};
use std::thread;

fn collect_ids(n: i32) -> Vec<i32> {
    todo!()
}

fn main() {
    println!("{:?}", collect_ids(5));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn five_ids() {
        assert_eq!(collect_ids(5), vec![0, 1, 2, 3, 4]);
    }

    #[test]
    fn no_ids() {
        assert_eq!(collect_ids(0), Vec::<i32>::new());
    }
}
`,
      patch: [['todo!()', 'let list = Arc::new(Mutex::new(Vec::new()));\n    let mut handles = Vec::new();\n\n    for id in 0..n {\n        let list = Arc::clone(&list);\n        handles.push(thread::spawn(move || {\n            list.lock().unwrap().push(id);\n        }));\n    }\n\n    for h in handles {\n        h.join().unwrap();\n    }\n\n    let mut ids = list.lock().unwrap().clone();\n    ids.sort();\n    ids']],
    },
  },
};
