// Chapter 17 mini-project (45 min, needs p1 to p5): "Job runner". Four steps, each with its own test box. Every starter carries the solved steps before it.
// Offline: a job is `fetch(name, ms)`, a fake download that sleeps. Every wait that decides an answer differs from its limit by 100 ms or more.
const HEAD = `use std::time::Duration;
use trpl::Either;
`;
const FETCH = `async fn fetch(name: String, ms: u64) -> String {
    trpl::sleep(Duration::from_millis(ms)).await;
    name
}`;
const FIRST_DONE = `fn first_done(a: (String, u64), b: (String, u64)) -> String {
    trpl::run(async {
        match trpl::race(fetch(a.0, a.1), fetch(b.0, b.1)).await {
            Either::Left(name) => name,
            Either::Right(name) => name,
        }
    })
}`;
const WITH_LIMIT = `fn with_limit(name: String, ms: u64) -> Result<String, ()> {
    trpl::run(async {
        match trpl::race(fetch(name, ms), trpl::sleep(Duration::from_millis(200))).await {
            Either::Left(done) => Ok(done),
            Either::Right(()) => Err(()),
        }
    })
}`;
const s = (t) => `String::from("${t}")`;

module.exports = {
  title: 'Job runner',
  intro: 'Run pretend downloads in four steps. A job is `fetch(name, ms)`: it waits `ms` milliseconds and gives back its name. You write the job, then take the first of two, then give up on a slow one, then run many jobs as [[tasks]] and collect their names. Each step has its own test box. [[Do them in order]]: every step uses the ones before it.',
  steps: [
    {
      name: 'fetch', want: '2 passed',
      goal: 'Step 1 of 4. Write `fetch`: an async function that waits for `ms` milliseconds with `trpl::sleep` and then gives back `name`. The `use` lines are given.\n\nReplace the `todo!()` line.',
      hint: 'Which call waits inside async code, and what must follow it? What does the function give back when the wait is over?',
      starter: `${HEAD}
async fn fetch(name: String, ms: u64) -> String {
    todo!()
}

fn main() {
    println!("{}", trpl::run(fetch(${s('a')}, 10)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_back_the_name() {
        let got = trpl::run(fetch(${s('a')}, 10));
        assert_eq!(got, "a");
    }

    #[test]
    fn waits_as_long_as_asked() {
        let got = trpl::run(async {
            trpl::race(fetch(${s('a')}, 300), trpl::sleep(Duration::from_millis(100))).await
        });
        match got {
            Either::Right(()) => {}
            Either::Left(_) => panic!("the job finished too early"),
        }
    }
}
`,
      patch: [['todo!()', 'trpl::sleep(Duration::from_millis(ms)).await;\n    name']],
    },
    {
      name: 'first_done', want: '2 passed',
      goal: 'Step 2 of 4. Write `first_done`: two jobs start together, and the function gives back the name of the job that finishes first. Each job is a pair (name, wait in milliseconds). The other job is dropped.\n\nReplace the `todo!()` line. `fetch` is given.',
      hint: 'Which function takes two futures and gives the first result? What comes back from it, and how do you get the name out of both cases?',
      starter: `${HEAD}
${FETCH}

fn first_done(a: (String, u64), b: (String, u64)) -> String {
    todo!()
}

fn main() {
    println!("{}", first_done((${s('slow')}, 300), (${s('fast')}, 30)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_fast_job_wins() {
        assert_eq!(first_done((${s('slow')}, 300), (${s('fast')}, 30)), "fast");
    }

    #[test]
    fn the_order_of_the_arguments_does_not_matter() {
        assert_eq!(first_done((${s('fast')}, 30), (${s('slow')}, 300)), "fast");
    }
}
`,
      patch: [['todo!()', FIRST_DONE.split('\n').slice(1, -1).join('\n').trimStart()]],
    },
    {
      name: 'with_limit', want: '2 passed',
      goal: 'Step 3 of 4. Write `with_limit`: run one job, but give up after 200 milliseconds. The answer is `Ok(name)` when the job was in time and `Err(())` when the time ran out.\n\nReplace the `todo!()` line. `fetch` and `first_done` are given.',
      hint: 'What does the job race against? Which side of the race means "in time"? What must each case be wrapped in?',
      starter: `${HEAD}
${FETCH}

${FIRST_DONE}

fn with_limit(name: String, ms: u64) -> Result<String, ()> {
    todo!()
}

fn main() {
    println!("{:?}", with_limit(${s('a')}, 20));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_quick_job_is_ok() {
        assert_eq!(with_limit(${s('a')}, 20), Ok(${s('a')}));
    }

    #[test]
    fn a_slow_job_is_an_error() {
        assert_eq!(with_limit(${s('b')}, 400), Err(()));
    }
}
`,
      patch: [['todo!()', WITH_LIMIT.split('\n').slice(1, -1).join('\n').trimStart()]],
    },
    {
      name: 'collect_all', want: '3 passed',
      goal: 'Step 4 of 4. Write `collect_all`: start one task for every job. Each task runs `fetch` and sends the name through a channel. Read until the channel is finished and give back all names, sorted. No jobs means an empty `Vec`.\n\nReplace the `todo!()` line. The first three functions are given.\n\nWhen it passes, remember the three words of this chapter: a [[b:thread]] is run by the operating system, a [[b:task]] is a future the runtime runs on a few threads, and a [[b:future]] is only a value until something awaits it.',
      hint: 'What does each task need of its own? What must be true of every sender before `recv` can give `None`? Does the order of arrival stay the same?',
      starter: `${HEAD}
${FETCH}

${FIRST_DONE}

${WITH_LIMIT}

fn collect_all(jobs: Vec<(String, u64)>) -> Vec<String> {
    todo!()
}

fn main() {
    println!("{:?}", collect_all(vec![(${s('b')}, 20), (${s('a')}, 10)]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn three_jobs_come_back_sorted() {
        let jobs = vec![(${s('c')}, 30), (${s('a')}, 120), (${s('b')}, 10)];
        assert_eq!(collect_all(jobs), vec!["a", "b", "c"]);
    }

    #[test]
    fn no_jobs_no_names() {
        assert_eq!(collect_all(Vec::new()), Vec::<String>::new());
    }

    #[test]
    fn one_job_one_name() {
        assert_eq!(collect_all(vec![(${s('x')}, 10)]), vec!["x"]);
    }
}
`,
      patch: [['todo!()', 'trpl::run(async {\n        let (tx, mut rx) = trpl::channel();\n\n        for (name, ms) in jobs {\n            let tx = tx.clone();\n            trpl::spawn_task(async move {\n                let done = fetch(name, ms).await;\n                tx.send(done).unwrap();\n            });\n        }\n\n        drop(tx);\n\n        let mut names = Vec::new();\n        loop {\n            match rx.recv().await {\n                Some(name) => names.push(name),\n                None => break,\n            }\n        }\n        names.sort();\n        names\n    })']],
    },
  ],
};
