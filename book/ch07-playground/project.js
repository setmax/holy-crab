// Chapter 7 mini-project (25 min, needs p1-p5): "Bank". Four steps, each with its own test box. Every starter carries the solved steps before it.
// Offline: no input and no output files. Edition 2021.
const fill = (code, patches) => patches.reduce((c, [a, b]) => c.replace(a, b), code);

const HEAD = `fn main() {}

`;

// Step 1 starter: the struct, open and owner. Both bodies are todo.
const BANK_T1 = `mod bank {
    pub struct Account {
        owner: String,
        balance: u64,
    }

    pub fn open(owner: String) -> Account {
        todo!()
    }

    impl Account {
        pub fn owner(&self) -> &str {
            todo!()
        }
    }
}

`;
const BANK_S1 = fill(BANK_T1, [
  ['pub fn open(owner: String) -> Account {\n        todo!()\n', 'pub fn open(owner: String) -> Account {\n        Account { owner, balance: 0 }\n'],
  ['pub fn owner(&self) -> &str {\n            todo!()\n', 'pub fn owner(&self) -> &str {\n            &self.owner\n'],
]);

// Step 2 starter: deposit and balance, both todo.
const BANK_T2 = fill(BANK_S1, [[
  '            &self.owner\n        }\n    }\n}\n',
  '            &self.owner\n        }\n\n        pub fn deposit(&mut self, n: u64) {\n            todo!()\n        }\n\n        pub fn balance(&self) -> u64 {\n            todo!()\n        }\n    }\n}\n',
]]);
const BANK_S2 = fill(BANK_T2, [
  ['pub fn deposit(&mut self, n: u64) {\n            todo!()\n', 'pub fn deposit(&mut self, n: u64) {\n            self.balance += n;\n'],
  ['pub fn balance(&self) -> u64 {\n            todo!()\n', 'pub fn balance(&self) -> u64 {\n            self.balance\n'],
]);

// Step 3 starter: the report module with summary, todo.
const REPORT_T = `mod report {
    pub fn summary(a: &super::bank::Account) -> String {
        todo!()
    }
}

`;
const REPORT_S = fill(REPORT_T, [['    pub fn summary(a: &super::bank::Account) -> String {\n        todo!()\n', '    pub fn summary(a: &super::bank::Account) -> String {\n        let state = if a.balance() == 0 { "no money" } else { "has money" };\n        String::from(a.owner()) + ": " + state\n']]);

// Test boxes, one per step.
const TEST1 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn open_keeps_the_owner_name() {
        let a = bank::open(String::from("Ana"));
        assert_eq!(a.owner(), "Ana");
    }

    #[test]
    fn two_accounts_keep_their_own_owners() {
        let a = bank::open(String::from("Ana"));
        let b = bank::open(String::from("Ben"));
        assert_eq!(a.owner(), "Ana");
        assert_eq!(b.owner(), "Ben");
    }
}
`;
const TEST2 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_deposits_add_up() {
        let mut a = bank::open(String::from("Ana"));
        a.deposit(5);
        a.deposit(7);
        assert_eq!(a.balance(), 12);
    }

    #[test]
    fn a_new_account_starts_at_zero() {
        let a = bank::open(String::from("Ben"));
        assert_eq!(a.balance(), 0);
    }

    #[test]
    fn deposits_stay_with_their_account() {
        let mut a = bank::open(String::from("Ana"));
        let b = bank::open(String::from("Ben"));
        a.deposit(4);
        assert_eq!(a.balance(), 4);
        assert_eq!(b.balance(), 0);
    }
}
`;
const TEST3 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_new_account_has_no_money_in_its_summary() {
        let a = bank::open(String::from("Ana"));
        assert_eq!(report::summary(&a), "Ana: no money");
    }

    #[test]
    fn a_deposit_changes_the_summary() {
        let mut a = bank::open(String::from("Ana"));
        a.deposit(5);
        assert_eq!(report::summary(&a), "Ana: has money");
    }
}
`;
const TEST4 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn open_is_called_by_its_short_name() {
        let a = open(String::from("Cy"));
        assert_eq!(a.owner(), "Cy");
    }

    #[test]
    fn the_short_name_works_with_the_report() {
        let mut a = open(String::from("Cy"));
        a.deposit(1);
        assert_eq!(report::summary(&a), "Cy: has money");
    }
}
`;

