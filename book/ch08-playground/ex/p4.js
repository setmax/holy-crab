// p4 ladder: take the first four bytes of an ASCII word (easy); count the vowels with chars() (hard).
const r = String.raw;
module.exports = {
  p4: {
    easy: {
      name: 'the first four letters', want: '2 passed',
      goal: 'The function `first_four` should give back the first four letters of an ASCII word. Right now it gives back the whole word. Fix it.',
      hint: 'How can you name only a part of a text by its place numbers? Where does the part start, and where does it stop?',
      starter: r`fn first_four(s: &str) -> &str {
    s
}

fn main() {
    println!("{}", first_four("hello"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hello() {
        assert_eq!(first_four("hello"), "hell");
    }

    #[test]
    fn alphabet() {
        assert_eq!(first_four("abcdef"), "abcd");
    }
}
`,
      patch: [['fn first_four(s: &str) -> &str {\n    s\n}', 'fn first_four(s: &str) -> &str {\n    &s[0..4]\n}']],
    },
    hard: {
      name: 'count the vowels', want: '2 passed',
      goal: 'The function `vowels` should count the lowercase vowels a, e, i, o and u in a text. Right now it always gives 0. Fix it with a loop over the letters of the text.',
      hint: 'How could a loop reach each character of the text in turn? How do you check that one is a vowel, and which number grows?',
      starter: r`fn vowels(s: &str) -> u32 {
    0
}

fn main() {
    println!("{}", vowels("hello"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts() {
        assert_eq!(vowels("hello"), 2);
        assert_eq!(vowels("aeiou"), 5);
    }

    #[test]
    fn none() {
        assert_eq!(vowels("sky"), 0);
    }
}
`,
      patch: [['fn vowels(s: &str) -> u32 {\n    0\n}', 'fn vowels(s: &str) -> u32 {\n    let mut count = 0;\n    for c in s.chars() {\n        if c == \'a\' {\n            count += 1;\n        } else if c == \'e\' {\n            count += 1;\n        } else if c == \'i\' {\n            count += 1;\n        } else if c == \'o\' {\n            count += 1;\n        } else if c == \'u\' {\n            count += 1;\n        }\n    }\n    count\n}']],
    },
  },
};
