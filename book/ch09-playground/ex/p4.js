// p4 ladder: add two texts with ?; a second ? on an Option function.
const r = String.raw;
module.exports = {
  p4: {
    easy: {
      name: 'add texts', want: '2 passed',
      goal: 'Write `add_strs`. It parses both texts as `i32`, adds the two numbers, and gives back `Ok` with the sum. If one text is not a number, pass that error back out as the result.',
      hint: 'What does each parse give back when the text is wrong, and what should `add_strs` give back then?',
      starter: r`use std::num::ParseIntError;

fn add_strs(a: &str, b: &str) -> Result<i32, ParseIntError> {
    Ok(0)
}

fn main() {
    println!("{:?}", add_strs("2", "5"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_numbers() {
        assert_eq!(add_strs("2", "5").unwrap(), 7);
    }

    #[test]
    fn bad_text_is_an_error() {
        assert!(add_strs("2", "x").is_err());
    }
}
`,
      patch: [['    Ok(0)\n}', '    let x: i32 = a.parse()?;\n    let y: i32 = b.parse()?;\n    Ok(x + y)\n}']],
    },
    hard: {
      name: 'halve many times', want: '4 passed',
      goal: 'Write `halve_times`. It halves `n` with the given `half` function, `times` times in a row, and gives back `Some` with the final number. As soon as one half does not work, give back `None`.',
      hint: 'What is the answer when `times` is 0? Inside the loop, what should a failed half do to the rest of the loop?',
      starter: r`fn half(n: i32) -> Option<i32> {
    if n % 2 == 0 { Some(n / 2) } else { None }
}

fn halve_times(n: i32, times: u32) -> Option<i32> {
    None
}

fn main() {
    println!("{:?}", halve_times(8, 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn eight_twice() {
        assert_eq!(halve_times(8, 2), Some(2));
    }

    #[test]
    fn twelve_three_times_fails_at_the_end() {
        assert_eq!(halve_times(12, 3), None);
    }

    #[test]
    fn no_halving() {
        assert_eq!(halve_times(5, 0), Some(5));
    }

    #[test]
    fn odd_at_the_start() {
        assert_eq!(halve_times(7, 2), None);
    }
}
`,
      patch: [['fn halve_times(n: i32, times: u32) -> Option<i32> {\n    None\n}', 'fn halve_times(n: i32, times: u32) -> Option<i32> {\n    let mut x = n;\n    for _ in 0..times {\n        x = half(x)?;\n    }\n    Some(x)\n}']],
    },
  },
};
