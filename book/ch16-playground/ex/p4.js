// p4 ladder: channel, send, recv (one sender, order fixed).
const r = String.raw;
module.exports = {
  p4: {
    easy: {
      name: 'receive_one', want: '1 passed',
      goal: 'The thread already sends the number 7. Write the receiving side: wait for the value and give it back.',
      hint: 'Which call on `rx` waits for a value? What type does it return, and what must you do before you give the number back?',
      starter: r`use std::sync::mpsc;
use std::thread;

fn one_value() -> i32 {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        tx.send(7).unwrap();
    });

    todo!()
}

fn main() {
    println!("{}", one_value());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gets_seven() {
        assert_eq!(one_value(), 7);
    }
}
`,
      patch: [['todo!()', 'rx.recv().unwrap()']],
    },
    medium: {
      name: 'double_by_channel', want: '2 passed',
      goal: 'Write `double`: a new thread sends `n * 2` through the channel, and the function gives back what it receives.',
      hint: 'Which end moves into the thread? What does the thread send, and which call in the function waits for it?',
      starter: r`use std::sync::mpsc;
use std::thread;

fn double(n: i32) -> i32 {
    let (tx, rx) = mpsc::channel();

    todo!()
}

fn main() {
    println!("{}", double(21));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles() {
        assert_eq!(double(21), 42);
    }

    #[test]
    fn doubles_zero() {
        assert_eq!(double(0), 0);
    }
}
`,
      patch: [['todo!()', 'thread::spawn(move || {\n        tx.send(n * 2).unwrap();\n    });\n\n    rx.recv().unwrap()']],
    },
    hard: {
      name: 'three_values', want: '2 passed',
      goal: 'Write `three_values`: one thread sends the numbers 10, 20 and 30, one after the other. Main receives them and gives them back as a `Vec`, in the order they were sent.',
      hint: 'How many times must main wait? Where does each received number go? Why is the order fixed with one sender?',
      starter: r`use std::sync::mpsc;
use std::thread;

fn three_values() -> Vec<i32> {
    let (tx, rx) = mpsc::channel();

    todo!()
}

fn main() {
    println!("{:?}", three_values());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn in_order() {
        assert_eq!(three_values(), vec![10, 20, 30]);
    }

    #[test]
    fn same_every_time() {
        assert_eq!(three_values(), three_values());
    }
}
`,
      patch: [['todo!()', 'thread::spawn(move || {\n        tx.send(10).unwrap();\n        tx.send(20).unwrap();\n        tx.send(30).unwrap();\n    });\n\n    let mut got = Vec::new();\n    got.push(rx.recv().unwrap());\n    got.push(rx.recv().unwrap());\n    got.push(rx.recv().unwrap());\n    got']],
    },
  },
};
