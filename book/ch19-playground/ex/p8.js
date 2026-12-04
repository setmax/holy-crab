// p8 ladder: a guard (`if` after a pattern) and an `@` binding (`name @ pattern`).
const r = String.raw;
module.exports = {
  p8: {
    easy: {
      name: 'month_points', want: '2 passed',
      goal: 'The function `month_points` takes a number `n`. If `n` is 1 to 12 (both included), return `n` times 10. In one match arm, test that the number is in that range and give the matched number a name. If `n` is above 12, return 1: use another arm with a guard for that. Otherwise (zero and negative numbers) return 0.',
      hint: 'How can one arm both test a range and give the matched number a name? In which order should the arms come, so that a number like 20 does not fall into the wrong arm? What should the last arm catch?',
      starter: r`fn month_points(n: i32) -> i32 {
    0
}

fn main() {
    println!("{}", month_points(3));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn months_give_ten_times_the_number() {
        assert_eq!(month_points(3), 30);
        assert_eq!(month_points(12), 120);
    }

    #[test]
    fn big_and_negative_numbers() {
        assert_eq!(month_points(20), 1);
        assert_eq!(month_points(-4), 0);
    }
}
`,
      patch: [['fn month_points(n: i32) -> i32 {\n    0\n}', 'fn month_points(n: i32) -> i32 {\n    match n {\n        m @ 1..=12 => m * 10,\n        x if x > 12 => 1,\n        _ => 0,\n    }\n}']],
    },
    hard: {
      name: 'parse_tag', want: '2 passed',
      goal: 'The function `parse` takes a slice of bytes. Look at the first byte: call it the tag. If the tag is less than 10, return the tag and the number of bytes after it, as `(tag, count)`. Use a slice pattern with `rest @ ..` for the bytes after the tag, and a guard on the tag. Any other slice, including an empty one, returns `(0, 0)`.',
      hint: 'Which pattern takes the first byte and the rest of the slice in one go? Where does the test on the tag go? What should the `_` arm return for a slice that does not fit?',
      starter: r`fn parse(bytes: &[u8]) -> (u8, usize) {
    (0, 0)
}

fn main() {
    println!("{}", parse(&[3, 7]).0);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn small_tag_returns_tag_and_rest_count() {
        assert_eq!(parse(&[3, 7, 8]), (3, 2));
        assert_eq!(parse(&[9]), (9, 0));
    }

    #[test]
    fn empty_and_big_tag_give_zero() {
        assert_eq!(parse(&[]), (0, 0));
        assert_eq!(parse(&[12, 1]), (0, 0));
    }
}
`,
      patch: [['fn parse(bytes: &[u8]) -> (u8, usize) {\n    (0, 0)\n}', 'fn parse(bytes: &[u8]) -> (u8, usize) {\n    match bytes {\n        [tag, rest @ ..] if *tag < 10 => (*tag, rest.len()),\n        _ => (0, 0),\n    }\n}']],
    },
  },
};
