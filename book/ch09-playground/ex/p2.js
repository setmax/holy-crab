// p2 ladder: parse with a default; name the failure with e.kind().
const r = String.raw;
module.exports = {
  p2: {
    easy: {
      name: 'parse or zero', want: '2 passed',
      goal: 'Write `parse_or_zero`. It parses the text as an `i32`. If it works, give back the number. If it fails, give back 0.',
      hint: 'What are the two outcomes of the parse? What should the function give back for each one?',
      starter: r`fn parse_or_zero(s: &str) -> i32 {
    0
}

fn main() {
    println!("{}", parse_or_zero("17"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn good_text() {
        assert_eq!(parse_or_zero("17"), 17);
    }

    #[test]
    fn bad_text() {
        assert_eq!(parse_or_zero("x"), 0);
    }
}
`,
      patch: [['    0\n}', '    match s.parse() {\n        Ok(n) => n,\n        Err(_) => 0,\n    }\n}']],
    },
    hard: {
      name: 'kind name', want: '3 passed',
      goal: 'Write `kind_name`. For a number it gives "ok". For empty text it gives "empty". For text with a wrong character it gives "bad digit". You may ignore every other failure (give "other").',
      hint: 'Which outcomes can the parse have? What can the error value tell you about the failure?',
      starter: r`use std::num::{IntErrorKind, ParseIntError};

fn kind_name(s: &str) -> &str {
    "ok"
}

fn main() {
    println!("{}", kind_name("12"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn number() {
        assert_eq!(kind_name("12"), "ok");
    }

    #[test]
    fn empty() {
        assert_eq!(kind_name(""), "empty");
    }

    #[test]
    fn wrong_character() {
        assert_eq!(kind_name("1a"), "bad digit");
    }
}
`,
      patch: [['    "ok"\n}', '    let result: Result<i32, ParseIntError> = s.parse();\n    match result {\n        Ok(_) => "ok",\n        Err(e) => match e.kind() {\n            IntErrorKind::Empty => "empty",\n            IntErrorKind::InvalidDigit => "bad digit",\n            _ => "other",\n        },\n    }\n}']],
    },
  },
};
