// p5 ladder: change `match opt` to `match &opt` so the value stays usable; a function that returns text from an Option by reference. Tests compare Strings with assert_eq! (no == or assert_eq! on an enum).
const r = String.raw;
module.exports = {
  p5: {
    easy: {
      name: 'greeting twice', want: '2 passed',
      goal: 'The function `greeting` prints the text inside `opt`, then prints `opt` again. Right now it does not compile, because the `match` takes the text out of `opt`. Change the `match` so `opt` is still usable after it.',
      hint: 'What does a `match` do to the value it is given? How can you make it look at the value without taking it?',
      starter: r`fn greeting() -> String {
    let opt = Some(String::from("hi"));
    match opt {
        Some(s) => println!("got {}", s),
        None => println!("nothing"),
    }
    println!("{:?}", opt);
    String::from("done")
}

fn main() {
    println!("{}", greeting());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returns_done() {
        assert_eq!(greeting(), String::from("done"));
    }

    #[test]
    fn can_run_twice() {
        let first = greeting();
        let second = greeting();
        assert_eq!(first, second);
    }
}
`,
      patch: [['    match opt {', '    match &opt {']],
    },
    hard: {
      name: 'describe', want: '3 passed',
      goal: 'The function `describe` gets a reference to an `Option<String>`. It gives back a copy of the text when there is one, and `"none"` when there is not. It must not take the text out of the `Option`, so the caller can use it again. Right now it always gives `none`. Fix it.',
      hint: 'How can the function look at the `Option` without taking it? What can it hand back, so the caller gets its own text?',
      starter: r`fn describe(o: &Option<String>) -> String {
    String::from("none")
}

fn main() {
    println!("{}", describe(&Some(String::from("hi"))));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_text_is_returned() {
        assert_eq!(describe(&Some(String::from("hi"))), String::from("hi"));
    }

    #[test]
    fn none_gives_none_text() {
        assert_eq!(describe(&None), String::from("none"));
    }

    #[test]
    fn the_option_is_still_there() {
        let o = Some(String::from("yo"));
        let a = describe(&o);
        let b = describe(&o);
        assert_eq!(a, String::from("yo"));
        assert_eq!(b, String::from("yo"));
    }
}
`,
      patch: [['fn describe(o: &Option<String>) -> String {\n    String::from("none")\n}', 'fn describe(o: &Option<String>) -> String {\n    match o {\n        Some(s) => s.clone(),\n        None => String::from("none"),\n    }\n}']],
    },
  },
};
