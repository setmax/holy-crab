// p10 (17.5): the Future trait and poll. A read-heavy part: one given hand-written future, no bug card, one easy fill. Pin<&mut Self> carries the early note (map: pin-unpin).
const r = String.raw;
module.exports = {
  id: 'p10', brown: '17.5', title: 'poll: how the runtime asks "are you done?"', noBug: true, ladder: ['easy'],
  focus: 'Under async and await a future is a value with one method, poll. The runtime calls poll again and again. It answers Poll::Ready(value) when it is done, or Poll::Pending when it is not.',
  hook: {
    id: 'h1', expect: { stdout: 'polls 3\n' },
    code: r`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll};

struct Countdown {
    steps_left: u32,
    polls: u32,
}

impl Future for Countdown {
    type Output = u32;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<u32> {
        self.polls += 1;
        if self.steps_left == 0 {
            Poll::Ready(self.polls)
        } else {
            self.steps_left -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

fn main() {
    let polls = trpl::run(Countdown { steps_left: 2, polls: 0 });
    println!("polls {}", polls);
}
`,
    ask: 'This is a future written by hand, with no `async` at all: it is a struct with a method called `poll`, and `trpl::run` is given the struct. You do not have to write code like this. The runtime calls `poll` again and again until it hears "done". Three lines are given, so take them as they are: `type Output = u32;` says what the finished future hands back (a `u32`); `Poll::Ready(x)` means "done, here is the value" and `Poll::Pending` means "not yet"; `cx` is a handle the runtime passes in, and `cx.waker().wake_by_ref()` asks the runtime to call `poll` again. `Countdown` says "not yet" twice. How many times was `poll` called? {{early:pin-unpin}}',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'poll 1: not ready\npoll 2: ready\nresult 2\n' },
      code: r`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll};

struct Countdown {
    steps_left: u32,
    polls: u32,
}

impl Future for Countdown {
    type Output = u32;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<u32> {
        self.polls += 1;
        if self.steps_left == 0 {
            println!("poll {}: ready", self.polls);
            Poll::Ready(self.polls)
        } else {
            println!("poll {}: not ready", self.polls);
            self.steps_left -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

fn main() {
    let result = trpl::run(Countdown { steps_left: 1, polls: 0 });
    println!("result {}", result);
}
`,
      read: [
        'The trait [[Future]] has one method that matters: `poll`. It gives back a [[Poll]], an enum with two cases: `Poll::Ready(value)` when the future is done, and `Poll::Pending` when it is not. {{early:pin-unpin}}',
        '`type Output = u32` says what the future produces once it is done. Here it is the number of polls. The runtime keeps calling `poll`, and the call that returns `Poll::Ready(value)` is the last one: `value` is what `.await` gives you.',
        'Before a future says `Pending` it has to arrange for the runtime to ask again. That is what `cx.waker().wake_by_ref()` does: it tells the runtime "call me again soon". Without that line the runtime would wait forever.',
      ],
      words: [
        ['Future', 'The trait every future implements. Its one method is `poll`. An `async` block or `async fn` becomes a value of this kind for you.'],
        ['Poll', 'The answer of `poll`: `Poll::Ready(value)` means done, `Poll::Pending` means not yet, ask me again.'],
      ] },
    { id: 'w2', text: true,
      code: `std::future::Future (the std library, simplified)

  trait Future {
      type Output;
      fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output>;
  }

  enum Poll<T> { Ready(T), Pending }

the runtime, for Countdown { steps_left: 1 }:

  call 1:  poll -> Pending         (steps_left was 1, now 0, asked to be woken)
  call 2:  poll -> Ready(2)        (done: .await gives 2)

fixed:      two calls, and the result is 2  (the runtime stops at Ready)
not fixed:  nothing in this card: the runtime decides when to call
`,
      read: [
        'This is the real trait, shortened. `Poll<T>` has one case for "here is the value" and one for "not yet". That is all a runtime needs to know about a future. {{early:pin-unpin}}',
        'The runtime calls `poll`, you never call it yourself. Writing `.await` in async code is how you let the runtime do it for you.',
        'The `fixed` row says what is fixed: the number of calls follows from the code, and the runtime always stops at the first `Ready`.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'polls 5\n' },
      code: r`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll};

struct Countdown {
    steps_left: u32,
    polls: u32,
}

impl Future for Countdown {
    type Output = u32;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<u32> {
        self.polls += 1;
        if self.steps_left == 0 {
            Poll::Ready(self.polls)
        } else {
            self.steps_left -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

fn main() {
    let polls = trpl::run(Countdown { steps_left: 4, polls: 0 });
    println!("polls {}", polls);
}
`,
      ask: 'What does this program print? {{early:pin-unpin}}',
      options: ['polls 5', 'polls 4', 'polls 1', 'The program never finishes: the runtime does not call poll again'], answer: 0,
      say: 'The future answers `Pending` four times, once for each step that was left, and `Ready` on the fifth call. So `poll` was called 5 times and the future returns that number. The waker line makes the runtime come back every time.',
      twin: {
        id: 'q1t', expect: { stdout: 'polls 2\n' },
        code: r`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll};

struct Wait {
    todo: u32,
    asked: u32,
}

impl Future for Wait {
    type Output = u32;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<u32> {
        self.asked += 1;
        if self.todo == 0 {
            Poll::Ready(self.asked)
        } else {
            self.todo -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

fn main() {
    let asked = trpl::run(Wait { todo: 1, asked: 0 });
    println!("polls {}", asked);
}
`,
        ask: 'What does this program print? {{early:pin-unpin}}',
        options: ['polls 2', 'polls 1', 'polls 3', 'The program never finishes: the runtime does not call poll again'], answer: 0,
        say: 'One step is left, so the first call says `Pending` and the second one says `Ready(2)`. Two polls.' } },
    { id: 'q2', text: true,
      code: `a future's poll method returns Poll::Pending

what does that mean for the runtime?`,
      ask: 'Which sentence is right?',
      options: ['The future is not done yet: the runtime asks again later, after the waker says so', 'The future failed: the runtime stops the program', 'The future is done: the value comes next', 'The future was dropped: the runtime forgets it'], answer: 0,
      say: '`Pending` means "not yet". The future has told the waker how to call it again, and the runtime asks once it is woken. `Ready(value)` is the answer that means done, and only then does `.await` give a value.' },
  ],
  rules: [
    'Under `async` and `await` a future is a value that implements the trait [[Future]]. Its method is `poll`.',
    '`poll` gives back `Poll::Ready(value)` when the future is done, or `Poll::Pending` when it is not.',
    'The runtime calls `poll`; you do not. `.await` lets the runtime do it for you.',
    'A future that answers `Pending` must tell the waker to call it again, or the runtime never comes back.',
  ],
  codes: [],
  sum: {
    ask: 'In your own words: what does poll do, what can it answer, and who calls it?',
    ref: 'poll is the one method of the Future trait. The runtime calls it to ask the future whether it is done. The future answers Poll::Ready(value) when it is done, and the value is what .await gives back, or Poll::Pending when it is not done yet. Before a future says Pending it arranges for the waker to tell the runtime to call poll again.',
    points: ['poll is the method of the Future trait that the runtime calls to ask if it is done', 'Poll::Ready(value) means done with a value, Poll::Pending means not yet', 'a pending future uses the waker so the runtime asks again'],
  },
};
