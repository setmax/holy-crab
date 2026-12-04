// p3 ladder: replace an unwrap that panics with match and a default; the first number that parses.
const r = String.raw;
module.exports = {
  p3: {
    easy: {
      name: 'double or zero', want: '2 passed',
      goal: 'Write `double_text`. It parses the text as an `i32` and gives back the number times 2. If the text is not a number, it gives back 0. It must not panic.',
      hint: 'What are the two outcomes of the parse? What should the function give back for the one that fails?',
      starter: r`use std::num::ParseIntError;

fn double_text(s: &str) -> i32 {
    let result: Result<i32, ParseIntError> = s.parse();
    result.unwrap() * 2
}

fn main() {
    println!("{}", double_text("21"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn number_is_doubled() {
        assert_eq!(double_text("21"), 42);
    }

    #[test]
    fn bad_text_gives_zero() {
        assert_eq!(double_text("x"), 0);
    }
}
`,
      patch: [['    result.unwrap() * 2\n}', '    match result {\n        Ok(n) => n * 2,\n        Err(_) => 0,\n    }\n}']],
    },
    hard: {
      name: 'first number', want: '3 passed',
      goal: 'Write `first_number`. It takes two texts. It gives back `Some` with the first text that is a number. If the first text is not a number, it tries the second. If neither is a number, it gives back `None`. Do not use `unwrap`.',
      hint: 'How can you look at the outcome of the first parse, and then decide whether the second text is needed?',
      starter: r`use std::num::ParseIntError;

fn first_number(a: &str, b: &str) -> Option<i32> {
    None
}

fn main() {
    println!("{:?}", first_number("4", "9"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_is_a_number() {
        assert_eq!(first_number("4", "9"), Some(4));
    }

    #[test]
    fn second_is_used() {
        assert_eq!(first_number("x", "9"), Some(9));
    }

    #[test]
    fn neither_is_a_number() {
        assert_eq!(first_number("x", "y"), None);
    }
}
`,
      patch: [['    None\n}', '    let first: Result<i32, ParseIntError> = a.parse();\n    match first {\n        Ok(n) => Some(n),\n        Err(_) => {\n            let second: Result<i32, ParseIntError> = b.parse();\n            match second {\n                Ok(m) => Some(m),\n                Err(_) => None,\n            }\n        }\n    }\n}']],
    },
  },
};
