// p11 ladder: states as types. Each state is its own struct, and a method takes self and returns the next type.
const r = String.raw;
module.exports = {
  p11: {
    easy: {
      name: 'draft_to_review_type', want: '1 passed',
      goal: 'In `impl DraftPost`, write the body of `request_review`, which is `todo!()` now. It takes `self`, and gives back a `PendingReviewPost` that keeps the same text in `content`.',
      hint: 'Which field holds the text the draft already has? What must the new value be built from, so that the text is kept?',
      starter: r`struct Post {
    content: String,
}

struct DraftPost {
    content: String,
}

struct PendingReviewPost {
    content: String,
}

// Post is the blog post. Post::new() gives back a DraftPost: a new post starts as a draft.
impl Post {
    fn new() -> DraftPost {
        DraftPost { content: String::new() }
    }

    fn content(&self) -> &str {
        &self.content
    }
}

impl DraftPost {
    fn add_text(&mut self, text: &str) {
        self.content.push_str(text);
    }

    fn request_review(self) -> PendingReviewPost {
        todo!()
    }
}

impl PendingReviewPost {
    fn approve(self) -> Post {
        Post { content: self.content }
    }
}

fn main() {
    let mut draft = Post::new();
    draft.add_text("Rust");
    let review = draft.request_review();
    println!("[{}]", review.content);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn review_keeps_the_text() {
        let mut draft = Post::new();
        draft.add_text("Rust");
        let review = draft.request_review();
        assert_eq!(review.content, "Rust");
    }
}
`,
      patch: [['        todo!()', '        PendingReviewPost { content: self.content }']],
    },
    hard: {
      name: 'draft_to_post_by_types', want: '1 passed',
      goal: 'Write the two methods that are `todo!()` now. `DraftPost::request_review` takes `self` and gives back a `PendingReviewPost` with the same text. `PendingReviewPost::approve` takes `self` and gives back a `Post` with the same text. The tests call `content` only on the final `Post`.',
      hint: 'Which method takes the old value and returns the type for the next step? What must the new value be built from, so that the text is kept?',
      starter: r`struct Post {
    content: String,
}

struct DraftPost {
    content: String,
}

struct PendingReviewPost {
    content: String,
}

// Post is the blog post. Post::new() gives back a DraftPost: a new post starts as a draft.
impl Post {
    fn new() -> DraftPost {
        DraftPost { content: String::new() }
    }

    fn content(&self) -> &str {
        &self.content
    }
}

impl DraftPost {
    fn add_text(&mut self, text: &str) {
        self.content.push_str(text);
    }

    fn request_review(self) -> PendingReviewPost {
        todo!()
    }
}

impl PendingReviewPost {
    fn approve(self) -> Post {
        todo!()
    }
}

fn main() {
    let mut draft = Post::new();
    draft.add_text("Hi");
    let post = draft.request_review().approve();
    println!("[{}]", post.content());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn draft_goes_through_review_to_post() {
        let mut draft = Post::new();
        draft.add_text("Hi ");
        draft.add_text("there");
        let post = draft.request_review().approve();
        assert_eq!(post.content(), "Hi there");
    }
}
`,
      patch: [
        ['    fn request_review(self) -> PendingReviewPost {\n        todo!()', '    fn request_review(self) -> PendingReviewPost {\n        PendingReviewPost { content: self.content }'],
        ['    fn approve(self) -> Post {\n        todo!()', '    fn approve(self) -> Post {\n        Post { content: self.content }'],
      ],
    },
  },
};
