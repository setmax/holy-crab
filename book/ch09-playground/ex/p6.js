// p6 ladder: easy = fix the edge of the 1-to-100 check in Guess::new; hard = Port::new returns Result (expected failure).
const r = String.raw;
module.exports = {
  p6: {
    easy: {
      name: 'guess range', want: '2 passed',
      goal: 'The check in `Guess::new` is too strict at one end: it panics on 100, but 100 is a good guess. Change the check so 1 to 100 is allowed, and any number outside that range still panics.',
      hint: 'Which comparison refuses a number that is inside the range? Does the range include both ends?',
      starter: r`mod game {
    pub struct Guess {
        value: i32,
    }

    impl Guess {
        pub fn new(value: i32) -> Guess {
            if !(value >= 1 && value < 100) {
                panic!("guess must be 1 to 100, got {}", value);
            }
            Guess { value: value }
        }

        pub fn value(&self) -> i32 {
            self.value
        }
    }
}

fn main() {
    let g = game::Guess::new(42);
    println!("{}", g.value());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn middle_value() {
        assert_eq!(game::Guess::new(42).value(), 42);
    }

    #[test]
    fn hundred_is_allowed() {
        assert_eq!(game::Guess::new(100).value(), 100);
    }
}
`,
      patch: [['value < 100)', 'value <= 100)']],
    },
    hard: {
      name: 'port', want: '3 passed',
      goal: 'Write the check in `Port::new`. A port of 0 is not allowed: give back `Err` with the text "port must not be 0". Any other number gives back `Ok` with a `Port` that holds it. The error is an expected failure, so return a `Result`, not a panic.',
      hint: 'What are the two outcomes of this function? Which of them should the caller be able to read and decide about?',
      starter: r`struct Port {
    value: u16,
}

impl Port {
    fn new(v: u16) -> Result<Port, String> {
        Ok(Port { value: v })
    }

    fn value(&self) -> u16 {
        self.value
    }
}

fn main() {
    let p = Port::new(8080).unwrap();
    println!("port {}", p.value());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn good_port() {
        assert_eq!(Port::new(8080).unwrap().value(), 8080);
    }

    #[test]
    fn zero_is_refused() {
        assert!(Port::new(0).is_err());
    }

    #[test]
    fn zero_message() {
        match Port::new(0) {
            Err(msg) => assert_eq!(msg, "port must not be 0"),
            Ok(_) => assert!(false),
        }
    }
}
`,
      patch: [['        Ok(Port { value: v })', '        if v == 0 {\n            return Err(String::from("port must not be 0"));\n        }\n        Ok(Port { value: v })']],
    },
  },
};
