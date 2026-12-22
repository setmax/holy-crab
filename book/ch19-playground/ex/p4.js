// p4 ladder: `|` gives one arm several values, `..=` gives an arm a run of values; arms are tried from the top.
const r = String.raw;
module.exports = {
  p4: {
    easy: {
      name: 'char_kind', want: '3 passed',
      goal: 'The function `char_kind` takes one `char` called `c`. Return the String "vowel" for a, e, i, o or u. Return "digit" for the characters 0 to 9. Return "other" for every other character. Use one `match` on `c`.',
      hint: 'Which characters should get the word "vowel", and can one arm take all of them? How can one arm cover the characters 0 to 9? What should the last arm catch?',
      starter: r`fn char_kind(c: char) -> String {
    String::new()
}

fn main() {
    println!("{}", char_kind('a'));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn vowels_are_vowel() {
        assert_eq!(char_kind('a'), "vowel");
        assert_eq!(char_kind('o'), "vowel");
    }

    #[test]
    fn digits_are_digit() {
        assert_eq!(char_kind('0'), "digit");
        assert_eq!(char_kind('7'), "digit");
    }

    #[test]
    fn other_characters_are_other() {
        assert_eq!(char_kind('z'), "other");
        assert_eq!(char_kind(' '), "other");
    }
}
`,
      patch: [['    String::new()\n}\n\nfn main', '    match c {\n        \'a\' | \'e\' | \'i\' | \'o\' | \'u\' => String::from("vowel"),\n        \'0\'..=\'9\' => String::from("digit"),\n        _ => String::from("other"),\n    }\n}\n\nfn main']],
    },
    hard: {
      name: 'grade_score', want: '3 passed',
      goal: 'The function `grade_score` takes one `u32` called `score`. Return a `char` for the score. A score of 0 or 100 gives \'X\'. A score from 90 to 99 gives \'A\'. A score from 80 to 89 gives \'B\'. A score from 70 to 79 gives \'C\'. A score from 60 to 69 gives \'D\'. A score from 1 to 59 gives \'F\'. Any other score gives \'?\'. Use one `match` on `score`. Write the 0 and 100 case in one arm with `|`, and write the other bands with `..=` ranges.',
      hint: 'Which two scores share one arm? Where must each band start and end, so that no score fits two arms? What should happen to a score above 100? Which arm should catch every score that no other arm took?',
      starter: r`fn grade_score(score: u32) -> char {
    '-'
}

fn main() {
    println!("{}", grade_score(95));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn zero_and_hundred_are_x() {
        assert_eq!(grade_score(0), 'X');
        assert_eq!(grade_score(100), 'X');
    }

    #[test]
    fn bands_give_letters() {
        assert_eq!(grade_score(95), 'A');
        assert_eq!(grade_score(90), 'A');
        assert_eq!(grade_score(89), 'B');
        assert_eq!(grade_score(75), 'C');
        assert_eq!(grade_score(60), 'D');
        assert_eq!(grade_score(59), 'F');
        assert_eq!(grade_score(1), 'F');
    }

    #[test]
    fn above_hundred_is_question_mark() {
        assert_eq!(grade_score(101), '?');
    }
}
`,
      patch: [['    \'-\'\n}\n\nfn main', '    match score {\n        0 | 100 => \'X\',\n        90..=99 => \'A\',\n        80..=89 => \'B\',\n        70..=79 => \'C\',\n        60..=69 => \'D\',\n        1..=59 => \'F\',\n        _ => \'?\',\n    }\n}\n\nfn main']],
    },
  },
};
