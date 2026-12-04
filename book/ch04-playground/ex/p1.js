// p1 ladder (light, easy + hard): a variable in the wrong frame (E0425); write the middle of three calls.
const r = String.raw;
module.exports = {
  p1: {
    easy: {
      name: 'the tax is in the wrong frame', want: '2 passed',
      goal: 'The function `price` should give 12: a base of 10 plus a tax of 2. It does not build, because `tax` is made in `main`, not in `price`. Fix it so `price` has what it needs.',
      hint: 'When `price` runs, which frame is on top, and what does that frame hold? Where does the line that makes `tax` have to live?',
      starter: r`fn price() -> i32 {
    let base = 10;
    base + tax
}

fn main() {
    let tax = 2;
    println!("{}", price());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn price_is_twelve() {
        assert_eq!(price(), 12);
    }

    #[test]
    fn price_twice() {
        assert_eq!(price() + price(), 24);
    }
}
`,
      patch: [['    let base = 10;\n    base + tax', '    let base = 10;\n    let tax = 2;\n    base + tax'], ['fn main() {\n    let tax = 2;\n', 'fn main() {\n']],
    },
    hard: {
      name: 'the middle call', want: '2 passed',
      goal: 'Three functions call each other: `outer` calls `middle`, and `middle` should call `inner` twice, passing the first answer to the second call. `inner` adds 1. Right now `middle` ignores `inner`. Write `middle`.',
      hint: 'Each call has its own frame, so `middle` has to keep the first answer in a variable of its own. What does the second call need as its input?',
      starter: r`fn inner(n: i32) -> i32 {
    n + 1
}

fn middle(n: i32) -> i32 {
    0
}

fn outer(n: i32) -> i32 {
    middle(n) * 2
}

fn main() {
    println!("{}", outer(1));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn middle_adds_two() {
        assert_eq!(middle(5), 7);
    }

    #[test]
    fn outer_doubles() {
        assert_eq!(outer(1), 6);
    }
}
`,
      patch: [['fn middle(n: i32) -> i32 {\n    0\n}', 'fn middle(n: i32) -> i32 {\n    let once = inner(n);\n    inner(once)\n}']],
    },
  },
};
