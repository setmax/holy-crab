// p4 ladder: add the missing arm to a match on a 4-variant enum; a sign function with n.cmp(&0) and all three arms. Tests compare numbers or print with {:?} (no == or assert_eq! on an enum).
const r = String.raw;
module.exports = {
  p4: {
    easy: {
      name: 'coin cents, all arms', want: '2 passed',
      goal: 'The `match` in `value_in_cents` has no arm for `Quarter`, so the build stops. Add the missing arm: a Quarter is 25 cents. Fix it.',
      hint: 'Which coin has no arm yet? What number of cents should that coin give?',
      starter: r`enum Coin {
    Penny,
    Nickel,
    Dime,
    Quarter,
}

fn value_in_cents(c: Coin) -> u8 {
    match c {
        Coin::Penny => 1,
        Coin::Nickel => 5,
        Coin::Dime => 10,
    }
}

fn main() {
    println!("{}", value_in_cents(Coin::Dime));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dime_is_ten() {
        assert_eq!(value_in_cents(Coin::Dime), 10);
    }

    #[test]
    fn quarter_is_twenty_five() {
        assert_eq!(value_in_cents(Coin::Quarter), 25);
    }
}
`,
      patch: [['        Coin::Dime => 10,\n    }', '        Coin::Dime => 10,\n        Coin::Quarter => 25,\n    }']],
    },
    hard: {
      name: 'sign', want: '2 passed',
      goal: 'The function `sign` gives 1 when `n` is above 0, -1 when it is below 0, and 0 when it is 0. Right now it always gives 0. Use `n.cmp(&0)` and one arm for each answer, with no catch-all.',
      hint: 'How many different answers can comparing `n` with `0` give? What should each answer give back?',
      starter: r`fn sign(n: i32) -> i32 {
    0
}

fn main() {
    println!("{}", sign(5));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn positive_is_one() {
        assert_eq!(sign(5), 1);
    }

    #[test]
    fn negative_is_minus_one() {
        assert_eq!(sign(-3), -1);
    }
}
`,
      patch: [['fn sign(n: i32) -> i32 {\n    0\n}', 'fn sign(n: i32) -> i32 {\n    match n.cmp(&0) {\n        std::cmp::Ordering::Less => -1,\n        std::cmp::Ordering::Equal => 0,\n        std::cmp::Ordering::Greater => 1,\n    }\n}']],
    },
  },
};
