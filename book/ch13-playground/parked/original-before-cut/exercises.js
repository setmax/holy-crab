// Build ladder per part: easy, medium, hard. Tests FAIL on the starter, PASS on the solution. `want` = text the test output must contain.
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
      name: 'shifted',
      want: '1 passed',
      goal: 'shifted should add shift to both numbers and return the pair. The closure shift_it ignores shift today. Change its body so that it uses shift.',
      hint: 'What does the closure need that does not come in between the bars? Where does it live?',
      starter: `fn shifted(a: i32, b: i32, shift: i32) -> (i32, i32) {
    let shift_it = |v| v;
    (shift_it(a), shift_it(b))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shifts_both() {
        assert_eq!(shifted(1, 2, 10), (11, 12));
    }
}
`,
      patch: [['|v| v;', '|v| v + shift;']],
    },
    hard: {
      name: 'greeting',
      want: '2 passed',
      goal: 'greeting returns the name when there is one. When the name is None it returns "friend from <town>" with the real town. Today it always says "friend". Make both tests pass.',
      hint: 'The fallback needs the value of town, which only exists when you build it. Which call lets you build the fallback only when it is needed?',
      starter: `fn greeting(name: Option<String>, town: &str) -> String {
    name.unwrap_or(String::from("friend"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_name() {
        assert_eq!(greeting(Some(String::from("Ana")), "Rome"), "Ana");
    }

    #[test]
    fn falls_back_with_town() {
        assert_eq!(greeting(None, "Rome"), "friend from Rome");
    }
}
`,
      patch: [['name.unwrap_or(String::from("friend"))', 'name.unwrap_or_else(|| format!("friend from {}", town))']],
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
      name: 'total_with_fee',
      want: '1 passed',
      goal: 'total_with_fee adds fee to each of the three prices and returns the sum. Write the closure charge in the long form: name the type of its input and its result, and use a block for the body. Use fee inside it.',
      hint: 'Where do the types go for the input and for the result? What must the body look like when you write a result type?',
      starter: `fn total_with_fee(a: i32, b: i32, c: i32, fee: i32) -> i32 {
    let charge = todo!();
    charge(a) + charge(b) + charge(c)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_a_fee_to_each() {
        assert_eq!(total_with_fee(10, 20, 30, 2), 66);
    }
}
`,
      patch: [['todo!()', '|v: i32| -> i32 { v + fee }']],
    },
  },
  p3: {
    easy: {
      name: 'total_len',
      want: '1 passed',
      goal: 'total_len should add the number of words twice: once through the closure count and once directly. The build stops because the closure takes the vec away. The closure only needs to look at words. Change the code so that it builds and the test passes.',
      hint: 'What can you write before the closure to make it own what it uses? Is that needed just to read the length?',
      starter: `fn total_len(words: Vec<String>) -> usize {
    let count = move || words.len();
    let n = count();
    n + words.len()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_both() {
        assert_eq!(total_len(vec![String::from("a"), String::from("bb")]), 4);
    }
}
`,
      patch: [['let count = move ||', 'let count = ||']],
    },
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
      name: 'counts',
      want: '1 passed',
      goal: 'counts should return the value of count before and after two calls of bump, so counts(5) is (5, 7). The build stops. Keep the closure and the two calls. Change only where one line sits.',
      hint: 'Until which line does bump hold count? Which line reads count while bump is still alive?',
      starter: `fn counts(start: i32) -> (i32, i32) {
    let mut count = start;
    let mut bump = || count += 1;
    let before = count;
    bump();
    bump();
    (before, count)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn before_and_after() {
        assert_eq!(counts(5), (5, 7));
    }
}
`,
      patch: [['    let mut bump = || count += 1;\n    let before = count;\n', '    let before = count;\n    let mut bump = || count += 1;\n']],
    },
  },
  p4: {
    easy: {
      name: 'run_once',
      want: '1 passed',
      goal: 'run_once calls a closure one time. The test hands it a closure that gives a String away, and the build stops. Change the bound so that the function accepts that closure.',
      hint: 'How often does run_once call f? Which trait asks for the least?',
      starter: `fn run_once<F: Fn() -> String>(f: F) -> String {
    f()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_a_closure_that_gives_a_string_away() {
        let s = String::from("x");
        assert_eq!(run_once(move || s), "x");
    }
}
`,
      patch: [['F: Fn() -> String', 'F: FnOnce() -> String']],
    },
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
      name: 'take_len',
      want: '1 passed',
      goal: 'take_len calls the closure once. The closure gives back a String and take_len returns the length of it. The test passes a closure that gives away its own String. Write the bound and the body.',
      hint: 'The closure returns a String, so what comes after the round brackets in the bound? How often is it called, and what does that say about the trait?',
      starter: `fn take_len<F>(f: F) -> usize {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn length_of_the_given_string() {
        let owned = String::from("hello");
        assert_eq!(take_len(move || owned), 5);
    }
}
`,
      patch: [['fn take_len<F>(f: F) -> usize {\n    todo!()\n}', 'fn take_len<F: FnOnce() -> String>(f: F) -> usize {\n    f().len()\n}']],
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
      goal: 'spread gives the biggest number minus the smallest number in the vec. For an empty vec it gives 0. Write the whole body.',
      hint: 'What do max and min give back, and what must you do with that before you can subtract? What would max give for an empty vec?',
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
    easy: {
      name: 'doubled',
      want: '1 passed',
      goal: 'doubled should return the numbers of the vec, each times 2, as a new Vec. The map is written, but the build stops because nothing gathers the items. Add the missing call.',
      hint: 'The iterator after map still has to be turned into a Vec. Which method does that? Where does the function tell it what to build?',
      starter: `fn doubled(v: &Vec<i32>) -> Vec<i32> {
    v.iter().map(|x| x * 2)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles_each_item() {
        assert_eq!(doubled(&vec![1, 2, 3]), vec![2, 4, 6]);
    }
}
`,
      patch: [['v.iter().map(|x| x * 2)\n', 'v.iter().map(|x| x * 2).collect()\n']],
    },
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
    easy: {
      name: 'above',
      want: '1 passed',
      goal: 'above keeps only the numbers that are bigger than limit. The closure for filter is not written yet. Fill it in so that it uses limit.',
      hint: 'What does the closure get as its input, and is it a number or a borrow of one? What must it answer for the items you want to keep?',
      starter: `fn above(v: Vec<i32>, limit: i32) -> Vec<i32> {
    v.into_iter().filter(|x| todo!()).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_bigger_ones() {
        assert_eq!(above(vec![3, 8, 5, 12], 5), vec![8, 12]);
    }
}
`,
      patch: [['|x| todo!()', '|x| *x > limit']],
    },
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
      name: 'shoes_in_size',
      want: '1 passed',
      goal: 'shoes_in_size gets a Vec of Shoe and a size. It returns only the shoes of that size. Use filter with a closure that uses shoe_size. The struct and the test are given.',
      hint: 'What does the closure get for each shoe? Which field does it compare, and with what? Is the vec used up, or borrowed?',
      starter: `struct Shoe {
    size: u32,
    style: String,
}

fn shoes_in_size(shoes: Vec<Shoe>, shoe_size: u32) -> Vec<Shoe> {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_right_size() {
        let shoes = vec![
            Shoe { size: 10, style: String::from("sneaker") },
            Shoe { size: 13, style: String::from("sandal") },
            Shoe { size: 10, style: String::from("boot") },
        ];

        let in_my_size = shoes_in_size(shoes, 10);

        assert_eq!(in_my_size.len(), 2);
        assert_eq!(in_my_size[0].style, "sneaker");
        assert_eq!(in_my_size[1].style, "boot");
    }
}
`,
      patch: [['    todo!()\n', '    shoes.into_iter().filter(|s| s.size == shoe_size).collect()\n']],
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
    easy: {
      name: 'total_over',
      want: '2 passed',
      goal: 'Rewrite a for loop as a chain. The loop version is in the comment. Write total_over with filter and sum, so that it gives the same answers. Make the 2 tests pass.',
      hint: 'Which method keeps only some of the items? Which method adds the rest up? Where does the closure get limit from?',
      starter: `// The loop version:
//   let mut total = 0;
//   for n in numbers {
//       if n > limit {
//           total += n;
//       }
//   }
//   total
fn total_over(numbers: Vec<i32>, limit: i32) -> i32 {
    todo!()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_big_ones() {
        assert_eq!(23, total_over(vec![3, 8, 5, 10], 4));
    }

    #[test]
    fn nothing_over_the_limit() {
        assert_eq!(0, total_over(vec![1, 2], 5));
    }
}
`,
      patch: [['    todo!()\n', '    numbers.into_iter().filter(|n| *n > limit).sum()\n']],
    },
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
