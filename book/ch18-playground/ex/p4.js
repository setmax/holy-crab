// p4 ladder: Vec<Box<dyn Draw>> holds different types in one list.
const r = String.raw;
module.exports = {
  p4: {
    easy: {
      name: 'boxed_list', want: '1 passed',
      goal: 'The list in `Screen` may hold only `Button` values, so a `SelectBox` does not fit. Change the list so that a `Button` and a `SelectBox` both fit in it. Every item must be wrapped so the list can hold it.',
      hint: 'Which type says "a value of any type that has the trait Draw"? Every item in a list needs one known size: which wrapper gives every item the same size?',
      starter: r`trait Draw {
    fn draw(&self) -> String;
}

struct Button {
    label: String,
}

struct SelectBox {
    width: u32,
}

impl Draw for Button {
    fn draw(&self) -> String {
        format!("button {}", self.label)
    }
}

impl Draw for SelectBox {
    fn draw(&self) -> String {
        format!("select box {} wide", self.width)
    }
}

struct Screen {
    components: Vec<Button>,
}

impl Screen {
    fn run(&self) -> Vec<String> {
        let mut texts = Vec::new();
        for item in self.components.iter() {
            texts.push(item.draw());
        }
        texts
    }
}

fn main() {
    let save = Button { label: String::from("Save") };
    println!("{}", save.draw());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn draws_a_button_and_a_select_box() {
        let screen = Screen {
            components: vec![
                Button { label: String::from("OK") },
                SelectBox { width: 10 },
            ],
        };
        assert_eq!(screen.run(), vec!["button OK", "select box 10 wide"]);
    }
}
`,
      patch: [
        ['components: Vec<Button>,', 'components: Vec<Box<dyn Draw>>,'],
        ['Button { label: String::from("OK") },', 'Box::new(Button { label: String::from("OK") }),'],
        ['SelectBox { width: 10 },', 'Box::new(SelectBox { width: 10 }),'],
      ],
    },
    hard: {
      name: 'image_third', want: '2 passed',
      goal: 'Add a third type, `Image`. It has one field, `file`, a `String`. Give it its own `impl Draw`: `draw` returns the text `image ` followed by the file name. Do not change `Screen`. The test puts an `Image` into it.',
      hint: 'Which definition must exist before the test can use the name `Image`? What does a type need before it can be put in the list as a `Draw` value? Where does the new code go so that the test can see it?',
      starter: r`trait Draw {
    fn draw(&self) -> String;
}

struct Button {
    label: String,
}

struct SelectBox {
    width: u32,
}

impl Draw for Button {
    fn draw(&self) -> String {
        format!("button {}", self.label)
    }
}

impl Draw for SelectBox {
    fn draw(&self) -> String {
        format!("select box {} wide", self.width)
    }
}

struct Screen {
    components: Vec<Box<dyn Draw>>,
}

impl Screen {
    fn run(&self) -> Vec<String> {
        let mut texts = Vec::new();
        for item in self.components.iter() {
            texts.push(item.draw());
        }
        texts
    }
}

fn main() {
    let save = Button { label: String::from("Save") };
    println!("{}", save.draw());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn draws_three_kinds_in_order() {
        let screen = Screen {
            components: vec![
                Box::new(Button { label: String::from("OK") }),
                Box::new(Image { file: String::from("logo.png") }),
                Box::new(SelectBox { width: 10 }),
            ],
        };
        assert_eq!(screen.run(), vec!["button OK", "image logo.png", "select box 10 wide"]);
    }

    #[test]
    fn image_draws_its_file_name() {
        let logo = Image { file: String::from("logo.png") };
        assert_eq!(logo.draw(), "image logo.png");
    }
}
`,
      patch: [['fn main() {', 'struct Image {\n    file: String,\n}\n\nimpl Draw for Image {\n    fn draw(&self) -> String {\n        format!("image {}", self.file)\n    }\n}\n\nfn main() {']],
    },
  },
};
