// Chapter 8 mini-project (25 min, needs p1-p6): "Word stats". Four steps, each with its own test box. Every starter carries the solved steps before it.
// Offline: no input and no output files. Edition 2021.
const TOP = `fn main() {}

`;
const MAP_USE = `use std::collections::HashMap;

`;

// The functions, as a starter (todo) and as the solution.
const TOTAL_T = `fn total_words(text: &str) -> u32 {
    todo!()
}

`;
const TOTAL_S = `fn total_words(text: &str) -> u32 {
    let mut n = 0;
    for _word in text.split_whitespace() {
        n += 1;
    }
    n
}

`;
const LONGEST_T = `fn longest_word(text: &str) -> String {
    todo!()
}

`;
const LONGEST_S = `fn longest_word(text: &str) -> String {
    let mut best = String::new();
    for word in text.split_whitespace() {
        if word.len() > best.len() {
            best = String::from(word);
        }
    }
    best
}

`;
const COUNTS_T = `fn word_counts(text: &str) -> HashMap<String, u32> {
    todo!()
}

`;
const COUNTS_S = `fn word_counts(text: &str) -> HashMap<String, u32> {
    let mut counts = HashMap::new();
    for word in text.split_whitespace() {
        let count = counts.entry(String::from(word)).or_insert(0);
        *count += 1;
    }
    counts
}

`;
const TIMES_T = `fn times(text: &str, word: &str) -> u32 {
    todo!()
}

`;
const TIMES_S = `fn times(text: &str, word: &str) -> u32 {
    let counts = word_counts(text);
    match counts.get(word) {
        Some(n) => *n,
        None => 0,
    }
}

`;

// Test boxes, one per step.
const TEST1 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn three_words_in_a_b_a() {
        assert_eq!(total_words("a b a"), 3);
    }

    #[test]
    fn an_empty_text_has_no_words() {
        assert_eq!(total_words(""), 0);
    }
}
`;
const TEST2 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ccc_is_the_longest() {
        assert_eq!(longest_word("a bb ccc dd"), String::from("ccc"));
    }

    #[test]
    fn an_empty_text_gives_an_empty_word() {
        assert_eq!(longest_word(""), String::from(""));
    }
}
`;
const TEST3 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_appears_twice_in_a_b_a() {
        assert_eq!(word_counts("a b a").get("a"), Some(&2));
    }

    #[test]
    fn a_b_a_has_two_different_words() {
        assert_eq!(word_counts("a b a").len(), 2);
    }
}
`;
const TEST4 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_is_counted_twice() {
        assert_eq!(times("a b a", "a"), 2);
    }

    #[test]
    fn a_word_that_is_not_there_gives_zero() {
        assert_eq!(times("a b a", "z"), 0);
    }
}
`;

module.exports = {
  title: 'Word stats',
  intro: 'Build word stats for one text in four steps, about 25 minutes. Step 1 counts the words. Step 2 finds the longest word. Step 3 counts how often each word appears. Step 4 gives the count of one word. Each step has its own test box. `todo!()` marks a place where you write code: replace it. [[Do them in order]]: every starter already holds the steps before it.',
  steps: [
    {
      name: 'total_words', want: '2 passed',
      goal: 'Step 1 of 4. Write `total_words`. It takes a text and gives back how many words it has. Words are separated by spaces. An empty text has 0 words.\n\nTool: `text.split_whitespace()` hands out the words one by one, so `for w in text.split_whitespace() { ... }` visits each word.\n\nReplace the `todo!()` line in `total_words`.',
      hint: 'What could you add one to each time you see a word? What should the number be when there is no word at all?',
      starter: `${TOP}${TOTAL_T}${TEST1}`,
      patch: [[TOTAL_T, TOTAL_S]],
    },
    {
      name: 'longest_word', want: '2 passed',
      goal: 'Step 2 of 4. Write `longest_word`. It takes a text and gives back the longest word as a `String`. If two words have the same length, the first one wins. An empty text gives an empty `String`. Step 1 is done.\n\nReplace the `todo!()` line in `longest_word`.',
      hint: 'Which number tells you how long a word is? When you find a word longer than the one you kept, what should you keep instead?',
      starter: `${TOP}${TOTAL_S}${LONGEST_T}${TEST2}`,
      patch: [[LONGEST_T, LONGEST_S]],
    },
    {
      name: 'word_counts', want: '2 passed',
      goal: 'Step 3 of 4. Write `word_counts`. It takes a text and gives back a `HashMap` from each word to how many times it appears. The first word you see starts at 1, and each more time adds 1. Steps 1 and 2 are done.\n\nReplace the `todo!()` line in `word_counts`.',
      hint: 'What should the map hold for each word? If a word is new, what should its count start at? If the word is already in the map, what should happen to its count?',
      starter: `${TOP}${MAP_USE}${TOTAL_S}${LONGEST_S}${COUNTS_T}${TEST3}`,
      patch: [[COUNTS_T, COUNTS_S]],
    },
    {
      name: 'times', want: '2 passed',
      goal: 'Step 4 of 4. Write `times`. It takes a text and one word, and gives back how many times that word appears in the text. If the word is not in the text, it gives 0. Steps 1 to 3 are done.\n\nReplace the `todo!()` line in `times`.',
      hint: 'Which function already counts every word for you? What should this function give back when the word is not in the map?',
      starter: `${TOP}${MAP_USE}${TOTAL_S}${LONGEST_S}${COUNTS_S}${TIMES_T}${TEST4}`,
      patch: [[TIMES_T, TIMES_S]],
    },
  ],
};
