// Build ladder per part: easy, medium, hard. p3, p4, p7, p8, p10 have medium and hard only (the easy rung was cut 2026-11-12; restored in p1, p2, p5, p6, p9, see parked/ch13-cuts.js). Tests FAIL on the starter, PASS on the solution. `want` = text the test output must contain.
module.exports = {
  p1: {
    easy: {
      name: 'triple',
      want: '1 passed',
      goal: 'triple should give 3 times its input. The closure `mul` is not written yet. Write it so that it uses `times`, then the test passes.',
      hint: 'What goes between the two bars to name the input? What does the body do with the input and with times?',
      starter: `fn triple(n: i32) -> i32 {
    let times = 3;
    let mul = todo!();
    mul(n)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn triples_four() {
        assert_eq!(triple(4), 12);
    }
}
`,
      patch: [['todo!()', '|x| x * times']],
    },
    medium: {
      name: 'bill',
      want: '2 passed',
      goal: 'bill adds the fee to every price and returns the total. Write the closure that adds the fee, then use it in the loop. Make both tests pass.',
      hint: 'What does the closure need from bill that is not in its input? Which loop already visits every price?',
      starter: `fn bill(prices: &[i32], fee: i32) -> i32 {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_fee() {
        assert_eq!(bill(&[10, 20], 2), 34);
    }

    #[test]
    fn empty_is_zero() {
        assert_eq!(bill(&[], 5), 0);
    }
}
`,
      patch: [['    todo!()\n', '    let charge = |p| p + fee;\n    let mut total = 0;\n    for p in prices {\n        total += charge(*p);\n    }\n    total\n']],
    },
    hard: {
      name: 'ticket',
      want: '3 passed',
      goal: 'ticket builds one line: "<name> – <seat> (<gate>)". Use "guest" when there is no name, "standing" when there is no seat, and "main gate" when there is no gate. Build each fallback only when it is needed. Make the three tests pass.',
      hint: 'There are three fallbacks. Which call builds a fallback only when its value is None?',
      starter: `fn ticket(name: Option<String>, seat: Option<String>, gate: Option<String>) -> String {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn named_with_everything() {
        assert_eq!(ticket(Some(String::from("Ana")), Some(String::from("12")), Some(String::from("north"))), "Ana – 12 (north)");
    }

    #[test]
    fn guest_with_a_seat() {
        assert_eq!(ticket(None, Some(String::from("12")), None), "guest – 12 (main gate)");
    }

    #[test]
    fn named_without_a_seat() {
        assert_eq!(ticket(Some(String::from("Ana")), None, Some(String::from("north"))), "Ana – standing (north)");
    }
}
`,
      patch: [['    todo!()\n', '    let who = name.unwrap_or_else(|| String::from("guest"));\n    let where_ = seat.unwrap_or_else(|| String::from("standing"));\n    let door = gate.unwrap_or_else(|| String::from("main gate"));\n    format!("{} – {} ({})", who, where_, door)\n']],
    },
  },
  p2: {
    easy: {
      name: 'count_letters',
      want: '1 passed',
      goal: 'count_letters should give the length of the word. The closure len does not know what its input s is, so the build stops. Add a type to the input.',
      hint: 'The body calls a method on s. What does the compiler need to know about s to find that method?',
      starter: `fn count_letters(word: &str) -> usize {
    let len = |s| s.len();
    len(word)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_hello() {
        assert_eq!(count_letters("hello"), 5);
    }
}
`,
      patch: [['|s| s.len()', '|s: &str| s.len()']],
    },
    medium: {
      name: 'describe',
      want: '1 passed',
      goal: 'describe should give "<5><x>" for 5 and "x". It uses one closure for a number and for a word, and the build stops. Change the code so that it builds.',
      hint: 'What does the first call of show fix? How many sets of types can one closure have?',
      starter: `fn describe(n: i32, label: &str) -> String {
    let show = |v| format!("<{}>", v);
    let a = show(n);
    let b = show(label);
    format!("{}{}", a, b)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wraps_both() {
        assert_eq!(describe(5, "x"), "<5><x>");
    }
}
`,
      patch: [['    let b = show(label);', '    let show_label = |v| format!("<{}>", v);\n    let b = show_label(label);']],
    },
    hard: {
      name: 'scaled',
      want: '2 passed',
      goal: 'scaled gives back one text line: every number multiplied by rate, shown as "label=value", with one space between the parts. Write two closures and write every type on both: one scales a number, one renders it as text. Make both tests pass.',
      hint: 'What goes between the bars and after them when you write every type? Which closure returns a String, and which one gives a number?',
      starter: `fn scaled(values: &[i32], rate: i32, label: &str) -> String {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn scales_two() {
        assert_eq!(scaled(&[1, 2], 3, "x"), "x=3 x=6");
    }

    #[test]
    fn empty_is_empty() {
        assert_eq!(scaled(&[], 3, "x"), "");
    }
}
`,
      patch: [['    todo!()\n', '    let scale = |v: i32| -> i32 { v * rate };\n    let render = |v: i32| -> String { format!("{}={}", label, v) };\n    let mut out = String::new();\n    for v in values {\n        if !out.is_empty() {\n            out.push(\' \');\n        }\n        out.push_str(&render(scale(*v)));\n    }\n    out\n']],
    },
  },
  p3: {
    medium: {
      name: 'fill',
      want: '1 passed',
      goal: 'fill should return the numbers 1 up to n. The closure add pushes one number into out. Write add, then the loop already calls it. Write it so the closure changes out.',
      hint: 'What does the closure do with its input and with out? How is a closure that changes something stored?',
      starter: `fn fill(n: i32) -> Vec<i32> {
    let mut out = Vec::new();
    let add = todo!();
    for i in 1..=n {
        add(i);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_up() {
        assert_eq!(fill(3), vec![1, 2, 3]);
    }
}
`,
      patch: [['let add = todo!();', 'let mut add = |v| out.push(v);']],
    },
    hard: {
      name: 'fill_two',
      want: '1 passed',
      goal: 'fill_two adds a and b to the end of list, a first. Write two closures that both change list. They cannot both hold a mutable borrow at the same time: build and call the first one before you build the second. Make the test pass.',
      hint: 'Where does the mutable borrow of a closure end? What happens if you build both closures before you call either one?',
      starter: `fn fill_two(list: &mut Vec<i32>, a: i32, b: i32) {
    let mut add_a = || list.push(a);
    let mut add_b = || list.push(b);
    add_a();
    add_b();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_a_then_b() {
        let mut list = vec![1];
        fill_two(&mut list, 2, 3);
        assert_eq!(vec![1, 2, 3], list);
    }
}
`,
      patch: [['    let mut add_a = || list.push(a);\n    let mut add_b = || list.push(b);\n    add_a();\n    add_b();\n', '    {\n        let mut add_a = || list.push(a);\n        add_a();\n    }\n    {\n        let mut add_b = || list.push(b);\n        add_b();\n    }\n']],
    },
  },
  p4: {
    medium: {
      name: 'call_twice',
      want: '1 passed',
      goal: 'call_twice should call its closure two times. The test passes a closure that adds 1 to n. Write the bound and the body so that n ends at 2.',
      hint: 'The closure changes n and is called more than once. Which trait fits? Does calling it change f itself?',
      starter: `fn call_twice<F>(f: F) {
    f();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn calls_two_times() {
        let mut n = 0;
        call_twice(|| n += 1);
        assert_eq!(n, 2);
    }
}
`,
      patch: [['fn call_twice<F>(f: F) {\n    f();\n}', 'fn call_twice<F: FnMut()>(mut f: F) {\n    f();\n    f();\n}']],
    },
    hard: {
      name: 'run_all',
      want: '2 passed',
      goal: 'run_all calls the first closure twice, then returns the text of the second closure and the number of the third. Write the three bounds and the body: the first closure changes a counter, the second gives a String away, and the third only reads. Make both tests pass.',
      hint: 'Three closures, three traits. Which one may be called twice and changes a variable? Which one gives a value away? Which one only reads? What must the first parameter be called if calling it changes it?',
      starter: `fn run_all<F, G, H>(f: F, g: G, h: H) -> (String, usize) {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn runs_twice_then_once() {
        let mut count = 0;
        let (text, n) = run_all(|| count += 1, || String::from("done"), || 7);
        assert_eq!(2, count);
        assert_eq!("done", text);
        assert_eq!(7, n);
    }

    #[test]
    fn keeps_the_returned_values() {
        let (text, n) = run_all(|| {}, || String::from("ok"), || 0);
        assert_eq!("ok", text);
        assert_eq!(0, n);
    }
}
`,
      patch: [['fn run_all<F, G, H>(f: F, g: G, h: H) -> (String, usize) {\n    todo!()\n}', 'fn run_all<F: FnMut(), G: FnOnce() -> String, H: Fn() -> usize>(mut f: F, g: G, h: H) -> (String, usize) {\n    f();\n    f();\n    (g(), h())\n}']],
    },
  },
  p5: {
    easy: {
      name: 'item_type',
      want: '1 passed',
      goal: 'Countdown hands out numbers, but the build stops because the impl lacks a required line. Add the missing line so the test passes.',
      hint: 'What does the impl say about the kind of thing that next hands out?',
      starter: `struct Countdown {
    left: u32,
}

impl Iterator for Countdown {
    fn next(&mut self) -> Option<u32> {
        if self.left > 0 {
            self.left -= 1;
            Some(self.left + 1)
        } else {
            None
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hands_out_three_two_one() {
        let mut c = Countdown { left: 3 };
        assert_eq!(c.next(), Some(3));
        assert_eq!(c.next(), Some(2));
        assert_eq!(c.next(), Some(1));
        assert_eq!(c.next(), None);
    }
}
`,
      patch: [['impl Iterator for Countdown {\n', 'impl Iterator for Countdown {\n    type Item = u32;\n\n']],
    },
    medium: {
      name: 'next_for_countdown',
      want: '1 passed',
      goal: 'Write next for Countdown. It hands out left, then left - 1, and so on down to 1. After 1 it returns None. Keep left up to date inside next.',
      hint: 'When is there nothing more to hand out? What must change in self on every call?',
      starter: `struct Countdown {
    left: u32,
}

impl Iterator for Countdown {
    type Item = u32;

    fn next(&mut self) -> Option<Self::Item> {
        todo!()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hands_out_three_two_one() {
        let mut c = Countdown { left: 3 };
        assert_eq!(c.next(), Some(3));
        assert_eq!(c.next(), Some(2));
        assert_eq!(c.next(), Some(1));
        assert_eq!(c.next(), None);
    }
}
`,
      patch: [['        todo!()\n', '        if self.left > 0 {\n            let now = self.left;\n            self.left -= 1;\n            Some(now)\n        } else {\n            None\n        }\n']],
    },
    hard: {
      name: 'counter_one_to_five',
      want: '1 passed',
      goal: 'Write the whole impl for Counter: it counts from 1 to 5 and then returns None. The struct and the test are given. Write what the impl needs.',
      hint: 'What are the two things an impl of the iterator trait must contain? Where does the counter start, and when does it stop?',
      starter: `struct Counter {
    count: u32,
}

impl Counter {
    fn new() -> Counter {
        Counter { count: 0 }
    }
}

// TODO: make Counter an iterator that hands out 1, 2, 3, 4, 5

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_one_to_five() {
        let mut c = Counter::new();
        for want in 1..=5 {
            assert_eq!(c.next(), Some(want));
        }
        assert_eq!(c.next(), None);
    }
}
`,
      patch: [['// TODO: make Counter an iterator that hands out 1, 2, 3, 4, 5\n', 'impl Iterator for Counter {\n    type Item = u32;\n\n    fn next(&mut self) -> Option<Self::Item> {\n        if self.count < 5 {\n            self.count += 1;\n            Some(self.count)\n        } else {\n            None\n        }\n    }\n}\n']],
    },
  },
  p6: {
    easy: {
      name: 'total',
      want: '1 passed',
      goal: 'total should give the sum of the numbers in the vec. The body is not written yet. Ask the iterator for the total in one line.',
      hint: 'Which method of an iterator adds up all the items? What type does the function promise to return?',
      starter: `fn total(v: &Vec<i32>) -> i32 {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_everything() {
        assert_eq!(total(&vec![1, 2, 3, 4]), 10);
        assert_eq!(total(&Vec::new()), 0);
    }
}
`,
      patch: [['    todo!()\n', '    v.iter().sum()\n']],
    },
    medium: {
      name: 'average',
      want: '1 passed',
      goal: 'average gives the sum of the numbers divided by how many there are, as a whole number. Use the iterator for both. The vec is never empty in the test.',
      hint: 'Which two methods give the total and the number of items? What type does count give, and what type does the function return?',
      starter: `fn average(v: &Vec<i32>) -> i32 {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn middle_of_three() {
        assert_eq!(average(&vec![2, 4, 9]), 5);
    }
}
`,
      patch: [['    todo!()\n', '    let total: i32 = v.iter().sum();\n    let n = v.iter().count();\n    total / n as i32\n']],
    },
    hard: {
      name: 'spread',
      want: '2 passed',
      goal: 'spread gives the biggest number minus the smallest number in the vec. For an empty vec it gives 0. A default of 0 is wrong for negative numbers: for vec![-5] the answer is 0, not 5, so check for an empty vec instead of using 0 as max. Write the whole body.',
      hint: 'What do max and min give back, and what must you do with that before you can subtract? What would max give for vec![-5], and is 0 a safe default there?',
      starter: `fn spread(v: &Vec<i32>) -> i32 {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn biggest_minus_smallest() {
        assert_eq!(spread(&vec![3, 9, 4]), 6);
        assert_eq!(spread(&vec![7]), 0);
        assert_eq!(spread(&vec![-5]), 0);
    }

    #[test]
    fn empty_is_zero() {
        assert_eq!(spread(&Vec::new()), 0);
    }
}
`,
      patch: [['    todo!()\n', '    if v.is_empty() {\n        return 0;\n    }\n    let hi = v.iter().max().unwrap();\n    let lo = v.iter().min().unwrap();\n    hi - lo\n']],
    },
  },
  p7: {
    medium: {
      name: 'labels',
      want: '1 passed',
      goal: 'labels turns every number into a String like "#1", and gives back a Vec of those Strings. Write the body with map and collect.',
      hint: 'What does the closure return for one number? What does the function result type say about what collect builds?',
      starter: `fn labels(v: &Vec<i32>) -> Vec<String> {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hash_in_front() {
        assert_eq!(labels(&vec![1, 20]), vec!["#1", "#20"]);
    }
}
`,
      patch: [['    todo!()\n', '    v.iter().map(|x| format!("#{}", x)).collect()\n']],
    },
    hard: {
      name: 'with_squares',
      want: '1 passed',
      goal: 'with_squares gives, for every number, a pair of the number and its square. Write it as one chain, with the type written after collect (the turbofish) and not on a variable.',
      hint: 'What does the closure return for one number, if it must return two things? What type goes after collect?',
      starter: `fn with_squares(v: &Vec<i32>) -> Vec<(i32, i32)> {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn number_and_square() {
        assert_eq!(with_squares(&vec![2, 3]), vec![(2, 4), (3, 9)]);
    }
}
`,
      patch: [['    todo!()\n', '    v.iter().map(|x| (*x, x * x)).collect::<Vec<(i32, i32)>>()\n']],
    },
  },
  p8: {
    medium: {
      name: 'big_halves',
      want: '1 passed',
      goal: 'big_halves keeps the numbers that are bigger than limit and gives back half of each one (whole-number division). Write the body with filter, map and collect.',
      hint: 'In which order must the two adapters come, if the test is on the original number? What does map get as its input after the filter?',
      starter: `fn big_halves(v: Vec<i32>, limit: i32) -> Vec<i32> {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn halves_of_the_big_ones() {
        assert_eq!(big_halves(vec![2, 10, 20, 4], 5), vec![5, 10]);
    }
}
`,
      patch: [['    todo!()\n', '    v.into_iter().filter(|x| *x > limit).map(|x| x / 2).collect()\n']],
    },
    hard: {
      name: 'styles_in_size',
      want: '1 passed',
      goal: 'styles_in_size takes a vec of shoes and a size. It returns the style names of the shoes in that size, in small letters, sorted. Use filter and map, collect the result, then sort it. One trap: if you sort before you lowercase, `"Sneaker"` comes before `"boot"` because uppercase sorts first. Lowercase first, then sort. Make the test pass.',
      hint: 'Which adapter keeps the right shoes? Which one turns a shoe into its style? Can you sort before the letters are small, or does the order come out wrong?',
      starter: `struct Shoe {
    size: u32,
    style: String,
}

fn styles_in_size(shoes: Vec<Shoe>, shoe_size: u32) -> Vec<String> {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lower_and_sorted() {
        let shoes = vec![
            Shoe { size: 10, style: String::from("Sneaker") },
            Shoe { size: 13, style: String::from("Sandal") },
            Shoe { size: 10, style: String::from("boot") },
        ];

        assert_eq!(styles_in_size(shoes, 10), vec!["boot", "sneaker"]);
    }
}
`,
      patch: [['    todo!()\n', '    let mut out: Vec<String> = shoes\n        .into_iter()\n        .filter(|s| s.size == shoe_size)\n        .map(|s| s.style.to_lowercase())\n        .collect();\n    out.sort();\n    out\n']],
    },
  },
  p9: {
    easy: {
      name: 'build',
      want: '2 passed',
      goal: 'Step 1 of 3. Write the body of Config::build. It gets the program arguments as an iterator of Strings. The first item is the program name, then comes the query, then the file path. If a word is missing it gives back Err("not enough arguments"). No clone anywhere.',
      hint: 'How many times must you call next, and what does each call give? What do you give back when a call gives None?',
      starter: `struct Config {
    query: String,
    file_path: String,
}

impl Config {
    fn build(mut args: impl Iterator<Item = String>) -> Result<Config, &'static str> {
        args.next(); // skip the program name
        todo!()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(list: &[&str]) -> Vec<String> {
        let mut all = Vec::new();
        for item in list {
            all.push(item.to_string());
        }
        all
    }

    #[test]
    fn builds_from_two_words() {
        let config = Config::build(args(&["minigrep", "frog", "poem.txt"]).into_iter()).unwrap();
        assert_eq!("frog", config.query);
        assert_eq!("poem.txt", config.file_path);
    }

    #[test]
    fn too_few_is_an_error() {
        let result = Config::build(args(&["minigrep", "frog"]).into_iter());
        assert!(result.is_err());
    }
}
`,
      patch: [['        todo!()\n', `        let query = match args.next() {
            Some(q) => q,
            None => return Err("not enough arguments"),
        };
        let file_path = match args.next() {
            Some(f) => f,
            None => return Err("not enough arguments"),
        };
        Ok(Config { query, file_path })
`]],
    },
    medium: {
      name: 'search',
      want: '2 passed',
      goal: 'Step 2 of 3. Write search with an iterator chain: go over the lines of contents, keep the lines that contain the query, and gather them. Give back the original lines. Make the 2 tests pass.',
      hint: 'Which method gives the iterator of lines? What must the closure answer for a line you want to keep?',
      starter: `fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_result() {
        let contents = "Rust:\\nsafe, fast, productive.\\nPick three.";
        assert_eq!(vec!["safe, fast, productive."], search("duct", contents));
    }

    #[test]
    fn no_result() {
        let contents = "Rust:\\nsafe, fast, productive.";
        assert!(search("frog", contents).is_empty());
    }
}
`,
      patch: [['    todo!()\n', '    contents.lines().filter(|line| line.contains(query)).collect()\n']],
    },
    hard: {
      name: 'search_case_insensitive',
      want: '2 passed',
      goal: 'Step 3 of 3. Write search_case_insensitive with an iterator chain. It ignores case when it looks for the query, but it gives back the original lines. Make the 2 tests pass.',
      hint: 'What does to_lowercase give back, and what must you hand to contains then?',
      starter: `fn search_case_insensitive<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn case_insensitive() {
        let contents = "Rust:\\nsafe, fast, productive.\\nPick three.\\nTrust me.";
        assert_eq!(vec!["Rust:", "Trust me."], search_case_insensitive("rUsT", contents));
    }

    #[test]
    fn keeps_the_original_text() {
        let contents = "Frog\\ntoad";
        assert_eq!(vec!["Frog"], search_case_insensitive("FROG", contents));
    }
}
`,
      patch: [['    todo!()\n', '    let query = query.to_lowercase();\n    contents\n        .lines()\n        .filter(|line| line.to_lowercase().contains(&query))\n        .collect()\n']],
    },
  },
  p10: {
    medium: {
      name: 'total_len',
      want: '2 passed',
      goal: 'Rewrite a chain as a for loop. The chain version is in the comment. Write total_len with a for loop and a mut total, so that it gives the same answers. Make the 2 tests pass.',
      hint: 'What must you make before the loop to hold the running total? What does each turn of the loop add to it, and what do you give back at the end?',
      starter: `// The chain version:
//   words.into_iter().map(|w| w.len()).sum()
fn total_len(words: Vec<String>) -> usize {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_lengths() {
        let words = vec![String::from("frog"), String::from("toad")];
        assert_eq!(8, total_len(words));
    }

    #[test]
    fn empty_list() {
        assert_eq!(0, total_len(Vec::new()));
    }
}
`,
      patch: [['    todo!()\n', '    let mut total = 0;\n    for w in words {\n        total += w.len();\n    }\n    total\n']],
    },
    hard: {
      name: 'first_long',
      want: '3 passed',
      goal: 'Pick the form that reads better and write it. first_long gives back the first word that is at least min letters long, or None if there is none. It must stop at the first match. Make the 3 tests pass.',
      hint: 'Which form can leave the function in the middle of the work? What do you give back on a match, and what do you give back when the loop ends without one?',
      starter: `fn first_long(words: Vec<String>, min: usize) -> Option<String> {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_first() {
        let words = vec![String::from("frog"), String::from("dragonfly"), String::from("crocodile")];
        assert_eq!(Some(String::from("dragonfly")), first_long(words, 6));
    }

    #[test]
    fn nothing_long_enough() {
        let words = vec![String::from("frog"), String::from("toad")];
        assert_eq!(None, first_long(words, 6));
    }

    #[test]
    fn empty_list() {
        assert_eq!(None, first_long(Vec::new(), 1));
    }
}
`,
      patch: [['    todo!()\n', '    for w in words {\n        if w.len() >= min {\n            return Some(w);\n        }\n    }\n    None\n']],
    },
  },
};
