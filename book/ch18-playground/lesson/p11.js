// p11 (18.3): states as types. A method that takes self by value rules out the old state. The compiler refuses a call in the wrong state.
const r = String.raw;
const TYPES = `struct Post {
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
        PendingReviewPost { content: self.content }
    }
}

impl PendingReviewPost {
    fn approve(self) -> Post {
        Post { content: self.content }
    }
}
`;
module.exports = {
  id: 'p11', brown: '18.3', title: 'States as types: the compiler checks the order',
  focus: 'The same post, with every state a type of its own: `DraftPost`, `PendingReviewPost`, `Post`. A method takes `self` by value and gives back the next type. A call that is wrong for the state does not compile.',
  hook: {
    id: 'h1', expect: { stdout: '[]\n' },
    code: r`trait State {
    fn content(&self, text: &str) -> String {
        String::new()
    }
}

struct Draft {}

impl State for Draft {}

struct Post {
    state: Box<dyn State>,
    content: String,
}

impl Post {
    fn content(&self) -> String {
        self.state.content(&self.content)
    }
}

fn main() {
    let post = Post { state: Box::new(Draft {}), content: String::from("Rust") };
    println!("[{}]", post.content());
}
`,
    ask: 'In the last part a caller can ask a draft for its content. It does not fail: it quietly gives an empty string. A caller who forgot the review steps would never notice. Could the compiler refuse the call `content()` on a draft, so the mistake cannot be written?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '[Rust]\n' },
      code: TYPES + r`
fn main() {
    let mut post = Post::new();
    post.add_text("Rust");
    let post = post.request_review();
    let post = post.approve();
    println!("[{}]", post.content());
}
`,
      read: [
        'Each state is a different type with its own methods. `content` exists only on `Post`, the published type. `add_text` exists only on `DraftPost`, and `approve` only on `PendingReviewPost`.',
        '`request_review(self)` and `approve(self)` take `self` by value. They consume the old value and return the next type, so the old state cannot be used again. This is the same moving idea as in the last parts, now checked by types.',
        'Each `let post = ...` makes a new `post` of the next type. The compiler now knows the order of the steps: a call that is wrong for the current state does not compile.',
      ],
      words: [] },
    { id: 'w2', text: true,
      code: `line                              type of post         methods it has

  let mut post = Post::new()        DraftPost            add_text, request_review
  post.add_text("Rust")             DraftPost            (the same type)
  post.request_review()             PendingReviewPost    approve
  post.approve()                    Post                 content

fixed:      a method exists only on the type where it makes sense
not fixed:  nothing: the order of the steps is the only order that compiles
`,
      read: [
        'Read the "type of post" column. It changes with each step that moves the post to the next state.',
        'Read the "methods it has" column: it is short at each step. This is what rules out a wrong call.',
        'The last rows say what is fixed: the method list follows the type, and the type follows the steps.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: 'E0599',
      code: TYPES + r`
fn main() {
    let mut post = Post::new();
    post.add_text("Rust");
    println!("[{}]", post.content());
}
`,
      ask: 'Does this program compile?',
      options: ['No: `content` exists only on `Post`, and `post` is a `DraftPost`', 'Yes: it prints an empty string, as in the last part', 'Yes: it prints [Rust]', 'No: `add_text` needs `self` by value'], answer: 0,
      say: 'A `DraftPost` has no `content` method, so the call does not compile. In the last part the same mistake compiled and gave an empty string. Here the compiler stops it. The error is `E0599`.',
      twin: {
        id: 'q1t', expect: 'E0599',
        code: r`struct Cart {
    items: u32,
}

struct PaidOrder {
    items: u32,
}

impl Cart {
    fn pay(self) -> PaidOrder {
        PaidOrder { items: self.items }
    }
}

impl PaidOrder {
    fn ship(&self) -> String {
        format!("shipping {} items", self.items)
    }
}

fn main() {
    let cart = Cart { items: 3 };
    println!("{}", cart.ship());
}
`,
        ask: 'Does this program compile?',
        options: ['No: `ship` exists only on `PaidOrder`, and `cart` is a `Cart`', 'Yes: it prints shipping 3 items', 'Yes: `ship` takes `&self`, so any value may call it', 'No: `pay` is never called, so the program is incomplete'], answer: 0,
        say: 'The rule again, in new code: the method list follows the type. `ship` is only on `PaidOrder`, so a `Cart` cannot call it.' } },
    { id: 'q2', expect: { stdout: '[Hi there]\n' },
      code: TYPES + r`
fn main() {
    let mut draft = Post::new();
    draft.add_text("Hi ");
    draft.add_text("there");
    let post = draft.request_review().approve();
    println!("[{}]", post.content());
}
`,
      ask: 'What does this program print?',
      options: ['[Hi there]', '[Hi ]', '[]', 'It does not compile: `draft` is used after it moved'], answer: 0,
      say: 'Both `add_text` calls run on the `DraftPost`. Then `request_review()` consumes `draft` and `approve()` consumes the result, so the final `Post` holds "Hi there". `draft` is not used after the move, so it compiles.' },
  ],
  rules: [
    'In the types version each state is its own type, with only the methods that make sense for it.',
    'A method with `self` by value consumes the old state and returns the next type.',
    'A call that is wrong for the current state is a compile error: no such method (`E0599`).',
    'Compare: with `dyn State` a wrong call can compile and do nothing. With types, the compiler refuses it.',
  ],
  codes: [
    '`E0599` = no method with that name on this type. In the types version it means the call is wrong for the current state.',
  ],
  bug: {
    id: 'b1', title: 'Publishing a draft', expect: 'E0599',
    brief: 'The post should be published, but this code skips the review. Read the error first, then pick the fix. Review must stay required.',
    code: TYPES + r`
fn main() {
    let mut post = Post::new();
    post.add_text("Rust");
    let post = post.approve();
    println!("[{}]", post.content());
}
`,
    options: [
      { label: 'Add an `approve` method to `DraftPost`', patch: [['    fn request_review(self) -> PendingReviewPost {', '    fn approve(self) -> Post {\n        Post { content: self.content }\n    }\n\n    fn request_review(self) -> PendingReviewPost {']],
        why: 'It compiles, but now a draft can be published without review. The whole point of the types was to make that impossible.' },
      { label: 'Write `post.approve().request_review()`', patch: [['let post = post.approve();', 'let post = post.approve().request_review();']],
        why: '`approve` is still called on the `DraftPost`, which does not have it. Changing what follows does not change the first call.' },
      { label: 'Build the published post by hand: `Post { content: post.content }`', patch: [['let post = post.approve();', 'let post = Post { content: post.content };']],
        why: 'It compiles, but it goes around the steps: anyone can do the same and publish without review. The types only help if every post goes through the methods.' },
      { label: 'Call `request_review` first, then `approve`', patch: [['let post = post.approve();', 'let post = post.request_review();\n    let post = post.approve();']], expect: { stdout: '[Rust]\n' }, correct: true,
        why: '[[Each step gives the next type]]: `request_review` turns the draft into a `PendingReviewPost`, which has `approve`. The compiler accepts only the right order.' },
    ],
  },
  sum: {
    ask: 'In your own words: In the version where a blog `Post` becomes a `DraftPost` or a `PendingReviewPost` type, each state is its own struct with its own methods. What changes compared with one `Post` holding a state object, and what does the compiler now refuse?',
    ref: 'When every state is its own type, each type has only the methods that make sense in that state, and a method takes self by value and returns the next type. So a call in the wrong state, like asking a draft for its content or approving it before review, is a compile error instead of a quiet wrong result. The cost is that the caller must use the new value after each step.',
    points: ['each state is a type with only its own methods', 'methods take self by value and return the next type', 'a wrong call for the state does not compile'],
  },
};
