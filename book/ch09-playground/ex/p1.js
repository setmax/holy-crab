// p1 ladder: no panic past the end; no panic on an empty slice.
const r = String.raw;
module.exports = {
  p1: {
    easy: {
      name: 'safe get', want: '2 passed',
      goal: 'The function `safe_get` panics when `i` is past the end of the slice. Change it so it gives back 0 in that case, and the number at place `i` otherwise.',
      hint: 'Which comparison tells you the place exists? What should the function give back when it does not?',
      starter: r`fn safe_get(v: &[i32], i: usize) -> i32 {
    v[i]
}

fn main() {
    println!("{}", safe_get(&[4, 5, 6], 1));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn place_exists() {
        assert_eq!(safe_get(&[4, 5, 6], 2), 6);
    }

    #[test]
    fn past_the_end() {
        assert_eq!(safe_get(&[4, 5, 6], 3), 0);
    }
}
`,
      patch: [['    v[i]\n}', '    if i < v.len() {\n        v[i]\n    } else {\n        0\n    }\n}']],
    },
    hard: {
      name: 'average', want: '2 passed',
      goal: 'The function `average` adds up the numbers and divides by how many there are. For an empty slice it panics. Change it so it gives back 0 for an empty slice.',
      hint: 'What is the number you divide by when the slice has no numbers? What should the function give back for an empty slice, and before which line?',
      starter: r`fn average(v: &[i32]) -> i32 {
    let mut sum = 0;
    for x in v {
        sum += x;
    }
    sum / v.len() as i32
}

fn main() {
    println!("{}", average(&[2, 4, 6]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn average_of_three() {
        assert_eq!(average(&[2, 4, 6]), 4);
    }

    #[test]
    fn average_of_nothing() {
        assert_eq!(average(&[]), 0);
    }
}
`,
      patch: [['    let mut sum = 0;', '    if v.is_empty() {\n        return 0;\n    }\n    let mut sum = 0;']],
    },
  },
};
