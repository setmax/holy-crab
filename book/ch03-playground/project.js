// Mini-project (45 min, after p7): "Number helpers". Four small functions, each with its own tests.
// Numbers and bools only (no String/&str types). Uses p5 (functions), p6 (if), p7 (for, while).
module.exports = {
  title: 'Number helpers',
  intro: 'Four small helpers for a number toolkit. Each one has its own test box. Do them in order: every step uses an idea from the parts before it.',
  steps: [
    {
      name: 'celsius_to_f',
      goal: 'Step 1 of 4. Write `celsius_to_f` so that it turns degrees Celsius into degrees Fahrenheit: multiply by 9, divide by 5, then add 32. It takes an `f64` and gives back an `f64`. For example, 100 degrees Celsius is 212 degrees Fahrenheit.\n\nReplace the `// TODO` line with the function.',
      hint: 'What type must the input and the output have? In which order do the three steps happen, and what do decimals need in the numbers?',
      starter: `// TODO: write celsius_to_f here

fn main() {
    println!("{}", celsius_to_f(100.0));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn boiling() {
        assert_eq!(celsius_to_f(100.0), 212.0);
    }

    #[test]
    fn freezing() {
        assert_eq!(celsius_to_f(0.0), 32.0);
    }
}
`,
      patch: [['// TODO: write celsius_to_f here', 'fn celsius_to_f(c: f64) -> f64 {\n    c * 9.0 / 5.0 + 32.0\n}']],
    },
    {
      name: 'is_leap',
      goal: 'Step 2 of 4. Write `is_leap` that takes a `year` (`u32`) and gives back a `bool`. The rule: a year divisible by 400 is a leap year. Otherwise, a year divisible by 100 is not. Otherwise, a year divisible by 4 is.\n\nUse an `if` / `else if` / `else` chain that gives a value. Replace the `// TODO` line.',
      hint: 'How can you check that a number divides evenly, with nothing left over? In what order must the three questions be asked, and what does each branch give back?',
      starter: `// TODO: write is_leap here

fn main() {
    println!("{}", is_leap(2024));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn leap_years() {
        assert_eq!(is_leap(2000), true);
        assert_eq!(is_leap(2024), true);
    }

    #[test]
    fn not_leap_years() {
        assert_eq!(is_leap(1900), false);
        assert_eq!(is_leap(2023), false);
    }
}
`,
      patch: [['// TODO: write is_leap here', 'fn is_leap(year: u32) -> bool {\n    if year % 400 == 0 {\n        true\n    } else if year % 100 == 0 {\n        false\n    } else {\n        year % 4 == 0\n    }\n}']],
    },
    {
      name: 'sum_to',
      goal: 'Step 3 of 4. Write `sum_to` that takes `n` (`u32`) and gives back 1 + 2 + ... + n. So `sum_to(4)` is 10 and `sum_to(0)` is 0.\n\nUse a `for` loop. Replace the `// TODO` line with the function.',
      hint: 'If a range stops just before its end, what end value must you write so that n is included? Which variable holds the total so far, and does it need to change?',
      starter: `// TODO: write sum_to here

fn main() {
    println!("{}", sum_to(4));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn small() {
        assert_eq!(sum_to(0), 0);
        assert_eq!(sum_to(4), 10);
    }

    #[test]
    fn hundred() {
        assert_eq!(sum_to(100), 5050);
    }
}
`,
      patch: [['// TODO: write sum_to here', 'fn sum_to(n: u32) -> u32 {\n    let mut total = 0;\n    for i in 1..n + 1 {\n        total = total + i;\n    }\n    total\n}']],
    },
    {
      name: 'fib',
      goal: 'Step 4 of 4. Write `fib` that takes `n` (`u32`) and gives back the n-th number of this list, as a `u64`: 0, 1, 1, 2, 3, 5, 8, ... Each number is the sum of the two before it (the list is called the Fibonacci sequence). So `fib(0)` is 0, `fib(1)` is 1 and `fib(10)` is 55.\n\nUse a `while` loop (no calling `fib` from inside `fib`). Replace the `// TODO` line with the function.',
      hint: 'Which two numbers must you remember at any moment? What happens to them in each round, and what counts the rounds?',
      starter: `// TODO: write fib here

fn main() {
    println!("{}", fib(10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_numbers() {
        assert_eq!(fib(0), 0);
        assert_eq!(fib(1), 1);
        assert_eq!(fib(10), 55);
    }

    #[test]
    fn big_number() {
        assert_eq!(fib(50), 12586269025);
    }
}
`,
      patch: [['// TODO: write fib here', 'fn fib(n: u32) -> u64 {\n    let mut a: u64 = 0;\n    let mut b: u64 = 1;\n    let mut i = 0;\n    while i < n {\n        let next = a + b;\n        a = b;\n        b = next;\n        i = i + 1;\n    }\n    a\n}']],
    },
  ],
};
