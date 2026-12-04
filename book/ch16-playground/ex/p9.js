// p9 ladder: Send / Sync through Rc -> Arc. The tests need the code to compile: the type is the lesson.
const r = String.raw;
module.exports = {
  p9: {
    easy: {
      name: 'rc_to_arc', want: '1 passed',
      goal: 'The thread reads a shared `Vec`, but an `Rc` cannot go to a thread, so the test cannot run. Replace `Rc` by `Arc` everywhere it appears (there is no `RefCell` in this one).',
      hint: 'Which type is the `Rc` of threads? Where does `Rc` appear: in the `use` line and in two more places?',
      starter: r`use std::rc::Rc;
use std::thread;

fn len_in_thread() -> usize {
    let data = Rc::new(vec![1, 2, 3]);
    let shared = Rc::clone(&data);

    let h = thread::spawn(move || shared.len());
    h.join().unwrap()
}

fn main() {
    println!("{}", len_in_thread());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_three() {
        assert_eq!(len_in_thread(), 3);
    }
}
`,
      patch: [['use std::rc::Rc;', 'use std::sync::Arc;'], ['Rc::new', 'Arc::new'], ['Rc::clone', 'Arc::clone']],
    },
    medium: {
      name: 'refcell_to_mutex', want: '2 passed',
      goal: 'The counter is an `Rc<RefCell<i32>>` and a thread changes it, which does not compile. Turn it into an `Arc<Mutex<i32>>`, and change the calls that go with it.',
      hint: 'Which type replaces `Rc`, and which replaces `RefCell`? What does `borrow_mut` become, and what does `borrow` become?',
      starter: r`use std::cell::RefCell;
use std::rc::Rc;
use std::thread;

fn bump_in_thread() -> i32 {
    let count = Rc::new(RefCell::new(0));
    let other = Rc::clone(&count);

    let h = thread::spawn(move || {
        *other.borrow_mut() += 1;
    });
    h.join().unwrap();

    let total = *count.borrow();
    total
}

fn main() {
    println!("{}", bump_in_thread());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_one() {
        assert_eq!(bump_in_thread(), 1);
    }

    #[test]
    fn same_every_time() {
        assert_eq!(bump_in_thread(), bump_in_thread());
    }
}
`,
      patch: [['use std::cell::RefCell;\nuse std::rc::Rc;', 'use std::sync::{Arc, Mutex};'], ['Rc::new(RefCell::new(0))', 'Arc::new(Mutex::new(0))'], ['Rc::clone', 'Arc::clone'], ['*other.borrow_mut() += 1;', '*other.lock().unwrap() += 1;'], ['*count.borrow()', '*count.lock().unwrap()']],
    },
    hard: {
      name: 'two_pushers', want: '2 passed',
      goal: 'Write `two_pushers`: two threads share one list. One pushes 1, the other pushes 2. Give back the list, sorted. This is the chapter 15 two-owner list, but with threads.',
      hint: 'Which type may both threads own? Which type lets them change the list one at a time? Why do you sort at the end?',
      starter: r`use std::sync::{Arc, Mutex};
use std::thread;

fn two_pushers() -> Vec<i32> {
    todo!()
}

fn main() {
    println!("{:?}", two_pushers());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn both_values_are_there() {
        assert_eq!(two_pushers(), vec![1, 2]);
    }

    #[test]
    fn same_every_time() {
        assert_eq!(two_pushers(), two_pushers());
    }
}
`,
      patch: [['todo!()', 'let list = Arc::new(Mutex::new(Vec::new()));\n\n    let first = Arc::clone(&list);\n    let h1 = thread::spawn(move || {\n        first.lock().unwrap().push(1);\n    });\n\n    let second = Arc::clone(&list);\n    let h2 = thread::spawn(move || {\n        second.lock().unwrap().push(2);\n    });\n\n    h1.join().unwrap();\n    h2.join().unwrap();\n\n    let mut got = list.lock().unwrap().clone();\n    got.sort();\n    got']],
    },
  },
};
