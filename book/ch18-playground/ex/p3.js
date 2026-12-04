// p3 ladder: generics hold one type. Trait bounds on a generic S.
const r = String.raw;
module.exports = {
  p3: {
    easy: {
      name: 'sides_bound', want: '1 passed',
      goal: 'The `impl` block of `Holder` calls `sides` on its item. The compiler does not know that the item type `S` has this method. Fix the `impl` line so that `S` must have the trait `Shape`.',
      hint: 'Which trait has the method `sides`? Where in the `impl` line can a type parameter say which traits it must have?',
      starter: r`trait Shape {
    fn sides(&self) -> u32;
}

struct Tri;

impl Shape for Tri {
    fn sides(&self) -> u32 {
        3
    }
}

struct Holder<S> {
    item: S,
}

impl<S> Holder<S> {
    fn count(&self) -> u32 {
        self.item.sides()
    }
}

fn main() {
    let h = Holder { item: Tri };
    println!("{}", h.count());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_the_sides() {
        let h = Holder { item: Tri };
        assert_eq!(h.count(), 3);
    }
}
`,
      patch: [['impl<S> Holder<S> {', 'impl<S: Shape> Holder<S> {']],
    },
    hard: {
      name: 'total_sides', want: '2 passed',
      goal: 'Write the body of `total_sides`. It takes a slice of items that all have one type, and that type has `Shape`. It returns the total of the `sides` of all the items. Keep the signature as it is.',
      hint: 'What should the total start at? Which loop gives each item of the slice one at a time? How do you add the sides of one item to the total?',
      starter: r`trait Shape {
    fn sides(&self) -> u32;
}

struct Tri;
struct Quad;

impl Shape for Tri {
    fn sides(&self) -> u32 {
        3
    }
}

impl Shape for Quad {
    fn sides(&self) -> u32 {
        4
    }
}

fn total_sides<S: Shape>(items: &[S]) -> u32 {
    todo!()
}

fn main() {
    println!("{}", total_sides(&[Tri, Tri]));
    println!("{}", total_sides(&[Quad, Quad, Quad]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_triangle_sides() {
        assert_eq!(total_sides(&[Tri, Tri]), 6);
    }

    #[test]
    fn adds_the_quad_sides() {
        assert_eq!(total_sides(&[Quad, Quad, Quad]), 12);
    }
}
`,
      patch: [['fn total_sides<S: Shape>(items: &[S]) -> u32 {\n    todo!()', 'fn total_sides<S: Shape>(items: &[S]) -> u32 {\n    let mut total = 0;\n    for item in items.iter() {\n        total += item.sides();\n    }\n    total'] ],
    },
  },
};
