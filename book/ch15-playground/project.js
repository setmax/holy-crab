// Chapter 15 mini-project (45 min, needs p4, p5, p6, p8, p10): "A tree with parents" (Brown 15.6).
// Five steps, each with its own test box. Every starter carries the solved steps before it.
const HEAD = `use std::cell::RefCell;
use std::rc::{Rc, Weak};

struct Node {
    value: i32,
    parent: RefCell<Weak<Node>>,
    children: RefCell<Vec<Rc<Node>>>,
}
`;
const NEW = `    fn new(value: i32) -> Rc<Node> {
        Rc::new(Node { value: value, parent: RefCell::new(Weak::new()), children: RefCell::new(Vec::new()) })
    }`;
const PARENT_VALUE = `    fn parent_value(&self) -> Option<i32> {
        match self.parent.borrow().upgrade() {
            Some(p) => Some(p.value),
            None => None,
        }
    }`;
const ADD_CHILD = `fn add_child(parent: &Rc<Node>, child: &Rc<Node>) {
    parent.children.borrow_mut().push(Rc::clone(child));
    *child.parent.borrow_mut() = Rc::downgrade(parent);
}`;

module.exports = {
  title: 'A tree with parents',
  intro: 'A small tree like the one in the book. A parent owns its children with `Rc`, and a child finds its parent with `Weak`, so there is [[no cycle]]. Five steps, each with its own test box. [[Do them in order]]: every step uses the ones before it.',
  steps: [
    {
      name: 'tree_node_new',
      goal: 'Step 1 of 5. Write `Node::new(value)`. It gives back an `Rc<Node>` with that value, a parent link that points to nothing yet (`Weak::new()`), and an empty list of children. The struct is given.\n\nReplace the `// TODO` line with the function.',
      hint: 'What does `Rc::new` wrap? Which value gives a Weak link that points to nothing? What does each of the two `RefCell` fields hold at the start?',
      starter: `${HEAD}
impl Node {
    // TODO: write new here
}

fn main() {
    let n = Node::new(3);
    println!("{}", n.value);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_value() {
        let n = Node::new(3);

        assert_eq!(n.value, 3);
    }

    #[test]
    fn starts_with_no_children() {
        let n = Node::new(3);

        assert_eq!(n.children.borrow().len(), 0);
    }
}
`,
      want: '2 passed',
      patch: [['    // TODO: write new here', NEW]],
    },
    {
      name: 'tree_parent_value',
      goal: 'Step 2 of 5. Write `parent_value(&self)`. It gives `Some(value of the parent)` while the parent is alive, and `None` when there is no parent or the parent is gone.\n\nReplace the `// TODO` line with the method.',
      hint: 'Which method turns a Weak link into an `Option`? What do you do with the parent when you have it, and what do you give back when you do not?',
      starter: `${HEAD}
impl Node {
${NEW}

    // TODO: write parent_value here
}

fn main() {
    let leaf = Node::new(3);
    println!("{:?}", leaf.parent_value());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_new_node_has_no_parent() {
        let leaf = Node::new(3);

        assert_eq!(leaf.parent_value(), None);
    }

    #[test]
    fn finds_a_parent_that_was_set_by_hand() {
        let leaf = Node::new(3);
        let branch = Node::new(5);

        *leaf.parent.borrow_mut() = Rc::downgrade(&branch);

        assert_eq!(leaf.parent_value(), Some(5));
    }
}
`,
      want: '2 passed',
      patch: [['    // TODO: write parent_value here', PARENT_VALUE]],
    },
    {
      name: 'tree_add_child',
      goal: 'Step 3 of 5. Write `add_child(parent, child)`. It puts a clone of `child` into the children of `parent`, and makes the parent link of `child` a `Weak` link to `parent`.\n\nReplace the `// TODO` line with the function.',
      hint: 'Which way does each link point: down with an owner, up without? How do you add an owner of `child` without moving it?',
      starter: `${HEAD}
impl Node {
${NEW}

${PARENT_VALUE}
}

// TODO: write add_child here

fn main() {
    let parent = Node::new(5);
    let child = Node::new(3);

    add_child(&parent, &child);

    println!("{:?}", child.parent_value());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_child_finds_its_parent() {
        let parent = Node::new(5);
        let child = Node::new(3);

        add_child(&parent, &child);

        assert_eq!(child.parent_value(), Some(5));
    }

    #[test]
    fn the_parent_lists_its_child() {
        let parent = Node::new(5);
        let child = Node::new(3);

        add_child(&parent, &child);

        assert_eq!(parent.children.borrow().len(), 1);
        assert_eq!(parent.children.borrow()[0].value, 3);
    }
}
`,
      want: '2 passed',
      patch: [['// TODO: write add_child here', ADD_CHILD]],
    },
    {
      name: 'tree_counts',
      goal: 'Step 4 of 5. After `add_child`, return three numbers in a tuple: the strong count of the child, the strong count of the parent, and the weak count of the parent. Work them out first, then let the test check you.\n\nReplace `(0, 0, 0)` with the tuple.',
      hint: 'Who owns the child now: its name and what else? Does the parent link of the child add a strong owner of the parent? Which count does it raise?',
      starter: `${HEAD}
impl Node {
${NEW}

${PARENT_VALUE}
}

${ADD_CHILD}

fn counts() -> (usize, usize, usize) {
    let parent = Node::new(5);
    let child = Node::new(3);

    add_child(&parent, &child);

    (0, 0, 0)
}

fn main() {
    println!("{:?}", counts());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_after_add_child() {
        assert_eq!(counts(), (2, 1, 1));
    }
}
`,
      want: '1 passed',
      patch: [['    (0, 0, 0)\n}', '    (Rc::strong_count(&child), Rc::strong_count(&parent), Rc::weak_count(&parent))\n}']],
    },
    {
      name: 'tree_parent_gone',
      goal: 'Step 5 of 5. Make a `leaf` with value 3. In an inner block, make a `branch` with value 5 and add `leaf` to it, and remember `leaf.parent_value()` inside the block. After the block ends, read `leaf.parent_value()` again. Return both answers as a tuple.\n\nReplace the `// TODO` line and `(None, None)`.',
      hint: 'What value can a block give back? When the block ends, who still owns the branch: the leaf, or nobody?',
      starter: `${HEAD}
impl Node {
${NEW}

${PARENT_VALUE}
}

${ADD_CHILD}

fn before_and_after() -> (Option<i32>, Option<i32>) {
    let leaf = Node::new(3);

    // TODO: in a block make the branch and add leaf, then read the parent again after the block

    (None, None)
}

fn main() {
    println!("{:?}", before_and_after());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_parent_is_gone_after_the_block() {
        assert_eq!(before_and_after(), (Some(5), None));
    }
}
`,
      want: '1 passed',
      patch: [['    // TODO: in a block make the branch and add leaf, then read the parent again after the block\n\n    (None, None)', '    let inside = {\n        let branch = Node::new(5);\n        add_child(&branch, &leaf);\n        leaf.parent_value()\n    };\n\n    (inside, leaf.parent_value())']],
    },
  ],
};
