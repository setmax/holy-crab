// p6 ladder: call one trait's fly by its trait name; write two traits and an impl block that clash.
const r = String.raw;
module.exports = {
  p6: {
    easy: {
      name: 'pilot_says', want: '2 passed',
      goal: 'The traits `Pilot` and `Wizard` both have `fly`, and `Human` has an impl of each. Fill in `pilot_says`, so that it returns what `Pilot::fly` gives for the `Human` it is given.',
      hint: 'Both traits have a `fly`. Which trait name must the call start with, so the compiler knows which one you mean?',
      starter: r`trait Pilot {
    fn fly(&self) -> String;
}

trait Wizard {
    fn fly(&self) -> String;
}

struct Human;

impl Pilot for Human {
    fn fly(&self) -> String {
        String::from("captain speaking")
    }
}

impl Wizard for Human {
    fn fly(&self) -> String {
        String::from("up")
    }
}

fn pilot_says(h: &Human) -> String {
    String::new()
}

fn main() {
    println!("{}", pilot_says(&Human));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pilot_words() {
        assert_eq!(pilot_says(&Human), "captain speaking");
    }

    #[test]
    fn pilot_word_length() {
        assert_eq!(pilot_says(&Human).len(), 16);
    }
}
`,
      patch: [['fn pilot_says(h: &Human) -> String {\n    String::new()', 'fn pilot_says(h: &Human) -> String {\n    Pilot::fly(h)']],
    },
    hard: {
      name: 'three_fly', want: '3 passed',
      goal: 'Write the traits `Pilot` and `Wizard`, each with `fn fly(&self) -> String;`. Write the impls for `Human`: `Pilot` gives "captain", `Wizard` gives "up". Then write a `fly` method inside `impl Human` itself, which gives "waving". The tests call all three.',
      hint: 'The tests call `Pilot::fly`, `Wizard::fly` and `Human::fly`. What must exist for each name to work, and which one needs no trait name?',
      starter: r`struct Human;

fn main() {}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pilot_fly() {
        assert_eq!(Pilot::fly(&Human), "captain");
    }

    #[test]
    fn wizard_fly() {
        assert_eq!(Wizard::fly(&Human), "up");
    }

    #[test]
    fn human_fly() {
        assert_eq!(Human::fly(&Human), "waving");
    }
}
`,
      patch: [['struct Human;\n', r`trait Pilot {
    fn fly(&self) -> String;
}

trait Wizard {
    fn fly(&self) -> String;
}

struct Human;

impl Pilot for Human {
    fn fly(&self) -> String {
        String::from("captain")
    }
}

impl Wizard for Human {
    fn fly(&self) -> String {
        String::from("up")
    }
}

impl Human {
    fn fly(&self) -> String {
        String::from("waving")
    }
}
`]],
    },
  },
};
