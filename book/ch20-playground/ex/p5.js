// p5 ladder: fill the Output type so + gives back a Point; impl Add<Meters> for Millimeters with plain tuple structs.
const r = String.raw;
module.exports = {
  p5: {
    easy: {
      name: 'add_points', want: '2 passed',
      goal: 'The `impl Add for Point` block is given, but its `type Output` line names the wrong type. `+` must give back a `Point`. Change the line so the tests pass.',
      hint: 'What type does the `add` function give back? The line that names the result must name the same type.',
      starter: r`use std::ops::Add;

struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = i32;

    fn add(self, other: Point) -> Point {
        Point { x: self.x + other.x, y: self.y + other.y }
    }
}

fn main() {
    let p = Point { x: 1, y: 2 } + Point { x: 3, y: 4 };
    println!("{} {}", p.x, p.y);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_x_and_y() {
        let p = Point { x: 1, y: 2 } + Point { x: 10, y: 20 };
        assert_eq!((p.x, p.y), (11, 22));
    }

    #[test]
    fn adds_zero() {
        let p = Point { x: 5, y: 5 } + Point { x: 0, y: 0 };
        assert_eq!((p.x, p.y), (5, 5));
    }
}
`,
      patch: [['    type Output = i32;', '    type Output = Point;']],
    },
    hard: {
      name: 'millimeters_plus_meters', want: '2 passed',
      goal: '`Millimeters(u32)` and `Meters(u32)` are plain tuple structs. Write the `impl` that lets `Millimeters(5) + Meters(2)` give `Millimeters(2005)`. The result is a `Millimeters`.',
      hint: 'What must the `Add` header say when the two sides of `+` are different types? Why is the answer 2005 and not 7?',
      starter: r`use std::ops::Add;

struct Millimeters(u32);
struct Meters(u32);

fn main() {
    let total = Millimeters(5) + Meters(2);
    println!("{}", total.0);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_meters_are_two_thousand_mm() {
        let total = Millimeters(5) + Meters(2);
        assert_eq!(total.0, 2005);
    }

    #[test]
    fn zero_meters_change_nothing() {
        let total = Millimeters(7) + Meters(0);
        assert_eq!(total.0, 7);
    }
}
`,
      patch: [['fn main() {', 'impl Add<Meters> for Millimeters {\n    type Output = Millimeters;\n\n    fn add(self, other: Meters) -> Millimeters {\n        Millimeters(self.0 + other.0 * 1000)\n    }\n}\n\nfn main() {']],
    },
  },
};
