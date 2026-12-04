// p6 ladder: start a count at 0 with entry and or_insert (easy); count each letter of a text with a map (hard).
const r = String.raw;
module.exports = {
  p6: {
    easy: {
      name: 'count each word', want: '2 passed',
      goal: 'The function `count_all` should count how many times each word appears. Right now every word is set to 1, so a word that comes twice still says 1. Make each word count up from 0 instead.',
      hint: 'When a word is seen, what should happen if it is already in the map, and what if it is new? What value should a new word start with?',
      starter: r`use std::collections::HashMap;

fn count_all(words: &Vec<&str>) -> HashMap<String, u32> {
    let mut counts = HashMap::new();
    for w in words {
        counts.insert(w.to_string(), 1);
    }
    counts
}

fn main() {
    let words = vec!["a", "b", "a"];
    let counts = count_all(&words);
    match counts.get("a") {
        Some(n) => println!("a: {}", n),
        None => println!("no a"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_repeats() {
        let words = vec!["a", "b", "a"];
        let counts = count_all(&words);
        assert_eq!(counts.get("a"), Some(&2));
    }

    #[test]
    fn counts_once() {
        let words = vec!["b"];
        let counts = count_all(&words);
        assert_eq!(counts.get("b"), Some(&1));
    }
}
`,
      patch: [['        counts.insert(w.to_string(), 1);', '        let n = counts.entry(w.to_string()).or_insert(0);\n        *n += 1;']],
    },
    hard: {
      name: 'count each letter', want: '2 passed',
      goal: 'The function `letter_counts` should count how many times each character appears in `s`, and give the counts back in a map. Right now it always gives an empty map. Fix it.',
      hint: 'You need to visit every character of the text. For each one, what do you do when it is new, and what do you do when you have seen it before?',
      starter: r`use std::collections::HashMap;

fn letter_counts(s: &str) -> HashMap<char, u32> {
    HashMap::new()
}

fn main() {
    let counts = letter_counts("aab");
    println!("{:?}", counts.get(&'a'));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_each_char() {
        let counts = letter_counts("aab");
        assert_eq!(counts.get(&'a'), Some(&2));
        assert_eq!(counts.get(&'b'), Some(&1));
    }

    #[test]
    fn empty_text() {
        let counts = letter_counts("");
        assert_eq!(counts.get(&'a'), None);
    }
}
`,
      patch: [['    HashMap::new()\n}', '    let mut counts = HashMap::new();\n    for c in s.chars() {\n        let n = counts.entry(c).or_insert(0);\n        *n += 1;\n    }\n    counts\n}']],
    },
  },
};
