// p2 ladder: return Some or None. Tests print with {:?} (no == or assert_eq! on an enum).
const r = String.raw;
module.exports = {
  p2: {
    easy: {
      name: 'only positive', want: '2 passed',
      goal: 'The function `positive` should give back `Some(n)` when `n` is more than 0, and `None` otherwise. Right now it always gives `None`. Fix it.',
      hint: 'When is there an answer? What should the function give back in that case, and what in the other case?',
      starter: r`fn positive(n: i32) -> Option<i32> {
    None
}

fn main() {
    println!("{:?}", positive(5));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_positive_number() {
        assert_eq!(format!("{:?}", positive(5)), String::from("Some(5)"));
    }

    #[test]
    fn zero_is_not_positive() {
        assert_eq!(format!("{:?}", positive(0)), String::from("None"));
    }
}
`,
      patch: [['-> Option<i32> {\n    None\n}', '-> Option<i32> {\n    if n > 0 {\n        Some(n)\n    } else {\n        None\n    }\n}']],
    },
    hard: {
      name: 'first even', want: '3 passed',
      goal: 'The function `first_even` looks at `a` and then at `b`. It gives back `Some` of the first one that is even, and `None` when neither is even. Right now it always gives `None`. Fix it.',
      hint: 'Which one do you look at first? In which three cases does the function end, and what does each case give back?',
      starter: r`fn first_even(a: i32, b: i32) -> Option<i32> {
    None
}

fn main() {
    println!("{:?}", first_even(3, 4));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn second_is_even() {
        assert_eq!(format!("{:?}", first_even(3, 4)), String::from("Some(4)"));
    }

    #[test]
    fn first_wins() {
        assert_eq!(format!("{:?}", first_even(2, 4)), String::from("Some(2)"));
    }

    #[test]
    fn none_is_even() {
        assert_eq!(format!("{:?}", first_even(1, 3)), String::from("None"));
    }
}
`,
      patch: [['-> Option<i32> {\n    None\n}', '-> Option<i32> {\n    if a % 2 == 0 {\n        Some(a)\n    } else if b % 2 == 0 {\n        Some(b)\n    } else {\n        None\n    }\n}']],
    },
  },
};
