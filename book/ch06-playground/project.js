// Chapter 6 mini-project (20 min, needs p1, p3, p4, p6): "Traffic light". Four steps, each with its own test box. Every starter carries the solved steps before it.
// Offline: no input and no output files. Edition 2021.
const TOP = `fn main() {}

`;

const ENUM = `#[derive(Debug)]
enum Light {
    Red,
    Yellow,
    Green,
}

`;

// The functions, as a starter (todo) and as the solution.
const NEXT_T = `fn next(l: Light) -> Light {
    todo!()
}

`;
const NEXT_S = `fn next(l: Light) -> Light {
    match l {
        Light::Red => Light::Green,
        Light::Green => Light::Yellow,
        Light::Yellow => Light::Red,
    }
}

`;
const SECONDS_T = `fn seconds(l: &Light) -> u32 {
    todo!()
}

`;
const SECONDS_S = `fn seconds(l: &Light) -> u32 {
    match l {
        Light::Red => 30,
        Light::Yellow => 5,
        Light::Green => 25,
    }
}

`;
const PARSE_T = `fn parse_light(c: char) -> Option<Light> {
    todo!()
}

`;
const PARSE_S = `fn parse_light(c: char) -> Option<Light> {
    match c {
        'r' => Some(Light::Red),
        'y' => Some(Light::Yellow),
        'g' => Some(Light::Green),
        _ => None,
    }
}

`;
const OR_RED_T = `fn parse_or_red(c: char) -> Light {
    todo!()
}

`;
const OR_RED_S = `fn parse_or_red(c: char) -> Light {
    let Some(light) = parse_light(c) else {
        return Light::Red;
    };
    light
}

`;

// Test boxes, one per step.
const TEST1 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn red_is_followed_by_green() {
        let got = format!("{:?}", next(Light::Red));
        let want = String::from("Green");
        assert_eq!(got, want);
    }

    #[test]
    fn green_is_followed_by_yellow() {
        let got = format!("{:?}", next(Light::Green));
        let want = String::from("Yellow");
        assert_eq!(got, want);
    }
}
`;
const TEST2 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn red_lasts_30_seconds() {
        assert_eq!(seconds(&Light::Red), 30);
    }

    #[test]
    fn yellow_lasts_5_and_green_lasts_25() {
        assert_eq!(seconds(&Light::Yellow), 5);
        assert_eq!(seconds(&Light::Green), 25);
    }
}
`;
const TEST3 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn r_is_red() {
        let got = format!("{:?}", parse_light('r'));
        let want = String::from("Some(Red)");
        assert_eq!(got, want);
    }

    #[test]
    fn a_letter_that_is_no_light_gives_none() {
        let got = format!("{:?}", parse_light('x'));
        let want = String::from("None");
        assert_eq!(got, want);
    }
}
`;
const TEST4 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn g_is_green() {
        let got = format!("{:?}", parse_or_red('g'));
        let want = String::from("Green");
        assert_eq!(got, want);
    }

    #[test]
    fn a_letter_that_is_no_light_gives_red() {
        let got = format!("{:?}", parse_or_red('x'));
        let want = String::from("Red");
        assert_eq!(got, want);
    }
}
`;

module.exports = {
  title: 'Traffic light',
  intro: 'Build a traffic light in four steps, about 20 minutes. Step 1 gives the next light. Step 2 gives how long each light stays on. Step 3 reads a letter as a light. Step 4 reads a letter and gives red when the letter is not a light. Each step has its own test box. `todo!()` marks a place where you write code: replace it. [[Do them in order]]: every starter already holds the steps before it.',
  steps: [
    {
      name: 'next', want: '2 passed',
      goal: 'Step 1 of 4. Write `next`. It takes a light and gives back the light that comes after it: red goes to green, green goes to yellow, and yellow goes back to red.\n\nReplace the `todo!()` line in `next`.',
      hint: 'Which light comes after red? Which one comes after green? Which one comes after yellow?',
      starter: `${TOP}${ENUM}${NEXT_T}${TEST1}`,
      patch: [[NEXT_T, NEXT_S]],
    },
    {
      name: 'seconds', want: '2 passed',
      goal: 'Step 2 of 4. Write `seconds`. It takes a light and gives back how long it stays on, in seconds: red 30, yellow 5, green 25. Step 1 is done.\n\nReplace the `todo!()` line in `seconds`.',
      hint: 'Which number belongs to which light? What does the function need to look at to know which light it has?',
      starter: `${TOP}${ENUM}${NEXT_S}${SECONDS_T}${TEST2}`,
      patch: [[SECONDS_T, SECONDS_S]],
    },
    {
      name: 'parse_light', want: '2 passed',
      goal: 'Step 3 of 4. Write `parse_light`. It takes one letter. `r` gives red, `y` gives yellow and `g` gives green. Any other letter gives back nothing. Steps 1 and 2 are done.\n\nReplace the `todo!()` line in `parse_light`.',
      hint: 'Which letter means which light? What should the function give back for a letter that is none of the three?',
      starter: `${TOP}${ENUM}${NEXT_S}${SECONDS_S}${PARSE_T}${TEST3}`,
      patch: [[PARSE_T, PARSE_S]],
    },
    {
      name: 'parse_or_red', want: '2 passed',
      goal: 'Step 4 of 4. Write `parse_or_red`. It takes one letter and gives back a light. For `g`, `y` or `r` it gives the matching light. For any other letter it gives red. Steps 1 to 3 are done.\n\nReplace the `todo!()` line in `parse_or_red`.',
      hint: 'The function `parse_light` already reads the letter. If it finds a light, which light should this function give back? And for any other letter?',
      starter: `${TOP}${ENUM}${NEXT_S}${SECONDS_S}${PARSE_S}${OR_RED_T}${TEST4}`,
      patch: [[OR_RED_T, OR_RED_S]],
    },
  ],
};
