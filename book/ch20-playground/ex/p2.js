// p2 ladder: call a given unsafe fn inside an unsafe block; a safe wrapper with assert and two raw-pointer slices.
const r = String.raw;
module.exports = {
  p2: {
    easy: {
      name: 'get_first', want: '2 passed',
      goal: 'The unsafe function `first` is given. It reads the number that a pointer points at. Fill in `get_first`, so that it calls `first` on a pointer to `n` and returns the result. Calls to `first` need an `unsafe` block.',
      hint: 'Which block must surround a call to `first`? What must you pass to it, given that it takes a pointer?',
      starter: r`unsafe fn first(p: *const i32) -> i32 {
    *p
}

fn get_first(n: &i32) -> i32 {
    0
}

fn main() {
    let n = 3;
    println!("{}", get_first(&n));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_seven() {
        assert_eq!(get_first(&7), 7);
    }

    #[test]
    fn reads_forty_two() {
        assert_eq!(get_first(&42), 42);
    }
}
`,
      patch: [['    0\n}', '    unsafe { first(n as *const i32) }\n}']],
    },
    hard: {
      name: 'split_halves', want: '3 passed',
      goal: 'Fill in `split_halves(s, mid)`. It gives back two `&mut` slices of `s`: the first holds the items before `mid`, the second holds the rest. First check with `assert!` that `mid` is not past the end. Then make the two slices with raw pointers, inside an `unsafe` block. The second slice starts at `mid` and holds exactly the items after `mid`.',
      hint: 'Where must the second slice start? How many items are left after `mid`, and how can the code get that number from `s`?',
      starter: r`fn split_halves(s: &mut [i32], mid: usize) -> (&mut [i32], &mut [i32]) {
    (&mut [], &mut [])
}

fn main() {
    let mut v = [1, 2, 3, 4];
    let (a, b) = split_halves(&mut v, 2);
    println!("{} {}", a.len(), b.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn halves_have_lengths() {
        let mut v = [1, 2, 3, 4, 5];
        let (a, b) = split_halves(&mut v, 2);
        assert_eq!(a.len(), 2);
        assert_eq!(b.len(), 3);
    }

    #[test]
    fn writes_reach_both_halves() {
        let mut v = [1, 2, 3, 4];
        {
            let (a, b) = split_halves(&mut v, 2);
            a[0] = 10;
            b[0] = 30;
        }
        assert_eq!(v, [10, 2, 30, 4]);
    }

    #[test]
    #[should_panic]
    fn mid_past_end_panics() {
        let mut v = [1, 2];
        split_halves(&mut v, 3);
    }
}
`,
      patch: [['    (&mut [], &mut [])\n}', '    assert!(mid <= s.len());\n    let rest = s.len() - mid;\n    let p = s.as_mut_ptr();\n    let q = s[mid..].as_mut_ptr();\n    unsafe {\n        (std::slice::from_raw_parts_mut(p, mid), std::slice::from_raw_parts_mut(q, rest))\n    }\n}']],
    },
  },
};
