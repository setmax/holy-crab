// Chapter 19 mini-project (20 min, needs p5, p7, p8): "Instructions". Three steps, each with its own test box. Every starter carries the solved steps before it.
// Offline: no input and no output files. `parse` reads the bytes of one instruction and gives back what it means.
const ENUM = `#[derive(Debug, PartialEq)]
enum Instr {
    Add(u8, u8),
    Neg(u8),
    Halt,
}
`;
const PARSE_TODO = `fn parse(data: &[u8]) -> Result<Instr, String> {
    todo!()
}
`;
const MAIN = `fn main() {
    println!("{:?}", parse(&[255]));
}
`;
const S1_BODY = `match *data {
        [0, a, b] => Ok(Instr::Add(a, b)),
        [255] => Ok(Instr::Halt),
        _ => Err(String::from("unknown tag")),
    }`;
const S2_BODY = `match *data {
        [] => Err(String::from("empty")),
        [0, a, b] => Ok(Instr::Add(a, b)),
        [1, a] if a != 0 => Ok(Instr::Neg(a)),
        [1, 0] => Err(String::from("zero operand")),
        [255] => Ok(Instr::Halt),
        _ => Err(String::from("unknown tag")),
    }`;
const S1_FN = `fn parse(data: &[u8]) -> Result<Instr, String> {
    ${S1_BODY}
}
`;
const S2_FN = `fn parse(data: &[u8]) -> Result<Instr, String> {
    ${S2_BODY}
}
`;

module.exports = {
  title: 'Instructions',
  intro: 'Read one instruction from its bytes, the way a program reads a Solana instruction. The first byte is the tag. `parse` gives back `Ok` with the instruction, or `Err` with a message. You write the three tags, then the guard and the empty case, then the exact length rule. Each step has its own test box. [[Do them in order]]: every step uses the ones before it.',
  steps: [
    {
      name: 'tags', want: '3 passed',
      goal: 'Step 1 of 3. Write `parse`. The first byte is the tag. The slice `[0, a, b]` gives `Ok(Instr::Add(a, b))`. The slice `[255]` gives `Ok(Instr::Halt)`. Any other slice gives `Err`, with any text.\n\nReplace the `todo!()` line. The enum is given.',
      hint: 'What shape must the slice have for the first byte to be 0? How can the function look at the bytes inside the slice and give their names to the numbers?',
      starter: `${ENUM}
${PARSE_TODO}
${MAIN}
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tag_zero_is_add_of_two_bytes() {
        assert_eq!(parse(&[0, 4, 9]), Ok(Instr::Add(4, 9)));
    }

    #[test]
    fn byte_255_is_halt() {
        assert_eq!(parse(&[255]), Ok(Instr::Halt));
    }

    #[test]
    fn an_unknown_tag_is_an_error() {
        assert!(parse(&[7, 1, 2]).is_err());
    }
}
`,
      patch: [['todo!()', S1_BODY]],
    },
    {
      name: 'neg_and_empty', want: '3 passed',
      goal: 'Step 2 of 3. Add two things to `parse`. The slice `[1, a]` gives `Ok(Instr::Neg(a))`, but only when `a` is not 0. The slice `[1, 0]` gives `Err` with the text "zero operand". The empty slice gives `Err` with the text "empty". The other rules stay the same. The texts must match exactly.\n\nAdd the new arms. `Add` and `Halt` are done.',
      hint: 'When the guard is false, where does the match look next? What does a slice look like when it holds no bytes, and where must that arm go?',
      starter: `${ENUM}
${S1_FN}
${MAIN}
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tag_one_is_neg_of_one_byte() {
        assert_eq!(parse(&[1, 5]), Ok(Instr::Neg(5)));
    }

    #[test]
    fn a_zero_operand_is_an_error() {
        assert_eq!(parse(&[1, 0]), Err(String::from("zero operand")));
    }

    #[test]
    fn an_empty_slice_is_an_error() {
        assert_eq!(parse(&[]), Err(String::from("empty")));
    }
}
`,
      patch: [
        ['        [0, a, b] => Ok(Instr::Add(a, b)),\n', '        [] => Err(String::from("empty")),\n        [0, a, b] => Ok(Instr::Add(a, b)),\n'],
        ['        _ => Err(String::from("unknown tag")),\n', '        [1, a] if a != 0 => Ok(Instr::Neg(a)),\n        [1, 0] => Err(String::from("zero operand")),\n        _ => Err(String::from("unknown tag")),\n'],
      ],
    },
    {
      name: 'exact_length', want: '4 passed',
      goal: 'Step 3 of 3. The length must be exact. A known tag with too few bytes or with extra bytes gives `Err` with the text "wrong length". Examples: `[0, 1]`, `[0, 1, 2, 3]`, `[1]`, `[1, 2, 3]`, `[255, 0]`. An unknown tag still gives `Err` with the text "unknown tag", for example `[7]`. The empty slice still gives "empty". Known tags are 0, 1 and 255.\n\nAdd the "wrong length" arm before the last arm. The rest is done.',
      hint: 'Which arm must catch a slice that starts with a known tag but is not the right length? Which arm is left for every tag that is not known?',
      starter: `${ENUM}
${S2_FN}
${MAIN}
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_known_tag_with_the_wrong_length_is_an_error() {
        assert_eq!(parse(&[0, 1]), Err(String::from("wrong length")));
        assert_eq!(parse(&[1]), Err(String::from("wrong length")));
        assert_eq!(parse(&[1, 2, 3]), Err(String::from("wrong length")));
        assert_eq!(parse(&[255, 0]), Err(String::from("wrong length")));
    }

    #[test]
    fn trailing_bytes_after_add_are_an_error() {
        assert_eq!(parse(&[0, 1, 2, 3]), Err(String::from("wrong length")));
    }

    #[test]
    fn an_unknown_tag_is_an_error() {
        assert_eq!(parse(&[7]), Err(String::from("unknown tag")));
        assert_eq!(parse(&[7, 1, 2]), Err(String::from("unknown tag")));
    }

    #[test]
    fn the_right_lengths_still_work() {
        assert_eq!(parse(&[0, 1, 2]), Ok(Instr::Add(1, 2)));
        assert_eq!(parse(&[1, 3]), Ok(Instr::Neg(3)));
        assert_eq!(parse(&[255]), Ok(Instr::Halt));
    }
}
`,
      patch: [
        ['        _ => Err(String::from("unknown tag")),\n', '        [0, ..] | [1, ..] | [255, ..] => Err(String::from("wrong length")),\n        _ => Err(String::from("unknown tag")),\n'],
      ],
    },
  ],
};
