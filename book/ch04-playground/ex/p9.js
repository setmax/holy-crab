// p9 ladder (easy + hard): a look with & instead of taking an item out of a Vec; a Vec item copied with clone before a push.
const r = String.raw;
module.exports = {
  p9: {
    easy: {
      name: 'the length of the first name', want: '2 passed',
      goal: 'The function `first_len` should give the length of the first name in the list. For `ann` it gives 3. It does not build. Fix it. {{early:vec-api}}',
      hint: 'Does `first` need to take the name out of the list, or only look at it? Which small sign tells Rust you only want to look?',
      starter: r`fn first_len(names: &Vec<String>) -> usize {
    let first = names[0];
    first.len()
}

fn main() {
    let names = vec![String::from("ann"), String::from("bo")];
    println!("{}", first_len(&names));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ann_has_three() {
        let names = vec![String::from("ann"), String::from("bo")];
        assert_eq!(first_len(&names), 3);
    }

    #[test]
    fn bo_has_two() {
        let names = vec![String::from("bo")];
        assert_eq!(first_len(&names), 2);
    }
}
`,
      patch: [['    let first = names[0];', '    let first = &names[0];']],
    },
    hard: {
      name: 'add the last name again', want: '2 passed',
      goal: 'The function `dup_last` should add a copy of the last name to the end of the list. For `a` and `b` the list becomes `a`, `b`, `b`. It does not build. Fix it. {{early:vec-api}}',
      hint: 'If you take the last name out, the list loses it. What can you do so the list keeps its name, and you still get a separate one to push?',
      starter: r`fn dup_last(v: &mut Vec<String>) {
    let n = v.len() - 1;
    let last = v[n];
    v.push(last);
}

fn main() {
    let mut v = vec![String::from("a"), String::from("b")];
    dup_last(&mut v);
    println!("{}", v[2]);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_last_name() {
        let mut v = vec![String::from("a"), String::from("b")];
        dup_last(&mut v);
        assert_eq!(v[2], "b");
    }

    #[test]
    fn one_name_is_copied() {
        let mut v = vec![String::from("x")];
        dup_last(&mut v);
        assert_eq!(v[1], "x");
    }
}
`,
      patch: [['    let last = v[n];', '    let last = v[n].clone();']],
    },
  },
};
