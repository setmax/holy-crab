// p6 ladder: write new(w, h) -> Self; write square(s) -> Self that calls Self::new.
const r = String.raw;
module.exports = {
  p6: {
    easy: {
      name: 'a new rectangle', want: '2 passed',
      goal: 'The associated function `new` should build a `Rectangle` from its two numbers. Right now it always gives back a rectangle of size 0 by 0. Fix it so the width and the height are the ones you pass in.',
      hint: 'Which values should go into the two fields? Where do those values come from inside `new`?',
      starter: r`struct Rectangle {
    w: u32,
    h: u32,
}

impl Rectangle {
    fn new(w: u32, h: u32) -> Self {
        Self { w: 0, h: 0 }
    }

    fn area(&self) -> u32 {
        self.w * self.h
    }
}

fn main() {
    let r = Rectangle::new(2, 3);
    println!("{}", r.area());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn new_sets_the_width() {
        assert_eq!(Rectangle::new(2, 3).w, 2);
    }

    #[test]
    fn new_sets_the_height() {
        assert_eq!(Rectangle::new(2, 3).h, 3);
    }
}
`,
      patch: [['Self { w: 0, h: 0 }', 'Self { w, h }']],
    },
    hard: {
      name: 'a square', want: '4 passed',
      goal: 'Two jobs in the `impl` block. (1) `square` should build a square from one number: width and height both equal to the number. Right now it builds a rectangle of size 0 by 0. (2) A method `scaled` is missing: it takes a number `k` and gives back a NEW rectangle with both sides multiplied by `k`. The rectangle it was called on must still be usable afterwards.',
      hint: 'A square has the same width and height. Which function in this block already makes a rectangle from two numbers? And if the old rectangle must still be usable after the call, what must the method take: the rectangle itself, or something that only looks at it?',
      starter: r`struct Rectangle {
    w: u32,
    h: u32,
}

impl Rectangle {
    fn new(w: u32, h: u32) -> Self {
        Self { w, h }
    }

    fn square(s: u32) -> Self {
        Self { w: 0, h: 0 }
    }

    fn area(&self) -> u32 {
        self.w * self.h
    }
}

fn main() {
    let r = Rectangle::square(3).scaled(2);
    println!("{}", r.area());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn square_has_equal_sides() {
        let r = Rectangle::square(3);
        assert_eq!(r.w, 3);
        assert_eq!(r.h, 3);
    }

    #[test]
    fn scaled_multiplies_both_sides() {
        assert_eq!(Rectangle::square(3).scaled(2).area(), 36);
    }

    #[test]
    fn the_old_rectangle_is_still_usable() {
        let r = Rectangle::new(2, 3);
        let big = r.scaled(10);
        assert_eq!(r.w, 2);
        assert_eq!(big.area(), 600);
    }

    #[test]
    fn new_still_sets_both_sides() {
        assert_eq!(Rectangle::new(2, 5).h, 5);
    }
}
`,
      patch: [
        ['Self { w: 0, h: 0 }', 'Self::new(s, s)'],
        ['    fn area(&self) -> u32 {', '    fn scaled(&self, k: u32) -> Self {\n        Self::new(self.w * k, self.h * k)\n    }\n\n    fn area(&self) -> u32 {'],
      ],
    },
  },
};
