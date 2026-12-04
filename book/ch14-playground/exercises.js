// Chapter 14 exercises: easy + hard per part (easy chapter). Tests FAIL on the starter and PASS on the solution.
const F = '`'.repeat(3); // a code fence cannot be typed inside a template string
module.exports = {
  p1: {
    easy: {
      name: 'total',
      want: '2 passed',
      goal: 'The tests add numbers that do not fit in a u8. Change the types of total so that both tests pass.',
      hint: 'What is the biggest number a u8 holds? Which parts of the signature must change, the inputs, the result, or both?',
      starter: `fn total(a: u8, b: u8) -> u8 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn big_sum() {
        assert_eq!(300, total(200, 100));
    }

    #[test]
    fn small_sum() {
        assert_eq!(30, total(10, 20));
    }
}
`,
      patch: [['fn total(a: u8, b: u8) -> u8', 'fn total(a: u16, b: u16) -> u16']],
    },
    hard: {
      name: 'average',
      want: '4 passed',
      goal: 'average takes a list of u8 and gives back a u8, and that must stay. It must [[never overflow]], even for a long list of 255s. The average of an empty list is 0. Make the 4 tests pass.',
      hint: 'Where can the total live without going past its type? What do you divide by, and what must you check first?',
      starter: `fn average(v: &[u8]) -> u8 {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn small() {
        assert_eq!(1, average(&[1, 2]));
    }

    #[test]
    fn total_over_255() {
        assert_eq!(150, average(&[200, 100, 150]));
    }

    #[test]
    fn biggest() {
        assert_eq!(255, average(&[255, 255, 255, 255]));
    }

    #[test]
    fn empty() {
        assert_eq!(0, average(&[]));
    }
}
`,
      patch: [['    todo!()\n', '    if v.is_empty() {\n        return 0;\n    }\n    let total: u32 = v.iter().map(|&x| x as u32).sum();\n    (total / v.len() as u32) as u8\n']],
    },
  },
  p2: {
    easy: {
      name: 'add_one',
      doctest: true,
      want: '1 passed',
      goal: 'The function has a doc comment, but no example. Add an # Examples heading and one code block that calls the function and checks the answer with assert_eq!. In a doc example the crate is called lesson. Make the doc test pass: it must report [[1 passed]].',
      hint: 'Which heading starts the examples? What does assert_eq! compare?',
      starter: `/// Adds one to the number given.
pub fn add_one(x: i32) -> i32 {
    x + 1
}
`,
      patch: [['/// Adds one to the number given.\n', `/// Adds one to the number given.
///
/// # Examples
///
/// ${F}
/// assert_eq!(6, lesson::add_one(5));
/// ${F}
`]],
    },
    hard: {
      name: 'exclaim',
      doctest: true,
      want: '1 passed',
      goal: 'Write exclaim: it gives back the word with an exclamation mark added, so "hi" becomes "hi!". Then write its doc example: one code block with an assert_eq! for "hi". The crate is called lesson. Make the doc test pass: it must report 1 passed.',
      hint: 'How can you build a new String out of a word and one more character? What does the example have to call, and how does it say what the answer must be?',
      starter: `/// Gives the word back with an exclamation mark added.
pub fn exclaim(word: &str) -> String {
    todo!()
}
`,
      patch: [['/// Gives the word back with an exclamation mark added.\n', `/// Gives the word back with an exclamation mark added.
///
/// # Examples
///
/// ${F}
/// assert_eq!("hi!", lesson::exclaim("hi"));
/// ${F}
`], ['    todo!()\n', '    format!("{}!", word)\n']],
    },
  },
  p3: {
    easy: {
      name: 'art',
      want: '1 passed',
      goal: 'Users of art write art::PrimaryColor, but the enum lives in art::kinds. Add [[the one line]] to art that makes the short path work. Make the test pass.',
      hint: 'How can art offer PrimaryColor at its own top level? Where inside art must the new line go, and which path does it point to?',
      starter: `mod art {
    pub mod kinds {
        pub enum PrimaryColor {
            Red,
            Yellow,
            Blue,
        }
    }

    pub mod utils {
        use super::kinds::PrimaryColor;

        pub fn name(c: PrimaryColor) -> &'static str {
            match c {
                PrimaryColor::Red => "red",
                PrimaryColor::Yellow => "yellow",
                PrimaryColor::Blue => "blue",
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn short_path_for_the_enum() {
        assert_eq!("blue", art::utils::name(art::PrimaryColor::Blue));
    }
}
`,
      patch: [['mod art {\n    pub mod kinds {', 'mod art {\n    pub use self::kinds::PrimaryColor;\n\n    pub mod kinds {']],
    },
    hard: {
      name: 'name',
      want: '2 passed',
      goal: 'Finish the library: write name so it gives back "red", "yellow" or "blue" for each color, and add the re-exports so the tests can write art::PrimaryColor and art::name. Make the 2 tests pass.',
      hint: 'What does name do with each of the three colors? Which two items must be reachable at the short path?',
      starter: `mod art {
    pub mod kinds {
        pub enum PrimaryColor {
            Red,
            Yellow,
            Blue,
        }
    }

    pub mod utils {
        use super::kinds::PrimaryColor;

        pub fn name(c: PrimaryColor) -> &'static str {
            todo!()
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn red_and_yellow() {
        assert_eq!("red", art::name(art::PrimaryColor::Red));
        assert_eq!("yellow", art::name(art::PrimaryColor::Yellow));
    }

    #[test]
    fn blue() {
        assert_eq!("blue", art::name(art::PrimaryColor::Blue));
    }
}
`,
      patch: [['mod art {\n    pub mod kinds {', 'mod art {\n    pub use self::kinds::PrimaryColor;\n    pub use self::utils::name;\n\n    pub mod kinds {'], ['            todo!()\n', '            match c {\n                PrimaryColor::Red => "red",\n                PrimaryColor::Yellow => "yellow",\n                PrimaryColor::Blue => "blue",\n            }\n']],
    },
  },
  p4: {
    easy: {
      name: 'add_two',
      want: '1 passed',
      goal: 'The module add_two depends on the module add_one. Write add_two so that it uses add_one, twice, and does not repeat its code. Make the test pass.',
      hint: 'Which path names add_one from inside another module? How do you use the answer of the first call as the input of the second?',
      starter: `mod add_one {
    pub fn add_one(x: i32) -> i32 {
        x + 1
    }
}

mod add_two {
    pub fn add_two(x: i32) -> i32 {
        todo!()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_two() {
        assert_eq!(7, add_two::add_two(5));
    }
}
`,
      patch: [['        todo!()\n', '        crate::add_one::add_one(crate::add_one::add_one(x))\n']],
    },
    hard: {
      name: 'total_cents',
      want: '2 passed',
      goal: 'Two modules: price knows how many cents are in some dollars, shop uses that to add up a price. Write both functions and make whatever the other package needs [[public]]. cents gives dollars times 100, and total_cents is cents(dollars) plus the extra cents. Make the 2 tests pass.',
      hint: 'What must the shop package be allowed to do with cents? Which path names a function of the other module?',
      starter: `mod price {
    fn cents(dollars: u32) -> u32 {
        todo!()
    }
}

mod shop {
    pub fn total_cents(dollars: u32, extra_cents: u32) -> u32 {
        todo!()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_dollars_fifty() {
        assert_eq!(250, shop::total_cents(2, 50));
    }

    #[test]
    fn only_cents() {
        assert_eq!(5, shop::total_cents(0, 5));
    }
}
`,
      patch: [['    fn cents(dollars: u32) -> u32 {\n        todo!()\n', '    pub fn cents(dollars: u32) -> u32 {\n        dollars * 100\n'], ['        todo!()\n', '        crate::price::cents(dollars) + extra_cents\n']],
    },
  },
};
