// Chapter 13 exam: 15 questions, one per topic of the chapter plan (private) (Exam topics). Every program is compiled by build.js.
const r = String.raw;

module.exports = [
  { id: 'e1', expect: { stdout: '5\n' },
    ask: 'What does this program print?',
    code: r`fn main() {
    let add_one = |x| x + 1;

    println!("{}", add_one(4));
}
`,
    options: ['5', '4', '|x| x + 1', 'It does not compile'], answer: 0,
    say: '`|x| x + 1` is a closure: [[b:a small function without a name]]. The name `add_one` holds it, and `add_one(4)` calls it with 4, so the answer is 5.' },
  { id: 'e2', expect: 'E0434',
    ask: 'Does this program compile?',
    code: r`fn main() {
    let limit = 5;

    fn over(n: i32) -> bool {
        n > limit
    }

    println!("{}", over(7));
}
`,
    options: ['No: a fn cannot use a variable of the code around it', 'Yes, it prints true', 'Yes, it prints false', 'No: 7 is the wrong type'], answer: 0,
    say: 'A `fn` is [[cut off from the local variables around it]], even when it is written inside `main`. A closure can see them: `let over = |n| n > limit;` would work.' },
  { id: 'e3', expect: 'E0308',
    ask: 'Does this program compile?',
    code: r`fn main() {
    let show = |x| x;

    let a = show(5);
    let b = show(String::from("hi"));

    println!("{} {}", a, b);
}
`,
    options: ['No: the first call fixed the input type to a number, so a String does not fit', 'Yes, it prints 5 hi', 'No: a closure cannot return its input', 'Yes, but it prints hi 5'], answer: 0,
    say: 'A closure has one type for each input, and [[the first call decides it]]. After `show(5)` the input is a number, so `show(String::from("hi"))` is a type mismatch.' },
  { id: 'e4', expect: 'E0502',
    ask: 'Does this program compile?',
    code: r`fn main() {
    let mut v = vec![1];
    let mut add = || v.push(2);

    println!("{:?}", v);
    add();
}
`,
    options: ['No: the closure holds a mutable borrow of v until its last call, so v cannot be read in between', 'Yes, it prints [1]', 'Yes, it prints [1, 2]', 'No: a closure cannot push to a vec'], answer: 0,
    say: 'The closure changes `v`, so it borrows it mutably. That borrow lasts until `add()` is called, so the `println!` in between breaks [[the rule of one mutable borrow and no readers]].' },
  { id: 'e5', expect: 'E0382',
    ask: 'Does this program compile?',
    code: r`fn main() {
    let name = String::from("frog");
    let hello = move || println!("hi {}", name);

    hello();
    println!("{}", name);
}
`,
    options: ['No: move gave name to the closure, so main cannot use it', 'Yes, move makes a copy of name', 'Yes, it prints hi frog and then frog', 'No: a closure cannot print'], answer: 0,
    say: '`move` makes the closure [[take its variables for good]]. A `String` is not copied, it is moved, so `name` is gone in `main` after the closure is made.' },
  { id: 'e6', expect: { stdout: '2\n' },
    ask: 'This function takes `F: FnMut()`. Why is `FnMut` the right word and not `Fn`?',
    code: r`fn call_twice<F: FnMut()>(mut f: F) {
    f();
    f();
}

fn main() {
    let mut count = 0;

    call_twice(|| count += 1);

    println!("{}", count);
}
`,
    options: ['The closure changes count each time it runs', 'The closure only reads count', 'The closure gives back a number', 'The closure was made with move'], answer: 0,
    say: '`Fn` is for closures that [[only read what they hold]]. This one adds to `count`, so it needs `FnMut`. Running twice is fine for both.' },
  { id: 'e7', expect: 'E0382',
    ask: 'Does this program compile?',
    code: r`fn main() {
    let name = String::from("frog");
    let take = move || name;

    let a = take();
    let b = take();

    println!("{} {}", a, b);
}
`,
    options: ['No: the closure moves name out when it runs, so it can run only once', 'Yes, it prints frog frog', 'Yes, it prints frog and then an empty line', 'No: a closure cannot give back a String'], answer: 0,
    say: 'Giving `name` back hands it to the caller, so the second call has nothing left to give. A closure like this is `FnOnce`: [[one call only]].' },
  { id: 'e8', expect: { stdout: 'Some(5) None\n' },
    ask: 'What does this program print?',
    code: r`fn main() {
    let v = vec![5];
    let mut it = v.into_iter();

    println!("{:?} {:?}", it.next(), it.next());
}
`,
    options: ['Some(5) None', 'Some(5) Some(5)', '5 None', 'It does not compile: it needs to be mut'], answer: 0,
    say: '`next` gives `Some(item)` while items are left and `None` after. It [[changes the iterator]], which is why `it` is `mut`: here it already is, so the program compiles.' },
  { id: 'e9', expect: { stdout: 'Some(1)\n' },
    ask: 'In `impl Iterator for Counter`, what does `type Item = u32;` say?',
    code: r`struct Counter {
    count: u32,
}

impl Iterator for Counter {
    type Item = u32;

    fn next(&mut self) -> Option<Self::Item> {
        if self.count < 3 {
            self.count += 1;
            Some(self.count)
        } else {
            None
        }
    }
}

fn main() {
    let mut c = Counter { count: 0 };

    println!("{:?}", c.next());
}
`,
    options: ['Each call of next gives Some of a u32, or None at the end', 'Counter has a field called Item', 'Counter can count no higher than a u32', 'next must be given a u32 as an argument'], answer: 0,
    say: '`Item` is the type of [[b:what the iterator hands out]]. `next` returns `Option<Self::Item>`, which here is `Option<u32>`.' },
  { id: 'e10', expect: 'E0382',
    ask: 'Does this program compile?',
    code: r`fn main() {
    let v = vec![1, 2, 3];
    let it = v.iter();

    let total: i32 = it.sum();
    let again: i32 = it.sum();

    println!("{} {}", total, again);
}
`,
    options: ['No: sum uses the iterator up, so it cannot be used a second time', 'Yes, it prints 6 6', 'Yes, it prints 6 0', 'No: sum needs a closure'], answer: 0,
    say: '`sum` [[takes the iterator itself]] and goes through all of it. After the first `sum`, `it` is gone.' },
  { id: 'e11', expect: { stdout: 'done\n' },
    ask: 'What does this program print?',
    code: r`fn main() {
    let v = vec![1, 2, 3];

    let _doubled = v.iter().map(|n| {
        println!("saw {}", n);
        n * 2
    });

    println!("done");
}
`,
    options: ['done', 'saw 1, saw 2, saw 3 and then done', 'saw 1, saw 2, saw 3', 'It does not compile'], answer: 0,
    say: '`map` is lazy: [[it only makes a plan]]. Nothing runs the closure until something asks for the items, like `sum` or `collect`. Here nothing does, so only "done" is printed.' },
  { id: 'e12', expect: 'E0283',
    ask: 'Does this program compile?',
    code: r`fn main() {
    let v = vec![1, 2, 3];

    let doubled = v.iter().map(|n| n * 2).collect();
}
`,
    options: ['No: collect cannot tell what kind of collection to make', 'Yes, doubled is a Vec', 'Yes, doubled is an iterator', 'No: map needs a second closure'], answer: 0,
    say: '`collect` can build many kinds of collections, so [[it needs to be told which one]]: `let doubled: Vec<i32> = ...` or `collect::<Vec<_>>()`.' },
  { id: 'e13', expect: { stdout: '[8, 10]\n' },
    ask: 'What does this program print?',
    code: r`fn main() {
    let limit = 5;
    let v = vec![3, 8, 5, 10];

    let big: Vec<i32> = v.into_iter().filter(|n| *n > limit).collect();

    println!("{:?}", big);
}
`,
    options: ['[8, 10]', '[8, 5, 10]', '[3, 5]', 'It does not compile'], answer: 0,
    say: 'The closure reads `limit` from the code around it. It keeps the numbers bigger than 5: 8 and 10. The 5 is not bigger than 5.' },
  { id: 'e14', expect: { stdout: 'frog\n' },
    ask: 'The ch12 `build` wrote `args[1].clone()`. Why was the clone needed there?',
    code: r`fn main() {
    let args = vec![
        String::from("minigrep"),
        String::from("frog"),
    ];

    let query = args[1].clone();

    println!("{}", query);
}
`,
    options: ['The list owns the String, and indexing only borrows it, so a copy was needed to keep one', 'clone makes the program faster', 'A String cannot be printed without clone', 'Every String must be cloned before it is used'], answer: 0,
    say: 'Square brackets give a borrow of the item, and `Config` wanted to own its words. Taking the items from an iterator with `next` [[hands them out themselves]], so the iterator version needs no clone.' },
  { id: 'e15', expect: { stdout: '2 2\n' },
    ask: 'This loop and this chain both count the numbers over 2. What is true?',
    code: r`fn main() {
    let v = vec![1, 2, 3, 4];

    let mut a = 0;
    for n in &v {
        if *n > 2 {
            a += 1;
        }
    }

    let b = v.into_iter().filter(|n| *n > 2).count();

    println!("{} {}", a, b);
}
`,
    options: ['Both give 2, and the chain costs the same as the loop', 'Both give 2, but the chain is slower', 'The chain gives 3', 'It does not compile'], answer: 0,
    say: 'Both count 3 and 4, so both give 2. The book calls the chain [[b:zero-cost]]: the compiler makes the same kind of steps for both, so choose the one that reads better.' },
];
