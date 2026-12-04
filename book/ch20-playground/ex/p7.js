// p7 ladder: add the Display impl a supertrait needs; OutlinePrint for Point (box of asterisks).
const r = String.raw;
module.exports = {
  p7: {
    easy: {
      name: 'shout_name', want: '2 passed',
      goal: 'The trait `Shout` has `Display` as its supertrait, and `Name` already implements `Shout`. The file does not compile, because `Name` has no `Display` impl. Add `impl fmt::Display for Name` so that it writes the stored string, and `shout` gives it in capitals.',
      hint: 'What must every type do before it can implement `Shout`? Which method writes the text of a `Name`?',
      starter: r`use std::fmt;
use std::fmt::Display;

trait Shout: Display {
    fn shout(&self) -> String {
        self.to_string().to_uppercase()
    }
}

struct Name(String);

impl Shout for Name {}

fn main() {
    let n = Name(String::from("ada"));
    println!("{}", n.shout());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shouts_ada() {
        assert_eq!(Name(String::from("ada")).shout(), "ADA");
    }

    #[test]
    fn shouts_bob() {
        assert_eq!(Name(String::from("bob")).shout(), "BOB");
    }
}
`,
      patch: [['impl Shout for Name {}', r`impl fmt::Display for Name {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.0)
    }
}

impl Shout for Name {}`]],
    },
    hard: {
      name: 'outline_point', want: '2 passed',
      goal: 'The trait `OutlinePrint` has `Display` as its supertrait, and `Point` already has its `Display` impl. Fill in the default method `outline`, so that it gives the text of the point inside a box of asterisks. The box has one edge line, a middle line with spaces, the text line, the middle line, and the edge line. The text line is `* ` then the text then ` *`.',
      hint: 'How many characters does the text line have, counting the stars and the spaces?',
      starter: r`use std::fmt;

trait OutlinePrint: fmt::Display {
    fn outline(&self) -> String {
        String::new()
    }
}

struct Point {
    x: i32,
    y: i32,
}

impl fmt::Display for Point {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "({}, {})", self.x, self.y)
    }
}

impl OutlinePrint for Point {}

fn main() {
    let p = Point { x: 1, y: 3 };
    println!("{}", p.outline());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn small_box() {
        let p = Point { x: 1, y: 3 };
        assert_eq!(p.outline(), "**********\n*        *\n* (1, 3) *\n*        *\n**********");
    }

    #[test]
    fn wide_box() {
        let p = Point { x: 10, y: -2 };
        assert_eq!(p.outline(), "************\n*          *\n* (10, -2) *\n*          *\n************");
    }
}
`,
      patch: [['        String::new()\n', r`        let text = self.to_string();
        let width = text.len() + 4;
        let edge = "*".repeat(width);
        let middle = format!("*{}*", " ".repeat(width - 2));
        let line = format!("* {} *", text);
        format!("{}\n{}\n{}\n{}\n{}", edge, middle, line, middle, edge)
`]],
    },
  },
};
