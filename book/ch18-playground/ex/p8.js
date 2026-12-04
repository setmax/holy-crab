// p8 ladder: self: Box<Self>. A state takes its own box and hands back the next state.
const r = String.raw;
module.exports = {
  p8: {
    easy: {
      name: 'draft_request_review', want: '1 passed',
      goal: 'In `impl State for Draft`, write the body of `request_review`. It must give back a new `PendingReview` in a box. The signature is already written.',
      hint: 'What must a `PendingReview` be wrapped in so that it fits the return type `Box<dyn State>`? Which value does the method build?',
      starter: r`trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
    fn label(&self) -> String;
}

struct Draft {}
struct PendingReview {}

impl State for Draft {
    fn request_review(self: Box<Self>) -> Box<dyn State> {
        todo!()
    }

    fn label(&self) -> String {
        String::from("draft")
    }
}

impl State for PendingReview {
    fn request_review(self: Box<Self>) -> Box<dyn State> {
        self
    }

    fn label(&self) -> String {
        String::from("pending review")
    }
}

fn main() {
    let state: Box<dyn State> = Box::new(Draft {});
    println!("{}", state.label());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn draft_goes_to_review() {
        let draft: Box<dyn State> = Box::new(Draft {});
        let next = draft.request_review();
        assert_eq!(next.label(), "pending review");
    }
}
`,
      patch: [['        todo!()', '        Box::new(PendingReview {})']],
    },
    hard: {
      name: 'review_approve_reject', want: '4 passed',
      goal: 'The trait `State` has `request_review`, `approve` and `reject`. Four bodies are `todo!()` now. The rules: a draft asks for review and becomes pending review. A pending review is approved to published, or rejected back to a draft. A published post never changes. The tests walk the states on plain `Box<dyn State>` values.',
      hint: 'For each `todo!()`, what is the state after that call? In which states does a call change nothing?',
      starter: r`trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
    fn approve(self: Box<Self>) -> Box<dyn State>;
    fn reject(self: Box<Self>) -> Box<dyn State>;
    fn label(&self) -> String;
}

struct Draft {}
struct PendingReview {}
struct Published {}

impl State for Draft {
    fn request_review(self: Box<Self>) -> Box<dyn State> { Box::new(PendingReview {}) }
    fn approve(self: Box<Self>) -> Box<dyn State> { self }
    fn reject(self: Box<Self>) -> Box<dyn State> { self }
    fn label(&self) -> String { String::from("draft") }
}

impl State for PendingReview {
    fn request_review(self: Box<Self>) -> Box<dyn State> { self }
    fn approve(self: Box<Self>) -> Box<dyn State> { todo!() }
    fn reject(self: Box<Self>) -> Box<dyn State> { todo!() }
    fn label(&self) -> String { String::from("pending review") }
}

impl State for Published {
    fn request_review(self: Box<Self>) -> Box<dyn State> { todo!() }
    fn approve(self: Box<Self>) -> Box<dyn State> { self }
    fn reject(self: Box<Self>) -> Box<dyn State> { todo!() }
    fn label(&self) -> String { String::from("published") }
}

fn main() {
    let state: Box<dyn State> = Box::new(Draft {});
    println!("{}", state.label());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn draft_goes_to_review_then_published() {
        let first: Box<dyn State> = Box::new(Draft {});
        assert_eq!(first.label(), "draft");
        let second = first.request_review();
        assert_eq!(second.label(), "pending review");
        let third = second.approve();
        assert_eq!(third.label(), "published");
    }

    #[test]
    fn rejected_review_goes_back_to_draft() {
        let first: Box<dyn State> = Box::new(Draft {});
        let second = first.request_review();
        let third = second.reject();
        assert_eq!(third.label(), "draft");
    }

    #[test]
    fn published_stays_published() {
        let done: Box<dyn State> = Box::new(Published {});
        let again = done.request_review();
        assert_eq!(again.label(), "published");
        let rejected = again.reject();
        assert_eq!(rejected.label(), "published");
    }

    #[test]
    fn draft_cannot_be_approved() {
        let first: Box<dyn State> = Box::new(Draft {});
        let same = first.approve();
        assert_eq!(same.label(), "draft");
    }
}
`,
      patch: [
        ['    fn approve(self: Box<Self>) -> Box<dyn State> { todo!() }\n    fn reject(self: Box<Self>) -> Box<dyn State> { todo!() }', '    fn approve(self: Box<Self>) -> Box<dyn State> { Box::new(Published {}) }\n    fn reject(self: Box<Self>) -> Box<dyn State> { Box::new(Draft {}) }'],
        ['    fn request_review(self: Box<Self>) -> Box<dyn State> { todo!() }\n    fn approve(self: Box<Self>) -> Box<dyn State> { self }\n    fn reject(self: Box<Self>) -> Box<dyn State> { todo!() }', '    fn request_review(self: Box<Self>) -> Box<dyn State> { self }\n    fn approve(self: Box<Self>) -> Box<dyn State> { self }\n    fn reject(self: Box<Self>) -> Box<dyn State> { self }'],
      ],
    },
  },
};
