// p7 ladder (easy + hard): change a number through a &mut; swap the first and last numbers of a Vec through a &mut Vec.
const r = String.raw;
module.exports = {
  p7: {
    easy: {
      name: 'bump the number', want: '2 passed',
      goal: 'The function `bump` should add 1 to the number that `x` points to. It does not build. Fix it.',
      hint: 'What does `x` hold: the number itself, or a way to reach the number?',
      starter: r`fn bump(x: &mut i32) {
    x = x + 1;
}

fn main() {
    let mut n = 4;
    bump(&mut n);
    println!("{}", n);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn four_becomes_five() {
        let mut n = 4;
        bump(&mut n);
        assert_eq!(n, 5);
    }

    #[test]
    fn five_becomes_six() {
        let mut n = 5;
        bump(&mut n);
        assert_eq!(n, 6);
    }
}
`,
      patch: [['    x = x + 1;', '    *x = *x + 1;']],
    },
    hard: {
      name: 'swap the ends', want: '2 passed',
      goal: 'The function `swap_first_last` should swap the first and last numbers of the list, in place. The list `1 2 3` must become `3 2 1`. Right now it does nothing, so the tests fail. Fix it. {{early:vec-api}}',
      hint: 'Which place holds the last number? To swap two numbers you need to keep one of them somewhere while you move the other.',
      starter: r`fn swap_first_last(v: &mut Vec<i32>) {
    // does nothing yet
}

fn main() {
    let mut v = Vec::new();
    v.push(1);
    v.push(2);
    v.push(3);
    swap_first_last(&mut v);
    println!("{} {} {}", v[0], v[1], v[2]);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn three_numbers() {
        let mut v = Vec::new();
        v.push(1);
        v.push(2);
        v.push(3);
        swap_first_last(&mut v);
        assert_eq!(v[0], 3);
        assert_eq!(v[2], 1);
    }

    #[test]
    fn middle_stays() {
        let mut v = Vec::new();
        v.push(7);
        v.push(8);
        v.push(9);
        swap_first_last(&mut v);
        assert_eq!(v[1], 8);
    }
}
`,
      patch: [['    // does nothing yet\n', '    let last = v.len() - 1;\n    let first = v[0];\n    v[0] = v[last];\n    v[last] = first;\n']],
    },
  },
};
