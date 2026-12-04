// p7 ladder: `..` skips the parts you do not need; a slice pattern `[first, .., last]` fits only lists of the right shape.
const r = String.raw;
module.exports = {
  p7: {
    easy: {
      name: 'first_plus_last', want: '2 passed',
      goal: 'The function `first_plus_last` takes a tuple of four numbers, `t`. Add the first number and the last number, and return the sum. The two middle numbers must not add to the result. Use a `let` with a pattern that names only the first and the last number and skips the middle two.',
      hint: 'Which two of the four numbers does the function need? Can the pattern give names to just those two, and leave the other two without a name?',
      starter: r`fn first_plus_last(t: (i32, i32, i32, i32)) -> i32 {
    0
}

fn main() {
    println!("{}", first_plus_last((1, 2, 3, 4)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_first_and_last() {
        assert_eq!(first_plus_last((1, 2, 3, 4)), 5);
    }

    #[test]
    fn middle_numbers_do_not_count() {
        assert_eq!(first_plus_last((10, 0, 0, 20)), 30);
    }
}
`,
      patch: [['    0\n}\n\nfn main', '    let (a, .., d) = t;\n    a + d\n}\n\nfn main']],
    },
    hard: {
      name: 'first_last', want: '4 passed',
      goal: 'The function `first_last` takes a slice of numbers, `v`. If the slice has two or more numbers, return `Some` with the first number and the last number, as a pair. Otherwise return `None`. Write the body as a `match` on the slice. Use a pattern that fits only slices with two or more numbers, and takes out the first and the last number.',
      hint: 'How many numbers must the slice have before its first and its last number are two different items? What should the function give for every other length?',
      starter: r`fn first_last(v: &[i32]) -> Option<(i32, i32)> {
    None
}

fn main() {
    println!("{:?}", first_last(&[4, 5, 6]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn three_items_gives_ends() {
        assert_eq!(first_last(&[1, 2, 3]), Some((1, 3)));
    }

    #[test]
    fn two_items_give_both() {
        assert_eq!(first_last(&[7, 8]), Some((7, 8)));
    }

    #[test]
    fn one_item_gives_none() {
        assert_eq!(first_last(&[5]), None);
    }

    #[test]
    fn empty_gives_none() {
        assert_eq!(first_last(&[]), None);
    }
}
`,
      patch: [['    None\n}\n\nfn main', '    match v {\n        [first, .., last] => Some((*first, *last)),\n        _ => None,\n    }\n}\n\nfn main']],
    },
  },
};
