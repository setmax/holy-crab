// p3 ladder: add the derive so {:?} compiles; write describe() with format! (returns the text instead of printing it).
const r = String.raw;
module.exports = {
  p3: {
    easy: {
      name: 'print the rectangle', want: '2 passed',
      goal: 'The struct `Rectangle` should be printable with `{:?}` and `{:#?}`. Right now the code does not compile. Fix it with one line.',
      hint: 'What does the compiler need to know about this struct before `{:?}` can print it? Which line can tell it?',
      starter: r`struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let r = Rectangle { width: 3, height: 4 };
    println!("{:?}", r);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn debug_print_works() {
        let r = Rectangle { width: 3, height: 4 };
        println!("{:?}", r);
    }

    #[test]
    fn pretty_print_works() {
        let r = Rectangle { width: 3, height: 4 };
        println!("{:#?}", r);
    }
}
`,
      patch: [['struct Rectangle', '#[derive(Debug)]\nstruct Rectangle']],
    },
    hard: {
      name: 'describe a rectangle', want: '3 passed',
      goal: 'The function `describe` should give back one `String` with two parts. First the text that `{:?}` prints for the rectangle, then a newline. Then the text that `{:#?}` prints for it, then one more newline. `format!` works like `println!`, but it gives back a `String` instead of printing it. Right now `describe` gives back an empty string. Fix it.',
      hint: 'The goal asks for two texts. Which two printing forms did you learn for a struct, and how does each one look on the screen?',
      starter: r`#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn describe(r: &Rectangle) -> String {
    let one = String::from("");
    let pretty = String::from("");
    String::from("")
}

fn main() {
    let r = Rectangle { width: 3, height: 4 };
    println!("{}", describe(&r));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn small_rectangle() {
        let r = Rectangle { width: 3, height: 4 };
        assert_eq!(describe(&r), String::from("Rectangle { width: 3, height: 4 }\nRectangle {\n    width: 3,\n    height: 4,\n}\n"));
    }

    #[test]
    fn big_rectangle() {
        let r = Rectangle { width: 30, height: 50 };
        assert_eq!(describe(&r), String::from("Rectangle { width: 30, height: 50 }\nRectangle {\n    width: 30,\n    height: 50,\n}\n"));
    }

    #[test]
    fn one_by_one() {
        let r = Rectangle { width: 1, height: 1 };
        assert_eq!(describe(&r), String::from("Rectangle { width: 1, height: 1 }\nRectangle {\n    width: 1,\n    height: 1,\n}\n"));
    }
}
`,
      patch: [['let one = String::from("");', 'let one = format!("{:?}", r);'], ['let pretty = String::from("");', 'let pretty = format!("{:#?}", r);'], ['    String::from("")\n}', '    format!("{}\\n{}\\n", one, pretty)\n}']],
    },
  },
};
