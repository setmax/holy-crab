// p12 ladder: write a template for `$x:expr`; write a repeating rule.
const r = String.raw;
module.exports = {
  p12: {
    easy: {
      name: 'square_macro', want: '2 passed',
      goal: 'The macro `square` matches one expression `$x`, but its right side writes a plain 0. Change the right side so that it writes the expression multiplied by itself.',
      hint: 'What does the right side of a rule write? Which name holds the matched expression?',
      starter: r`macro_rules! square {
    ($x:expr) => {
        0
    };
}

fn main() {
    println!("{}", square!(5));
}

#[cfg(test)]
mod tests {
    #[test]
    fn square_of_three() {
        assert_eq!(square!(3), 9);
    }

    #[test]
    fn square_of_a_sum() {
        assert_eq!(square!(1 + 1), 4);
    }
}
`,
      patch: [['        0\n', '        $x * $x\n']],
    },
    hard: {
      name: 'my_vec', want: '3 passed',
      goal: 'The macro `my_vec` has one rule: no items give an empty `Vec`. Add a second rule that takes any number of expressions separated by commas, creates a `Vec`, pushes each expression into it and gives the `Vec` back. The repeat marker is `$( ... ),*` on the left and `$( ... )*` on the right.',
      hint: 'What does the left side repeat, and what separates the items? What must the right side repeat once per item?',
      starter: r`macro_rules! my_vec {
    () => {
        Vec::new()
    };
}

fn main() {
    let v = my_vec![1, 2, 3];
    println!("{}", v.len());
}

#[cfg(test)]
mod tests {
    #[test]
    fn three_items() {
        let v = my_vec![1, 2, 3];
        assert_eq!(v, vec![1, 2, 3]);
    }

    #[test]
    fn one_item() {
        let v = my_vec![7];
        assert_eq!(v.len(), 1);
    }

    #[test]
    fn no_items() {
        let v: Vec<i32> = my_vec![];
        assert!(v.is_empty());
    }
}
`,
      patch: [['    () => {\n        Vec::new()\n    };\n}', '    () => {\n        Vec::new()\n    };\n    ($($x:expr),*) => {{\n        let mut v = Vec::new();\n        $(v.push($x);)*\n        v\n    }};\n}']],
    },
  },
};
