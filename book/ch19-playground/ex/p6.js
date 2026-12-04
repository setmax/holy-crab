// p6 ladder: a match on a borrowed Option<String> reads the length and leaves the value where it is.
const r = String.raw;
module.exports = {
  p6: {
    easy: {
      name: 'name_length', want: '2 passed',
      goal: 'The function `name_length` takes `opt: &Option<String>`. If the value is `Some`, return the length of the String inside. If the value is `None`, return 0. Use `match` on `opt`. The function must not take the String out of `opt`.',
      hint: 'What should the function give back when there is no name? Is `opt` the Option itself, or a reference to it? If the match takes the String out, can the caller still use the Option afterwards?',
      starter: r`fn name_length(opt: &Option<String>) -> usize {
    0
}

fn main() {
    println!("{}", name_length(&Some(String::from("Ana"))));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn some_name_gives_length() {
        assert_eq!(name_length(&Some(String::from("Ana"))), 3);
    }

    #[test]
    fn none_gives_zero() {
        assert_eq!(name_length(&None), 0);
    }
}
`,
      patch: [['    0\n}\n\nfn main', '    match opt {\n        Some(s) => s.len(),\n        None => 0,\n    }\n}\n\nfn main']],
    },
    hard: {
      name: 'longest', want: '2 passed',
      goal: 'The function `longest` takes two values, `a` and `b`, both `&Option<String>`. Return the bigger of the two lengths. A `None` counts as length 0. Use `match` on each one. Neither `a` nor `b` may be moved: the caller must still be able to use both after the call.',
      hint: 'How do you get the length of each one, and what number should a None give? After you have two numbers, which one should the function return?',
      starter: r`fn longest(a: &Option<String>, b: &Option<String>) -> usize {
    0
}

fn main() {
    println!("{}", longest(&Some(String::from("hi")), &None));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn longer_one_wins() {
        let a = Some(String::from("abc"));
        let b = Some(String::from("de"));
        assert_eq!(longest(&a, &b), 3);
        assert!(a.is_some());
        assert!(b.is_some());
    }

    #[test]
    fn none_counts_as_zero() {
        assert_eq!(longest(&None, &Some(String::from("xy"))), 2);
        assert_eq!(longest(&None, &None), 0);
    }
}
`,
      patch: [['    0\n}\n\nfn main', '    let x = match a {\n        Some(s) => s.len(),\n        None => 0,\n    };\n    let y = match b {\n        Some(s) => s.len(),\n        None => 0,\n    };\n    if x > y { x } else { y }\n}\n\nfn main']],
    },
  },
};
