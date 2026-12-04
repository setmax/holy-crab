// p3 ladder (easy + hard): use the new owner after a move (E0382); pick the longer text and return its owner.
const r = String.raw;
module.exports = {
  p3: {
    easy: {
      name: 'the new owner', want: '2 passed',
      goal: 'The function `text_len` should give the length of the text it gets. It hands the text to `t`, then reads `s`, which no longer owns it. Fix it. {{early:vec-api}}',
      hint: 'After the text is handed to a second name, which of the two names owns it? Which name does the next line use?',
      starter: r`fn text_len(s: String) -> usize {
    let t = s;
    s.len()
}

fn main() {
    println!("{}", text_len(String::from("abc")));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn three_letters() {
        assert_eq!(text_len(String::from("abc")), 3);
    }

    #[test]
    fn empty_text() {
        assert_eq!(text_len(String::from("")), 0);
    }
}
`,
      patch: [['    s.len()', '    t.len()']],
    },
    hard: {
      name: 'the longer text', want: '2 passed',
      goal: 'The function `longer` gets two texts and should return the longer one. The shorter one is dropped. The starter reads `a` after giving it away, so it does not build. Fix it so every path returns a text that is still owned. {{early:vec-api}}',
      hint: 'Once the first text is handed to a new name, which name owns it? Does the `else` branch use the old name?',
      starter: r`fn longer(a: String, b: String) -> String {
    let keep = a;
    if keep.len() >= b.len() {
        keep
    } else {
        a
    }
}

fn main() {
    println!("{}", longer(String::from("abc"), String::from("de")));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_is_longer() {
        assert_eq!(longer(String::from("abc"), String::from("de")), "abc");
    }

    #[test]
    fn second_is_longer() {
        assert_eq!(longer(String::from("a"), String::from("xyz")), "xyz");
    }
}
`,
      patch: [['    } else {\n        a\n    }', '    } else {\n        b\n    }']],
    },
  },
};
