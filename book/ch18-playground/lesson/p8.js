// p8 (18.3): self: Box<Self>. A state takes itself by value and hands back the next state.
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
module.exports = {
  id: 'p8', brown: '18.3', title: 'self: Box<Self>: the state hands back the next state',
  focus: 'A draft that is sent for review becomes a different state. The state itself decides what comes next: its method takes the box by value (`self: Box<Self>`) and returns the next box.',
  hook: {
    id: 'h1', expect: { stdout: 'draft -> pending review\n' },
    code: r`trait State {
    fn request_review(&self) -> Box<dyn State>;
    fn label(&self) -> String;
}

struct Draft {}
struct PendingReview {}

impl State for Draft {
    fn request_review(&self) -> Box<dyn State> {
        Box::new(PendingReview {})
    }

    fn label(&self) -> String {
        String::from("draft")
    }
}

impl State for PendingReview {
    fn request_review(&self) -> Box<dyn State> {
        Box::new(PendingReview {})
    }

    fn label(&self) -> String {
        String::from("pending review")
    }
}

fn main() {
    let first: Box<dyn State> = Box::new(Draft {});
    let next = first.request_review();
    println!("{} -> {}", first.label(), next.label());
}
`,
    ask: 'Here the state hands back the next state with `&self`. `Draft` builds a new `PendingReview`. A state that stays the same, like `PendingReview`, has to build a whole new copy of itself. Could it give back the very same box instead? What would the method need to receive for that?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'draft\npending review\npending review\n' },
      code: STATES + r`
fn main() {
    let state: Box<dyn State> = Box::new(Draft {});
    println!("{}", state.label());
    let state = state.request_review();
    println!("{}", state.label());
    let state = state.request_review();
    println!("{}", state.label());
}
`,
      read: [
        '`self: Box<Self>` means: this method takes the box that holds the state, by value. The method owns the box, so `PendingReview` can give the same box back by writing `self`.',
        'After `state.request_review()` the old box is [[moved]]: it is gone, and the name `state` is free for the new box that came back. Nobody can use a stale state by mistake.',
        'The type `Draft` decides that review comes next, and `PendingReview` decides that it stays. The caller does not need to know the order of the states.',
      ],
      words: [
        ['moved', 'A value that has been given away, with its old name no longer usable. The same rule as for any value since chapter 4.'],
      ] },
    { id: 'w2', text: true,
      code: `line                                 owner of the old box     the new box

  let state = Box::new(Draft {})       state                    -
  state.request_review()   (Draft)     the method (moved in)    a new Box<PendingReview>
  state.request_review()   (Pending)   the method (moved in)    the same box, returned as self

fixed:      the old box is always given to the method and never used again
not fixed:  nothing: the labels printed are the same on every run
`,
      read: [
        'The middle column is the point: the method takes over the box. The caller keeps nothing of the old state.',
        'For `Draft` the new box is a new value. For `PendingReview` it is the same box handed back. Both fit `Box<dyn State>`.',
        'The `fixed` row says what is fixed: the old box is never used again.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'pending review\n' },
      code: STATES + r`
fn main() {
    let s: Box<dyn State> = Box::new(Draft {});
    let s = s.request_review();
    let s = s.request_review();
    println!("{}", s.label());
}
`,
      ask: 'What does this program print?',
      options: ['pending review', 'draft', 'It does not compile: `s` is used after it moved', 'published'], answer: 0,
      say: 'The first call turns the `Draft` into a `PendingReview`. The second call returns the same `PendingReview` box. Each `let s` is a new name for the box that came back, so nothing is used after a move.',
      twin: {
        id: 'q1t', expect: { stdout: 'green\n' },
        code: r`trait Light {
    fn next(self: Box<Self>) -> Box<dyn Light>;
    fn name(&self) -> String;
}

struct Red {}
struct Green {}

impl Light for Red {
    fn next(self: Box<Self>) -> Box<dyn Light> {
        Box::new(Green {})
    }

    fn name(&self) -> String {
        String::from("red")
    }
}

impl Light for Green {
    fn next(self: Box<Self>) -> Box<dyn Light> {
        self
    }

    fn name(&self) -> String {
        String::from("green")
    }
}

fn main() {
    let light: Box<dyn Light> = Box::new(Red {});
    let light = light.next();
    println!("{}", light.name());
}
`,
        ask: 'What does this program print?',
        options: ['green', 'red', 'It does not compile: `Green` returns `self` as a `Box<dyn Light>`', 'It prints nothing'], answer: 0,
        say: '`Red` hands back a `Green`. `Green` stays green by returning `self`: the box it received, which already is a `Box<Green>` and fits `Box<dyn Light>`.' } },
    { id: 'q2', expect: 'E0382',
      code: STATES + r`
fn main() {
    let s: Box<dyn State> = Box::new(Draft {});
    let next = s.request_review();
    println!("{} {}", s.label(), next.label());
}
`,
      ask: 'Does this program compile?',
      options: ['No: `request_review` took the box, so `s` was moved and cannot be used', 'Yes: it prints draft pending review', 'No: `Draft` does not implement `State`', 'Yes: `label` only borrows, so `s` is still usable'], answer: 0,
      say: '`self: Box<Self>` takes the box by value. After the call `s` is moved, and `s.label()` uses it again. This is the move rule from chapter 4 and the error is `E0382`. The new state is in `next`.' },
  ],
  rules: [
    '`self: Box<Self>` takes the box that holds the state, by value. The method can return the next state as a new box.',
    'A state that does not change returns `self`.',
    'After the call the old box is moved. Using it again is `E0382`.',
    'A value cannot be moved out of a field that sits behind `&mut self`. This is `E0507`.',
  ],
  codes: [
    '`E0382` = a value was used after it was moved to another place.',
    '`E0507` = a value was moved out from behind a reference. The reference only borrows it, so it cannot give it away.',
  ],
  bug: {
    id: 'b1', title: 'Moving the state out of the post', expect: 'E0507',
    brief: '`Post::request_review` should switch the post to the next state. The compiler says it cannot move `self.state` out from behind the reference. Read the error first. Pick the fix that keeps `main` working.',
    code: STATES + r`
struct Post {
    state: Box<dyn State>,
}

impl Post {
    fn new() -> Post {
        Post { state: Box::new(Draft {}) }
    }

    fn request_review(&mut self) {
        self.state = self.state.request_review();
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
    options: [
      { label: 'Change the method to `fn request_review(mut self)`', patch: [['fn request_review(&mut self) {', 'fn request_review(mut self) {']],
        why: 'The method would now own the whole post and drop it at the end. In `main`, `post.status()` would use a post that was moved, so the program would not compile.' },
      { label: 'Remove the assignment and write only `self.state.request_review();`', patch: [['self.state = self.state.request_review();', 'self.state.request_review();']],
        why: 'The call still moves `self.state` out from behind `&mut self`, so the same error stays. The returned box would also be thrown away.' },
      { label: 'Build the next state by hand: `self.state = Box::new(PendingReview {});`', patch: [['self.state = self.state.request_review();', 'self.state = Box::new(PendingReview {});']], expect: { stdout: 'pending review\n' }, correct: true,
        why: '[[Nothing is moved out of the field]]: a new box is written into it. It compiles, but now `Post` decides the next state, which was the job of the state.' },
      { label: 'Write `self.state = (*self.state).request_review();`', patch: [['self.state = self.state.request_review();', 'self.state = (*self.state).request_review();']],
        why: 'Stepping through the box with `*` still moves the value out of the field, and a `dyn` value cannot even be moved by value. The error is only different.' },
    ],
  },
  sum: {
    ask: 'In your own words: A state method written with `self: Box<Self>` takes the box of the state by value. What does that say about who owns the state, and why does it suit a method that returns the next state?',
    ref: 'self: Box<Self> means the method takes the box that holds the state by value, so the method owns it. It can return a new box for the next state, or return self when the state stays the same. After the call the old box is moved, so nobody can use a stale state. The state itself decides what comes next.',
    points: ['the method takes the box by value (it owns the state)', 'it returns the next state as a box, or self if it stays', 'the old state is moved and cannot be used again'],
  },
};
