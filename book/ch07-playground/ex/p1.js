// p1 ladder: open a private function to the outside; write a pub function inside a module.
const r = String.raw;
module.exports = {
  p1: {
    easy: {
      name: 'shop price', want: '2 passed',
      goal: 'The tests call `shop::price()` and `shop::sale_price()` from outside the module. They do not compile yet. Change the module so both calls are allowed.',
      hint: 'Who may call a function in a module by default? What must stand in front of each function the tests use?',
      starter: r`mod shop {
    fn price() -> u32 {
        20
    }

    fn sale_price() -> u32 {
        15
    }
}

fn main() {
    println!("{} {}", shop::price(), shop::sale_price());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn full_price() {
        assert_eq!(shop::price(), 20);
    }

    #[test]
    fn sale() {
        assert_eq!(shop::sale_price(), 15);
    }
}
`,
      patch: [['    fn price()', '    pub fn price()'], ['    fn sale_price()', '    pub fn sale_price()']],
    },
    hard: {
      name: 'math double', want: '2 passed',
      goal: 'Write the function `double` inside `mod math`. It takes an `i32` and gives back twice that number. The tests call it as `math::double`, from outside the module.',
      hint: 'What is the full name of a function inside a module? What must the function carry so code outside may call it?',
      starter: r`mod math {
    // write double here
}

fn main() {
    println!("{}", math::double(21));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles_positive() {
        assert_eq!(math::double(4), 8);
    }

    #[test]
    fn doubles_negative() {
        assert_eq!(math::double(-3), -6);
    }
}
`,
      patch: [['    // write double here', '    pub fn double(n: i32) -> i32 {\n        n * 2\n    }']],
    },
  },
};
