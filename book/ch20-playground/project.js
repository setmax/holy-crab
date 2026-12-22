// Chapter 20 mini-project (45 min, needs p1-p12): "Safe toolkit". Six steps, each with its own test box. Every starter carries the solved steps before it.
// Offline: no input and no output files. Edition 2021.
const HEAD = `fn main() {}

`;
const S1_FN = `fn split_halves(s: &mut [i32], mid: usize) -> (&mut [i32], &mut [i32]) {
    assert!(mid <= s.len());
    let len = s.len();
    let first = s.as_mut_ptr();
    unsafe {
        (
            std::slice::from_raw_parts_mut(first, mid),
            std::slice::from_raw_parts_mut(s[mid..].as_mut_ptr(), len - mid),
        )
    }
}

`;
const S1_TODO = `fn split_halves(s: &mut [i32], mid: usize) -> (&mut [i32], &mut [i32]) {
    todo!()
}

`;
const S1_BODY = `    assert!(mid <= s.len());
    let len = s.len();
    let first = s.as_mut_ptr();
    unsafe {
        (
            std::slice::from_raw_parts_mut(first, mid),
            std::slice::from_raw_parts_mut(s[mid..].as_mut_ptr(), len - mid),
        )
    }
`;
const S2_FN = `unsafe extern "C" {
    fn abs(x: i32) -> i32;
}

fn abs_all(values: &[i32]) -> Vec<i32> {
    todo!()
}

`;
const S2_BODY = `    let mut out = Vec::new();
    for &v in values {
        out.push(unsafe { abs(v) });
    }
    out
`;
const S3_TYPES = `use std::fmt;
use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = Point;
    fn add(self, other: Point) -> Point {
        todo!()
    }
}

impl fmt::Display for Point {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        todo!()
    }
}

`;
const S4_TRAIT = `trait Outline: fmt::Display {
    fn outline(&self) -> String {
        todo!()
    }
}

impl Outline for Point {}

`;
const S5_TRAITS = `trait Pilot {
    fn fly(&self) -> String;
}

trait Wizard {
    fn fly(&self) -> String;
}

struct Human;

impl Pilot for Human {
    fn fly(&self) -> String {
        todo!()
    }
}

impl Wizard for Human {
    fn fly(&self) -> String {
        todo!()
    }
}

`;
const S6_TYPES = `use std::fmt::Display;

struct Meters(f64);
struct Feet(f64);

impl Meters {
    fn to_feet(&self) -> Feet {
        todo!()
    }
}

impl Feet {
    fn to_meters(&self) -> Meters {
        todo!()
    }
}

type Grid = Vec<Vec<u8>>;

fn blank_grid(width: usize, height: usize) -> Grid {
    todo!()
}

fn show<T: ?Sized + Display>(t: &T) -> String {
    todo!()
}

`;

// Solved versions of the earlier steps: every later starter carries these.
const fill = (code, patches) => patches.reduce((c, [a, b]) => c.replace(a, b), code);
const S2_SOLVED = fill(S2_FN, [['    todo!()\n', S2_BODY]]);
const S3_SOLVED = fill(S3_TYPES, [
  ['    fn add(self, other: Point) -> Point {\n        todo!()\n', '    fn add(self, other: Point) -> Point {\n        Point { x: self.x + other.x, y: self.y + other.y }\n'],
  ['    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {\n        todo!()\n', '    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {\n        write!(f, "({}, {})", self.x, self.y)\n'],
]);
const S4_SOLVED = fill(S4_TRAIT, [['    fn outline(&self) -> String {\n        todo!()\n', '    fn outline(&self) -> String {\n        format!("[{}]", self)\n']]);
const S5_SOLVED = fill(S5_TRAITS, [
  ['impl Pilot for Human {\n    fn fly(&self) -> String {\n        todo!()\n', 'impl Pilot for Human {\n    fn fly(&self) -> String {\n        String::from("captain flies")\n'],
  ['impl Wizard for Human {\n    fn fly(&self) -> String {\n        todo!()\n', 'impl Wizard for Human {\n    fn fly(&self) -> String {\n        String::from("wizard floats")\n'],
]);

