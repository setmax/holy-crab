// p3 ladder: call abs through extern "C" inside unsafe; write a static mut inside unsafe. Tests use one static only where order cannot matter.
const r = String.raw;
module.exports = {
  p3: {
    easy: {
      name: 'absolute', want: '2 passed',
      goal: 'The C function `abs` is declared in the `extern "C"` block. Fill in `absolute` so that it gives back `abs` of its number. Calls to `abs` need an `unsafe` block.',
      hint: 'What should `absolute` give back? Which block must surround the call?',
      starter: r`unsafe extern "C" {
    fn abs(x: i32) -> i32;
}

fn absolute(x: i32) -> i32 {
    0
}

fn main() {
    println!("{}", absolute(-3));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn negative_becomes_positive() {
        assert_eq!(absolute(-3), 3);
    }

    #[test]
    fn positive_stays() {
        assert_eq!(absolute(4), 4);
    }
}
`,
      patch: [['    0\n}', '    unsafe { abs(x) }\n}']],
    },
    medium: {
      name: 'remember', want: '1 passed',
      goal: 'The static `LAST` should hold the last number given to `remember`. Make `remember` write `n` into `LAST` before it gives back `n * 2`. Reading and writing `LAST` both need an `unsafe` block.',
      hint: 'Which line must run before the answer is given back? Which key from this part does each touch of `LAST` need?',
      starter: r`static mut LAST: i32 = 0;

fn remember(n: i32) -> i32 {
    n * 2
}

fn main() {
    println!("{}", remember(4));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles_and_stores() {
        assert_eq!(remember(6), 12);
        let last = unsafe { LAST };
        assert_eq!(last, 6);
    }
}
`,
      patch: [['    n * 2\n}', '    unsafe { LAST = n; }\n    n * 2\n}']],
    },
  },
};
