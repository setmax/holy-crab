// p10 ladder: one easy fill (this part is read-heavy: no medium, no hard).
const r = String.raw;
module.exports = {
  p10: {
    easy: {
      name: 'ready_with_polls', want: '1 passed',
      goal: 'The future `Countdown` is done when no steps are left, but it answers with a placeholder. Fill in the value it gives with `Poll::Ready`: the number of times it has been asked. {{early:pin-unpin}}',
      hint: 'Which field counts the calls? Which line of `poll` adds one to it? What should the finished future hand back?',
      starter: r`use std::future::Future;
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
            Poll::Ready(todo!())
        } else {
            self.steps_left -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

fn main() {
    let polls = trpl::run(Countdown { steps_left: 3, polls: 0 });
    println!("polls {}", polls);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_every_poll() {
        let polls = trpl::run(Countdown { steps_left: 3, polls: 0 });
        assert_eq!(polls, 4);
    }
}
`,
      patch: [['Poll::Ready(todo!())', 'Poll::Ready(self.polls)']],
    },
  },
};
