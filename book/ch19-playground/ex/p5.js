// p5 ladder: a struct pattern takes a struct apart; a nested enum pattern reaches into a struct inside a variant.
const r = String.raw;
module.exports = {
  p5: {
    easy: {
      name: 'sum_point', want: '2 passed',
      goal: 'The function `sum_point` takes a `Point`. Use a struct pattern to take it apart into `x` and `y`, then return x plus y. Write the pattern with the field names `x` and `y`.',
      hint: 'Which names must go inside the braces so that the two fields come out as new variables? What do you add together, and what does the function give back?',
      starter: r`struct Point {
    x: i32,
    y: i32,
}

fn sum_point(p: Point) -> i32 {
    0
}

fn main() {
    println!("{}", sum_point(Point { x: 3, y: 4 }));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_both_fields() {
        assert_eq!(sum_point(Point { x: 3, y: 4 }), 7);
    }

    #[test]
    fn works_with_negative_numbers() {
        assert_eq!(sum_point(Point { x: -2, y: 5 }), 3);
    }
}
`,
      patch: [['fn sum_point(p: Point) -> i32 {\n    0\n}', 'fn sum_point(p: Point) -> i32 {\n    let Point { x, y } = p;\n    x + y\n}']],
    },
    hard: {
      name: 'area_of_shape', want: '3 passed',
      goal: 'The function `area` takes a `Shape`. Use a `match` to get the area. A `Square` holds one side: the area is side times side. A `Rect` has a width and a height: the area is width times height. A `Pair` holds a `Size` with fields `w` and `h`: the area is w times h. Write the patterns so the fields come out as new variables.',
      hint: 'How does each arm reach the numbers inside its variant? For the Pair, what is inside the Size, and how do you get `w` and `h` out of it in the same pattern?',
      starter: r`struct Size {
    w: u32,
    h: u32,
}

enum Shape {
    Square(u32),
    Rect { width: u32, height: u32 },
    Pair(Size),
}

fn area(shape: Shape) -> u32 {
    0
}

fn main() {
    println!("{}", area(Shape::Square(3)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn square_area() {
        assert_eq!(area(Shape::Square(3)), 9);
    }

    #[test]
    fn rect_area() {
        assert_eq!(area(Shape::Rect { width: 4, height: 5 }), 20);
    }

    #[test]
    fn pair_area() {
        assert_eq!(area(Shape::Pair(Size { w: 2, h: 6 })), 12);
    }
}
`,
      patch: [['fn area(shape: Shape) -> u32 {\n    0\n}', 'fn area(shape: Shape) -> u32 {\n    match shape {\n        Shape::Square(side) => side * side,\n        Shape::Rect { width, height } => width * height,\n        Shape::Pair(Size { w, h }) => w * h,\n    }\n}']],
    },
  },
};
