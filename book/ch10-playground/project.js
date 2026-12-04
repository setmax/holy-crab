// Chapter 10 project: "Score board", 5 steps (generics, traits, lifetimes). Read by build-shared.js (shared page, DATA.project).
// Same shape as ch12-playground/project.js: each step = one `worked` read card (compiled, real output, 3 "read it this way" lines)
// + one exercise with shipped tests (starter FAILS, solution PASSES). Gate count (engine/count-programs.js): 2 per step = 10.
// Everything the learner writes is a plain function or impl that a shipped test can call. Only words taught in ch10 parts 1-18 or earlier chapters.
const r = String.raw;

module.exports = {
  title: 'Score board',
  intro: 'You will build a tiny score board: a list of names with scores. It uses all three ideas of this chapter. Steps 1 and 2 use generics. Steps 3 and 4 use a trait. Step 5 uses lifetimes. Every step has a short read card first, then code to write. The tests are already there: make them pass. [[Do the steps in order]].',
  steps: [
    {
      name: 'best',
      want: '4 passed',
      worked: [
        {
          id: 'r1', expect: { stdout: '2\n2\n' },
          code: r`fn count_above<T: PartialOrd>(list: &[T], limit: T) -> usize {
    let mut count = 0;
    for item in list {
        if *item > limit {
            count += 1;
        }
    }
    count
}

fn main() {
    println!("{}", count_above(&[3, 9, 4], 3));
    println!("{}", count_above(&[1.5, 0.5, 2.5], 1.0));
}
`,
          read: [
            'One function works for whole numbers and for decimals. `T` stands for the type, and `PartialOrd` is the promise that two `T` values can be compared with `>`.',
            'Without the bound, `*item > limit` would not compile: a bare `T` can do nothing.',
            'The first call counts 4 and 9 (above 3). The second counts 1.5 and 2.5 (above 1.0). Both give 2.',
          ],
          words: [['PartialOrd', 'the promise that two values of the type can be compared with `<` and `>`'], ['usize', 'a whole number that is never negative; the type of a count or a length']],
        },
      ],
      goal: 'Step 1 of 5. Write `best`. It takes a slice of scores and gives back the biggest one, or `None` when the slice is empty. It must work for any type that can be compared and copied: whole numbers and decimals both. Make the 4 tests pass.',
      hint: 'What two promises must the type make? What do you give back when there is nothing in the list? How do you keep the biggest one so far while you look at the rest?',
      starter: r`// The biggest score in the list. None when the list is empty.
// TODO: write the bounds on T
fn best<T>(list: &[T]) -> Option<T> {
    todo!()
}

fn main() {
    println!("{:?}", best(&[3, 9, 4]));
    println!("{:?}", best(&[1.5, 0.5]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn whole_numbers() {
        assert_eq!(Some(9), best(&[3, 9, 4]));
    }

    #[test]
    fn decimals() {
        assert_eq!(Some(2.5), best(&[1.5, 2.5, 0.5]));
    }

    #[test]
    fn one_item() {
        assert_eq!(Some(7), best(&[7]));
    }

    #[test]
    fn empty_list() {
        let nothing: [i32; 0] = [];
        assert_eq!(None, best(&nothing));
    }
}
`,
      patch: [
        ['fn best<T>(list: &[T]) -> Option<T> {\n    todo!()\n}', `fn best<T: PartialOrd + Copy>(list: &[T]) -> Option<T> {
    if list.len() == 0 {
        return None;
    }
    let mut top = list[0];
    for item in list {
        if *item > top {
            top = *item;
        }
    }
    Some(top)
}`],
      ],
    },
    {
      name: 'Board',
      want: '5 passed',
      worked: [
        {
          id: 'r2', expect: { stdout: '9 2.5\n' },
          code: r`struct Pair<T> {
    first: T,
    second: T,
}

impl<T: PartialOrd + Copy> Pair<T> {
    fn bigger(&self) -> T {
        if self.first > self.second {
            self.first
        } else {
            self.second
        }
    }
}

fn main() {
    let a = Pair { first: 4, second: 9 };
    let b = Pair { first: 2.5, second: 1.5 };
    println!("{} {}", a.bigger(), b.bigger());
}
`,
          read: [
            '`Pair<T>` holds two values of one type. `impl<T: ...>` says: these methods exist for any `T` that keeps the promises.',
            '`Pair { first: 4, second: 9 }` is a `Pair` of whole numbers. The other one is a `Pair` of decimals. Same code, two different types.',
            '`bigger` hands back a `T` by value. That is only allowed because the bound says `Copy`.',
          ],
          words: [['impl<T: ...>', 'the `T` is declared once on the block, and every method inside can use it']],
        },
      ],
      goal: 'Step 2 of 5. Build a generic score board. An `Entry<T>` is a name and a score. A `Board<T>` holds a list of entries. Write four methods: `new` (an empty board), `add` (adds an entry with the name and score you give), `len` (how many entries) and `top` (a look at the entry with the biggest score; the first one wins a tie; `None` when the board is empty). Make the 5 tests pass.',
      hint: 'Which parts of an entry do you copy and which do you only look at? What does `top` hand back: the entry itself or a look at it? In a tie, should a later entry replace the one you hold?',
      starter: r`struct Entry<T> {
    name: String,
    score: T,
}

struct Board<T> {
    entries: Vec<Entry<T>>,
}

impl<T: PartialOrd + Copy> Board<T> {
    fn new() -> Board<T> {
        todo!()
    }

    fn add(&mut self, name: &str, score: T) {
        todo!()
    }

    fn len(&self) -> usize {
        todo!()
    }

    // The entry with the biggest score. The first one wins a tie. None when empty.
    fn top(&self) -> Option<&Entry<T>> {
        todo!()
    }
}

fn main() {
    let mut board = Board::new();
    board.add("ada", 90);
    board.add("bo", 75);
    println!("{} entries", board.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn new_board_is_empty() {
        let board: Board<i32> = Board::new();
        assert_eq!(0, board.len());
        assert!(board.top().is_none());
    }

    #[test]
    fn add_grows_the_board() {
        let mut board = Board::new();
        board.add("ada", 5);
        board.add("bo", 9);
        assert_eq!(2, board.len());
    }

    #[test]
    fn top_of_whole_numbers() {
        let mut board = Board::new();
        board.add("ada", 5);
        board.add("bo", 9);
        board.add("cy", 7);
        let winner = board.top().unwrap();
        assert_eq!("bo", winner.name);
        assert_eq!(9, winner.score);
    }

    #[test]
    fn top_of_decimals() {
        let mut board = Board::new();
        board.add("ada", 1.5);
        board.add("bo", 0.5);
        assert_eq!("ada", board.top().unwrap().name);
    }

    #[test]
    fn first_wins_a_tie() {
        let mut board = Board::new();
        board.add("ann", 5);
        board.add("ben", 5);
        assert_eq!("ann", board.top().unwrap().name);
    }
}
`,
      patch: [
        ['    fn new() -> Board<T> {\n        todo!()\n    }', `    fn new() -> Board<T> {
        Board { entries: Vec::new() }
    }`],
        ['    fn add(&mut self, name: &str, score: T) {\n        todo!()\n    }', `    fn add(&mut self, name: &str, score: T) {
        self.entries.push(Entry { name: name.to_string(), score });
    }`],
        ['    fn len(&self) -> usize {\n        todo!()\n    }', `    fn len(&self) -> usize {
        self.entries.len()
    }`],
        ['    fn top(&self) -> Option<&Entry<T>> {\n        todo!()\n    }', `    fn top(&self) -> Option<&Entry<T>> {
        let mut best: Option<&Entry<T>> = None;
        for entry in &self.entries {
            match best {
                None => best = Some(entry),
                Some(current) => {
                    if entry.score > current.score {
                        best = Some(entry);
                    }
                }
            }
        }
        best
    }`],
      ],
    },
    {
      name: 'Describe',
      want: '4 passed',
      worked: [
        {
          id: 'r3', expect: { stdout: 'woof woof\nmeow!\n' },
          code: r`trait Speak {
    fn sound(&self) -> String;

    fn twice(&self) -> String {
        format!("{} {}", self.sound(), self.sound())
    }
}

struct Dog;
struct Cat;

impl Speak for Dog {
    fn sound(&self) -> String {
        String::from("woof")
    }
}

impl Speak for Cat {
    fn sound(&self) -> String {
        String::from("meow")
    }

    fn twice(&self) -> String {
        String::from("meow!")
    }
}

fn main() {
    println!("{}", Dog.twice());
    println!("{}", Cat.twice());
}
`,
          read: [
            'A trait is a list of promises. `sound` has no body, so every type must write its own. `twice` has a body, so it is a free extra.',
            '`Dog` writes only `sound` and gets `twice` for free: it calls `sound` two times.',
            '`Cat` writes `twice` too. Its own version wins, so the output is `meow!`.',
          ],
          words: [['default method', 'a method with a body inside the trait; a type may keep it or write its own']],
        },
      ],
      goal: 'Step 3 of 5. The `Describe` trait is written for you: `name` is required, `line` has a default body (a star, a space, then the name). Write `impl Describe for Player`: `name` gives the player\'s name, and `line` stays as it is. Write `impl Describe for Team`: `name` gives the team name, a space, then the size in brackets (`Reds (3)`), and `line` is written again so that it starts with `#` and not `*`. Make the 4 tests pass.',
      hint: 'Which method must every type write? Which one may a type leave alone? In a team, which one do you write twice: once for the name and once for the line? Can the new line ask the type for its own name?',
      starter: r`trait Describe {
    fn name(&self) -> String;

    fn line(&self) -> String {
        format!("* {}", self.name())
    }
}

struct Player {
    name: String,
}

struct Team {
    name: String,
    size: u32,
}

impl Describe for Player {
    fn name(&self) -> String {
        todo!()
    }
}

impl Describe for Team {
    fn name(&self) -> String {
        todo!()
    }
    // TODO: Team writes its own line too
}

fn main() {
    let ada = Player { name: String::from("Ada") };
    let reds = Team { name: String::from("Reds"), size: 3 };
    println!("{}", ada.line());
    println!("{}", reds.line());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn player_name() {
        let ada = Player { name: String::from("Ada") };
        assert_eq!("Ada", ada.name());
    }

    #[test]
    fn player_keeps_the_default_line() {
        let ada = Player { name: String::from("Ada") };
        assert_eq!("* Ada", ada.line());
    }

    #[test]
    fn team_name_shows_the_size() {
        let reds = Team { name: String::from("Reds"), size: 3 };
        assert_eq!("Reds (3)", reds.name());
    }

    #[test]
    fn team_has_its_own_line() {
        let reds = Team { name: String::from("Reds"), size: 3 };
        assert_eq!("# Reds (3)", reds.line());
    }
}
`,
      patch: [
        ['impl Describe for Player {\n    fn name(&self) -> String {\n        todo!()\n    }\n}', `impl Describe for Player {
    fn name(&self) -> String {
        self.name.clone()
    }
}`],
        ['impl Describe for Team {\n    fn name(&self) -> String {\n        todo!()\n    }\n    // TODO: Team writes its own line too\n}', `impl Describe for Team {
    fn name(&self) -> String {
        format!("{} ({})", self.name, self.size)
    }

    fn line(&self) -> String {
        format!("# {}", self.name())
    }
}`],
      ],
    },
    {
      name: 'report',
      want: '5 passed',
      worked: [
        {
          id: 'r4', expect: { stdout: 'WOOF\nMEOW\n' },
          code: r`trait Speak {
    fn sound(&self) -> String;
}

struct Dog;
struct Cat;

impl Speak for Dog {
    fn sound(&self) -> String {
        String::from("woof")
    }
}

impl Speak for Cat {
    fn sound(&self) -> String {
        String::from("meow")
    }
}

fn loud(item: &impl Speak) -> String {
    item.sound().to_uppercase()
}

fn loud_too<T: Speak>(item: &T) -> String {
    item.sound().to_uppercase()
}

fn main() {
    println!("{}", loud(&Dog));
    println!("{}", loud_too(&Cat));
}
`,
          read: [
            'A function can ask for "any type that keeps the Speak promise". `&impl Speak` is the short way to write it.',
            '`<T: Speak>` is the long way. Both mean the same here. The body may only call what the trait promises: `sound`.',
            'The same function takes a `Dog` and a `Cat`. They are different types, and each call uses its own `sound`.',
          ],
          words: [['to_uppercase', 'a new `String` with every letter in capitals']],
        },
      ],
      goal: 'Step 4 of 5. `Describe`, `Player` and `Team` are written for you. Write two functions. `banner` takes one thing that is `Describe` and gives back its line between two equals signs and spaces: `== * Ada ==`. `report` takes a slice of any one type that is `Describe` and gives back all of their lines, each followed by a newline. An empty slice gives an empty `String`. Make the 5 tests pass.',
      hint: 'Which short form of "any type that keeps the promise" fits a single argument? For a slice of one type, which form do you need? What does `report` build up while it looks at each item?',
      starter: r`trait Describe {
    fn name(&self) -> String;

    fn line(&self) -> String {
        format!("* {}", self.name())
    }
}

struct Player {
    name: String,
}

struct Team {
    name: String,
    size: u32,
}

impl Describe for Player {
    fn name(&self) -> String {
        self.name.clone()
    }
}

impl Describe for Team {
    fn name(&self) -> String {
        format!("{} ({})", self.name, self.size)
    }

    fn line(&self) -> String {
        format!("# {}", self.name())
    }
}

// "== * Ada ==": two equals signs, a space, the line, a space, two equals signs.
fn banner(item: &Player) -> String {
    todo!()
}

// Every line, each one followed by a newline. An empty slice gives "".
fn report(items: &[Player]) -> String {
    todo!()
}

fn main() {
    let ada = Player { name: String::from("Ada") };
    println!("{}", banner(&ada));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn player(name: &str) -> Player {
        Player { name: name.to_string() }
    }

    fn team(name: &str, size: u32) -> Team {
        Team { name: name.to_string(), size }
    }

    #[test]
    fn banner_of_a_player() {
        assert_eq!("== * Ada ==", banner(&player("Ada")));
    }

    #[test]
    fn banner_of_a_team() {
        assert_eq!("== # Reds (3) ==", banner(&team("Reds", 3)));
    }

    #[test]
    fn report_of_players() {
        let list = [player("Ada"), player("Bo")];
        assert_eq!("* Ada\n* Bo\n", report(&list));
    }

    #[test]
    fn report_of_teams() {
        let list = [team("Reds", 3), team("Blues", 5)];
        assert_eq!("# Reds (3)\n# Blues (5)\n", report(&list));
    }

    #[test]
    fn report_of_nothing() {
        let list: Vec<Player> = Vec::new();
        assert_eq!("", report(&list));
    }
}
`,
      patch: [
        ['fn banner(item: &Player) -> String {\n    todo!()\n}', `fn banner(item: &impl Describe) -> String {
    format!("== {} ==", item.line())
}`],
        ['fn report(items: &[Player]) -> String {\n    todo!()\n}', `fn report<T: Describe>(items: &[T]) -> String {
    let mut text = String::new();
    for item in items {
        text.push_str(&item.line());
        text.push('\\n');
    }
    text
}`],
      ],
    },
    {
      name: 'parse_line',
      want: '6 passed',
      worked: [
        {
          id: 'r5', expect: { stdout: 'hello\n' },
          code: r`struct Word<'a> {
    text: &'a str,
}

fn first_word<'a>(sentence: &'a str) -> Word<'a> {
    match sentence.find(' ') {
        Some(i) => Word { text: &sentence[..i] },
        None => Word { text: sentence },
    }
}

fn main() {
    let sentence = String::from("hello big world");
    let word = first_word(&sentence);
    println!("{}", word.text);
}
`,
          read: [
            '`Word` does not own its text. It only looks at a piece of a `String` that lives somewhere else. So it needs a lifetime name, `\'a`.',
            '`first_word` says: the `Word` I give back looks at the same text I was given. `\'a` is the label that ties the two together.',
            'That is why `sentence` must stay alive while `word` is used. Here it does, so the program prints `hello`.',
          ],
          words: [['find', 'gives the position of the first match as a number inside `Some`, or `None` when there is none']],
        },
      ],
      goal: 'Step 5 of 5. A score line is text like `ada:90`. A `Line` holds the label (a look at the text, not a copy) and the score. Write `parse_line`: `ada:90` gives `Some(Line { label: "ada", score: 90 })`; no `:` or a score that is not a number gives `None`. Write `top_label`: the label of the line with the biggest score (the first wins a tie), or `None` for an empty slice. The label comes from the text, not from the slice, so it must stay usable after the slice is gone. Make the 6 tests pass.',
      hint: 'What does `split_once` give back when there is no colon? What does turning a `&str` into a number give back when it is not a number? Where does the label really live: in the slice or in the text? What does the output of `top_label` borrow from?',
      starter: r`struct Line<'a> {
    label: &'a str,
    score: i32,
}

// "ada:90" -> Some(Line { label: "ada", score: 90 }). None when there is no ':' or the score is not a number.
fn parse_line<'a>(text: &'a str) -> Option<Line<'a>> {
    todo!()
}

// The label of the line with the biggest score. The first wins a tie. None for an empty slice.
fn top_label<'a>(lines: &[Line<'a>]) -> Option<&'a str> {
    todo!()
}

fn main() {
    let text = String::from("ada:90");
    let line = parse_line(&text).unwrap();
    println!("{} has {}", line.label, line.score);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_a_good_line() {
        let line = parse_line("ada:90").unwrap();
        assert_eq!("ada", line.label);
        assert_eq!(90, line.score);
    }

    #[test]
    fn no_colon_is_none() {
        assert!(parse_line("ada").is_none());
    }

    #[test]
    fn bad_number_is_none() {
        assert!(parse_line("ada:lots").is_none());
    }

    #[test]
    fn top_label_picks_the_biggest() {
        let lines = vec![
            Line { label: "ada", score: 5 },
            Line { label: "bo", score: 9 },
            Line { label: "cy", score: 7 },
        ];
        assert_eq!(Some("bo"), top_label(&lines));
    }

    #[test]
    fn top_label_of_nothing() {
        let lines: Vec<Line> = Vec::new();
        assert_eq!(None, top_label(&lines));
    }

    #[test]
    fn label_outlives_the_slice() {
        let text = String::from("ada:90");
        let label;
        {
            let lines = vec![parse_line(&text).unwrap()];
            label = top_label(&lines);
        }
        assert_eq!(Some("ada"), label);
    }
}
`,
      patch: [
        ['fn parse_line<\'a>(text: &\'a str) -> Option<Line<\'a>> {\n    todo!()\n}', `fn parse_line<'a>(text: &'a str) -> Option<Line<'a>> {
    match text.split_once(':') {
        None => None,
        Some((label, number)) => {
            if let Ok(score) = number.parse() {
                Some(Line { label, score })
            } else {
                None
            }
        }
    }
}`],
        ['fn top_label<\'a>(lines: &[Line<\'a>]) -> Option<&\'a str> {\n    todo!()\n}', `fn top_label<'a>(lines: &[Line<'a>]) -> Option<&'a str> {
    let mut best: Option<&Line<'a>> = None;
    for line in lines {
        match best {
            None => best = Some(line),
            Some(current) => {
                if line.score > current.score {
                    best = Some(line);
                }
            }
        }
    }
    match best {
        None => None,
        Some(line) => Some(line.label),
    }
}`],
      ],
    },
  ],
};
