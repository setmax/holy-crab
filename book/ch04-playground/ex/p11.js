// p11 ladder (hard only): rotate three numbers by keeping one in a plain variable, then writing slots by index.
const r = String.raw;
module.exports = {
  p11: {
    hard: {
      name: 'rotate a row of three', want: '2 passed',
      goal: 'The function `rotate` should move each number one place to the left, and the first number goes to the end: `[1, 2, 3]` becomes `[2, 3, 1]`. The starter does not build. Fix it.',
      hint: 'If you write slot 0 before you read it, which number is lost? What can you save in a plain variable before you write any slot?',
      starter: r`fn rotate(a: &mut [i32; 3]) {
    let x = &mut a[0];
    let y = &mut a[1];
    *x = *y;
    *y = 0;
}

fn main() {
    let mut a = [1, 2, 3];
    rotate(&mut a);
    println!("{} {} {}", a[0], a[1], a[2]);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_two_three() {
        let mut a = [1, 2, 3];
        rotate(&mut a);
        assert_eq!(a, [2, 3, 1]);
    }

    #[test]
    fn five_six_seven() {
        let mut a = [5, 6, 7];
        rotate(&mut a);
        assert_eq!(a, [6, 7, 5]);
    }
}
`,
      patch: [['    let x = &mut a[0];\n    let y = &mut a[1];\n    *x = *y;\n    *y = 0;\n}', '    let first = a[0];\n    a[0] = a[1];\n    a[1] = a[2];\n    a[2] = first;\n}']],
    },
  },
};
