// p1 ladder: following a raw pointer needs `unsafe`; two copies of one pointer may both write.
const r = String.raw;
module.exports = {
  p1: {
    easy: {
      name: 'read_value', want: '2 passed',
      goal: 'The function `read_value` takes a `*const i32` and gives back the number it points at. The line `*p` follows the pointer, so it needs an `unsafe` block around it.',
      hint: 'Which line follows the pointer? What must surround that line?',
      starter: r`fn read_value(p: *const i32) -> i32 {
    *p
}

fn main() {
    let n = 7;
    println!("{}", read_value(&n));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_seven() {
        let n = 7;
        assert_eq!(read_value(&n), 7);
    }

    #[test]
    fn reads_forty_two() {
        let n = 42;
        assert_eq!(read_value(&n), 42);
    }
}
`,
      patch: [['    *p\n}', '    unsafe { *p }\n}']],
    },
    hard: {
      name: 'add_twice', want: '2 passed',
      goal: 'The function `add_twice` makes a raw pointer `p1` to `value`, then copies it into `p2` (both hold the same address). Through `p1` add 1 to the number, then through `p2` add 10. Return `value` at the end.',
      hint: 'Both pointers hold the same address, so what does the number hold after the first write? Where must the lines that follow the pointers live?',
      starter: r`fn add_twice(start: i32) -> i32 {
    let mut value = start;
    let p1 = &mut value as *mut i32;
    let p2 = p1;
    value
}

fn main() {
    println!("{}", add_twice(0));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn from_zero() {
        assert_eq!(add_twice(0), 11);
    }

    #[test]
    fn from_five() {
        assert_eq!(add_twice(5), 16);
    }
}
`,
      patch: [['    let p2 = p1;\n    value', '    let p2 = p1;\n    unsafe {\n        *p1 += 1;\n        *p2 += 10;\n    }\n    value']],
    },
  },
};
