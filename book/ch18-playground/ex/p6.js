// p6 ladder: dyn compatible. A method that returns Self or has its own generic type parameter blocks dyn.
const r = String.raw;
module.exports = {
  p6: {
    easy: {
      name: 'drop_generic_method', want: '1 passed',
      goal: 'The trait `Dup` has a generic method `pick<T>`. That method stops the trait from being used as `dyn Dup`, so the list `items` does not compile. Remove the method `pick` from the trait. Keep `label` and the impl for `Coin`.',
      hint: 'Which method in `Dup` has a type written in angle brackets? Does the list need that method to work?',
      starter: r`trait Dup {
    fn label(&self) -> String;

    fn pick<T>(&self, first: T) -> T {
        first
    }
}

struct Coin {
    value: u32,
}

impl Dup for Coin {
    fn label(&self) -> String {
        format!("coin {}", self.value)
    }
}

fn main() {
    let items: Vec<Box<dyn Dup>> = vec![Box::new(Coin { value: 5 })];
    for item in items.iter() {
        println!("{}", item.label());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn coin_in_a_box_has_a_label() {
        let items: Vec<Box<dyn Dup>> = vec![Box::new(Coin { value: 5 })];
        assert_eq!(items[0].label(), "coin 5");
    }
}
`,
      patch: [['\n\n    fn pick<T>(&self, first: T) -> T {\n        first\n    }', '']],
    },
    hard: {
      name: 'purse_of_copies', want: '2 passed',
      goal: 'The trait `Dup` has a method `duplicate` that returns `Self`. That stops the trait from being used as `dyn Dup`. Change `duplicate` so the trait can be used as `dyn Dup`, and change both impls to match. Then write `purse`: it returns a list with one `Coin` (value 5) and one `Note` (value 20), both in the list as `dyn Dup`.',
      hint: 'Which return type is the same for every type that has the trait? Which wrapper lets one list hold values of different types? What must each `duplicate` give back now?',
      starter: r`trait Dup {
    fn duplicate(&self) -> Self;
    fn label(&self) -> String;
}

struct Coin {
    value: u32,
}

struct Note {
    value: u32,
}

impl Dup for Coin {
    fn duplicate(&self) -> Coin { Coin { value: self.value } }
    fn label(&self) -> String { format!("coin {}", self.value) }
}

impl Dup for Note {
    fn duplicate(&self) -> Note { Note { value: self.value } }
    fn label(&self) -> String { format!("note {}", self.value) }
}

fn purse() -> Vec<Box<dyn Dup>> {
    todo!()
}

fn main() {
    for item in purse().iter() {
        println!("{}", item.label());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn copies_keep_their_labels() {
        let mut texts = Vec::new();
        for item in purse().iter() {
            texts.push(item.duplicate().label());
        }
        assert_eq!(texts, vec!["coin 5", "note 20"]);
    }

    #[test]
    fn first_item_is_a_coin() {
        assert_eq!(purse()[0].label(), "coin 5");
    }
}
`,
      patch: [
        ['fn duplicate(&self) -> Self;', 'fn duplicate(&self) -> Box<dyn Dup>;'],
        ['fn duplicate(&self) -> Coin { Coin { value: self.value } }', 'fn duplicate(&self) -> Box<dyn Dup> { Box::new(Coin { value: self.value }) }'],
        ['fn duplicate(&self) -> Note { Note { value: self.value } }', 'fn duplicate(&self) -> Box<dyn Dup> { Box::new(Note { value: self.value }) }'],
        ['    todo!()', '    vec![Box::new(Coin { value: 5 }), Box::new(Note { value: 20 })]'],
      ],
    },
  },
};
