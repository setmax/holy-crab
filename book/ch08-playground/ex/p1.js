// p1 ladder: read a place that may not exist (easy); search with a counter loop and give back an Option (hard).
const r = String.raw;
module.exports = {
  p1: {
    easy: {
      name: 'a place that may be missing', want: '2 passed',
      goal: 'The function `pick` should give the item at `place`, or 0 when there is no such place. Right now a place past the end stops the program. Fix it.',
      hint: 'What should the function do when the place does not exist? Which way of reading a place gives you a chance to answer "nothing there"?',
      starter: r`fn pick(v: &Vec<i32>, place: usize) -> i32 {
    v[place]
}

fn main() {
    let v = vec![4, 5, 6];
    println!("{}", pick(&v, 1));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn place_exists() {
        let v = vec![4, 5, 6];
        assert_eq!(pick(&v, 1), 5);
    }

    #[test]
    fn place_missing() {
        let v = vec![4, 5, 6];
        assert_eq!(pick(&v, 10), 0);
    }
}
`,
      patch: [['    v[place]\n}', '    match v.get(place) {\n        Some(n) => *n,\n        None => 0,\n    }\n}']],
    },
    hard: {
      name: 'where is it?', want: '2 passed',
      goal: 'The function `index_of` should give back the place of the first item equal to `target`, or nothing when no item matches. Right now it always says nothing. Fix it with a loop over the places.',
      hint: 'You need every place number, from the first to the last. For each one, what do you compare, and when you find it, what do you hand back at once?',
      starter: r`fn index_of(v: &Vec<i32>, target: i32) -> Option<usize> {
    None
}

fn main() {
    let v = vec![7, 8, 9];
    println!("{:?}", index_of(&v, 8));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn found() {
        let v = vec![7, 8, 9, 8];
        assert_eq!(index_of(&v, 8), Some(1));
    }

    #[test]
    fn not_found() {
        let v = vec![7, 8, 9];
        assert_eq!(index_of(&v, 5), None);
    }
}
`,
      patch: [['    None\n}', '    for i in 0..v.len() {\n        if v[i] == target {\n            return Some(i);\n        }\n    }\n    None\n}']],
    },
  },
};
