// p1 ladder: a constructor for one variant; an enum with two data variants and a constructor each. Tests print with {:?} (no == or assert_eq! on an enum).
const r = String.raw;
module.exports = {
  p1: {
    easy: {
      name: 'a move message', want: '2 passed',
      goal: 'The function `new_move` should build the `Move` variant with the two numbers it gets. Right now it always gives `Quit`. Fix it.',
      hint: 'Which variant holds an x and a y? Where do those two numbers come from?',
      starter: r`#[derive(Debug)]
enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
}

fn new_move(x: i32, y: i32) -> Message {
    Message::Quit
}

fn main() {
    println!("{:?}", new_move(1, 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_move() {
        let want = String::from("Move { x: 1, y: 2 }");
        assert_eq!(format!("{:?}", new_move(1, 2)), want);
    }

    #[test]
    fn second_move() {
        let want = String::from("Move { x: 3, y: -4 }");
        assert_eq!(format!("{:?}", new_move(3, -4)), want);
    }
}
`,
      patch: [['    Message::Quit\n}', '    Message::Move { x, y }\n}']],
    },
    hard: {
      name: 'shapes', want: '2 passed',
      goal: 'The enum `Shape` has only `Dot`. Add a `Circle` variant that holds one `f64`, and a `Rect` variant with the named fields `w` and `h` (both `f64`). Then make `Shape::circle` and `Shape::rect` build them.',
      hint: 'What shape of data does each new variant hold: a tuple, or named fields? What do the two constructor functions take, and which variant should each give back?',
      starter: r`#[derive(Debug)]
enum Shape {
    Dot,
}

impl Shape {
    fn circle(r: f64) -> Shape {
        Shape::Dot
    }

    fn rect(w: f64, h: f64) -> Shape {
        Shape::Dot
    }
}

fn main() {
    println!("{:?}", Shape::circle(1.5));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_circle() {
        assert_eq!(format!("{:?}", Shape::circle(1.5)), "Circle(1.5)");
    }

    #[test]
    fn a_rect() {
        let want = String::from("Rect { w: 2.0, h: 3.0 }");
        assert_eq!(format!("{:?}", Shape::rect(2.0, 3.0)), want);
    }
}
`,
      patch: [['    Dot,\n}', '    Dot,\n    Circle(f64),\n    Rect { w: f64, h: f64 },\n}'], ['    fn circle(r: f64) -> Shape {\n        Shape::Dot', '    fn circle(r: f64) -> Shape {\n        Shape::Circle(r)'], ['    fn rect(w: f64, h: f64) -> Shape {\n        Shape::Dot', '    fn rect(w: f64, h: f64) -> Shape {\n        Shape::Rect { w, h }']],
    },
  },
};
