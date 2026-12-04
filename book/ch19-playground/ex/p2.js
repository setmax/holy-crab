// p2 ladder: patterns in function parameters and closure parameters.
const r = String.raw;
module.exports = {
  p2: {
    easy: {
      name: 'add_pair', want: '1 passed',
      goal: 'The function `add_pair` takes a reference to a pair of numbers and returns their sum. Replace `???` in the parameter with a pattern that takes the pair apart, so that `x` and `y` are the two numbers.',
      hint: 'The argument type is `&(i32, i32)`. What does the parameter have to look like so that it has the same shape as that type?',
      starter: r`fn add_pair(???: &(i32, i32)) -> i32 {
    x + y
}

fn main() {
    println!("{}", add_pair(&(2, 3)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_two_numbers() {
        assert_eq!(add_pair(&(2, 3)), 5);
        assert_eq!(add_pair(&(10, -4)), 6);
    }
}
`,
      patch: [['???: &(i32, i32)', '&(x, y): &(i32, i32)']],
    },
    hard: {
      name: 'total_products', want: '1 passed',
      goal: 'The function `total_products` must return the sum of `a * b` for every pair in `pairs`. Write a `for` loop over `pairs` with a running `total`. In each step, take the pair apart into two plain numbers `a` and `b`, then add `a * b` to `total`. An empty list gives 0.',
      hint: 'Each item in `pairs` is a reference to a pair. What shape must the `let` have, so that `a` and `b` come out as plain numbers you can multiply? What should `total` be before the loop starts?',
      starter: r`fn total_products(pairs: &[(i32, i32)]) -> i32 {
    todo!()
}

fn main() {
    println!("{}", total_products(&[(1, 2), (3, 4)]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn multiplies_each_pair_and_adds_them() {
        assert_eq!(total_products(&[(2, 3), (4, 5)]), 26);
        assert_eq!(total_products(&[]), 0);
    }
}
`,
      patch: [['    todo!()', `    let mut total = 0;
    for pair in pairs {
        let &(a, b) = pair;
        total += a * b;
    }
    total`]],
    },
  },
};
