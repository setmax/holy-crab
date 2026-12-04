// Build ladder per part: easy (fill one gap) + hard (write from a spec). Tests FAIL on the starter, PASS on the solution.
// Until part 5 the learner has not been taught functions. The starter shows one tiny function and the card carries the
// early-use notes (owner rule): {{early:function-signature}} and {{early:scalar-types}}. The test box is exempt from the taught-only check.
module.exports = {
  p1: {
    easy: {
      name: 'the_answer',
      goal: 'The test box below calls a small function named `answer` and checks what it gives back. {{early:function-signature}} {{early:scalar-types}}\n\nRight now `answer` gives back 0. Change the last line so that it gives back the number 42, then press Run.',
      hint: 'Which line of the function is the value that comes back? What number does the test expect?',
      starter: `fn answer() -> u32 {
    0
}

fn main() {
    println!("{}", answer());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_42() {
        assert_eq!(answer(), 42);
    }
}
`,
      patch: [['    0\n}', '    42\n}']],
    },
    hard: {
      name: 'sum_expression',
      goal: 'The function `total` must give back the result of this calculation: 8 plus 4, times 3, minus 6. {{early:function-signature}} {{early:scalar-types}}\n\nReplace the `// TODO` line with the calculation. Use round brackets to make 8 + 4 happen first. Do not write the answer as a plain number: write the calculation.',
      hint: 'In which order must the three steps happen? What do round brackets do to that order?',
      starter: `fn total() -> u32 {
    // TODO: the calculation goes here
    0
}

fn main() {
    println!("{}", total());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn works() {
        assert_eq!(total(), 30);
    }
}
`,
      patch: [['    // TODO: the calculation goes here\n    0\n', '    (8 + 4) * 3 - 6\n']],
    },
  },

  p2: {
    easy: {
      name: 'counter',
      goal: 'The function `counter` starts a variable at 10 and must give back 15. {{early:function-signature}} {{early:scalar-types}}\n\nReplace the `// TODO` line so that `total` gets 5 added to it. The compiler will tell you if the variable is not allowed to change.',
      hint: 'Which part of the line that makes the variable decides whether it can change? What does the TODO line need to do to it?',
      starter: `fn counter() -> u32 {
    let total = 10;
    // TODO: add 5 to total
    total
}

fn main() {
    println!("{}", counter());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_five() {
        assert_eq!(counter(), 15);
    }
}
`,
      patch: [['    let total = 10;\n    // TODO: add 5 to total\n', '    let mut total = 10;\n    total = total + 5;\n']],
    },
    hard: {
      name: 'const_and_shadow',
      goal: 'The function `total` must give back 50. {{early:function-signature}} {{early:scalar-types}}\n\n1. Above the function, write a fixed value named `BASE` that holds the number 20. Remember what a fixed value needs after its name.\n2. Where the `// TODO` line is, make `x` shadow itself twice: first the new `x` is the old `x` plus 5, then the new `x` is the old `x` times 2.\n\nDo not use `mut`.',
      hint: 'What must follow the name of a fixed value? How do you make a new variable that reuses a name?',
      starter: `// TODO: write BASE here

fn total() -> u32 {
    let x = BASE;
    // TODO: shadow x twice
    x
}

fn main() {
    println!("{}", total());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_50() {
        assert_eq!(total(), 50);
    }
}
`,
      patch: [['// TODO: write BASE here', 'const BASE: u32 = 20;'], ['    // TODO: shadow x twice\n', '    let x = x + 5;\n    let x = x * 2;\n']],
    },
  },

  p3: {
    easy: {
      name: 'remainder',
      goal: 'The function `remainder` must give back what is left over when 47 is divided by 5. {{early:function-signature}}\n\nReplace the last line (the `0`) with the calculation, not with the plain answer.',
      hint: 'Which symbol gives what is left over after a division? Which two numbers go on each side of it?',
      starter: `fn remainder() -> u32 {
    0
}

fn main() {
    println!("{}", remainder());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn leftover() {
        assert_eq!(remainder(), 2);
    }
}
`,
      patch: [['    0\n}', '    47 % 5\n}']],
    },
    hard: {
      name: 'wrap_and_cap',
      goal: 'Both functions start with a `u8` that holds 250. {{early:function-signature}}\n\n`wrapped` must give back the result of adding 10 so that it goes round past the top. `capped` must give back the result of adding 10 so that it stops at the top. Replace each `// TODO` line with the call. Do not write plain `x + 10`.',
      hint: 'Which should happen when a result is too big: go round, or stop at the top? Which words in the worked example fit each?',
      starter: `fn wrapped() -> u8 {
    let x: u8 = 250;
    // TODO: add 10 and go round
    x
}

fn capped() -> u8 {
    let x: u8 = 250;
    // TODO: add 10 and stop at the top
    x
}

fn main() {
    println!("{} {}", wrapped(), capped());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn goes_round() {
        assert_eq!(wrapped(), 4);
    }

    #[test]
    fn stops_at_top() {
        assert_eq!(capped(), 255);
    }
}
`,
      patch: [['    // TODO: add 10 and go round\n    x\n', '    x.wrapping_add(10)\n'], ['    // TODO: add 10 and stop at the top\n    x\n', '    x.saturating_add(10)\n']],
    },
  },

  p4: {
    easy: {
      name: 'second_item',
      goal: 'The function `second` holds a tuple of three numbers and must give back its second value. {{early:function-signature}} {{early:scalar-types}}\n\nReplace the last line (the `0`) so that it reads the second value out of `t`.',
      hint: 'Where does counting start in a tuple, so which position is the second value? How do you ask a tuple for a position?',
      starter: `fn second() -> u32 {
    let t = (4, 9, 2);
    0
}

fn main() {
    println!("{}", second());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_second() {
        assert_eq!(second(), 9);
    }
}
`,
      patch: [['    0\n}', '    t.1\n}']],
    },
    hard: {
      name: 'mix_tuple_and_array',
      goal: 'The function `mix` has a tuple `t` and an array `a`. {{early:function-signature}} {{early:scalar-types}}\n\nIt must give back: the second item of `a`, plus `x` times `z`, where `x`, `y` and `z` are the three values of `t`. Replace the two `// TODO` lines: first pull `t` apart with one `let`, then write the calculation as the last line.',
      hint: 'How do you pull a tuple apart in one line? Which index is the second item of an array?',
      starter: `fn mix() -> u32 {
    let t = (2, 5, 8);
    let a = [10, 20, 30];
    // TODO: pull t apart into x, y, z
    // TODO: the calculation
    0
}

fn main() {
    println!("{}", mix());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mixes() {
        assert_eq!(mix(), 36);
    }
}
`,
      patch: [['    // TODO: pull t apart into x, y, z\n    // TODO: the calculation\n    0\n', '    let (x, _y, z) = t;\n    a[1] + x * z\n']],
    },
  },

  p5: {
    easy: {
      name: 'double',
      goal: 'The function `double` must give back its input times 2. Right now it always gives back 0.\n\nReplace the last line of the function body so that it works out the answer from `n`.',
      hint: 'Which line of a function is the value that comes back? What do you do with `n` to get double?',
      starter: `fn double(n: u32) -> u32 {
    0
}

fn main() {
    println!("{}", double(4));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles() {
        assert_eq!(double(4), 8);
        assert_eq!(double(0), 0);
    }
}
`,
      patch: [['    0\n}', '    n * 2\n}']],
    },
    hard: {
      name: 'area_and_perimeter',
      goal: 'Write two functions, from this description only.\n\n`area` takes a width and a height (both `u32`) and gives back width times height.\n`perimeter` takes the same two inputs and gives back twice the width plus twice the height.\n\nReplace the `// TODO` line with both functions. The tests check `area(3, 4)` and `perimeter(3, 4)`.',
      hint: 'What goes inside the round brackets of a function, and what goes after the arrow? Which line gives the value back?',
      starter: `// TODO: write area and perimeter here

fn main() {
    println!("{} {}", area(3, 4), perimeter(3, 4));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn area_works() {
        assert_eq!(area(3, 4), 12);
    }

    #[test]
    fn perimeter_works() {
        assert_eq!(perimeter(3, 4), 14);
    }
}
`,
      patch: [['// TODO: write area and perimeter here', 'fn area(w: u32, h: u32) -> u32 {\n    w * h\n}\n\nfn perimeter(w: u32, h: u32) -> u32 {\n    2 * w + 2 * h\n}']],
    },
  },

  p6: {
    easy: {
      name: 'bigger',
      goal: 'The function `bigger` must give back the larger of its two inputs. Right now it always gives back `a`.\n\nReplace the last line of the body with an `if` that gives a value.',
      hint: 'What question do you ask about `a` and `b`? What does each branch of the `if` give back?',
      starter: `fn bigger(a: u32, b: u32) -> u32 {
    a
}

fn main() {
    println!("{}", bigger(3, 9));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picks_larger() {
        assert_eq!(bigger(3, 9), 9);
        assert_eq!(bigger(9, 3), 9);
    }
}
`,
      patch: [['    a\n}', '    if a > b { a } else { b }\n}']],
    },
    hard: {
      name: 'first_square_over',
      goal: 'The function `first_over` takes a `limit` and must give back the first square number that is bigger than `limit`. The square numbers are 1, 4, 9, 16 and so on (1*1, 2*2, 3*3, 4*4). So `first_over(10)` is 16, and `first_over(0)` is 1.\n\nUse a `loop` that counts up, and give the answer out with `break`. Replace the `// TODO` line.',
      hint: 'What variable must change in each round, and where do you start it? Which line decides that the loop is finished, and what does it hand out?',
      starter: `fn first_over(limit: u32) -> u32 {
    // TODO: the loop goes here
    0
}

fn main() {
    println!("{}", first_over(10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_square() {
        assert_eq!(first_over(10), 16);
        assert_eq!(first_over(0), 1);
        assert_eq!(first_over(16), 25);
    }
}
`,
      patch: [['    // TODO: the loop goes here\n    0\n', '    let mut n = 0;\n    loop {\n        n = n + 1;\n        if n * n > limit {\n            break n * n;\n        }\n    }\n']],
    },
  },

  p7: {
    easy: {
      name: 'sum_below_5',
      goal: 'The function `sum_below_5` must give back 1 + 2 + 3 + 4. Right now the total never changes.\n\nReplace the `// TODO` line with a `for` loop over a range that adds each number to `total`.',
      hint: 'Which range gives 1, 2, 3 and 4? Does the end of a range count?',
      starter: `fn sum_below_5() -> u32 {
    let mut total = 0;
    // TODO: the for loop goes here
    total
}

fn main() {
    println!("{}", sum_below_5());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_up() {
        assert_eq!(sum_below_5(), 10);
    }
}
`,
      patch: [['    // TODO: the for loop goes here\n', '    for i in 1..5 {\n        total = total + i;\n    }\n']],
    },
    hard: {
      name: 'factorial',
      goal: 'The function `factorial` takes `n` and gives back 1 * 2 * 3 * ... * n. So `factorial(5)` is 120 and `factorial(0)` is 1.\n\nUse a `while` loop. Replace the `// TODO` line and make the function give back the result.',
      hint: 'Which variable holds the answer so far, and where does it start? Which variable counts, and what makes the loop stop?',
      starter: `fn factorial(n: u32) -> u32 {
    // TODO: the while loop goes here
    1
}

fn main() {
    println!("{}", factorial(5));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn works() {
        assert_eq!(factorial(0), 1);
        assert_eq!(factorial(1), 1);
        assert_eq!(factorial(5), 120);
    }
}
`,
      patch: [['    // TODO: the while loop goes here\n    1\n', '    let mut result = 1;\n    let mut i = n;\n    while i > 0 {\n        result = result * i;\n        i = i - 1;\n    }\n    result\n']],
    },
  },
};
