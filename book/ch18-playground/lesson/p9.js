// p9 (18.3): Option<Box<dyn State>> and take(): move the state out and put the next one back.
const r = String.raw;
const STATES = `trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
    fn label(&self) -> String;
}

struct Draft {}
struct PendingReview {}

impl State for Draft {
    fn request_review(self: Box<Self>) -> Box<dyn State> {
        Box::new(PendingReview {})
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
`;
const STATUS = `    fn status(&self) -> String {
        match &self.state {
            Some(s) => s.label(),
            None => String::from("none"),
        }
    }
`;
const POST = STATES + `
struct Post {
    state: Option<Box<dyn State>>,
}

impl Post {
    fn new() -> Post {
        Post { state: Some(Box::new(Draft {})) }
    }

    fn request_review(&mut self) {
        if let Some(s) = self.state.take() {
            self.state = Some(s.request_review());
        }
    }

` + STATUS + `}
`;
module.exports = {
  id: 'p9', brown: '18.3', title: 'Option and take(): moving the state out of the post',
  focus: 'A field behind `&mut self` cannot give its value away. An `Option` field can: `take()` moves the value out and leaves `None` in its place. The post puts the next state back right after.',
  hook: {
    id: 'h1', expect: { stdout: 'pending review\n' },
    code: STATES + r`
struct Post {
    state: Box<dyn State>,
}

impl Post {
    fn new() -> Post {
        Post { state: Box::new(Draft {}) }
    }

    fn request_review(&mut self) {
        self.state = Box::new(PendingReview {});
    }

    fn status(&self) -> String {
        self.state.label()
    }
}

fn main() {
    let mut post = Post::new();
    post.request_review();
    println!("{}", post.status());
}
`,
    ask: 'This `Post` works, but it builds `PendingReview` by hand: the post decides the next state, not the state. We want `self.state = self.state.request_review()`, and the compiler refused to move the box out of the field. A field must always hold something. What kind of type could let the field be empty for a moment, while the state is away being changed?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'draft\npending review\npending review\n' },
      code: POST + r`
fn main() {
    let mut post = Post::new();
    println!("{}", post.status());
    post.request_review();
    println!("{}", post.status());
    post.request_review();
    println!("{}", post.status());
}
`,
      read: [
        'The field is now `Option<Box<dyn State>>`: `Some(box)` normally, `None` for a moment. `Post::new` starts with `Some(Box::new(Draft {}))`.',
        '`self.state.take()` moves the value out of the field and leaves `None` there. That is allowed even behind `&mut self`, because `take()` swaps `None` in through the reference, so nothing is moved out of the borrow. The field is filled again right after. [[take]] gives back an `Option`, so `if let Some(s)` opens it.',
        'Then `s.request_review()` consumes the box and returns the next one, and `self.state = Some(...)` puts it back. `status` looks at the field with `match &self.state` and does not take anything.',
      ],
      words: [
        ['take', 'A method of `Option`. It moves the value out, gives it back as an `Option`, and leaves `None` in the place it came from.'],
      ] },
    { id: 'w2', text: true,
      code: `step in request_review                      self.state          s

  start                                       Some(Draft)         -
  self.state.take()                           None                Some(Draft) opened by if let
  s.request_review()                          None                consumed, a PendingReview comes back
  self.state = Some(next)                     Some(PendingReview) gone

fixed:      the field holds a Some before and after the method, and None only in the middle
not fixed:  nothing: no card here asks what a caller could see in the middle
`,
      read: [
        'Read the middle column from top to bottom. The field is empty only between `take()` and the assignment.',
        'Nothing else can look at `self.state` during that time, because the method has `&mut self`.',
        'The last rows say what is fixed: the field is full before and after the method.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'pending review\n' },
      code: POST + r`
fn main() {
    let mut post = Post::new();
    post.request_review();
    println!("{}", post.status());
}
`,
      ask: 'What does this program print?',
      options: ['pending review', 'none', 'draft', 'It does not compile: `take` leaves the field empty'], answer: 0,
      say: '`take()` empties the field for a moment. The state `Draft` is turned into `PendingReview` and put back with `Some(...)`. So the field is full again and `status` says "pending review".',
      twin: {
        id: 'q1t', expect: { stdout: 'Some(5) None\n' },
        code: r`fn main() {
    let mut slot = Some(5);
    let got = slot.take();
    println!("{:?} {:?}", got, slot);
}
`,
        ask: 'What does this program print?',
        options: ['Some(5) None', 'Some(5) Some(5)', 'None Some(5)', 'None None'], answer: 0,
        say: '`take()` gives back what was in the `Option` and leaves `None` behind. So `got` holds `Some(5)` and `slot` is `None`.' } },
    { id: 'q2', expect: { stdout: 'none\n' },
      code: STATES + r`
struct Post {
    state: Option<Box<dyn State>>,
}

impl Post {
    fn new() -> Post {
        Post { state: Some(Box::new(Draft {})) }
    }

    fn request_review(&mut self) {
        if let Some(s) = self.state.take() {
            let next = s.request_review();
        }
    }

` + STATUS + r`}

fn main() {
    let mut post = Post::new();
    post.request_review();
    println!("{}", post.status());
}
`,
      ask: 'This `request_review` calls `take()` but never puts a state back. What does the program print?',
      options: ['none', 'draft', 'pending review', 'It does not compile: the state must be put back'], answer: 0,
      say: '`take()` leaves `None` in the field, and nothing writes `Some(...)` back. The program compiles, and `status` finds `None` and prints "none". Forgetting to put the next state back is a bug the compiler does not see.' },
  ],
  rules: [
    'The state field is `Option<Box<dyn State>>`: `Some(state)` normally.',
    '`take()` moves the value out of the `Option` and leaves `None`. It works even behind `&mut self`.',
    'Put the next state back right away: `self.state = Some(next)`.',
    '`E0599` = no method with that name on this type. Methods of the state are not methods of the `Option` that holds it.',
  ],
  codes: [
    '`E0599` = the type has no such method. Here the field is an `Option`, and `request_review` belongs to the state inside it.',
  ],
  bug: {
    id: 'b1', title: 'A state method called on the Option', expect: 'E0599',
    brief: '`Post::request_review` should switch the post to the next state. The field is an `Option` now. Read the error first, then pick the fix.',
    code: STATES + r`
struct Post {
    state: Option<Box<dyn State>>,
}

impl Post {
    fn new() -> Post {
        Post { state: Some(Box::new(Draft {})) }
    }

    fn request_review(&mut self) {
        self.state = Some(self.state.request_review());
    }

` + STATUS + r`}

fn main() {
    let mut post = Post::new();
    post.request_review();
    println!("{}", post.status());
}
`,
    options: [
      { label: 'Write `self.state.unwrap().request_review()` inside `Some(...)`', patch: [['Some(self.state.request_review())', 'Some(self.state.unwrap().request_review())']],
        why: '`unwrap` takes the `Option` by value, and the field sits behind `&mut self`. The compiler would refuse to move it out of the field. `take()` is the way to do it.' },
      { label: 'Open the field with `if let Some(s) = self.state` and use `s`', patch: [['self.state = Some(self.state.request_review());', 'if let Some(s) = self.state {\n            self.state = Some(s.request_review());\n        }']],
        why: 'Opening the field this way moves the box out of it, which is not allowed behind `&mut self`. Without `take()` the move is still refused.' },
      { label: 'Use `take()` and `if let`, then put the next state back', patch: [['self.state = Some(self.state.request_review());', 'if let Some(s) = self.state.take() {\n            self.state = Some(s.request_review());\n        }']], expect: { stdout: 'pending review\n' }, correct: true,
        why: '[[`take()` moves the state out and leaves `None`]], `if let` opens it, and the next state is written back into the field. Nothing is moved out of a borrow.' },
      { label: 'Keep the line, but write `Some` around the receiver: `Some(self.state).request_review()`', patch: [['self.state.request_review()', '(Some(self.state)).request_review()']],
        why: 'Wrapping the field in `Some` again does not help: it is still an `Option`, which has no `request_review`. The method belongs to the state inside.' },
    ],
  },
  sum: {
    ask: 'In your own words: The blog `Post` keeps its state in an `Option` field named `state`, so the field can be empty. What does `take()` do to that field, and why must the post put the next state back as `Some(next)`?',
    ref: 'The state sits in an Option field so that it can be moved out of the post even behind &mut self. take() moves the value out of the Option and leaves None in its place, so the field is None until the next state is put back. The post then calls the state method on the box that came out, which returns the next state, and writes it back as Some(next).',
    points: ['the field is an Option so a value can be moved out', 'take() moves the value out and leaves None', 'the next state is put back as Some(next)'],
  },
};
