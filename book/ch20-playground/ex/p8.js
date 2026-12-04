// p8 ladder: wrap a Vec<String> in a newtype; a newtype with a conversion between two newtypes.
const r = String.raw;
module.exports = {
  p8: {
    easy: {
      name: 'wrap_names', want: '2 passed',
      goal: 'The struct `Wrapper` holds a `Vec<String>`, and its `Display` impl is written. Fill in `wrap` so that it gives back a `Wrapper` that holds the names it was given.',
      hint: 'Which value does the function receive, and where should it go inside the wrapper?',
      starter: r`use std::fmt;

struct Wrapper(Vec<String>);

impl fmt::Display for Wrapper {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "[{}]", self.0.join(", "))
    }
}

fn wrap(names: Vec<String>) -> Wrapper {
    Wrapper(Vec::new())
}

fn main() {
    println!("{}", wrap(vec![String::from("Ana")]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_names() {
        let w = wrap(vec![String::from("Ana"), String::from("Ben")]);
        assert_eq!(format!("{}", w), "[Ana, Ben]");
    }

    #[test]
    fn keeps_one_name() {
        let w = wrap(vec![String::from("Cy")]);
        assert_eq!(format!("{}", w), "[Cy]");
    }
}
`,
      patch: [['    Wrapper(Vec::new())\n', '    Wrapper(names)\n']],
    },
    hard: {
      name: 'add_lengths', want: '3 passed',
      goal: '`Meters` and `Millimeters` are newtypes of `u32`. Fill in `Meters::to_mm` so that it gives the length in millimetres (one metre is 1000 mm). Then fill in `add`, so that it adds a `Meters` length to a `Millimeters` length and gives back a `Millimeters`.',
      hint: 'How many millimetres are in one metre? How do you reach the number inside each newtype?',
      starter: r`struct Millimeters(u32);
struct Meters(u32);

impl Meters {
    fn to_mm(self) -> Millimeters {
        Millimeters(0)
    }
}

fn add(a: Millimeters, b: Meters) -> Millimeters {
    Millimeters(a.0)
}

fn main() {
    let total = add(Millimeters(250), Meters(2));
    println!("{}", total.0);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn metre_is_thousand_mm() {
        assert_eq!(Meters(3).to_mm().0, 3000);
    }

    #[test]
    fn adds_metres_to_mm() {
        assert_eq!(add(Millimeters(250), Meters(2)).0, 2250);
    }

    #[test]
    fn zero_is_zero() {
        assert_eq!(add(Millimeters(0), Meters(0)).0, 0);
    }
}
`,
      patch: [['        Millimeters(0)\n', '        Millimeters(self.0 * 1000)\n'], ['    Millimeters(a.0)\n', '    Millimeters(a.0 + b.to_mm().0)\n']],
    },
  },
};
