// p7 ladder: yield_now. The order is fixed by the yields and by the order in join!, never by timing. Labels go through a channel so the order can be tested.
const r = String.raw;
module.exports = {
  p7: {
    easy: {
      name: 'add_a_yield', want: '1 passed',
      goal: 'The labels come out as a1, b1, b2, a2, but they should alternate: a1, b1, a2, b2. Block `a` already steps aside. Add the one missing line.',
      hint: 'Which block never gives up its turn? Which line, with what written after it, hands the turn to the other block?',
      starter: r`fn interleave() -> Vec<&'static str> {
    trpl::run(async {
        let (tx, mut rx) = trpl::channel();
        let tx2 = tx.clone();

        let a = async move {
            tx.send("a1").unwrap();
            trpl::yield_now().await;
            tx.send("a2").unwrap();
        };
        let b = async move {
            tx2.send("b1").unwrap();
            tx2.send("b2").unwrap();
        };

        trpl::join!(a, b);

        let mut got = Vec::new();
        loop {
            match rx.recv().await {
                Some(label) => got.push(label),
                None => break,
            }
        }
        got
    })
}

fn main() {
    println!("{:?}", interleave());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_blocks_take_turns() {
        assert_eq!(interleave(), vec!["a1", "b1", "a2", "b2"]);
    }
}
`,
      patch: [['tx2.send("b1").unwrap();\n', 'tx2.send("b1").unwrap();\n            trpl::yield_now().await;\n']],
    },
    hard: {
      name: 'fair_steps', want: '2 passed',
      goal: 'Write `fair`: two blocks, `a` and `b`, each take `n` steps. A step sends its label (`a1`, `a2`, and so on) and then steps aside. Run both together and give back all labels in the order they were sent.',
      hint: 'How many senders do you need? What must each block own? Where in the loop does the block hand back its turn? In what order does `join!` give the turns?',
      starter: r`fn fair(n: u32) -> Vec<String> {
    todo!()
}

fn main() {
    println!("{:?}", fair(2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_steps_each() {
        assert_eq!(fair(2), vec!["a1", "b1", "a2", "b2"]);
    }

    #[test]
    fn three_steps_each() {
        assert_eq!(fair(3), vec!["a1", "b1", "a2", "b2", "a3", "b3"]);
    }
}
`,
      patch: [['todo!()', 'trpl::run(async {\n        let (tx, mut rx) = trpl::channel();\n        let tx2 = tx.clone();\n\n        let a = async move {\n            for i in 1..=n {\n                tx.send(format!("a{}", i)).unwrap();\n                trpl::yield_now().await;\n            }\n        };\n        let b = async move {\n            for i in 1..=n {\n                tx2.send(format!("b{}", i)).unwrap();\n                trpl::yield_now().await;\n            }\n        };\n\n        trpl::join!(a, b);\n\n        let mut got = Vec::new();\n        loop {\n            match rx.recv().await {\n                Some(label) => got.push(label),\n                None => break,\n            }\n        }\n        got\n    })']],
    },
  },
};
