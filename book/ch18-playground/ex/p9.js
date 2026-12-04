// p9 ladder: Option<Box<dyn State>>. take() moves the state out of the field, and the next state goes back in.
const r = String.raw;
const STATUS = `    fn status(&self) -> String {
        match &self.state {
            Some(s) => s.label(),
            None => String::from("none"),
        }
    }
`;
module.exports = {
  p9: {
    easy: {
      name: 'new_post_is_draft', want: '1 passed',
      goal: 'In `Post::new`, the field `state` is `None`, so a new post has no state. Change it so a new post starts as a draft. The draft must be in a box, and the field must hold it inside `Some`.',
      hint: 'What must the field hold, before anyone calls a method on the post? Which wrapper marks that a value is there?',
      starter: r`trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
    fn label(&self) -> String;
}

struct Draft {}
struct PendingReview {}

impl State for Draft {
    fn request_review(self: Box<Self>) -> Box<dyn State> { Box::new(PendingReview {}) }
    fn label(&self) -> String { String::from("draft") }
}

impl State for PendingReview {
    fn request_review(self: Box<Self>) -> Box<dyn State> { self }
    fn label(&self) -> String { String::from("pending review") }
}

struct Post {
    state: Option<Box<dyn State>>,
}

impl Post {
    fn new() -> Post {
        Post { state: None }
    }

    fn request_review(&mut self) {
        if let Some(s) = self.state.take() {
            self.state = Some(s.request_review());
        }
    }

${STATUS}}

fn main() {
    let mut post = Post::new();
    post.request_review();
    println!("{}", post.status());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn new_post_is_a_draft() {
        let post = Post::new();
        assert_eq!(post.status(), "draft");
    }
}
`,
      patch: [['        Post { state: None }', '        Post { state: Some(Box::new(Draft {})) }']],
    },
    hard: {
      name: 'take_and_put_back', want: '1 passed',
      goal: 'Write the bodies of `Post::request_review` and `Post::approve`, which are `todo!()` now. Each one moves the post to the next state. A draft that is approved stays a draft.',
      hint: 'What must the field hold again when the method returns?',
      starter: r`trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
    fn approve(self: Box<Self>) -> Box<dyn State>;
    fn label(&self) -> String;
}

struct Draft {}
struct PendingReview {}
struct Published {}

impl State for Draft {
    fn request_review(self: Box<Self>) -> Box<dyn State> { Box::new(PendingReview {}) }
    fn approve(self: Box<Self>) -> Box<dyn State> { self }
    fn label(&self) -> String { String::from("draft") }
}

impl State for PendingReview {
    fn request_review(self: Box<Self>) -> Box<dyn State> { self }
    fn approve(self: Box<Self>) -> Box<dyn State> { Box::new(Published {}) }
    fn label(&self) -> String { String::from("pending review") }
}

impl State for Published {
    fn request_review(self: Box<Self>) -> Box<dyn State> { self }
    fn approve(self: Box<Self>) -> Box<dyn State> { self }
    fn label(&self) -> String { String::from("published") }
}

struct Post {
    state: Option<Box<dyn State>>,
}

impl Post {
    fn new() -> Post {
        Post { state: Some(Box::new(Draft {})) }
    }

    fn request_review(&mut self) { todo!() }
    fn approve(&mut self) { todo!() }

${STATUS}}

fn main() {
    let mut post = Post::new();
    post.request_review();
    println!("{}", post.status());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn request_then_approve_moves_the_post() {
        let mut post = Post::new();
        post.request_review();
        assert_eq!(post.status(), "pending review");
        post.approve();
        assert_eq!(post.status(), "published");
    }
}
`,
      patch: [
        ['    fn request_review(&mut self) { todo!() }', '    fn request_review(&mut self) {\n        if let Some(s) = self.state.take() {\n            self.state = Some(s.request_review());\n        }\n    }'],
        ['    fn approve(&mut self) { todo!() }', '    fn approve(&mut self) {\n        if let Some(s) = self.state.take() {\n            self.state = Some(s.approve());\n        }\n    }'],
      ],
    },
  },
};
