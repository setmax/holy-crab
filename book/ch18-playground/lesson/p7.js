// p7 (18.3): the state pattern, first step: the post holds a Box<dyn State>. No Option yet.
const r = String.raw;
const POST = `trait State {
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

    fn add_text(&mut self, text: &str) {
        self.content.push_str(text);
    }

    fn status(&self) -> String {
        self.state.label()
    }

    fn content(&self) -> &str {
        ""
    }
}
`;
module.exports = {
  id: 'p7', brown: '18.3', title: 'The state pattern: the state is an object',
  focus: 'A blog post is a draft, then in review, then published. Instead of a text flag, the post holds a state object. Each state is its own type, and the post asks the state what to do.',
  hook: {
    id: 'h1', expect: { stdout: '[pubished] []\n' },
    code: r`struct Post {
    state: String,
    content: String,
}

impl Post {
    fn content(&self) -> String {
        if self.state == "published" {
            self.content.clone()
        } else {
            String::new()
        }
    }
}

fn main() {
    let mut post = Post { state: String::from("draft"), content: String::from("Hello") };
    post.state = String::from("pubished");
    println!("[{}] [{}]", post.state, post.content());
}
`,
    ask: 'The post keeps its state as text. The content should appear once the post is published. Look at what `main` writes. What does the program print, and why does the compiler say nothing? What would make a wrong state impossible to write?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'draft\n[]\n' },
      code: POST + r`
fn main() {
    let mut post = Post::new();
    println!("{}", post.status());
    post.add_text("Hello");
    println!("[{}]", post.content());
}
`,
      read: [
        'The trait `State` is the contract for every state. `Draft` is a struct with no fields: its only job is to be a state, and `label` says which one.',
        'The `Post` field is `Box<dyn State>`: a box holding some value whose type implements `State`. This is the [[state pattern]]: the post holds a [[state object]] and asks it questions, instead of comparing text.',
        '`Post::new` starts every post as a `Draft`. `add_text` fills the `content` field, but a draft shows no content, so `content()` gives an empty string for now.',
      ],
      words: [
        ['state pattern', 'A way to write code where an object holds a state object, and the behavior changes when the state object changes.'],
        ['state object', 'A small value (here a struct) that stands for one state. Each state is its own type.'],
      ] },
    { id: 'w2', text: true,
      code: `line in main               post.state holds     post.content    what the caller sees

  Post::new()                Box<Draft>           ""
  post.status()              Box<Draft>           ""              "draft"  (asked the state)
  post.add_text("Hello")     Box<Draft>           "Hello"
  post.content()             Box<Draft>           "Hello"         ""  (a draft shows nothing)

fixed:      the state starts as Draft and no line here changes it
not fixed:  nothing: the field type stays Box<dyn State>
`,
      read: [
        'Read the "post.state holds" column. It is always a box with a `Draft` in it: nothing in this program changes the state.',
        'The `content` column fills up with text, but the last column stays empty. The state decides what the caller sees, not the text.',
        'The last rows say what is fixed: the state field starts as `Draft` and stays that way.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'draft []\n' },
      code: POST + r`
fn main() {
    let mut post = Post::new();
    post.add_text("Rust is ");
    post.add_text("fun");
    println!("{} [{}]", post.status(), post.content());
}
`,
      ask: 'What does this program print?',
      options: ['draft []', 'draft [Rust is fun]', 'published [Rust is fun]', 'It does not compile: `Post` cannot hold a `Draft` as its state'], answer: 0,
      say: 'The text is stored in the post, but a draft shows no content: `content()` gives an empty string. The state is still `Draft`, so `status()` says "draft".',
      twin: {
        id: 'q1t', expect: { stdout: 'open []\n' },
        code: r`trait Stage {
    fn label(&self) -> String;
}

struct Open {}

impl Stage for Open {
    fn label(&self) -> String {
        String::from("open")
    }
}

struct Note {
    stage: Box<dyn Stage>,
    text: String,
}

impl Note {
    fn new() -> Note {
        Note { stage: Box::new(Open {}), text: String::new() }
    }

    fn write(&mut self, more: &str) {
        self.text.push_str(more);
    }

    fn stage(&self) -> String {
        self.stage.label()
    }

    fn shown(&self) -> &str {
        ""
    }
}

fn main() {
    let mut note = Note::new();
    note.write("hello");
    println!("{} [{}]", note.stage(), note.shown());
}
`,
        ask: 'What does this program print?',
        options: ['open []', 'open [hello]', 'It does not compile: `Note` has a field and a method both called `stage`', 'closed [hello]'], answer: 0,
        say: 'The same pattern with new names. The note starts in the `Open` stage and nothing changes it. `shown` gives an empty string while the stage is open, and a field and a method may share a name.' } },
    { id: 'q2', text: true,
      code: `struct Post {
    state: Box<dyn State>,
    content: String,
}`,
      ask: 'What does the field `state` hold?',
      options: ['A box holding some value whose type implements `State`', 'The text "draft" or "published"', 'A copy of the content of the post', 'A function that is called when the state changes'], answer: 0,
      say: 'The field holds a state object: a `Draft` today, other state types later. The `Box<dyn State>` type says only "some value that implements `State`". There is no text to mistype.' },
  ],
  rules: [
    'In the state pattern the post holds a state object: `Box<dyn State>`.',
    'Each state is its own type (a struct) that implements the trait `State`.',
    'The post asks the state what to do. It does not compare text.',
    'A new post starts in one state, here `Draft`.',
    '`E0308` = the value has a different type than the field asks for (here a bare `Draft` instead of a box).',
  ],
  codes: [
    '`E0308` = the types do not match. The field wants a `Box<dyn State>`, and a bare `Draft` is not one.',
  ],
  bug: {
    id: 'b1', title: 'A state without its box', expect: 'E0308',
    brief: 'The field must be able to hold any state later, not only `Draft`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`trait State {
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
}

impl Post {
    fn new() -> Post {
        Post { state: Draft {} }
    }
}

fn main() {
    let post = Post::new();
    println!("{}", post.state.label());
}
`,
    options: [
      { label: 'Change the field type to `Draft`', patch: [['state: Box<dyn State>,', 'state: Draft,']],
        why: 'It compiles, but the field could only ever hold a `Draft`. The next states (in review, published) would not fit. The field must stay able to hold any state.' },
      { label: 'Write `Box::new(Draft)` without the braces', patch: [['state: Draft {}', 'state: Box::new(Draft)']],
        why: '`Draft` was declared with braces, so a value needs them too: `Draft {}`. The bare name is not a value, and the compiler would complain about that.' },
      { label: 'Write `state: &Draft {}`', patch: [['state: Draft {}', 'state: &Draft {}']],
        why: 'A reference to a `Draft` is still not a `Box<dyn State>`. The types still do not match.' },
      { label: 'Write `state: Box::new(Draft {})`', patch: [['state: Draft {}', 'state: Box::new(Draft {})']], expect: { stdout: 'draft\n' }, correct: true,
        why: '[[The field expects a box]]. `Box::new(Draft {})` puts the `Draft` in a box, and a box holding a `Draft` fits `Box<dyn State>` because `Draft` implements `State`.' },
    ],
  },
  sum: {
    ask: 'In your own words: A blog `Post` can be a draft, in review, or published. In the state pattern, what does the `Post` hold in place of a text flag like "draft", and what does a new post start with?',
    ref: 'In the state pattern the post holds a state object instead of a text flag. Each state is its own type that implements a trait, and the post keeps it in a Box<dyn State> field and asks the state what to do. A new post starts in one state, the draft, and a wrong state cannot be mistyped because there is no text to get wrong.',
    points: ['the post holds a state object, not text', 'each state is its own type implementing a trait, held as Box<dyn State>', 'the post asks the state what to do'],
  },
};
