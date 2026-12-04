// p10 ladder: content and as_ref(). The state decides what the post shows. A default method gives the empty string.
const r = String.raw;
module.exports = {
  p10: {
    easy: {
      name: 'default_content_empty', want: '1 passed',
      goal: 'The default `content` method in `trait State` is `todo!()` now. Write its body so it gives an empty string. `Draft` and `PendingReview` do not write their own `content`, so they use this default.',
      hint: 'What is the simplest `String` a method can give back when there is no text to show? Which states use the default, and does any of them write its own?',
      starter: r`trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
    fn content(&self, text: &str) -> String {
        todo!()
    }
}

struct Draft {}
struct PendingReview {}

impl State for Draft {
    fn request_review(self: Box<Self>) -> Box<dyn State> { Box::new(PendingReview {}) }
}

impl State for PendingReview {
    fn request_review(self: Box<Self>) -> Box<dyn State> { self }
}

struct Post {
    state: Option<Box<dyn State>>,
    content: String,
}

impl Post {
    fn new() -> Post { Post { state: Some(Box::new(Draft {})), content: String::new() } }
    fn add_text(&mut self, text: &str) { self.content.push_str(text); }
    fn request_review(&mut self) {
        if let Some(s) = self.state.take() { self.state = Some(s.request_review()); }
    }
    fn content(&self) -> String { self.state.as_ref().unwrap().content(&self.content) }
}

fn main() {
    let mut post = Post::new();
    post.add_text("Rust");
    println!("[{}]", post.content());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn draft_and_review_show_nothing() {
        let mut post = Post::new();
        post.add_text("Rust");
        assert_eq!(post.content(), "");
        post.request_review();
        assert_eq!(post.content(), "");
    }
}
`,
      patch: [['        todo!()', '        String::new()']],
    },
    hard: {
      name: 'reject_back_to_draft', want: '1 passed',
      goal: 'Add `reject` in three places. First, add `reject` to `trait State`, with the same shape as `approve`. Second, write it in each of the three states: `PendingReview` goes back to a new `Draft` in a box, and `Draft` and `Published` give back `self`. Third, add `reject` to `Post` the same way as `approve`.',
      hint: 'Which state is the only one that goes back to an earlier state? Where in `Post` does the field get taken out and put back?',
      starter: r`trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
    fn approve(self: Box<Self>) -> Box<dyn State>;
    fn content(&self, text: &str) -> String { String::new() }
}

struct Draft {}
struct PendingReview {}
struct Published {}

impl State for Draft {
    fn request_review(self: Box<Self>) -> Box<dyn State> { Box::new(PendingReview {}) }
    fn approve(self: Box<Self>) -> Box<dyn State> { self }
}

impl State for PendingReview {
    fn request_review(self: Box<Self>) -> Box<dyn State> { self }
    fn approve(self: Box<Self>) -> Box<dyn State> { Box::new(Published {}) }
}

impl State for Published {
    fn request_review(self: Box<Self>) -> Box<dyn State> { self }
    fn approve(self: Box<Self>) -> Box<dyn State> { self }
    fn content(&self, text: &str) -> String { text.to_string() }
}

struct Post {
    state: Option<Box<dyn State>>,
    content: String,
}

impl Post {
    fn new() -> Post { Post { state: Some(Box::new(Draft {})), content: String::new() } }
    fn add_text(&mut self, text: &str) { self.content.push_str(text); }
    fn request_review(&mut self) {
        if let Some(s) = self.state.take() { self.state = Some(s.request_review()); }
    }
    fn approve(&mut self) {
        if let Some(s) = self.state.take() { self.state = Some(s.approve()); }
    }
    fn content(&self) -> String { self.state.as_ref().unwrap().content(&self.content) }
}

fn main() {
    let mut post = Post::new();
    post.add_text("Rust");
    post.request_review();
    post.approve();
    println!("[{}]", post.content());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reject_sends_review_back_to_draft() {
        let mut post = Post::new();
        post.add_text("Rust");
        post.request_review();
        post.reject();
        assert_eq!(post.content(), "");
        post.request_review();
        post.approve();
        assert_eq!(post.content(), "Rust");
        post.reject();
        assert_eq!(post.content(), "Rust");
    }
}
`,
      patch: [
        ['    fn approve(self: Box<Self>) -> Box<dyn State>;\n', '    fn approve(self: Box<Self>) -> Box<dyn State>;\n    fn reject(self: Box<Self>) -> Box<dyn State>;\n'],
        ['    fn approve(self: Box<Self>) -> Box<dyn State> { self }\n}\n\nimpl State for PendingReview {', '    fn approve(self: Box<Self>) -> Box<dyn State> { self }\n    fn reject(self: Box<Self>) -> Box<dyn State> { self }\n}\n\nimpl State for PendingReview {'],
        ['    fn approve(self: Box<Self>) -> Box<dyn State> { Box::new(Published {}) }\n}', '    fn approve(self: Box<Self>) -> Box<dyn State> { Box::new(Published {}) }\n    fn reject(self: Box<Self>) -> Box<dyn State> { Box::new(Draft {}) }\n}'],
        ['    fn content(&self, text: &str) -> String { text.to_string() }\n}', '    fn content(&self, text: &str) -> String { text.to_string() }\n    fn reject(self: Box<Self>) -> Box<dyn State> { self }\n}'],
        ['    fn content(&self) -> String {', '    fn reject(&mut self) {\n        if let Some(s) = self.state.take() { self.state = Some(s.reject()); }\n    }\n    fn content(&self) -> String {'],
      ],
    },
  },
};
