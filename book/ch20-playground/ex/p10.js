// p10 ladder: pass &str instead of str; a generic show with ?Sized called with a &str and a &i32.
const r = String.raw;
module.exports = {
  p10: {
    easy: {
      name: 'wrap_text', want: '2 passed',
      goal: 'The function `wrap_text` takes `str`, which has no size the compiler knows, so it does not compile. Change the parameter so it takes `&str` instead. The body stays the same.',
      hint: 'Which form of the text has a size the compiler knows: the text itself, or a reference to it?',
      starter: r`fn wrap_text(s: str) -> String {
    format!("<{}>", s)
}

fn main() {
    println!("{}", wrap_text("ok"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wraps_a_word() {
        assert_eq!(wrap_text("ok"), "<ok>");
    }

    #[test]
    fn wraps_empty() {
        assert_eq!(wrap_text(""), "<>");
    }
}
`,
      patch: [['fn wrap_text(s: str)', 'fn wrap_text(s: &str)']],
    },
    hard: {
      name: 'show_any', want: '2 passed',
      goal: 'Fill in `show_any`. It takes a list of references, `&[&T]`, and gives back one String. Each item is wrapped in square brackets, in order, with no spaces. So `show_any(&["ok", "hi"])` gives `[ok][hi]`, and `show_any(&[&5, &7])` gives `[5][7]`. The list may also hold text values such as `"ok"`.',
      hint: 'Which type does the list `&["ok", "hi"]` make `T`? Does the bound on `T` let that type in?',
      starter: r`use std::fmt::Display;

fn show_any<T: Display>(items: &[&T]) -> String {
    String::new()
}

fn main() {
    println!("{}", show_any(&[&5, &7]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shows_text() {
        assert_eq!(show_any(&["ok", "hi"]), "[ok][hi]");
    }

    #[test]
    fn shows_numbers() {
        assert_eq!(show_any(&[&5, &7]), "[5][7]");
    }
}
`,
      patch: [['fn show_any<T: Display>', 'fn show_any<T: Display + ?Sized>'], ['    String::new()\n}', '    let mut out = String::new();\n    for item in items {\n        out.push_str(&format!("[{}]", item));\n    }\n    out\n}']],
    },
  },
};
