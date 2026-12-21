// p10 (18.3): approve and content. The state decides what the post shows. as_ref() looks inside the Option without moving it.
const r = String.raw;
const STATES = `trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
    fn approve(self: Box<Self>) -> Box<dyn State>;
    fn content(&self, text: &str) -> String {
        String::new()
    }
}

struct Draft {}
struct PendingReview {}
struct Published {}

impl State for Draft {
    fn request_review(self: Box<Self>) -> Box<dyn State> {
        Box::new(PendingReview {})
    }

    fn approve(self: Box<Self>) -> Box<dyn State> {
        self
    }
}

impl State for PendingReview {
    fn request_review(self: Box<Self>) -> Box<dyn State> {
        self
    }

    fn approve(self: Box<Self>) -> Box<dyn State> {
        Box::new(Published {})
    }
}

impl State for Published {
    fn request_review(self: Box<Self>) -> Box<dyn State> {
        self
    }

    fn approve(self: Box<Self>) -> Box<dyn State> {
        self
    }

    fn content(&self, text: &str) -> String {
        text.to_string()
    }
}
`;
const POST_HEAD = `
struct Post {
    state: Option<Box<dyn State>>,
    content: String,
}

impl Post {
    fn new() -> Post {
        Post { state: Some(Box::new(Draft {})), content: String::new() }
    }

    fn add_text(&mut self, text: &str) {
        self.content.push_str(text);
    }

    fn request_review(&mut self) {
        if let Some(s) = self.state.take() {
            self.state = Some(s.request_review());
        }
    }

    fn approve(&mut self) {
        if let Some(s) = self.state.take() {
            self.state = Some(s.approve());
        }
    }
`;
const POST = STATES + POST_HEAD + `
    fn content(&self) -> String {
        self.state.as_ref().unwrap().content(&self.content)
    }
}
`;
module.exports = {
  id: 'p10', brown: '18.3', title: 'approve and content: the state decides what shows',
  focus: 'The post shows its text only when published. Instead of the post asking "which state am I in?", the state answers: `content` has a default that gives an empty string, and `Published` overrides it.',
  hook: {
    id: 'h1', expect: { stdout: '[]\n[Hello]\n' },
    code: r`struct Post {
    content: String,
    published: bool,
}

impl Post {
    fn content(&self) -> String {
        if self.published {
            self.content.clone()
        } else {
            String::new()
        }
    }
}

fn main() {
    let mut post = Post { content: String::from("Hello"), published: false };
    println!("[{}]", post.content());
    post.published = true;
    println!("[{}]", post.content());
}
`,
    ask: 'A flag works while there are two cases. The real post has three states, and more may come. Every new state would mean one more check inside `Post::content`. Who should decide what the post shows, the `Post` or the state it holds?',
  },
  worked: [
    { id: 'w1', expect: { stdout: '[]\n[]\n[Rust]\n' },
      code: POST + r`
fn main() {
    let mut post = Post::new();
    post.add_text("Rust");
    println!("[{}]", post.content());
    post.request_review();
    println!("[{}]", post.content());
    post.approve();
    println!("[{}]", post.content());
}
`,
      read: [
        'The trait has a default `content` that gives an empty string. `Draft` and `PendingReview` do not write it, so they show nothing. Only `Published` overrides it and gives back the text it was handed.',
        '`Post::content` does not look at which state it is. It asks the state: `self.state.as_ref().unwrap().content(&self.content)`. [[as_ref]] looks at the `Option` without taking it: it gives an `Option` that holds a reference to the box, so the box stays in the field. `unwrap` then opens it.',
        '`approve` works like `request_review`: `Draft` stays a draft (it must be reviewed first), `PendingReview` becomes `Published`, and `Published` stays. A new state would only need a new struct and its `impl`.',
      ],
      words: [
        ['as_ref', 'A method of `Option`. It gives an `Option` that holds a reference to the inside, so nothing is moved out of the original.'],
      ] },
    { id: 'w2', text: true,
      code: `call                    state before        state after         content() shows

  add_text("Rust")        Draft               Draft               ""   (default method)
  request_review()        Draft               PendingReview       ""   (default method)
  approve()               PendingReview       Published           "Rust"  (Published's own)
  approve() again         Published           Published           "Rust"

fixed:      only Published writes its own content: every other state uses the default
not fixed:  nothing: the table follows from the code
`,
      read: [
        'Read the "after" column. Each call moves the state at most one step.',
        'The last column changes only when the state is `Published`: that is the one place that decides to show the text.',
        'The last rows say what is fixed: one state overrides the default, all others use it.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: '[Hi]\n' },
      code: POST + r`
fn main() {
    let mut post = Post::new();
    post.add_text("Hi");
    post.request_review();
    post.approve();
    post.approve();
    println!("[{}]", post.content());
}
`,
      ask: 'What does this program print?',
      options: ['[Hi]', '[]', 'It does not compile: `approve` is called twice', '[HiHi]'], answer: 0,
      say: 'The first `approve` makes the post `Published`. The second one finds `Published`, which returns `self`, so nothing changes. A published post shows its text: `[Hi]`.',
      twin: {
        id: 'q1t', expect: { stdout: '[]\n' },
        code: POST + r`
fn main() {
    let mut post = Post::new();
    post.add_text("Yo");
    post.approve();
    post.request_review();
    println!("[{}]", post.content());
}
`,
        ask: 'What does this program print?',
        options: ['[]', '[Yo]', 'It does not compile: `approve` is called before `request_review`', 'It panics: the post was not in review'], answer: 0,
        say: '`approve` on a `Draft` returns `self`: nothing changes. Then `request_review` makes it `PendingReview`, which shows the default empty string. The post never reached `Published`.' } },
    { id: 'q2', text: true,
      code: `trait State {
    fn content(&self, text: &str) -> String {
        String::new()
    }
}`,
      ask: 'Why does the default `content` method give an empty string?',
      options: ['Only `Published` overrides it, so every other state uses the default and shows nothing', 'Because a string cannot be built from a `&str` in a trait', 'Because the post must stay empty until the program ends', 'Because `content` takes `&self`, so it cannot read the text of the post'], answer: 0,
      say: 'A default method is what a type gets when it does not write its own. `Draft` and `PendingReview` do not, so they show nothing. `Published` writes its own and gives the text. The post never has to ask which state it is in.' },
  ],
  rules: [
    'The post asks the state: `self.state.as_ref().unwrap().content(...)`. The post does not check which state it is.',
    '`as_ref()` gives an `Option` that holds a reference, so the box stays in the field.',
    'A default method gives what most states do (here `""`). A state overrides it when it differs.',
    '`E0507` = a value was moved out from behind a reference, here `&self`. `as_ref()` borrows instead.',
  ],
  codes: [
    '`E0507` = something was moved out from behind a reference. A method with `&self` only borrows its fields, so it cannot give one away.',
  ],
  bug: {
    id: 'b1', title: 'Moving the state out from behind &self', expect: 'E0507',
    brief: '`Post::content` should ask the state what to show. The compiler says it cannot move `self.state` out from behind `&self`. Read the error first, then pick the fix. `content` must keep `&self`.',
    code: STATES + POST_HEAD + r`
    fn content(&self) -> String {
        self.state.unwrap().content(&self.content)
    }
}

fn main() {
    let mut post = Post::new();
    post.add_text("Rust");
    post.request_review();
    post.approve();
    println!("[{}]", post.content());
}
`,
    options: [
      { label: 'Write `self.state.take().unwrap()`', patch: [['self.state.unwrap()', 'self.state.take().unwrap()']],
        why: '`take()` needs `&mut self`, and `content` has `&self`. It would also empty the field every time the content is read.' },
      { label: 'Write `self.state.clone().unwrap()`', patch: [['self.state.unwrap()', 'self.state.clone().unwrap()']],
        why: 'A `Box<dyn State>` cannot be cloned here: `State` does not offer a copy. The compiler would reject this with another error.' },
      { label: 'Write `&self.state.unwrap()`', patch: [['self.state.unwrap()', '(&self.state).unwrap()']],
        why: 'Putting `&` in front of the field does not change what `unwrap` does: it still takes the `Option` by value, so the move out of the field is still refused.' },
      { label: 'Write `self.state.as_ref().unwrap()`', patch: [['self.state.unwrap()', 'self.state.as_ref().unwrap()']], expect: { stdout: '[Rust]\n' }, correct: true,
        why: '[[`as_ref()` borrows]] the box inside the `Option`, so nothing is moved out of the field. `unwrap` then opens the borrowed `Option`, and `content` keeps `&self`.' },
    ],
  },
  sum: {
    ask: 'In your own words: A blog `Post` asks its state for `content()`. The trait has a default `content` that returns an empty string, and only the `Published` state overrides it. What does `as_ref()` do to the `Option` field, without moving it?',
    ref: 'The post does not check its own state. It asks the state object: the trait has a default content method that gives an empty string, and only the Published state overrides it to give the text. So a draft and a post in review show nothing, and a published post shows its text. as_ref turns the Option field into an Option holding a reference, so the state can be read without moving it out.',
    points: ['the post asks the state; the state decides what to show', 'a default method gives the empty string, only Published overrides it', 'as_ref borrows the inside of the Option, so nothing is moved'],
  },
};
