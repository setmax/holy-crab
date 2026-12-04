// p8 ladder (easy + hard): a returned reference with two inputs becomes an owned String; a reference to a local becomes an owned String too.
const r = String.raw;
module.exports = {
  p8: {
    easy: {
      name: 'the longer text, owned', want: '2 passed',
      goal: 'The function `longer` should give back the longer of two texts as a new `String`. Right now it does not build, because it returns a reference. Fix the return type. {{early:vec-api}}',
      hint: 'The function makes its answer from its inputs. What type should the answer have if it must stand on its own?',
      starter: r`fn longer(a: &String, b: &String) -> &String {
    if a.len() >= b.len() { a.clone() } else { b.clone() }
}

fn main() {
    let x = String::from("apple");
    let y = String::from("kiwi");
    println!("{}", longer(&x, &y));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn apple_wins() {
        let x = String::from("apple");
        let y = String::from("fig");
        assert_eq!(longer(&x, &y), "apple");
    }

    #[test]
    fn kiwi_wins() {
        let x = String::from("fig");
        let y = String::from("kiwi");
        assert_eq!(longer(&x, &y), "kiwi");
    }
}
`,
      patch: [['fn longer(a: &String, b: &String) -> &String {', 'fn longer(a: &String, b: &String) -> String {']],
    },
    hard: {
      name: 'two owned answers', want: '2 passed',
      goal: 'Two functions do not build. `longer_owned` should give back the longer of two texts as a new `String`. `make` should give back the text `seed` followed by `!`, as a new `String`, built inside `make`. Fix both. {{early:vec-api}}',
      hint: 'Both answers are made inside their function, so what must the return type promise? Then look at the last line of `make`: what is it giving back?',
      starter: r`fn longer_owned(a: &String, b: &String) -> &String {
    if a.len() >= b.len() { a.clone() } else { b.clone() }
}

fn make(seed: &String) -> &String {
    let s = format!("{}!", seed);
    &s
}

fn main() {
    let x = String::from("apple");
    let y = String::from("kiwi");
    println!("{} {}", longer_owned(&x, &y), make(&x));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_longer_text() {
        let x = String::from("apple");
        let y = String::from("kiwi");
        assert_eq!(longer_owned(&x, &y), "apple");
    }

    #[test]
    fn with_a_bang() {
        let x = String::from("ab");
        assert_eq!(make(&x), "ab!");
    }
}
`,
      patch: [['fn longer_owned(a: &String, b: &String) -> &String {', 'fn longer_owned(a: &String, b: &String) -> String {'], ['fn make(seed: &String) -> &String {', 'fn make(seed: &String) -> String {'], ['    &s\n}', '    s\n}']],
    },
  },
};