module.exports = {
  title: 'Safe toolkit',
  intro: 'Build a small toolkit in six steps, about 45 minutes. Each step adds one piece: a safe wrapper around raw pointers, a call into C, a type with `+` and text output, a trait with a default method, two traits with one method name, and newtypes with a generic helper. Each step has its own test box. [[Do them in order]]: every starter already holds the steps before it.',
  steps: [
    {
      name: 'halves', want: '3 passed',
      goal: 'Step 1 of 6. Write `split_halves`. It cuts the slice in two at `mid`: the first half holds `mid` items, the second holds the rest. Both halves must write back into the same slice. Use `assert!` to stop when `mid` is past the end. Inside an `unsafe` block, get a raw pointer to the start of each half with `as_mut_ptr` (the second half is `s[mid..]`), and build each half with `std::slice::from_raw_parts_mut`.\n\nReplace the `todo!()` line.',
      hint: 'Which check must run before you go anywhere in memory? Which address is the start of the second half, and how many items are left after it?',
      starter: `${HEAD}${S1_TODO}#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_halves_have_the_lengths_we_asked_for() {
        let mut v = [1, 2, 3, 4, 5];
        let (a, b) = split_halves(&mut v, 2);
        assert_eq!(a.len(), 2);
        assert_eq!(b.len(), 3);
    }

    #[test]
    fn writes_go_through_both_halves() {
        let mut v = [1, 2, 3, 4];
        let (a, b) = split_halves(&mut v, 1);
        a[0] = 10;
        b[2] = 40;
        assert_eq!(v, [10, 2, 3, 40]);
    }

    #[test]
    #[should_panic]
    fn a_mid_past_the_end_panics() {
        let mut v = [1, 2, 3];
        let _ = split_halves(&mut v, 4);
    }
}
`,
      patch: [['    todo!()\n', S1_BODY]],
    },
    {
      name: 'abs', want: '3 passed',
      goal: 'Step 2 of 6. Write `abs_all`. It takes a slice of numbers and gives back a new `Vec` with the absolute value of each one. The absolute value comes from the C function `abs`, which is declared in the `extern "C"` block. The compiler cannot check C code, so each call needs an `unsafe` block around it.\n\nReplace the `todo!()` line in `abs_all`. `split_halves` is done.',
      hint: 'What does the code around each C call have to say, since the compiler cannot look inside C? How do you collect one new value for each number, in the same order?',
      starter: `${HEAD}${S1_FN}${S2_FN}#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn negative_numbers_become_positive() {
        assert_eq!(abs_all(&[-3, -10]), vec![3, 10]);
    }

    #[test]
    fn zero_and_positive_numbers_stay_the_same() {
        assert_eq!(abs_all(&[0, 7]), vec![0, 7]);
    }

    #[test]
    fn an_empty_slice_gives_an_empty_list() {
        let out: Vec<i32> = abs_all(&[]);
        assert!(out.is_empty());
    }
}
`,
      patch: [['    todo!()\n', S2_BODY]],
    },
    {
      name: 'point', want: '3 passed',
      goal: 'Step 3 of 6. Add a `Point` with two fields, `x` and `y`. It is given with `Debug`, `Clone`, `Copy` and `PartialEq`. Write two impls:\n- `Add` for `Point`: the sum adds `x` to `x` and `y` to `y`. The output type is `Point`.\n- `Display`: the text is the pair in brackets, such as `(1, -2)`. Use `write!(f, ...)`.\n\nReplace both `todo!()` lines. Steps 1 and 2 are done.',
      hint: 'When the compiler sees `+` between two of your values, what does it look for in your code? What does `{}` in `println!` ask a value for?',
      starter: `${HEAD}${S1_FN}${S2_SOLVED}${S3_TYPES}#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn points_add_part_by_part() {
        let p = Point { x: 1, y: 2 } + Point { x: 3, y: 4 };
        assert_eq!(p, Point { x: 4, y: 6 });
    }

    #[test]
    fn add_does_not_change_the_two_points() {
        let a = Point { x: 1, y: 1 };
        let b = Point { x: 2, y: 2 };
        let _sum = a + b;
        assert_eq!(a, Point { x: 1, y: 1 });
    }

    #[test]
    fn display_shows_the_pair_in_brackets() {
        assert_eq!(format!("{}", Point { x: 1, y: -2 }), "(1, -2)");
    }
}
`,
      patch: [
        ['    fn add(self, other: Point) -> Point {\n        todo!()\n', '    fn add(self, other: Point) -> Point {\n        Point { x: self.x + other.x, y: self.y + other.y }\n'],
        ['    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {\n        todo!()\n', '    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {\n        write!(f, "({}, {})", self.x, self.y)\n'],
      ],
    },
    {
      name: 'outline', want: '3 passed',
      goal: 'Step 4 of 6. Write `Outline`. It needs `Display` first: the trait says so in its header. It has one method, `outline`, with a default body: the `Display` text of the value inside square brackets, such as `[(1, 2)]`. `impl Outline for Point {}` is already written, so `Point` uses the default. The `Label` type in the tests uses the same default.\n\nReplace the `todo!()` line in `outline`. Steps 1 to 3 are done.',
      hint: 'If a trait gives a method a body, what must an impl write to use it? Inside the method, how can the value be turned into text the same way `println!` would?',
      starter: `${HEAD}${S1_FN}${S2_SOLVED}${S3_SOLVED}${S4_TRAIT}#[cfg(test)]
mod tests {
    use super::*;
    use std::fmt;

    struct Label;

    impl fmt::Display for Label {
        fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
            write!(f, "label")
        }
    }

    impl Outline for Label {}

    #[test]
    fn point_outline_wraps_its_display_text() {
        assert_eq!(Point { x: 1, y: 2 }.outline(), "[(1, 2)]");
    }

    #[test]
    fn the_origin_uses_the_same_default() {
        assert_eq!(Point { x: 0, y: 0 }.outline(), "[(0, 0)]");
    }

    #[test]
    fn a_second_type_gets_the_default_too() {
        assert_eq!(Label.outline(), "[label]");
    }
}
`,
      patch: [['    fn outline(&self) -> String {\n        todo!()\n', '    fn outline(&self) -> String {\n        format!("[{}]", self)\n']],
    },
    {
      name: 'same_name', want: '3 passed',
      goal: 'Step 5 of 6. `Pilot` and `Wizard` both have a method called `fly`, and `Human` has both impls. A call like `h.fly()` would not compile, because the compiler does not know which one you mean. Name the trait in the call.\n- The `Pilot` version of `fly` returns "captain flies".\n- The `Wizard` version of `fly` returns "wizard floats".\n\nReplace both `todo!()` lines. Steps 1 to 4 are done.',
      hint: 'If two traits give one type a method with the same name, what must the call say so the compiler knows which one? What does the compiler need to know before it can pick one of them?',
      starter: `${HEAD}${S1_FN}${S2_SOLVED}${S3_SOLVED}${S4_SOLVED}${S5_TRAITS}#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_pilot_version_is_named_by_the_trait() {
        assert_eq!(<Human as Pilot>::fly(&Human), "captain flies");
    }

    #[test]
    fn the_wizard_version_is_named_by_the_trait() {
        assert_eq!(<Human as Wizard>::fly(&Human), "wizard floats");
    }

    #[test]
    fn the_trait_name_form_gives_the_same_answer() {
        assert_eq!(Wizard::fly(&Human), <Human as Wizard>::fly(&Human));
    }
}
`,
      patch: [
        ['impl Pilot for Human {\n    fn fly(&self) -> String {\n        todo!()\n', 'impl Pilot for Human {\n    fn fly(&self) -> String {\n        String::from("captain flies")\n'],
        ['impl Wizard for Human {\n    fn fly(&self) -> String {\n        todo!()\n', 'impl Wizard for Human {\n    fn fly(&self) -> String {\n        String::from("wizard floats")\n'],
      ],
    },
    {
      name: 'newtypes', want: '4 passed',
      goal: 'Step 6 of 6. Write four things.\n- `Meters::to_feet`: one meter is 3.28084 feet. Give back a `Feet`.\n- `Feet::to_meters`: the reverse. Give back a `Meters`.\n- `blank_grid(width, height)`: a `Grid` with `height` rows, each with `width` zeros.\n- `show`: returns the text of the value inside `<` and `>`, such as `<hi>` or `<7>`. It must also accept a `str`, so `show("hi")` works.\n\nReplace the four `todo!()` lines. Steps 1 to 5 are done.',
      hint: 'What number turns meters into feet, and which way do you divide to go back? What must a generic parameter allow when the value may have no size the compiler knows?',
      starter: `${HEAD}${S1_FN}${S2_SOLVED}${S3_SOLVED}${S4_SOLVED}${S5_SOLVED}${S6_TYPES}#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_meter_is_about_3_28_feet() {
        let f = Meters(1.0).to_feet();
        assert!((f.0 - 3.28084).abs() < 0.00001);
    }

    #[test]
    fn feet_convert_back_to_meters() {
        let m = Feet(3.28084).to_meters();
        assert!((m.0 - 1.0).abs() < 0.00001);
    }

    #[test]
    fn blank_grid_has_height_rows_of_width_zeros() {
        let g = blank_grid(3, 2);
        assert_eq!(g, vec![vec![0, 0, 0], vec![0, 0, 0]]);
    }

    #[test]
    fn show_takes_a_str_and_a_number() {
        assert_eq!(show("hi"), "<hi>");
        assert_eq!(show(&7), "<7>");
    }
}
`,
      patch: [
        ['impl Meters {\n    fn to_feet(&self) -> Feet {\n        todo!()\n', 'impl Meters {\n    fn to_feet(&self) -> Feet {\n        Feet(self.0 * 3.28084)\n'],
        ['impl Feet {\n    fn to_meters(&self) -> Meters {\n        todo!()\n', 'impl Feet {\n    fn to_meters(&self) -> Meters {\n        Meters(self.0 / 3.28084)\n'],
        ['fn blank_grid(width: usize, height: usize) -> Grid {\n    todo!()\n', 'fn blank_grid(width: usize, height: usize) -> Grid {\n    vec![vec![0; width]; height]\n'],
        ['fn show<T: ?Sized + Display>(t: &T) -> String {\n    todo!()\n', 'fn show<T: ?Sized + Display>(t: &T) -> String {\n    format!("<{}>", t)\n'],
      ],
    },
  ],
};
