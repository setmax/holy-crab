// p2 ladder: trpl::run from a normal fn.
const r = String.raw;
module.exports = {
  p2: {
    easy: {
      name: 'run_greeting', want: '1 passed',
      goal: 'The compiler rejects `run_greeting`: it awaits inside a function that is not async. Wrap the body so that a runtime runs it. `run_greeting` must stay a plain `fn`.',
      hint: 'Which function starts a runtime and runs one future? What must you give it? What should the whole function still give back?',
      starter: r`async fn greeting() -> String {
    String::from("hello")
}

fn run_greeting() -> String {
    let s = greeting().await;
    s
}

fn main() {
    println!("{}", run_greeting());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn says_hello() {
        assert_eq!(run_greeting(), "hello");
    }
}
`,
      patch: [['let s = greeting().await;\n    s', 'trpl::run(async {\n        let s = greeting().await;\n        s\n    })']],
    },
    hard: {
      name: 'both_values', want: '2 passed',
      goal: 'Write `both`: a plain `fn` that gets the number and the word from the two async functions, one after the other, and gives them back as a pair.',
      hint: 'Which function connects a plain `fn` to async code? How many futures does the pair need, and what comes back from each?',
      starter: r`async fn number() -> i32 {
    7
}

async fn word() -> String {
    String::from("seven")
}

fn both() -> (i32, String) {
    todo!()
}

fn main() {
    println!("{:?}", both());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_the_pair() {
        assert_eq!(both(), (7, String::from("seven")));
    }

    #[test]
    fn pair_has_the_number_first() {
        let (n, w) = both();
        assert_eq!(n, 7);
        assert_eq!(w.len(), 5);
    }
}
`,
      patch: [['todo!()', 'trpl::run(async {\n        let n = number().await;\n        let w = word().await;\n        (n, w)\n    })']],
    },
  },
};
