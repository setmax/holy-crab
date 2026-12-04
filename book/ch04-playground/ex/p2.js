// p2 ladder (easy + hard): follow a Box pointer with *; build a String in steps and return its length.
const r = String.raw;
module.exports = {
  p2: {
    easy: {
      name: 'add one inside a box', want: '2 passed',
      goal: 'The function `plus_one` takes a `Box<i32>` and should give back the number inside, plus 1. It does not build. Fix it.',
      hint: 'What does the variable `b` hold: the number or something else? What must you do to reach the number it leads to?',
      starter: r`fn plus_one(b: Box<i32>) -> i32 {
    b + 1
}

fn main() {
    println!("{}", plus_one(Box::new(4)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn four_gives_five() {
        assert_eq!(plus_one(Box::new(4)), 5);
    }

    #[test]
    fn zero_gives_one() {
        assert_eq!(plus_one(Box::new(0)), 1);
    }
}
`,
      patch: [['    b + 1\n}', '    *b + 1\n}']],
    },
    hard: {
      name: 'a banner that grows', want: '2 passed',
      goal: 'The function `banner` should build the text `abcdef`: start from `ab`, then add `cd`, then add `ef`. The function `banner_len` should give the length of that text. Right now both are wrong. Fix them. {{early:string-api}} {{early:vec-api}}',
      hint: 'The text has to grow in two steps, so what must the variable be allowed to do? For the length, which function already gives you the finished text?',
      starter: r`fn banner() -> String {
    let s = String::from("ab");
    s
}

fn banner_len() -> usize {
    0
}

fn main() {
    println!("{} {}", banner(), banner_len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_text() {
        assert_eq!(banner(), "abcdef");
    }

    #[test]
    fn the_length() {
        assert_eq!(banner_len(), 6);
    }
}
`,
      patch: [['    let s = String::from("ab");\n    s', '    let mut s = String::from("ab");\n    s.push_str("cd");\n    s.push_str("ef");\n    s'], ['fn banner_len() -> usize {\n    0\n}', 'fn banner_len() -> usize {\n    let text = banner();\n    text.len()\n}']],
    },
  },
};
