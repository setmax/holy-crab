// p3 ladder: `let ... else` gives a refutable pattern a second path: when it does not fit, the else block leaves.
const r = String.raw;
module.exports = {
  p3: {
    easy: {
      name: 'plus_one_or_zero', want: '2 passed',
      goal: 'The function `plus_one_or_zero` takes an `Option<i32>`. If the value is `Some`, return the number plus one. If the value is `None`, return 0. Use `let ... else` to take the number out of `Some`. The `else` block must leave the function with `return`.',
      hint: 'What should the function give back when the value is None? After you take the number out of Some, what should you give back?',
      starter: r`fn plus_one_or_zero(value: Option<i32>) -> i32 {
    0
}

fn main() {
    println!("{}", plus_one_or_zero(Some(4)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn some_number_gets_one_added() {
        assert_eq!(plus_one_or_zero(Some(4)), 5);
    }

    #[test]
    fn none_gives_zero() {
        assert_eq!(plus_one_or_zero(None), 0);
    }
}
`,
      patch: [['    0\n}\n\nfn main', '    let Some(n) = value else {\n        return 0;\n    };\n    n + 1\n}\n\nfn main']],
    },
    hard: {
      name: 'parse_pair', want: '2 passed',
      goal: 'The function `parse_pair` takes two `Option<i32>` values, `a` and `b`. If both are `Some`, return their sum. If either one is `None`, return 0. Use two `let ... else` lines, one for `a` and one for `b`. Each `else` block must leave the function with `return`.',
      hint: 'What should happen if a is None? What should happen if b is None? If a is already None, does the function still need to look at b?',
      starter: r`fn parse_pair(a: Option<i32>, b: Option<i32>) -> i32 {
    0
}

fn main() {
    println!("{}", parse_pair(Some(2), Some(3)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_numbers_are_added() {
        assert_eq!(parse_pair(Some(2), Some(3)), 5);
    }

    #[test]
    fn a_missing_value_gives_zero() {
        assert_eq!(parse_pair(None, Some(3)), 0);
        assert_eq!(parse_pair(Some(3), None), 0);
    }
}
`,
      patch: [['    0\n}\n\nfn main', '    let Some(x) = a else {\n        return 0;\n    };\n    let Some(y) = b else {\n        return 0;\n    };\n    x + y\n}\n\nfn main']],
    },
  },
};
