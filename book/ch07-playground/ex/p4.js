// p4 ladder: a use line so a test calls a function by its short name; as to rename one of two clashing imports. Tests call the module paths from outside.
const r = String.raw;
module.exports = {
  p4: {
    easy: {
      name: 'add with a short name', want: '2 passed',
      goal: 'The test box calls `add(..)` by its short name, but the function lives in `front::hosting`. Bring that name into the test box so the tests build and pass.',
      hint: 'Where does the function `add` live? What would the test box need to say so that the bare name `add` points at it?',
      starter: r`mod front {
    pub mod hosting {
        pub fn add(a: u32, b: u32) -> u32 {
            a + b
        }
    }
}

fn main() {
    println!("{}", front::hosting::add(1, 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn add_small() {
        assert_eq!(add(1, 2), 3);
    }

    #[test]
    fn add_big() {
        assert_eq!(add(10, 20), 30);
    }
}
`,
      patch: [['    use super::*;\n\n    #[test]\n    fn add_small', '    use super::*;\n    use crate::front::hosting::add;\n\n    #[test]\n    fn add_small']],
    },
    hard: {
      name: 'two f with as', want: '3 passed',
      goal: 'Modules `a` and `b` each have a function `f`. The test box must bring in both, but the two names clash, so the build fails. Keep `a`\'s `f` under the name `f`, and give `b`\'s `f` the second short name `g`. Then write `fn total()` in the test box that returns `f()` plus `g()`. All three tests must pass.',
      hint: 'Two imports want the same short name. Which one must keep the plain name `f` so the first test is still right? What free name can the other one take?',
      starter: r`mod a {
    pub fn f() -> u32 {
        1
    }
}

mod b {
    pub fn f() -> u32 {
        2
    }
}

fn main() {
    println!("{}", a::f() + b::f());
}

#[cfg(test)]
mod tests {
    use super::*;

    // write the two use lines and fn total() here

    #[test]
    fn first_is_one() {
        assert_eq!(f(), 1);
    }

    #[test]
    fn second_is_two() {
        assert_eq!(g(), 2);
    }

    #[test]
    fn total_is_three() {
        assert_eq!(total(), 3);
    }
}
`,
      patch: [['    // write the two use lines and fn total() here', '    use crate::a::f;\n    use crate::b::f as g;\n\n    fn total() -> u32 {\n        let first = f();\n        let second = g();\n        first + second\n    }']],
    },
  },
};
