// p4 ladder: fill in `type Item`; write a trait impl with an associated type.
const r = String.raw;
module.exports = {
  p4: {
    easy: {
      name: 'price_item', want: '2 passed',
      goal: 'The trait `Priced` has an associated type `Amount`. Fill in the impl for `Shirt` so that `cost` gives back the `u32` stored in the struct. The impl needs the `type Amount = ...;` line.',
      hint: 'What type does `cost` give back? Which line of the impl tells the trait what `Amount` is?',
      starter: r`trait Priced {
    type Amount;
    fn cost(&self) -> Self::Amount;
}

struct Shirt {
    cents: u32,
}

impl Priced for Shirt {
    fn cost(&self) -> u32 {
        self.cents
    }
}

fn main() {
    let s = Shirt { cents: 1999 };
    println!("{}", s.cost());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cost_is_cents() {
        assert_eq!(Shirt { cents: 1999 }.cost(), 1999);
    }

    #[test]
    fn free_shirt() {
        assert_eq!(Shirt { cents: 0 }.cost(), 0);
    }
}
`,
      patch: [['impl Priced for Shirt {', 'impl Priced for Shirt {\n    type Amount = u32;']],
    },
    hard: {
      name: 'shelf_container', want: '3 passed',
      goal: 'Write the impl of `Container` for `Shelf`. The associated type `Item` is `String`. `first` gives the first book as `Option<&String>`, and `size` gives how many books there are.',
      hint: 'What is each book stored as? What should `first` give back when the shelf is empty? Which method of the list gives the count?',
      starter: r`trait Container {
    type Item;
    fn first(&self) -> Option<&Self::Item>;
    fn size(&self) -> usize;
}

struct Shelf {
    books: Vec<String>,
}

impl Container for Shelf {
}

fn main() {
    let s = Shelf { books: vec![String::from("Dune")] };
    println!("{}", s.size());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_books() {
        let s = Shelf { books: vec![String::from("a"), String::from("b")] };
        assert_eq!(s.size(), 2);
    }

    #[test]
    fn first_book() {
        let s = Shelf { books: vec![String::from("a"), String::from("b")] };
        assert_eq!(s.first(), Some(&String::from("a")));
    }

    #[test]
    fn empty_shelf() {
        let s = Shelf { books: vec![] };
        assert_eq!(s.first(), None);
        assert_eq!(s.size(), 0);
    }
}
`,
      patch: [['impl Container for Shelf {\n}\n', 'impl Container for Shelf {\n    type Item = String;\n    fn first(&self) -> Option<&String> {\n        self.books.get(0)\n    }\n    fn size(&self) -> usize {\n        self.books.len()\n    }\n}\n']],
    },
  },
};
