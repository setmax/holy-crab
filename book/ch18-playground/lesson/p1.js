// p1 (18.1): encapsulation. Private fields, pub methods: the compiler guards a rule that must stay true.
const r = String.raw;
const STATS = `mod stats {
    pub struct AveragedCollection {
        list: Vec<i32>,
        average: f64,
    }

    impl AveragedCollection {
        pub fn new() -> AveragedCollection {
            AveragedCollection { list: Vec::new(), average: 0.0 }
        }

        pub fn add(&mut self, value: i32) {
            self.list.push(value);
            self.update_average();
        }

        pub fn remove(&mut self) -> Option<i32> {
            let result = self.list.pop();
            match result {
                Some(value) => {
                    self.update_average();
                    Some(value)
                }
                None => None,
            }
        }

        pub fn average(&self) -> f64 {
            self.average
        }

        fn update_average(&mut self) {
            if self.list.is_empty() {
                self.average = 0.0; // dividing by a length of 0 would give NaN
                return;
            }
            let total: i32 = self.list.iter().sum();
            self.average = total as f64 / self.list.len() as f64;
        }
    }
}

use stats::AveragedCollection;
`;
module.exports = {
  id: 'p1', brown: '18.1', title: 'Encapsulation: private fields, public methods',
  focus: 'Some values must stay in step: a list and its average. If any code can change the list directly, the average goes stale. Rust lets a type keep its fields private and offer only public methods that keep the rule true. The compiler checks it.',
  hook: {
    id: 'h1', expect: { stdout: 'average 3\n' },
    code: r`struct Scores {
    list: Vec<i32>,
    average: f64,
}

fn main() {
    let mut s = Scores { list: vec![2, 4], average: 3.0 };
    s.list.push(12);
    println!("average {}", s.average);
}
`,
    ask: '`Scores` keeps a list and its average. The average is meant to follow the list. What does this program print, and what is wrong with it? What could stop `main` from changing the list on its own?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'average 6\naverage 3\n' },
      code: STATS + r`
fn main() {
    let mut c = AveragedCollection::new();
    c.add(2);
    c.add(4);
    c.add(12);
    println!("average {}", c.average());
    c.remove();
    println!("average {}", c.average());
}
`,
      read: [
        'The fields `list` and `average` have no `pub`, so they are [[private]]: only code inside `mod stats` may touch them. `main` is outside the module.',
        'The methods have `pub`, so `main` can call them. Every way to change the list (`add`, `remove`) also calls `update_average`, so the two values always agree. `update_average` is private too: it is a helper.',
        'Hiding the fields behind methods like this is called [[encapsulation]]. You could store the list in another way and `main` would not need to change.',
      ],
      words: [
        ['private', 'A field or function without `pub`. Only code in the same module (and the modules inside it) can use it.'],
        ['encapsulation', 'Keeping the fields of a type private and letting other code use it only through public methods.'],
      ] },
    { id: 'w2', text: true,
      code: `line in main                       who may touch `+'`list`'+`      state of the type

  AveragedCollection::new()          only code in mod stats   list [], average 0
  c.add(2); c.add(4); c.add(12)      add -> update_average     list [2, 4, 12], average 6
  c.remove()                         remove -> update_average  list [2, 4], average 3
  c.list.push(9)  (not written)      main is outside: refused  the rule cannot break

fixed:      every change to the list goes through a pub method, which also updates the average
not fixed:  nothing: this type has only one rule to keep
`,
      read: [
        'Read the middle column. Only the methods of the type change `list`, and each one also fixes `average`.',
        'The 4th row is a line that is not in the program. If it were, the compiler would refuse it, so the list and the average cannot drift apart.',
        'The last rows say what is fixed: the rule that the average matches the list holds after every call.',
      ],
      words: [] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'Some(30) 15\n' },
      code: STATS + r`
fn main() {
    let mut c = AveragedCollection::new();
    c.add(10);
    c.add(20);
    c.add(30);
    let last = c.remove();
    println!("{:?} {}", last, c.average());
}
`,
      ask: 'What does this program print?',
      options: ['Some(30) 15', 'Some(30) 20', 'Some(10) 15', 'None 20'], answer: 0,
      say: '`remove` takes the last item (30) out and gives it back inside `Some`. It also recalculates the average of what is left: (10 + 20) / 2 = 15. The average is always right because `remove` fixes it.',
      twin: {
        id: 'q1t', expect: { stdout: 'Some(4) 8\n' },
        code: STATS + r`
fn main() {
    let mut c = AveragedCollection::new();
    c.add(8);
    c.add(8);
    c.add(4);
    c.add(12);
    c.remove();
    let last = c.remove();
    println!("{:?} {}", last, c.average());
}
`,
        ask: 'What does this program print?',
        options: ['Some(4) 8', 'Some(12) 8', 'Some(4) 7', 'Some(8) 8'], answer: 0,
        say: 'The first `remove` takes 12 away, the second takes 4. The list is now [8, 8] and the average is 8.' } },
    { id: 'q2', expect: 'E0616',
      code: STATS + r`
fn main() {
    let mut c = AveragedCollection::new();
    c.add(5);
    c.list.push(7);
    println!("{}", c.average());
}
`,
      ask: 'Does this program compile?',
      options: ['No: `list` is private, and `main` is outside the module', 'Yes: `main` owns `c`, so it may change any field', 'No: `push` needs a mutable value and `c` is not mutable', 'Yes, but the average is wrong afterwards'], answer: 0,
      say: 'Ownership is not the question here: privacy is. `list` has no `pub`, so only code inside `mod stats` may use it. The compiler refuses the line, and that is what keeps the average honest.' },
  ],
  rules: [
    'A field without `pub` is private: only code in the same module can use it.',
    'Make the fields private and offer `pub` methods. This is called encapsulation.',
    'Every method that changes the data also keeps the rule true (here: the average).',
    '`E0616` = a private field was used from code outside its module.',
  ],
  codes: [
    '`E0616` = code outside the module tried to use a private field. Use a public method, or decide the field really should be `pub`.',
  ],
  bug: {
    id: 'b1', title: 'A field read from outside', expect: 'E0616',
    brief: '`main` only needs to read the mean. Code outside the module must not be able to change `total` or `count`. Read the error first, then pick the fix.',
    code: r`mod stats {
    pub struct Average {
        total: i32,
        count: i32,
    }

    impl Average {
        pub fn new() -> Average {
            Average { total: 0, count: 0 }
        }

        pub fn add(&mut self, value: i32) {
            self.total += value;
            self.count += 1;
        }

        fn mean(&self) -> i32 {
            self.total / self.count
        }
    }
}

use stats::Average;

fn main() {
    let mut a = Average::new();
    a.add(4);
    a.add(8);
    println!("{}", a.total / a.count);
}
`,
    options: [
      { label: 'Put `pub` on both fields', patch: [['        total: i32,', '        pub total: i32,'], ['        count: i32,', '        pub count: i32,']],
        why: 'The line would compile, but now any code can set `count` to 0 or change `total`. The rule that main must only read is gone.' },
      { label: 'Call `a.mean()` in main and leave `mean` as it is', patch: [['a.total / a.count', 'a.mean()']],
        why: '`mean` has no `pub`, so it is private too. The error would only move from the field to the method.' },
      { label: 'Put `pub` on `fn mean` and call `a.mean()` in main', patch: [['        fn mean', '        pub fn mean'], ['a.total / a.count', 'a.mean()']], expect: { stdout: '6\n' }, correct: true,
        why: '[[A public method can read private fields]] on behalf of outside code. The fields stay private, so main can read the mean but never change `total` or `count`.' },
      { label: 'Write `pub mod stats` instead of `mod stats`', patch: [['mod stats {', 'pub mod stats {']],
        why: '`main` can already see `stats`: the module is not the problem. A `pub` module does not make the fields inside its types public.' },
    ],
  },
  sum: {
    ask: 'In your own words: what is encapsulation, and what does it protect?',
    ref: 'Encapsulation means a type keeps its fields private and lets other code use it only through public methods. It protects a rule the data must follow, for example that an average always matches its list: only the type\'s own methods can change the data, and each one keeps the rule true. The compiler refuses code outside the module that touches a private field.',
    points: ['fields private, public methods are the only way in', 'it protects a rule that the data must always keep', 'the compiler refuses outside code that touches a private field'],
  },
};
