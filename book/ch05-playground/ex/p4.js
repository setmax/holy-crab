// p4 ladder: write area(&self); write grow(&mut self) and can_hold(&self, other).
const r = String.raw;
module.exports = {
  p4: {
    easy: {
      name: 'area of a rectangle', want: '2 passed',
      goal: 'The method `area` should give back the width times the height. Right now it always gives 0. Fix it.',
      hint: 'Which two fields make the area? How does a method reach the fields of the rectangle it was called on?',
      starter: r`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 { 0 }
}

fn main() {
    let r = Rectangle { width: 3, height: 4 };
    println!("{}", r.area());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn three_by_four() {
        let r = Rectangle { width: 3, height: 4 };
        assert_eq!(r.area(), 12);
    }

    #[test]
    fn two_by_five() {
        let r = Rectangle { width: 2, height: 5 };
        assert_eq!(r.area(), 10);
    }
}
`,
      patch: [['{ 0 }', '{ self.width * self.height }']],
    },
    hard: {
      name: 'grow and fit', want: '4 passed',
      goal: 'Two methods are missing their real code. `grow` should add `by` to the width. `can_hold` should give `true` when this rectangle is at least as wide and at least as tall as `other`. Right now `can_hold` always gives `false`. Fix both.',
      hint: 'Which field changes in `grow`, and which kind of change does it need: reading the field or writing it? For `can_hold`, what must be true of the width and of the height?',
      starter: r`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn grow(&mut self, by: u32) {
        // grow here
    }

    fn can_hold(&self, other: &Rectangle) -> bool {
        false // check here
    }
}

fn main() {
    let mut r = Rectangle { width: 3, height: 4 };
    r.grow(2);
    println!("{} {}", r.width, r.height);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn grow_adds_to_width() {
        let mut r = Rectangle { width: 3, height: 4 };
        r.grow(2);
        assert_eq!(r.width, 5);
    }

    #[test]
    fn grow_keeps_height() {
        let mut r = Rectangle { width: 3, height: 4 };
        r.grow(2);
        assert_eq!(r.height, 4);
    }

    #[test]
    fn bigger_box_holds_smaller() {
        let big = Rectangle { width: 3, height: 4 };
        let small = Rectangle { width: 2, height: 2 };
        assert!(big.can_hold(&small));
    }

    #[test]
    fn smaller_box_does_not_hold_bigger() {
        let big = Rectangle { width: 3, height: 4 };
        let wide = Rectangle { width: 5, height: 1 };
        assert!(!big.can_hold(&wide));
    }
}
`,
      patch: [['// grow here', 'self.width += by;'], ['false // check here', 'self.width >= other.width && self.height >= other.height']],
    },
  },
};