const TODO_S2 = HEAD + BANK_T2;
const TODO_S3 = HEAD + BANK_S2 + REPORT_T;

module.exports = {
  title: 'Bank',
  intro: 'Build a small bank in four steps, about 25 minutes. Step 1 opens an account and reads its owner, step 2 adds money, step 3 writes a summary in a module of its own, and step 4 re-exports `open`. Each step has its own test box. `todo!()` marks a place where you write code: replace it. [[Do them in order]]: every starter already holds the steps before it.',
  steps: [
    {
      name: 'open', want: '2 passed',
      goal: 'Step 1 of 4. Write the start of the bank. `open` takes the owner\'s name and gives back a new `Account` with a balance of 0. `owner` gives back the name as text, without moving it out of the account. The fields stay private: only code inside `bank` may read or set them.\n\nReplace the two `todo!()` lines: one in `open`, one in `owner`.',
      hint: 'What must a new account hold in each of its two fields? Where does the name live once the account is made, and how can you show it to a caller without giving it away?',
      starter: `${HEAD}${BANK_T1}${TEST1}`,
      patch: [
        ['pub fn open(owner: String) -> Account {\n        todo!()\n', 'pub fn open(owner: String) -> Account {\n        Account { owner, balance: 0 }\n'],
        ['pub fn owner(&self) -> &str {\n            todo!()\n', 'pub fn owner(&self) -> &str {\n            &self.owner\n'],
      ],
    },
    {
      name: 'deposit', want: '3 passed',
      goal: 'Step 2 of 4. Add money to the account. `deposit` takes an amount and adds it to `balance`. `balance` gives back the current amount. Step 1 is done.\n\nReplace the two `todo!()` lines: one in `deposit`, one in `balance`.',
      hint: 'What must a function be allowed to do to the account if it changes a field? What does the amount have to do to the field, and how do you give back its value?',
      starter: `${TODO_S2}${TEST2}`,
      patch: [
        ['pub fn deposit(&mut self, n: u64) {\n            todo!()\n', 'pub fn deposit(&mut self, n: u64) {\n            self.balance += n;\n'],
        ['pub fn balance(&self) -> u64 {\n            todo!()\n', 'pub fn balance(&self) -> u64 {\n            self.balance\n'],
      ],
    },
    {
      name: 'summary', want: '2 passed',
      goal: 'Step 3 of 4. Write the `report` module. Its `summary` takes a reference to an `Account` that lives in `bank`. It gives back one line: the owner, a colon, a space, then `no money` if the balance is 0, or `has money` if it is not. For example `Ana: no money`. Build the first part with `String::from` and join the rest with `+`. `report` and `bank` are sibling modules at the top of the file, so the path to `Account` must start by going up one level.\n\nReplace the `todo!()` line in `summary`. Steps 1 and 2 are done.',
      hint: 'From inside `report`, where do the names of the top of the file live, compared with where you stand? Once you are there, how do you name the `Account` type that sits in `bank`?',
      starter: `${TODO_S3}${TEST3}`,
      patch: [['    pub fn summary(a: &super::bank::Account) -> String {\n        todo!()\n', '    pub fn summary(a: &super::bank::Account) -> String {\n        let state = if a.balance() == 0 { "no money" } else { "has money" };\n        String::from(a.owner()) + ": " + state\n']],
    },
    {
      name: 'reexport', want: '2 passed',
      goal: 'Step 4 of 4. Make `open` reachable from the top of the file by its short name. Add one line before `mod bank`: `pub use bank::open;`. The tests call `open(...)` with no path, so the name must exist at the top. Steps 1 to 3 are done.',
      hint: 'The tests write `open` with no path. What must the top of the file say so that the name `open` exists there, and is also visible to the test box?',
      starter: `${HEAD}${BANK_S2}${REPORT_S}${TEST4}`,
      patch: [['mod bank {', 'pub use bank::open;\n\nmod bank {']],
    },
  ],
};
