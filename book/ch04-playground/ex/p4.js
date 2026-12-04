// p4 ladder (easy + hard): add .clone() so both names keep their text; clone each text inside a loop.
const r = String.raw;
module.exports = {
  p4: {
    easy: {
      name: 'keep the first text', want: '2 passed',
      goal: 'The function `shout` should print the text it gets, then give back the same text with `!` added. The starter prints `s` after the text went to `loud`, so it does not build. Fix it so `s` can still be used, and `loud` gets its own text with the same letters. {{early:string-api}}',
      hint: 'What could make `loud` own a separate text, while `s` keeps the first one?',
      starter: r`fn shout(s: String) -> String {
    let mut loud = s;
    loud.push_str("!");
    println!("{}", s);
    loud
}

fn main() {
    println!("{}", shout(String::from("hi")));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_letters() {
        assert_eq!(shout(String::from("hi")), "hi!");
    }

    #[test]
    fn empty_text() {
        assert_eq!(shout(String::from("")), "!");
    }
}
`,
      patch: [['    let mut loud = s;', '    let mut loud = s.clone();']],
    },
    hard: {
      name: 'a row of copies', want: '2 passed',
      goal: 'The function `repeat` gets one text and a count `n`. It should give back a `Vec` with `n` texts, each one the same letters. The starter hands the text to the `Vec` on every turn of the loop, so it does not build. Fix it so every turn gets a text it can own.',
      hint: 'On the second turn of the loop, what has already been given away from the first turn?',
      starter: r`fn repeat(s: String, n: usize) -> Vec<String> {
    let mut out = Vec::new();
    for _i in 0..n {
        out.push(s);
    }
    out
}

fn main() {
    let v = repeat(String::from("ab"), 2);
    println!("{} {}", v[0], v[1]);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn three_copies() {
        let v = repeat(String::from("ab"), 3);
        assert_eq!(v[0], "ab");
        assert_eq!(v[2], "ab");
    }

    #[test]
    fn two_copies() {
        let v = repeat(String::from("cd"), 2);
        assert_eq!(v[1], "cd");
    }
}
`,
      patch: [['        out.push(s);', '        out.push(s.clone());']],
    },
  },
};
