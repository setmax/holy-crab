// p11 ladder: pass a fn to a function that takes a fn pointer; return a closure that keeps a value (move).
const r = String.raw;
module.exports = {
  p11: {
    easy: {
      name: 'plus_one_of', want: '2 passed',
      goal: 'The function `apply` takes a `fn(i32) -> i32` and a number. `add_one` is a plain function that adds 1. Fill in `plus_one_of`, so that it calls `apply` with `add_one` and `x`, and returns the result.',
      hint: 'Which name is passed as the first argument? What is the second argument?',
      starter: r`fn apply(f: fn(i32) -> i32, x: i32) -> i32 {
    f(x)
}

fn add_one(n: i32) -> i32 {
    n + 1
}

fn plus_one_of(x: i32) -> i32 {
    0
}

fn main() {
    println!("{}", plus_one_of(5));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn five_gives_six() {
        assert_eq!(plus_one_of(5), 6);
    }

    #[test]
    fn nine_gives_ten() {
        assert_eq!(plus_one_of(9), 10);
    }
}
`,
      patch: [['    0\n}', '    apply(add_one, x)\n}']],
    },
    hard: {
      name: 'make_op', want: '3 passed',
      goal: 'Fill in `make_op(kind, n)`. It gives back a closure that takes one `i32`. For `"add"` the closure returns its number plus `n`. For `"mul"` it returns its number times `n`. For any other `kind` it returns its number as it is. The closure must still know `n` after `make_op` has ended.',
      hint: 'The two arms make two different closures, but the function has one return type. Which type can hold both? What must the closure take along with it, so that `n` is still there later?',
      starter: r`fn make_op(kind: &str, n: i32) -> Box<dyn Fn(i32) -> i32> {
    Box::new(|x| x)
}

fn main() {
    let add5 = make_op("add", 5);
    println!("{}", add5(1));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds() {
        let add5 = make_op("add", 5);
        assert_eq!(add5(1), 6);
        assert_eq!(add5(2), 7);
    }

    #[test]
    fn multiplies() {
        let times3 = make_op("mul", 3);
        assert_eq!(times3(4), 12);
    }

    #[test]
    fn unknown_kind_keeps_the_number() {
        let same = make_op("nope", 9);
        assert_eq!(same(7), 7);
    }
}
`,
      patch: [['    Box::new(|x| x)\n}', '    match kind {\n        "add" => Box::new(move |x| x + n),\n        "mul" => Box::new(move |x| x * n),\n        _ => Box::new(|x| x),\n    }\n}']],
    },
  },
};
