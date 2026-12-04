// Chapter 4 mini-project (45 min, needs p4, p5, p7, p10): "Word-list toolkit". Four steps, each with its own test box. Every starter carries the solved steps before it.
// Offline: no input and no output files. Edition 2021. No Option: an empty list gives 0 or an empty String.
const TOP = `fn main() {}

`;

// The functions, as a starter (todo) and as the solution.
const LONGEST_T = `fn longest_len(words: &[String]) -> usize {
    todo!()
}

`;
const LONGEST_S = `fn longest_len(words: &[String]) -> usize {
    let mut best = 0;
    for w in words {
        if w.len() > best {
            best = w.len();
        }
    }
    best
}

`;
const ADD_T = `fn add_word(words: &mut Vec<String>, w: &str) {
    todo!()
}

`;
const ADD_S = `fn add_word(words: &mut Vec<String>, w: &str) {
    words.push(String::from(w));
}

`;
const TOTAL_T = `fn total_len(words: &[String]) -> usize {
    todo!()
}

`;
const TOTAL_S = `fn total_len(words: &[String]) -> usize {
    let mut n = 0;
    for w in words {
        n += w.len();
    }
    n
}

`;
const SHORT_T = `fn shortest_owned(words: &[String]) -> String {
    todo!()
}

`;
const SHORT_S = `fn shortest_owned(words: &[String]) -> String {
    if words.len() == 0 {
        return String::new();
    }
    let mut best = words[0].clone();
    for w in words {
        if w.len() < best.len() {
            best = w.clone();
        }
    }
    best
}

`;

// Test boxes, one per step. Each test calls its function twice and then uses the list again.
const TEST1 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn abc_is_the_longest_of_a_abc_bb() {
        let words = vec![String::from("a"), String::from("abc"), String::from("bb")];
        assert_eq!(longest_len(&words), 3);
        assert_eq!(longest_len(&words), 3);
        assert_eq!(words[1], String::from("abc"));
    }

    #[test]
    fn an_empty_list_gives_zero() {
        let none: Vec<String> = Vec::new();
        assert_eq!(longest_len(&none), 0);
        assert_eq!(longest_len(&none), 0);
        assert_eq!(none.len(), 0);
    }
}
`;
const TEST2 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_words_are_added_in_order() {
        let mut words: Vec<String> = Vec::new();
        add_word(&mut words, "a");
        add_word(&mut words, "bb");
        assert_eq!(words[0], String::from("a"));
        assert_eq!(words[1], String::from("bb"));
    }

    #[test]
    fn two_adds_make_a_list_of_two() {
        let mut words: Vec<String> = Vec::new();
        add_word(&mut words, "x");
        add_word(&mut words, "x");
        assert_eq!(words.len(), 2);
        assert_eq!(words[0], String::from("x"));
    }
}
`;
const TEST3 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ab_and_c_make_three() {
        let words = vec![String::from("ab"), String::from("c")];
        assert_eq!(total_len(&words), 3);
        assert_eq!(total_len(&words), 3);
        assert_eq!(words.len(), 2);
    }

    #[test]
    fn an_empty_list_makes_zero() {
        let none: Vec<String> = Vec::new();
        assert_eq!(total_len(&none), 0);
        assert_eq!(total_len(&none), 0);
        assert_eq!(none.len(), 0);
    }
}
`;
const TEST4 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_is_the_shortest_of_abc_a_bb() {
        let words = vec![String::from("abc"), String::from("a"), String::from("bb")];
        assert_eq!(shortest_owned(&words), String::from("a"));
        assert_eq!(shortest_owned(&words), String::from("a"));
        assert_eq!(words.len(), 3);
    }

    #[test]
    fn an_empty_list_gives_an_empty_word() {
        let none: Vec<String> = Vec::new();
        assert_eq!(shortest_owned(&none), String::from(""));
        assert_eq!(shortest_owned(&none), String::from(""));
        assert_eq!(none.len(), 0);
    }
}
`;

module.exports = {
  title: 'Word-list toolkit',
  intro: 'Build a small word-list toolkit in four steps, about 45 minutes. Step 1 finds the length of the longest word. Step 2 adds a word to the list. Step 3 adds up the lengths of all the words. Step 4 gives a copy of the shortest word. Each step has its own test box. `todo!()` marks a place where you write code: replace it. [[Do them in order]]: every starter already holds the steps before it.',
  steps: [
    {
      name: 'longest_len', want: '2 passed',
      goal: 'Step 1 of 4. Write `longest_len`. It takes a list of words and gives back the length of the longest word, in bytes. An empty list gives 0. The tests use the list again after the call, so the call must not take the list away.\n\nTool: `w.len()` gives the length of one `String`, and `words.len()` gives how many words the list holds. {{early:vec-api}}\n\nReplace the `todo!()` line in `longest_len`.',
      hint: 'Which number could you keep while you walk through the words? When you find a longer word, what should that number become? What should the answer be when there are no words at all?',
      starter: `${TOP}${LONGEST_T}${TEST1}`,
      patch: [[LONGEST_T, LONGEST_S]],
    },
    {
      name: 'add_word', want: '2 passed',
      goal: 'Step 2 of 4. Write `add_word`. It takes the list and one word as a `&str`, and it adds that word to the end of the list as a `String`. Step 1 is done.\n\nTool: `String::from(w)` makes a `String` from a `&str`. Then `words.push(...)` adds it to the end. {{early:vec-api}}\n\nReplace the `todo!()` line in `add_word`.',
      hint: 'What kind of text does the list store, and what kind do you have right now? Which call adds one item to the end of a list?',
      starter: `${TOP}${LONGEST_S}${ADD_T}${TEST2}`,
      patch: [[ADD_T, ADD_S]],
    },
    {
      name: 'total_len', want: '2 passed',
      goal: 'Step 3 of 4. Write `total_len`. It takes a list of words and gives back the sum of all their lengths, in bytes. An empty list gives 0. Steps 1 and 2 are done.\n\nTool: `for w in words { ... }` visits each word one by one. `w.len()` gives the length of one word. {{early:vec-api}}\n\nReplace the `todo!()` line in `total_len`.',
      hint: 'What number do you start from? What could you add to it each time you see a word?',
      starter: `${TOP}${LONGEST_S}${ADD_S}${TOTAL_T}${TEST3}`,
      patch: [[TOTAL_T, TOTAL_S]],
    },
    {
      name: 'shortest_owned', want: '2 passed',
      goal: 'Step 4 of 4. Write `shortest_owned`. It takes a list of words and gives back a copy of the shortest word as a `String`. If two words have the same length, the first one wins. An empty list gives an empty `String`. Steps 1 to 3 are done.\n\nTool: `.clone()` makes a full copy of a `String`, so the list keeps its own word. {{early:vec-api}}\n\nReplace the `todo!()` line in `shortest_owned`.',
      hint: 'How can you tell that one word is shorter than the one you kept? Should the answer be the word itself, or a copy of it? What should the answer be when the list is empty?',
      starter: `${TOP}${LONGEST_S}${ADD_S}${TOTAL_S}${SHORT_T}${TEST4}`,
      patch: [[SHORT_T, SHORT_S]],
    },
  ],
};
