// p10 ladder (easy + hard): take a slice of text by range; a largest-number function over &[i32] that works with a Vec and an array.
const r = String.raw;
module.exports = {
  p10: {
    easy: {
      name: 'the first three letters', want: '2 passed',
      goal: 'The function `first_three` should give back only the first three letters of `s`. Right now it gives back all of `s`. Fix it.',
      hint: 'The function gives back the whole text. How can you pick only the part from position 0 up to position 3?',
      starter: r`fn first_three(s: &str) -> &str {
    s
}

fn main() {
    println!("{}", first_three("abcdef"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn abcdef_gives_abc() {
        assert_eq!(first_three("abcdef"), "abc");
    }

    #[test]
    fn hello_gives_hel() {
        assert_eq!(first_three("hello"), "hel");
    }
}
`,
      patch: [['    s\n}\n\nfn main()', '    &s[0..3]\n}\n\nfn main()']],
    },
    hard: {
      name: 'the largest number', want: '2 passed',
      goal: 'The function `largest` should give the biggest number in a slice `&[i32]`. A slice fits both a `Vec` and an array, so both must work. Right now it always gives 0. Fix it. {{early:vec-api}}',
      hint: 'Start with the first number as the biggest so far. Which step can visit every position in the slice, and which check keeps the bigger value?',
      starter: r`fn largest(v: &[i32]) -> i32 {
    0
}

fn main() {
    println!("{}", largest(&[3, 9, 2]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn from_a_vec() {
        let v = vec![3, 9, 2];
        assert_eq!(largest(&v), 9);
    }

    #[test]
    fn from_an_array() {
        assert_eq!(largest(&[1, 5, 4]), 5);
    }
}
`,
      patch: [['    0\n}', '    let mut best = v[0];\n    for i in 0..v.len() {\n        if v[i] > best {\n            best = v[i];\n        }\n    }\n    best\n}']],
    },
  },
};
