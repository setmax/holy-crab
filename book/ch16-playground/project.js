// Chapter 16 mini-project (45 min, needs p3, p5, p8): "Parallel word count". Four steps, each with its own test box. Every starter carries the solved steps before it.
const HEAD = `use std::sync::mpsc;
use std::sync::{Arc, Mutex};
use std::thread;
`;
const WORDS_IN = `fn words_in(chunk: &str) -> usize {
    let mut count = 0;
    for _word in chunk.split_whitespace() {
        count += 1;
    }
    count
}`;
const BY_CHANNEL = `fn count_words(chunks: Vec<String>) -> usize {
    let (tx, rx) = mpsc::channel();

    for chunk in chunks {
        let tx = tx.clone();
        thread::spawn(move || {
            tx.send(words_in(&chunk)).unwrap();
        });
    }

    drop(tx);

    let mut total = 0;
    for count in rx {
        total += count;
    }
    total
}`;
const SHARED = `fn count_words_shared(chunks: Vec<String>) -> usize {
    let total = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();

    for chunk in chunks {
        let total = Arc::clone(&total);
        handles.push(thread::spawn(move || {
            let count = words_in(&chunk);
            *total.lock().unwrap() += count;
        }));
    }

    for h in handles {
        h.join().unwrap();
    }

    let sum = *total.lock().unwrap();
    sum
}`;
const chunks = (items) => `vec![${items.map((s) => `String::from("${s}")`).join(', ')}]`;

module.exports = {
  title: 'Parallel word count',
  intro: 'Count the words of many text pieces, one thread per piece, and add the counts. You do it twice: once with a [[channel]] and once with [[Arc and Mutex]], and then you check that both give the same answer. Four steps, each with its own test box. [[Do them in order]]: every step uses the ones before it.',
  steps: [
    {
      name: 'words_in', want: '2 passed',
      goal: 'Step 1 of 4. Write `words_in`: the number of words in one piece of text. Words are separated by spaces. This is plain code, no thread yet: the threads come next.\n\nReplace the `todo!()` line.',
      hint: 'Which loop goes over the words of a `&str`? What do you add to for each word? What does an empty text give?',
      starter: `fn words_in(chunk: &str) -> usize {
    todo!()
}

fn main() {
    println!("{}", words_in("a b c"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_words() {
        assert_eq!(words_in("a b c"), 3);
    }

    #[test]
    fn empty_is_zero() {
        assert_eq!(words_in(""), 0);
    }
}
`,
      patch: [['todo!()', 'let mut count = 0;\n    for _word in chunk.split_whitespace() {\n        count += 1;\n    }\n    count']],
    },
    {
      name: 'count_words_channel', want: '3 passed',
      goal: `Step 2 of 4. Write \`count_words\`: start one thread for each text piece. Each thread sends the number of words of its piece through a channel. Main adds up what arrives and gives back the total. No pieces means 0.\n\nReplace the \`todo!()\` line. \`words_in\` is given.`,
      hint: 'What does each thread need of its own? Which sender is left in main when the loop starts? What makes `for count in rx` stop?',
      starter: `${HEAD}
${WORDS_IN}

fn count_words(chunks: Vec<String>) -> usize {
    todo!()
}

fn main() {
    println!("{}", count_words(vec![String::from("a b"), String::from("c")]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn six_words() {
        let chunks = ${chunks(['a b', 'c d e', 'f'])};
        assert_eq!(count_words(chunks), 6);
    }

    #[test]
    fn no_chunks() {
        assert_eq!(count_words(Vec::new()), 0);
    }

    #[test]
    fn same_every_time() {
        let chunks = ${chunks(['a b', 'c'])};
        let again = ${chunks(['a b', 'c'])};
        assert_eq!(count_words(chunks), count_words(again));
    }
}
`,
      patch: [['todo!()', BY_CHANNEL.split('\n').slice(1, -1).map((l) => l.replace(/^    /, '    ')).join('\n').trimStart()]],
    },
    {
      name: 'count_words_shared', want: '3 passed',
      goal: `Step 3 of 4. Write \`count_words_shared\`: the same job, but without a channel. All threads add their count to one counter that is shared with \`Arc\` and \`Mutex\`. Join every thread, then give back the counter.\n\nReplace the \`todo!()\` line. The first two functions are given.`,
      hint: 'How does every thread own the counter? When do you read the total: before or after the threads are joined? When does the lock open again?',
      starter: `${HEAD}
${WORDS_IN}

${BY_CHANNEL}

fn count_words_shared(chunks: Vec<String>) -> usize {
    todo!()
}

fn main() {
    println!("{}", count_words_shared(vec![String::from("a b"), String::from("c")]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn six_words() {
        let chunks = ${chunks(['a b', 'c d e', 'f'])};
        assert_eq!(count_words_shared(chunks), 6);
    }

    #[test]
    fn no_chunks() {
        assert_eq!(count_words_shared(Vec::new()), 0);
    }

    #[test]
    fn same_every_time() {
        let chunks = ${chunks(['a b', 'c'])};
        let again = ${chunks(['a b', 'c'])};
        assert_eq!(count_words_shared(chunks), count_words_shared(again));
    }
}
`,
      patch: [['todo!()', SHARED.split('\n').slice(1, -1).join('\n').trimStart()]],
    },
    {
      name: 'both_agree', want: '3 passed',
      goal: 'Step 4 of 4. Write `both_agree`: take the pieces, run both versions, and give back `true` when they count the same number of words. Each version takes its own `Vec`, so clone the pieces once.\n\nReplace the `todo!()` line. The test box runs 20 pieces.',
      hint: 'Why can you not give the same `Vec` to both functions? What type does a comparison of two numbers give?',
      starter: `${HEAD}
${WORDS_IN}

${BY_CHANNEL}

${SHARED}

fn both_agree(chunks: Vec<String>) -> bool {
    todo!()
}

fn main() {
    println!("{}", both_agree(vec![String::from("a b"), String::from("c")]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn agree_on_six() {
        let chunks = ${chunks(['a b', 'c d e', 'f'])};
        assert!(both_agree(chunks));
    }

    #[test]
    fn agree_on_nothing() {
        assert!(both_agree(Vec::new()));
    }

    #[test]
    fn agree_on_twenty_chunks() {
        let mut chunks = Vec::new();
        for i in 0..20 {
            chunks.push(format!("word{} and more", i));
        }
        assert!(both_agree(chunks.clone()));
        assert_eq!(count_words(chunks), 60);
    }
}
`,
      patch: [['todo!()', 'let first = count_words(chunks.clone());\n    let second = count_words_shared(chunks);\n    first == second']],
    },
  ],
};
