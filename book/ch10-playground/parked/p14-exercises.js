// PARKED 2026-11-09: exercises of lesson p14 (see p14-lesson.js). Rewritten 2026-11-09 for the trait-objects chapter. Not loaded by build.js.
// Loops only: no closures, no iterators. The medium exercise (dyn_shapes) keeps its starter and patch in p14-lesson.js.
const r = String.raw;

module.exports = {
  // ------------------------------------------------------------------ p14 Static vs dynamic dispatch
  p14: {
    easy: {
      name: 'label_dyn',
      goal: `The trait \`Shape\` has two methods: \`sides\` and \`name\`. \`Tri\` and \`Quad\` already implement it. The function \`label\` takes a \`&dyn Shape\` (any value that has \`Shape\`). Replace its \`todo!()\`.

\`label\` returns a \`String\` made of the name, a colon and the number of sides, with no spaces. For a \`Tri\` it is \`"tri:3"\`, for a \`Quad\` it is \`"quad:4"\`.

The tests call \`label\` with both shapes.`,
      hint: 'The return type is `String`, and the text is made from two values. Which macro you already know builds text instead of printing it?',
      starter: r`trait Shape {
    fn sides(&self) -> u32;
    fn name(&self) -> String;
}

struct Tri;

struct Quad;

impl Shape for Tri {
    fn sides(&self) -> u32 {
        3
    }
    fn name(&self) -> String {
        String::from("tri")
    }
}

impl Shape for Quad {
    fn sides(&self) -> u32 {
        4
    }
    fn name(&self) -> String {
        String::from("quad")
    }
}

fn label(s: &dyn Shape) -> String {
    todo!()
}

fn main() {
    println!("{}", label(&Tri));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn labels() {
        assert_eq!(label(&Tri), "tri:3");
        assert_eq!(label(&Quad), "quad:4");
    }
}
`,
      patch: [
        ['    todo!()', '    format!("{}:{}", s.name(), s.sides())'],
      ],
    },
    medium: {
      goal: `A list of shapes of **different** types is a \`Vec<Box<dyn Shape>>\`: every item is one box, and each box holds any shape. The functions get a slice of them, \`&[Box<dyn Shape>]\`. Replace the two \`todo!()\` bodies with \`for\` loops.

- \`total_sides(shapes)\`: the sum of \`sides()\` over all shapes. A \`Tri\`, a \`Quad\` and another \`Quad\` give \`3 + 4 + 4 = 11\`. An empty slice gives \`0\`.
- \`names(shapes)\`: a \`Vec<String>\` with each shape's \`name()\`, in the same order as the slice. A \`Quad\` then a \`Tri\` gives \`["quad", "tri"]\`.

The signatures are right already. Inside the loop, each item can call \`sides()\` and \`name()\` directly: the call is looked up in the vtable while the program runs.`,
      hint: 'Look at the two return types: one is a single number, the other is a whole list. What must already exist before the loop starts, so the loop has something to add to?',
    },
    hard: {
      name: 'dispatch_both_ways',
      goal: `The same job done with **both** kinds of dispatch. The trait \`Shape\` and three shapes (\`Tri\` has 3 sides, \`Quad\` 4, \`Pent\` 5) are finished. Replace the three \`todo!()\` bodies.

1. \`more_static(a, b)\`: the generic version, with \`<A: Shape, B: Shape>\`. Returns the **name** of the shape with more sides. If the sides are equal, return the name of \`a\`.
2. \`more_dyn(a, b)\`: the same with \`&dyn Shape\` parameters (trait objects). Same rule, same result.
3. \`most_sides(shapes)\`: for a slice of \`Box<dyn Shape>\`, return \`Some(name)\` of the shape with the most sides, or \`None\` if the slice is empty. If two shapes tie, return the first one.

Use \`if\`, \`match\` and \`for\` loops. The tests mix all three shapes and also check the empty slice.`,
      hint: 'Both comparing functions need only the two trait methods on each side. For `most_sides`, think about the very first shape (nothing to compare with yet), the empty slice, and what a tie should do.',
      starter: r`trait Shape {
    fn sides(&self) -> u32;
    fn name(&self) -> String;
}

struct Tri;

struct Quad;

struct Pent;

impl Shape for Tri {
    fn sides(&self) -> u32 {
        3
    }
    fn name(&self) -> String {
        String::from("tri")
    }
}

impl Shape for Quad {
    fn sides(&self) -> u32 {
        4
    }
    fn name(&self) -> String {
        String::from("quad")
    }
}

impl Shape for Pent {
    fn sides(&self) -> u32 {
        5
    }
    fn name(&self) -> String {
        String::from("pent")
    }
}

// Static dispatch: the compiler makes one copy per pair of types.
fn more_static<A: Shape, B: Shape>(a: &A, b: &B) -> String {
    todo!()
}

// Dynamic dispatch: one function, the method is found while the program runs.
fn more_dyn(a: &dyn Shape, b: &dyn Shape) -> String {
    todo!()
}

// Name of the shape with the most sides, or None for an empty slice.
fn most_sides(shapes: &[Box<dyn Shape>]) -> Option<String> {
    todo!()
}

fn main() {
    println!("{}", more_static(&Tri, &Quad));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn static_version() {
        assert_eq!(more_static(&Tri, &Quad), "quad");
        assert_eq!(more_static(&Pent, &Tri), "pent");
        assert_eq!(more_static(&Quad, &Quad), "quad");
    }

    #[test]
    fn dyn_version() {
        assert_eq!(more_dyn(&Tri, &Quad), "quad");
        assert_eq!(more_dyn(&Pent, &Tri), "pent");
        assert_eq!(more_dyn(&Tri, &Tri), "tri");
    }

    #[test]
    fn most_of_many() {
        let v: Vec<Box<dyn Shape>> = vec![Box::new(Tri), Box::new(Pent), Box::new(Quad), Box::new(Pent)];
        assert_eq!(most_sides(&v), Some(String::from("pent")));
        let one: Vec<Box<dyn Shape>> = vec![Box::new(Tri)];
        assert_eq!(most_sides(&one), Some(String::from("tri")));
        let none: Vec<Box<dyn Shape>> = vec![];
        assert_eq!(most_sides(&none), None);
    }
}
`,
      patch: [
        ['fn more_static<A: Shape, B: Shape>(a: &A, b: &B) -> String {\n    todo!()\n}', 'fn more_static<A: Shape, B: Shape>(a: &A, b: &B) -> String {\n    if b.sides() > a.sides() {\n        b.name()\n    } else {\n        a.name()\n    }\n}'],
        ['fn more_dyn(a: &dyn Shape, b: &dyn Shape) -> String {\n    todo!()\n}', 'fn more_dyn(a: &dyn Shape, b: &dyn Shape) -> String {\n    if b.sides() > a.sides() {\n        b.name()\n    } else {\n        a.name()\n    }\n}'],
        ['fn most_sides(shapes: &[Box<dyn Shape>]) -> Option<String> {\n    todo!()\n}', 'fn most_sides(shapes: &[Box<dyn Shape>]) -> Option<String> {\n    let mut best: Option<&Box<dyn Shape>> = None;\n    for s in shapes {\n        match best {\n            None => best = Some(s),\n            Some(b) => {\n                if s.sides() > b.sides() {\n                    best = Some(s);\n                }\n            }\n        }\n    }\n    match best {\n        Some(b) => Some(b.name()),\n        None => None,\n    }\n}'],
      ],
    },
  },
};
