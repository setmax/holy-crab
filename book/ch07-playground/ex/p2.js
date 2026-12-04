// p2 ladder: an absolute path from a child; super:: to the parent. Tests call the module paths from outside.
const r = String.raw;
module.exports = {
  p2: {
    easy: {
      name: 'bill with hosting', want: '2 passed',
      goal: 'The function `bill` stands inside `serving` and calls `hosting::add()`. That name is not found from there, so the build fails. Change the call so the path starts at the root of the crate.',
      hint: 'Where does a plain name look first? What must a path begin with so that it starts at the very top of the file?',
      starter: r`mod front {
    pub mod hosting {
        pub fn add() -> u32 {
            3
        }
    }

    pub mod serving {
        pub fn bill() -> u32 {
            hosting::add() * 2
        }
    }
}

fn main() {
    println!("{}", front::serving::bill());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn add_is_three() {
        assert_eq!(front::hosting::add(), 3);
    }

    #[test]
    fn bill_is_six() {
        assert_eq!(front::serving::bill(), 6);
    }
}
`,
      patch: [['            hosting::add() * 2', '            crate::front::hosting::add() * 2']],
    },
    hard: {
      name: 'sale prices', want: '2 passed',
      goal: 'The module `sale` sits inside `shop`. Make `price` give `base()` minus 10, and `clearance` give half of `base()`. `base` is in the parent module, so go one step up to reach it.',
      hint: 'Where is `base` compared with the place `price` stands in? Which module is one level up from `shop::sale`, and how do you start a path there?',
      starter: r`mod shop {
    fn base() -> u32 {
        50
    }

    pub mod sale {
        pub fn price() -> u32 {
            0
        }

        pub fn clearance() -> u32 {
            0
        }
    }
}

fn main() {
    println!("{} {}", shop::sale::price(), shop::sale::clearance());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn price_is_forty() {
        assert_eq!(shop::sale::price(), 40);
    }

    #[test]
    fn clearance_is_half() {
        assert_eq!(shop::sale::clearance(), 25);
    }
}
`,
      patch: [['        pub fn price() -> u32 {\n            0', '        pub fn price() -> u32 {\n            super::base() - 10'], ['        pub fn clearance() -> u32 {\n            0', '        pub fn clearance() -> u32 {\n            super::base() / 2']],
    },
  },
};
