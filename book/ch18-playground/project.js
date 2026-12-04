// Chapter 18 mini-project (45 min, needs p1 to p11): "Screen". Four steps, each with its own test box. Every starter carries the solved steps before it.
// Offline: no window and no drawing. A component is any value with the trait `Draw`, and `draw` gives back its text. The screen runs them in order.
const DRAW = `trait Draw {
    fn draw(&self) -> String;
}
`;
const BUTTON_TODO = `struct Button {
    label: String,
}

impl Draw for Button {
    fn draw(&self) -> String {
        todo!()
    }
}
`;
const BUTTON_DONE = BUTTON_TODO.replace('todo!()', 'format!("button {}", self.label)');
const SELECT_TODO = `struct SelectBox {
    options: Vec<String>,
}

impl Draw for SelectBox {
    fn draw(&self) -> String {
        todo!()
    }
}
`;
const SELECT_DONE = SELECT_TODO.replace('todo!()', 'format!("select {} options", self.options.len())');
const RUN_BODY = 'let mut lines = Vec::new();\n        for item in self.components.iter() {\n            lines.push(item.draw());\n        }\n        lines';
const SCREEN_TODO = `struct Screen {
    components: Vec<Box<dyn Draw>>,
}

impl Screen {
    fn run(&self) -> Vec<String> {
        todo!()
    }
}
`;
const SCREEN_DONE = SCREEN_TODO.replace('todo!()', RUN_BODY);

module.exports = {
  title: 'Screen',
  intro: 'Draw a small screen as text. A component is any value with the trait `Draw`: its `draw` gives back a String. You write the button, then the select box, then the screen that holds many components in one list, then a new type that the screen accepts without changes. Each step has its own test box. [[Do them in order]]: every step uses the ones before it.',
  steps: [
    {
      name: 'button', want: '2 passed',
      goal: 'Step 1 of 4. Write `draw` for `Button`. It gives back the word "button", a space, and the label. A button with the label "OK" draws as "button OK". The trait and the struct are given.\n\nReplace the `todo!()` line.',
      hint: 'Which field holds the label? How can the label be put into text after the word button?',
      starter: `${DRAW}
${BUTTON_TODO}
fn main() {
    let b = Button { label: String::from("OK") };
    println!("{}", b.draw());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_button_draws_its_label() {
        let b = Button { label: String::from("OK") };
        assert_eq!(b.draw(), "button OK");
    }

    #[test]
    fn another_label_is_drawn_the_same_way() {
        let b = Button { label: String::from("Cancel") };
        assert_eq!(b.draw(), "button Cancel");
    }
}
`,
      patch: [['todo!()', 'format!("button {}", self.label)']],
    },
    {
      name: 'select_box', want: '2 passed',
      goal: 'Step 2 of 4. Write `draw` for `SelectBox`. A select box has a list of options. It draws as "select" and the number of options, then the word "options". Three options draw as "select 3 options". No options draw as "select 0 options". `Button` is done.\n\nReplace the `todo!()` line.',
      hint: 'How can you ask a Vec how many items it holds? Where does that number go in the text?',
      starter: `${DRAW}
${BUTTON_DONE}

${SELECT_TODO}
fn main() {
    let s = SelectBox { options: vec![String::from("red"), String::from("blue")] };
    println!("{}", s.draw());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn three_options_are_counted() {
        let s = SelectBox { options: vec![String::from("red"), String::from("blue"), String::from("green")] };
        assert_eq!(s.draw(), "select 3 options");
    }

    #[test]
    fn no_options_is_zero() {
        let s = SelectBox { options: Vec::new() };
        assert_eq!(s.draw(), "select 0 options");
    }
}
`,
      patch: [['todo!()', 'format!("select {} options", self.options.len())']],
    },
    {
      name: 'screen', want: '2 passed',
      goal: 'Step 3 of 4. Write `run` for `Screen`. A screen holds a list of components of any kind that has `Draw`. `run` calls `draw` on each one, in the order they were pushed, and gives back all the texts as a `Vec<String>`. An empty screen gives an empty `Vec`.\n\nReplace the `todo!()` line. `Button` and `SelectBox` are done.',
      hint: 'Which kind of loop visits each item in order? Where do the texts go while the loop runs, and what must the function give back at the end?',
      starter: `${DRAW}
${BUTTON_DONE}

${SELECT_DONE}

${SCREEN_TODO}
fn main() {
    let s = Screen { components: vec![Box::new(Button { label: String::from("OK") })] };
    println!("{:?}", s.run());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn components_come_out_in_the_order_pushed() {
        let s = Screen {
            components: vec![
                Box::new(Button { label: String::from("OK") }),
                Box::new(SelectBox { options: vec![String::from("a"), String::from("b")] }),
            ],
        };
        assert_eq!(s.run(), vec!["button OK", "select 2 options"]);
    }

    #[test]
    fn an_empty_screen_gives_an_empty_vec() {
        let s = Screen { components: Vec::new() };
        let empty: Vec<String> = Vec::new();
        assert_eq!(s.run(), empty);
    }
}
`,
      patch: [['todo!()', RUN_BODY]],
    },
    {
      name: 'label', want: '2 passed',
      goal: 'Step 4 of 4. The test box adds a new type, `Label`, with its own `impl Draw`. Write its `draw`: it gives back the word "label", a space, and the text, so a label with "Hi" draws as "label Hi". Do not change `Screen`: it takes the new type as it is.\n\nReplace the `todo!()` line. Everything above the test box is done.',
      hint: 'Where does a Label keep its text? Which trait must the new type implement so that a Box of it fits in the list?',
      starter: `${DRAW}
${BUTTON_DONE}

${SELECT_DONE}

${SCREEN_DONE}
fn main() {
    let s = Screen { components: vec![Box::new(Button { label: String::from("OK") })] };
    println!("{:?}", s.run());
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Label {
        text: String,
    }

    impl Draw for Label {
        fn draw(&self) -> String {
            todo!()
        }
    }

    #[test]
    fn a_label_in_a_screen_draws_its_text() {
        let s = Screen { components: vec![Box::new(Label { text: String::from("Hi") })] };
        assert_eq!(s.run(), vec!["label Hi"]);
    }

    #[test]
    fn a_label_keeps_its_place_between_buttons() {
        let s = Screen {
            components: vec![
                Box::new(Button { label: String::from("OK") }),
                Box::new(Label { text: String::from("Name") }),
                Box::new(Button { label: String::from("Cancel") }),
            ],
        };
        assert_eq!(s.run(), vec!["button OK", "label Name", "button Cancel"]);
    }
}
`,
      patch: [['todo!()', 'format!("label {}", self.text)']],
    },
  ],
};
