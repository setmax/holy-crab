// p3 ladder: a match that gives one number per coin; a match on Option<i32> that binds the number inside Some. Tests print with {:?} or compare numbers (no == or assert_eq! on an enum).
const r = String.raw;
module.exports = {
  p3: {
    easy: {
      name: 'coin cents', want: '2 passed',
      goal: 'The function `value_in_cents` gives the number of cents for each coin: Penny 1, Nickel 5, Dime 10, Quarter 25. Right now it always gives 0. Fix it.',
      hint: 'For each coin, which number should come back? How can one expression pick the right number for the coin it gets?',
      starter: r`enum Coin {
    Penny,
    Nickel,
    Dime,
    Quarter,
}

fn value_in_cents(c: Coin) -> u8 {
    0
}

fn main() {
    println!("{}", value_in_cents(Coin::Dime));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn penny_is_one() {
        assert_eq!(value_in_cents(Coin::Penny), 1);
    }

    #[test]
    fn quarter_is_twenty_five() {
        assert_eq!(value_in_cents(Coin::Quarter), 25);
    }
}
`,
      patch: [['fn value_in_cents(c: Coin) -> u8 {\n    0\n}', 'fn value_in_cents(c: Coin) -> u8 {\n    match c {\n        Coin::Penny => 1,\n        Coin::Nickel => 5,\n        Coin::Dime => 10,\n        Coin::Quarter => 25,\n    }\n}']],
    },
    hard: {
      name: 'plus one', want: '2 passed',
      goal: 'The function `plus_one` adds 1 to the number inside `Some`, and gives `None` back when there is no number. Right now it always gives `None`. Fix it.',
      hint: 'How do you reach the number inside the `Option`? What should come back when the input is `None`?',
      starter: r`fn plus_one(x: Option<i32>) -> Option<i32> {
    None
}

fn main() {
    println!("{:?}", plus_one(Some(4)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_one() {
        assert_eq!(format!("{:?}", plus_one(Some(4))), String::from("Some(5)"));
    }

    #[test]
    fn none_stays_none() {
        assert_eq!(format!("{:?}", plus_one(None)), String::from("None"));
    }
}
`,
      patch: [['fn plus_one(x: Option<i32>) -> Option<i32> {\n    None\n}', 'fn plus_one(x: Option<i32>) -> Option<i32> {\n    match x {\n        Some(n) => Some(n + 1),\n        None => None,\n    }\n}']],
    },
  },
};
