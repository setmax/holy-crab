// p5 ladder (easy + hard): pass &s to a function that returns its length; a Vec of Strings passed by reference, length summed over an index loop.
const r = String.raw;
module.exports = {
  p5: {
    easy: {
      name: 'look without taking', want: '2 passed',
      goal: 'The function `len_of` should give the length of a text, and the caller should still have its text afterwards. Right now it takes the text away, so the tests fail. Fix it. {{early:vec-api}}',
      hint: 'If the caller needs its text after the call, should the function get the text itself, or only a way to look at it? What does the caller pass in?',
      starter: r`fn len_of(text: String) -> usize {
    text.len()
}

fn main() {
    let s = String::from("hello");
    println!("{}", len_of(s));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hello_is_five() {
        let s = String::from("hello");
        assert_eq!(len_of(&s), 5);
    }

    #[test]
    fn text_still_there() {
        let s = String::from("hi");
        let n = len_of(&s);
        assert_eq!(s, "hi");
        assert_eq!(n, 2);
    }
}
`,
      patch: [['fn len_of(text: String)', 'fn len_of(text: &String)'], ['len_of(s)', 'len_of(&s)']],
    },
    hard: {
      name: 'the total of many texts', want: '2 passed',
      goal: 'The function `total_len` should add up the length of every text in a `Vec<String>`, and the caller should still have the vec afterwards. The tests call it twice and then use the vec again. Right now it takes the vec away. Fix it, and keep the loop over place numbers. {{early:vec-api}}',
      hint: 'Does the loop need to own the vec, or only look at it? Who should still own the vec when the function is done?',
      starter: r`fn total_len(v: Vec<String>) -> usize {
    let mut total = 0;
    for i in 0..v.len() {
        total += v[i].len();
    }
    total
}

fn main() {
    let mut words = Vec::new();
    words.push(String::from("ab"));
    words.push(String::from("cde"));
    println!("{}", total_len(words));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn total_is_five() {
        let mut words = Vec::new();
        words.push(String::from("ab"));
        words.push(String::from("cde"));
        assert_eq!(total_len(&words), 5);
    }

    #[test]
    fn counted_twice_and_still_there() {
        let mut words = Vec::new();
        words.push(String::from("ab"));
        words.push(String::from("cde"));
        assert_eq!(total_len(&words), 5);
        assert_eq!(total_len(&words), 5);
        assert_eq!(words.len(), 2);
    }
}
`,
      patch: [['fn total_len(v: Vec<String>)', 'fn total_len(v: &Vec<String>)'], ['total_len(words));', 'total_len(&words));']],
    },
  },
};
