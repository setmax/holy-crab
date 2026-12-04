// p6 ladder (easy + hard): end the reference before the push; read the first number, then push it. (Hard uses an owned Vec: &mut is taught in p7.)
const r = String.raw;
module.exports = {
  p6: {
    easy: {
      name: 'finish the reference first', want: '2 passed',
      goal: 'The function `first_and_grow` should give back 1: a vector starts as [1], then 2 is pushed. It does not build, because `first` is still used after the push. Make the function return the number it needs before the push.',
      hint: 'Which line is the last one that still reads `first`? What value must you keep from it before the push?',
      starter: r`fn first_and_grow() -> i32 {
    let mut v = Vec::new();
    v.push(1);
    let first = &v[0];
    v.push(2);
    *first
}

fn main() {
    println!("{}", first_and_grow());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_is_one() {
        assert_eq!(first_and_grow(), 1);
    }

    #[test]
    fn twice_adds_to_two() {
        assert_eq!(first_and_grow() + first_and_grow(), 2);
    }
}
`,
      patch: [['    v.push(2);\n    *first\n', '    let value = *first;\n    v.push(2);\n    value\n']],
    },
    hard: {
      name: 'read first, then push it', want: '2 passed',
      goal: 'The function `first_then_push` takes a vector of numbers. It should read its first number, push that number onto the end, and give the vector back. Starting from [4, 9], the result should be [4, 9, 4]. Right now it gives the vector back unchanged, so the tests fail.',
      hint: 'Which number must you have before you add a new one? The vector you give back must be the one that was changed.',
      starter: r`fn first_then_push(mut v: Vec<i32>) -> Vec<i32> {
    v
}

fn make() -> Vec<i32> {
    let mut v = Vec::new();
    v.push(4);
    v.push(9);
    v
}

fn main() {
    println!("{}", first_then_push(make())[2]);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make() -> Vec<i32> {
        let mut v = Vec::new();
        v.push(4);
        v.push(9);
        v
    }

    #[test]
    fn pushes_the_first() {
        assert_eq!(first_then_push(make())[2], 4);
    }

    #[test]
    fn keeps_the_rest() {
        assert_eq!(first_then_push(make())[1], 9);
    }
}
`,
      patch: [['fn first_then_push(mut v: Vec<i32>) -> Vec<i32> {\n    v\n}', 'fn first_then_push(mut v: Vec<i32>) -> Vec<i32> {\n    let first = v[0];\n    v.push(first);\n    v\n}']],
    },
  },
};
