// p7 ladder: the state pattern. The post holds a Box<dyn State> and asks it for the status and the content.
const r = String.raw;
module.exports = {
  p7: {
    easy: {
      name: 'add_text_method', want: '1 passed',
      goal: 'The `Post` has no method to add text yet. Write `add_text` in `impl Post`. It takes the text and adds it to the end of the field `content`. Put it before `status`.',
      hint: 'Which kind of `self` must a method have to change a field? Which String method adds text to the end of the text already there?',
      starter: r`trait State {
    fn label(&self) -> String;
}

struct Draft {}

impl State for Draft {
    fn label(&self) -> String {
        String::from("draft")
    }
}

struct Post {
    state: Box<dyn State>,
    content: String,
}

impl Post {
    fn new() -> Post {
        Post {
            state: Box::new(Draft {}),
            content: String::new(),
        }
    }

    fn status(&self) -> String {
        self.state.label()
    }

    fn content(&self) -> &str {
        ""
    }
}

fn main() {
    let mut post = Post::new();
    post.add_text("Hello");
    println!("{}", post.status());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn add_text_fills_the_content() {
        let mut post = Post::new();
        post.add_text("Hello");
        assert_eq!(post.content, "Hello");
    }
}
`,
      patch: [
        ['    fn status(&self) -> String {', '    fn add_text(&mut self, text: &str) {\n        self.content.push_str(text);\n    }\n\n    fn status(&self) -> String {'],
      ],
    },
    hard: {
      name: 'add_text_when_editable', want: '3 passed',
      goal: 'Write the body of `add_text` in `impl Post`. It adds the new text to the end of `content`, but only while the state says it is `editable()`. Two calls on a draft keep both pieces. Do not change `content()`: it must still give an empty string.',
      hint: 'Which kind of `self` must a method have to change a field? What must `add_text` ask before it touches `content`?',
      starter: r`trait State {
    fn label(&self) -> String;
    fn editable(&self) -> bool;
}

struct Draft {}
struct Locked {}

impl State for Draft {
    fn label(&self) -> String { String::from("draft") }
    fn editable(&self) -> bool { true }
}

impl State for Locked {
    fn label(&self) -> String { String::from("locked") }
    fn editable(&self) -> bool { false }
}

struct Post {
    state: Box<dyn State>,
    content: String,
}

impl Post {
    fn new() -> Post { Post { state: Box::new(Draft {}), content: String::new() } }

    fn add_text(&mut self, text: &str) {
        todo!()
    }

    fn status(&self) -> String { self.state.label() }
    fn content(&self) -> &str { "" }
}

fn main() {
    let post = Post::new();
    println!("{}", post.status());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn add_text_appends_each_piece() {
        let mut post = Post::new();
        post.add_text("Rust ");
        post.add_text("fun");
        assert_eq!(post.content, "Rust fun");
    }

    #[test]
    fn locked_post_ignores_new_text() {
        let mut post = Post::new();
        post.add_text("Rust");
        post.state = Box::new(Locked {});
        post.add_text(" fun");
        assert_eq!(post.content, "Rust");
        assert_eq!(post.status(), "locked");
    }

    #[test]
    fn content_stays_empty() {
        let mut post = Post::new();
        post.add_text("Rust ");
        assert_eq!(post.content(), "");
    }
}
`,
      patch: [
        ['    fn add_text(&mut self, text: &str) {\n        todo!()', '    fn add_text(&mut self, text: &str) {\n        if self.state.editable() {\n            self.content.push_str(text);\n        }'],
      ],
    },
  },
};
