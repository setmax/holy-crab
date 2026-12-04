// p5 ladder: static vs dynamic dispatch. dyn needs a pointer.
const r = String.raw;
module.exports = {
  p5: {
    easy: {
      name: 'show_reference', want: '1 passed',
      goal: 'The function `show` takes `item: dyn Draw`, with no pointer. The compiler rejects that. Change the parameter so it takes a reference to a `dyn Draw`. Then fix both calls so they pass a reference to the button.',
      hint: 'Which kind of value has a known size, and can point to a value of any type that has `Draw`? When the parameter is a reference, what must each call pass?',
      starter: r`trait Draw {
    fn draw(&self) -> String;
}

struct Button {
    label: String,
}

impl Draw for Button {
    fn draw(&self) -> String {
        format!("button {}", self.label)
    }
}

fn show(item: dyn Draw) -> String {
    item.draw()
}

fn main() {
    let ok = Button { label: String::from("OK") };
    println!("{}", show(ok));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shows_a_button() {
        let b = Button { label: String::from("OK") };
        assert_eq!(show(b), "button OK");
    }
}
`,
      patch: [
        ['fn show(item: dyn Draw) -> String {', 'fn show(item: &dyn Draw) -> String {'],
        ['println!("{}", show(ok));', 'println!("{}", show(&ok));'],
        ['assert_eq!(show(b), "button OK");', 'assert_eq!(show(&b), "button OK");'],
      ],
    },
    hard: {
      name: 'three_helpers', want: '3 passed',
      goal: 'Write three small functions. `first_text` returns the text that `draw` gives for `item`. `twice` returns the text of `draw` two times, with one space between them. `all_texts` returns the text of every item in the slice, in the same order.',
      hint: 'For `twice`, how can you put two texts and one space into one String? For `all_texts`, what must the list start as, and how do you add one text at a time?',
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

fn first_text(item: &dyn Draw) -> String {
    todo!()
}

fn twice<T: Draw>(item: &T) -> String {
    todo!()
}

fn all_texts(items: &[Box<dyn Draw>]) -> Vec<String> {
    todo!()
}

fn main() {
    let ok = Button { label: String::from("OK") };
    println!("{}", first_text(&ok));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_text_of_a_button() {
        let b = Button { label: String::from("OK") };
        assert_eq!(first_text(&b), "button OK");
    }

    #[test]
    fn twice_joins_two_copies() {
        let s = SelectBox { width: 4 };
        assert_eq!(twice(&s), "select box 4 wide select box 4 wide");
    }

    #[test]
    fn all_texts_in_order() {
        let items: Vec<Box<dyn Draw>> = vec![
            Box::new(Button { label: String::from("OK") }),
            Box::new(SelectBox { width: 2 }),
        ];
        assert_eq!(all_texts(&items), vec!["button OK", "select box 2 wide"]);
    }
}
`,
      patch: [
        ['fn first_text(item: &dyn Draw) -> String {\n    todo!()', 'fn first_text(item: &dyn Draw) -> String {\n    item.draw()'],
        ['fn twice<T: Draw>(item: &T) -> String {\n    todo!()', 'fn twice<T: Draw>(item: &T) -> String {\n    format!("{} {}", item.draw(), item.draw())'],
        ['fn all_texts(items: &[Box<dyn Draw>]) -> Vec<String> {\n    todo!()', 'fn all_texts(items: &[Box<dyn Draw>]) -> Vec<String> {\n    let mut texts = Vec::new();\n    for item in items.iter() {\n        texts.push(item.draw());\n    }\n    texts'],
      ],
    },
  },
};
