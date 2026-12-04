// p3 ladder: a private field read from outside (E0616); a struct with a private field and pub fns. Tests call the module paths from outside.
const r = String.raw;
module.exports = {
  p3: {
    easy: {
      name: 'account balance', want: '2 passed',
      goal: 'The tests read the field `balance` from outside the `bank` module, but the field has no `pub`, so the build fails. Open that one field so the tests can read it. Do not change anything else.',
      hint: 'What does the compiler say about the line in the test? What must the field have so that code outside the module may read it?',
      starter: r`mod bank {
    pub struct Account {
        balance: u32,
    }

    impl Account {
        pub fn new() -> Account {
            Account { balance: 0 }
        }

        pub fn add(&mut self, n: u32) {
            self.balance += n;
        }
    }
}

fn main() {
    let mut a = bank::Account::new();
    a.add(5);
    println!("done");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn new_starts_at_zero() {
        let a = bank::Account::new();
        assert_eq!(a.balance, 0);
    }

    #[test]
    fn add_counts() {
        let mut a = bank::Account::new();
        a.add(5);
        a.add(2);
        assert_eq!(a.balance, 7);
    }
}
`,
      patch: [['        balance: u32,', '        pub balance: u32,']],
    },
    hard: {
      name: 'bank account', want: '2 passed',
      goal: 'Finish `Account`. `new` is done: it takes an owner name and starts with balance 0. Write `deposit`, which adds money to the balance, and `balance`, which hands the balance out. The field `balance` stays private, so the tests read it through `balance()`.',
      hint: 'Which function is still empty? What should it do to the number the struct keeps, and what should `balance` return?',
      starter: r`mod bank {
    pub struct Account {
        owner: String,
        balance: u32,
    }

    impl Account {
        pub fn new(owner: &str) -> Account {
            Account { owner: String::from(owner), balance: 0 }
        }

        pub fn owner(&self) -> &str {
            &self.owner
        }

        pub fn deposit(&mut self, n: u32) {
            // the balance grows by n here
        }

        pub fn balance(&self) -> u32 {
            0
        }
    }
}

fn main() {
    let a = bank::Account::new("ana");
    println!("{}", a.owner());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn new_is_empty() {
        let a = bank::Account::new("ana");
        assert_eq!(a.balance(), 0);
        assert_eq!(a.owner(), "ana");
    }

    #[test]
    fn deposits_add_up() {
        let mut a = bank::Account::new("ana");
        a.deposit(10);
        a.deposit(5);
        assert_eq!(a.balance(), 15);
    }
}
`,
      patch: [['            // the balance grows by n here', '            self.balance += n;'], ['        pub fn balance(&self) -> u32 {\n            0', '        pub fn balance(&self) -> u32 {\n            self.balance']],
    },
  },
};
