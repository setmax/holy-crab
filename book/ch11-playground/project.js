// Mini-project (45 min, after p5): "Mutant hunter". Four small functions; the learner writes the tests.
// The page runs the learner's tests on the real function (must pass) and on buggy copies (must fail on each). Uses p1-p5.
module.exports = {
  title: 'Mutant hunter',
  intro: 'Four small functions, each with hidden bugs. You write the tests. Your tests must pass on the real function and [[fail on every buggy copy]]. Do the steps in order.',
  steps: [
    {
      name: 'can_checkout',
      want: 'test result: ok',
      goal: 'Step 1 of 4. A shopper can check out when they are 18 or older and have something in the cart. Write tests in `mod tests` that pass on this function and catch the three buggy copies: one changes `>=`, one changes `&&`, one flips the cart check.',
      hint: 'Which age sits exactly on the edge? Which one test makes `&&` and `||` give different answers? Think about a cart that is empty.',
      starter: `fn can_checkout(age: u32, has_cart: bool) -> bool {
    age >= 18 && has_cart
}

#[cfg(test)]
mod tests {
    use super::*;

    // TODO: write your tests here
}
`,
      patch: [['    // TODO: write your tests here\n', `    #[test]
    fn adult_with_cart() {
        assert!(can_checkout(18, true));
    }

    #[test]
    fn minor_with_cart() {
        assert!(!can_checkout(17, true));
    }

    #[test]
    fn adult_with_empty_cart() {
        assert!(!can_checkout(30, false));
    }
`]],
      mutants: [
        { label: 'edge of the age', swap: [['age >= 18', 'age > 18']] },
        { label: 'and/or mixed up', swap: [['&& has_cart', '|| has_cart']] },
        { label: 'cart check flipped', swap: [['&& has_cart', '&& !has_cart']] },
      ],
    },
    {
      name: 'clamp_qty',
      want: 'test result: ok',
      goal: 'Step 2 of 4. `clamp_qty` keeps a quantity between `min` and `max`. Write tests that pass on it and catch the three buggy copies: each one returns the wrong value in one of the three cases.',
      hint: 'There are three places the quantity can be: below `min`, above `max`, or between them. Write one test for each, with different numbers.',
      starter: `fn clamp_qty(qty: u32, min: u32, max: u32) -> u32 {
    if qty < min {
        min
    } else if qty > max {
        max
    } else {
        qty
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // TODO: write your tests here
}
`,
      patch: [['    // TODO: write your tests here\n', `    #[test]
    fn below_the_minimum() {
        assert_eq!(5, clamp_qty(1, 5, 10));
    }

    #[test]
    fn above_the_maximum() {
        assert_eq!(10, clamp_qty(50, 5, 10));
    }

    #[test]
    fn inside_the_range() {
        assert_eq!(7, clamp_qty(7, 5, 10));
    }
`]],
      mutants: [
        { label: 'wrong value below min', swap: [['    if qty < min {\n        min\n', '    if qty < min {\n        max\n']] },
        { label: 'wrong value above max', swap: [['    } else if qty > max {\n        max\n', '    } else if qty > max {\n        min\n']] },
        { label: 'wrong value inside', swap: [['    } else {\n        qty\n', '    } else {\n        min\n']] },
      ],
    },
    {
      name: 'shipping',
      want: 'test result: ok',
      goal: 'Step 3 of 4. `shipping` gives the price for a parcel: up to 5 kg costs 5, up to 20 kg costs 10, more costs 25. Write tests that pass on it and catch the three buggy copies: two change a `<=`, one changes the last price.',
      hint: 'Test the weights on both sides of each edge: 5 and 6, 20 and 21. Which weight reaches the last branch?',
      starter: `fn shipping(weight: u32) -> u32 {
    if weight <= 5 {
        5
    } else if weight <= 20 {
        10
    } else {
        25
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // TODO: write your tests here
}
`,
      patch: [['    // TODO: write your tests here\n', `    #[test]
    fn five_kg() {
        assert_eq!(5, shipping(5));
    }

    #[test]
    fn six_kg() {
        assert_eq!(10, shipping(6));
    }

    #[test]
    fn twenty_kg() {
        assert_eq!(10, shipping(20));
    }

    #[test]
    fn twenty_one_kg() {
        assert_eq!(25, shipping(21));
    }
`]],
      mutants: [
        { label: 'edge at 5 kg', swap: [['weight <= 5', 'weight < 5']] },
        { label: 'edge at 20 kg', swap: [['weight <= 20', 'weight < 20']] },
        { label: 'wrong last price', swap: [['    } else {\n        25\n', '    } else {\n        20\n']] },
      ],
    },
    {
      name: 'refund',
      want: 'test result: ok',
      goal: 'Step 4 of 4. `refund` takes money back from a balance, and it panics with `refund is more than the balance` when the amount is too big. Write tests that pass on it and catch the three buggy copies: a wrong edge, a wrong sum, and a wrong panic message.',
      hint: 'What happens when the amount equals the balance? What number should a normal refund leave? To catch a wrong message, what can you add to the attribute?',
      starter: `fn refund(balance: u32, amount: u32) -> u32 {
    if amount > balance {
        panic!("refund is more than the balance");
    }
    balance - amount
}

#[cfg(test)]
mod tests {
    use super::*;

    // TODO: write your tests here
}
`,
      patch: [['    // TODO: write your tests here\n', `    #[test]
    fn normal_refund() {
        assert_eq!(70, refund(100, 30));
    }

    #[test]
    fn refund_everything() {
        assert_eq!(0, refund(100, 100));
    }

    #[test]
    #[should_panic(expected = "more than the balance")]
    fn too_much() {
        refund(100, 101);
    }
`]],
      mutants: [
        { label: 'edge', swap: [['amount > balance', 'amount >= balance']] },
        { label: 'wrong math', swap: [['balance - amount', 'balance + amount']] },
        { label: 'wrong panic message', swap: [['"refund is more than the balance"', '"refund failed"']] },
      ],
    },
  ],
};
