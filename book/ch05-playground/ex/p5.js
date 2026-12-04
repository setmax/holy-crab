// p5 ladder: change a self method to &self; write into_name and rename with self by value.
const r = String.raw;
module.exports = {
  p5: {
    easy: {
      name: 'keep the user', want: '1 passed',
      goal: 'The method `name_copy` should give back the name, and the user should still be usable after the call. Right now it takes the whole `User`, so the test cannot read `email` afterwards. Fix it.',
      hint: 'Does `name_copy` need to keep the whole value, or only look at it? What in the parameter list tells the method how it gets the value?',
      starter: r`struct User {
    name: String,
    email: String,
}

impl User {
    fn name_copy(self) -> String {
        self.name.clone()
    }
}

fn main() {
    let u = User { name: String::from("ana"), email: String::from("a@mail.com") };
    println!("{}", u.name_copy());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn name_copy_keeps_the_user() {
        let u = User { name: String::from("ana"), email: String::from("a@mail.com") };
        let n = u.name_copy();
        assert_eq!(n, "ana");
        assert_eq!(u.email, "a@mail.com");
    }
}
`,
      patch: [['fn name_copy(self)', 'fn name_copy(&self)']],
    },
    hard: {
      name: 'into and rename', want: '3 passed',
      goal: 'Two methods on `User` are stubs. `into_name` should give back the name, taking the whole `User`. `rename` should take the whole `User` and a new name, and give back a `User` with the new name and the same email. Write both.',
      hint: 'Inside a method that takes the whole value, what can you take out of it? For `rename`, which parts of the old value does the new one keep?',
      starter: r`struct User {
    name: String,
    email: String,
}

impl User {
    fn into_name(self) -> String {
        String::from("")
    }

    fn rename(self, name: String) -> User {
        User { name: String::from(""), email: self.email }
    }
}

fn main() {
    let u = User { name: String::from("ana"), email: String::from("a@mail.com") };
    let v = u.rename(String::from("bo"));
    println!("{} {}", v.name, v.email);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample() -> User {
        User { name: String::from("ana"), email: String::from("a@mail.com") }
    }

    #[test]
    fn into_name_gives_the_name() {
        assert_eq!(sample().into_name(), "ana");
    }

    #[test]
    fn rename_sets_the_name() {
        let v = sample().rename(String::from("bo"));
        assert_eq!(v.name, "bo");
    }

    #[test]
    fn rename_keeps_the_email() {
        let v = sample().rename(String::from("bo"));
        assert_eq!(v.email, "a@mail.com");
    }
}
`,
      patch: [['String::from("")\n    }\n\n    fn rename', 'self.name\n    }\n\n    fn rename'], ['User { name: String::from(""), email: self.email }', 'User { name, ..self }']],
    },
  },
};
