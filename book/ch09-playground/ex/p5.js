// p5 ladder: change the return type to Box<dyn Error>; then write a function that uses ? on a parse and on a String error.
const r = String.raw;
module.exports = {
  p5: {
    easy: {
      name: 'add or refuse', want: '3 passed',
      goal: 'The function `add_positive` gives back `ParseIntError` as its error type, so its `?` on `check_positive` does not compile. Change the return type so one `Box<dyn Error>` can hold both kinds of error. Then the three tests pass.',
      hint: 'Your lines that can fail give two kinds of error. What must the return type be able to hold?',
      starter: r`use std::num::ParseIntError;

fn check_positive(n: i32) -> Result<i32, String> {
    if n < 0 {
        return Err(String::from("negative number"));
    }
    Ok(n)
}

fn add_positive(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x: i32 = a.parse()?;
    let y: i32 = b.parse()?;
    let total = check_positive(x + y)?;
    Ok(total)
}

fn main() {
    println!("{:?}", add_positive("2", "3").unwrap());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sums_two_numbers() {
        assert_eq!(add_positive("2", "3").unwrap(), 5);
    }

    #[test]
    fn refuses_text() {
        assert!(add_positive("x", "3").is_err());
    }

    #[test]
    fn refuses_negative() {
        assert!(add_positive("-4", "1").is_err());
    }
}
`,
      patch: [['use std::num::ParseIntError;', 'use std::error::Error;'], ['Result<i32, ParseIntError>', 'Result<i32, Box<dyn Error>>']],
    },
    hard: {
      name: 'add checked', want: '3 passed',
      goal: 'Write `add_checked`. It parses both texts, adds the two numbers, and passes the sum through `check_positive`. Its return type must hold any kind of error. Text that is not a number gives an error. A negative sum gives an error. A good pair gives back the sum.',
      hint: 'Which lines of the function can fail? Each one gives back a different kind of error. What does the caller get if either fails?',
      starter: r`use std::error::Error;

fn check_positive(n: i32) -> Result<i32, String> {
    if n < 0 {
        return Err(String::from("negative number"));
    }
    Ok(n)
}

fn add_checked(a: &str, b: &str) -> Result<i32, Box<dyn Error>> {
    Ok(0)
}

fn main() {
    match add_checked("2", "3") {
        Ok(n) => println!("sum: {}", n),
        Err(e) => println!("error: {}", e),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_good_numbers() {
        assert_eq!(add_checked("2", "3").unwrap(), 5);
    }

    #[test]
    fn refuses_negative_sum() {
        assert!(add_checked("-4", "1").is_err());
    }

    #[test]
    fn refuses_text() {
        assert!(add_checked("x", "1").is_err());
    }
}
`,
      patch: [['    Ok(0)\n}', '    let x: i32 = a.parse()?;\n    let y: i32 = b.parse()?;\n    let total = check_positive(x + y)?;\n    Ok(total)\n}']],
    },
  },
};
