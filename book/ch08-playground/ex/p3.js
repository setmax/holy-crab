// p3 ladder: build a greeting with format! (easy); join three Strings with + and & (hard).
const r = String.raw;
module.exports = {
  p3: {
    easy: {
      name: 'a greeting', want: '2 passed',
      goal: 'The function `greet` should give back the text `Hello, ` followed by the name and a mark `!`, as a new `String`. Right now it gives back an empty one. Fix it.',
      hint: 'What should the finished text look like for a given name? How can you put the fixed words and the name together into one new text?',
      starter: r`fn greet(name: &str) -> String {
    String::new()
}

fn main() {
    println!("{}", greet("Ana"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ana() {
        assert_eq!(greet("Ana"), "Hello, Ana!");
    }

    #[test]
    fn bo() {
        assert_eq!(greet("Bo"), "Hello, Bo!");
    }
}
`,
      patch: [['fn greet(name: &str) -> String {\n    String::new()\n}', 'fn greet(name: &str) -> String {\n    format!("Hello, {}!", name)\n}']],
    },
    hard: {
      name: 'join with commas', want: '3 passed',
      goal: 'The function `join_commas` should give back all the words of the list as one `String`, with `, ` between the words and nothing before the first word or after the last. The list is only borrowed. Right now it gives back an empty one. Fix it.',
      hint: 'What should come out for a list with one word? For a list with no words? When, in the loop, is a `, ` needed?',
      starter: r`fn join_commas(words: &[String]) -> String {
    String::new()
}

fn main() {
    let words = vec![String::from("a"), String::from("b")];
    println!("{}", join_commas(&words));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn three_words() {
        let words = vec![String::from("red"), String::from("green"), String::from("blue")];
        assert_eq!(join_commas(&words), "red, green, blue");
    }

    #[test]
    fn one_word() {
        let words = vec![String::from("solo")];
        assert_eq!(join_commas(&words), "solo");
    }

    #[test]
    fn no_words() {
        let words: Vec<String> = Vec::new();
        assert_eq!(join_commas(&words), "");
    }
}
`,
      patch: [['fn join_commas(words: &[String]) -> String {\n    String::new()\n}', 'fn join_commas(words: &[String]) -> String {\n    let mut out = String::new();\n    for i in 0..words.len() {\n        if i > 0 {\n            out.push_str(", ");\n        }\n        out.push_str(&words[i]);\n    }\n    out\n}']],
    },
  },
};
