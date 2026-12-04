// p6 ladder: rewrite a match with `_ => ()` as if let; first_or_zero with let...else; has_value with matches!. Tests compare with assert_eq! on i32 and bool only (no == or assert_eq! on an enum).
const r = String.raw;
module.exports = {
  p6: {
    easy: {
      name: 'label with if let', want: '3 passed',
      goal: 'The function `label` should give back `value N` when `o` holds a number `N`, and `nothing` when it does not. Right now the `Some` case does nothing, so the text is always `nothing`. Replace the `match` with an `if let` that sets the text when there is a number.',
      hint: 'Which one case do you care about here? What does the other case need to do?',
      starter: r`fn label(o: Option<i32>) -> String {
    let mut s = String::from("nothing");
    match o {
        Some(n) => (),
        _ => (),
    }
    s
}

fn main() {
    println!("{}", label(Some(4)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_number_is_shown() {
        assert_eq!(label(Some(4)), String::from("value 4"));
    }

    #[test]
    fn a_negative_number_is_shown() {
        assert_eq!(label(Some(-1)), String::from("value -1"));
    }

    #[test]
    fn none_is_nothing() {
        assert_eq!(label(None), String::from("nothing"));
    }
}
`,
      patch: [['    match o {\n        Some(n) => (),\n        _ => (),\n    }\n', '    if let Some(n) = o {\n        s = format!("value {}", n);\n    }\n']],
    },
    hard: {
      name: 'first or zero and has value', want: '4 passed',
      goal: 'Two functions. `first_or_zero` gives back the number inside `o`, or 0 when `o` is `None`. Write it with `let ... else`, so the rest of the function is not nested. `has_value` gives `true` when `n` holds a number, and `false` when it does not. Write it with `matches!`. Right now `first_or_zero` always gives 0, and `has_value` always gives `false`. Fix both.',
      hint: 'When the value is missing, what should the function do before it reaches the next line? Is there a short way to ask a pattern a yes-or-no question?',
      starter: r`fn first_or_zero(o: Option<i32>) -> i32 {
    0
}

fn has_value(n: Option<i32>) -> bool {
    false
}

fn main() {
    println!("{}", first_or_zero(Some(3)));
    println!("{}", has_value(Some(3)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_is_the_number() {
        assert_eq!(first_or_zero(Some(3)), 3);
    }

    #[test]
    fn first_of_none_is_zero() {
        assert_eq!(first_or_zero(None), 0);
    }

    #[test]
    fn a_value_is_true() {
        assert_eq!(has_value(Some(1)), true);
    }

    #[test]
    fn none_is_false() {
        assert_eq!(has_value(None), false);
    }
}
`,
      patch: [['fn first_or_zero(o: Option<i32>) -> i32 {\n    0\n}', 'fn first_or_zero(o: Option<i32>) -> i32 {\n    let Some(n) = o else {\n        return 0;\n    };\n    n\n}'], ['fn has_value(n: Option<i32>) -> bool {\n    false\n}', 'fn has_value(n: Option<i32>) -> bool {\n    matches!(n, Some(_))\n}']],
    },
  },
};
