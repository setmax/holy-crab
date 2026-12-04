// p9 ladder: write a type alias; use continue in a parse loop instead of panic.
const r = String.raw;
module.exports = {
  p9: {
    easy: {
      name: 'make_grid', want: '2 passed',
      goal: 'The function `make_grid` returns a `Grid`, but the name `Grid` is not defined yet. Add the line that makes `Grid` another name for `Vec<Vec<u8>>`, above `make_grid`.',
      hint: 'Which line gives a type a new name? What must the right side be, so that `make_grid` returns a grid of zeros?',
      starter: r`fn make_grid(rows: usize) -> Grid {
    vec![vec![0; 2]; rows]
}

fn main() {
    println!("{}", make_grid(2).len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn has_rows() {
        assert_eq!(make_grid(3).len(), 3);
    }

    #[test]
    fn cells_are_zero() {
        assert_eq!(make_grid(2)[1][1], 0);
    }
}
`,
      patch: [['fn make_grid', 'type Grid = Vec<Vec<u8>>;\n\nfn make_grid']],
    },
    medium: {
      name: 'sum_valid', want: '2 passed',
      goal: 'Fill in the loop of `sum_valid`. Each word is read as a `u32`. A word that is not a number is skipped, with no panic, and the numbers are added to `total`. The function gives back the sum.',
      hint: 'What should a bad word do: stop the loop, or move on to the next word? Which kind of arm can move on to the next word and give no value?',
      starter: r`fn sum_valid(words: &[&str]) -> u32 {
    let mut total = 0;
    for w in words {
        total += 0;
    }
    total
}

fn main() {
    println!("{}", sum_valid(&["2", "3"]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_numbers() {
        assert_eq!(sum_valid(&["2", "3"]), 5);
    }

    #[test]
    fn skips_bad_words() {
        assert_eq!(sum_valid(&["5", "x", "8"]), 13);
    }
}
`,
      patch: [['        total += 0;', '        let n: u32 = match w.parse() {\n            Ok(n) => n,\n            Err(_) => continue,\n        };\n        total += n;']],
    },
  },
};
