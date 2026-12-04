// p1 ladder: private fields, pub methods.
const r = String.raw;
module.exports = {
  p1: {
    easy: {
      name: 'average_getter', want: '1 passed',
      goal: 'The fields `total` and `count` of `Average` are public. Make both private. Then add a `pub` method `average` to `Average` that returns the average of the two numbers as an `f64`. The test sits outside the module, so it may only call `pub` methods.',
      hint: 'Which word, when it is missing in front of a field, hides the field from code outside the module? Where must the new method go so that `main` and the test can call it?',
      starter: r`mod shop {
    pub struct Average {
        pub total: i32,
        pub count: i32,
    }

    impl Average {
        pub fn new(total: i32, count: i32) -> Average {
            Average { total, count }
        }
    }
}

use shop::Average;

fn main() {
    println!("{}", Average::new(9, 3).average());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_the_average() {
        assert_eq!(Average::new(9, 3).average(), 3.0);
    }
}
`,
      patch: [
        ['        pub total: i32,\n        pub count: i32,', '        total: i32,\n        count: i32,'],
        ['            Average { total, count }\n        }', '            Average { total, count }\n        }\n\n        pub fn average(&self) -> f64 {\n            self.total as f64 / self.count as f64\n        }'],
      ],
    },
    hard: {
      name: 'counter', want: '2 passed',
      goal: 'Write the four bodies in `mod counter`. The field `count` must stay private. `new` starts the counter at 0. `hit` adds 1. `get` gives back the count. `reset` sets the count back to 0.',
      hint: 'What value should a new counter hold? Which kind of `self` lets a method change a field? What type must `get` return, and what must it give back?',
      starter: r`mod counter {
    pub struct Counter {
        count: u32,
    }

    impl Counter {
        pub fn new() -> Counter {
            todo!()
        }

        pub fn hit(&mut self) {
            todo!()
        }

        pub fn get(&self) -> u32 {
            todo!()
        }

        pub fn reset(&mut self) {
            todo!()
        }
    }
}

use counter::Counter;

fn main() {
    let mut c = Counter::new();
    c.hit();
    println!("{}", c.get());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_hits() {
        let mut c = Counter::new();
        c.hit();
        c.hit();
        assert_eq!(c.get(), 2);
    }

    #[test]
    fn reset_goes_back_to_zero() {
        let mut c = Counter::new();
        c.hit();
        c.reset();
        assert_eq!(c.get(), 0);
    }
}
`,
      patch: [
        ['pub fn new() -> Counter {\n            todo!()', 'pub fn new() -> Counter {\n            Counter { count: 0 }'],
        ['pub fn hit(&mut self) {\n            todo!()', 'pub fn hit(&mut self) {\n            self.count += 1;'],
        ['pub fn get(&self) -> u32 {\n            todo!()', 'pub fn get(&self) -> u32 {\n            self.count'],
        ['pub fn reset(&mut self) {\n            todo!()', 'pub fn reset(&mut self) {\n            self.count = 0;'],
      ],
    },
  },
};
