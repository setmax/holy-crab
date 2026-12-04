// p2 ladder: no inheritance. Default methods and generics with a trait bound.
const r = String.raw;
module.exports = {
  p2: {
    easy: {
      name: 'greet_default', want: '1 passed',
      goal: 'The default method `greet` in the trait is `todo!()`. Write its body. It must return the text `Hi, ` then the name that `name` gives, then `!`.',
      hint: 'Which method already gives the name? How can a method call another method of the same type? How can you put text and a value into one String?',
      starter: r`trait Speak {
    fn name(&self) -> String;

    fn greet(&self) -> String {
        todo!()
    }
}

struct Dog;

impl Speak for Dog {
    fn name(&self) -> String {
        String::from("Rex")
    }
}

fn main() {
    println!("{}", Dog.greet());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greets_by_name() {
        assert_eq!(Dog.greet(), "Hi, Rex!");
    }
}
`,
      patch: [['todo!()', 'format!("Hi, {}!", self.name())']],
    },
    hard: {
      name: 'loudest', want: '2 passed',
      goal: 'Write `loudest`: a plain `fn` that takes two values of the same type that has `Speak`. It returns the `shout` of the one with the higher `volume`. If the two volumes are equal, it returns the `shout` of the first one.',
      hint: 'Which method gives the number to compare? When the two numbers are equal, which argument should win? Which method gives the text to return, so does `loudest` need to build it?',
      starter: r`trait Speak {
    fn volume(&self) -> u32;

    fn word(&self) -> String;

    fn shout(&self) -> String {
        format!("{}!", self.word())
    }
}

struct Animal {
    level: u32,
    sound: String,
}

impl Speak for Animal {
    fn volume(&self) -> u32 {
        self.level
    }

    fn word(&self) -> String {
        self.sound.clone()
    }
}

fn loudest<T: Speak>(a: &T, b: &T) -> String {
    todo!()
}

fn main() {
    let a = Animal { level: 4, sound: String::from("moo") };
    println!("{}", loudest(&a, &a));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picks_the_louder_one() {
        let quiet = Animal { level: 2, sound: String::from("squeak") };
        let loud = Animal { level: 9, sound: String::from("woof") };
        assert_eq!(loudest(&quiet, &loud), "woof!");
    }

    #[test]
    fn order_does_not_matter() {
        let quiet = Animal { level: 2, sound: String::from("squeak") };
        let loud = Animal { level: 9, sound: String::from("woof") };
        assert_eq!(loudest(&loud, &quiet), "woof!");
    }
}
`,
      patch: [['todo!()', 'if a.volume() >= b.volume() {\n        a.shout()\n    } else {\n        b.shout()\n    }']],
    },
  },
};
