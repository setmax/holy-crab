// p1 ladder: `while let` repeats while `pop` gives Some(...), and stops at None.
const r = String.raw;
module.exports = {
  p1: {
    easy: {
      name: 'sum_by_pop', want: '2 passed',
      goal: 'The function `sum_all` must add up every number in the list and return the total. Use `while let` with `pop`. Each time the loop runs, take one number off the end and add it to `total`. An empty list gives 0.',
      hint: 'What does `pop` give back when the list is empty? Which pattern matches a number that came off the list? Where does the total have to change: before the loop or inside it?',
      starter: r`fn sum_all(mut nums: Vec<i32>) -> i32 {
    let total = 0;
    total
}

fn main() {
    println!("{}", sum_all(vec![4, 5]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sums_three_numbers() {
        assert_eq!(sum_all(vec![1, 2, 3]), 6);
    }

    #[test]
    fn empty_list_is_zero() {
        assert_eq!(sum_all(vec![]), 0);
    }
}
`,
      patch: [['    let total = 0;\n    total', '    let mut total = 0;\n    while let Some(top) = nums.pop() {\n        total = total + top;\n    }\n    total']],
    },
    hard: {
      name: 'halve_and_count', want: '2 passed',
      goal: 'The function `count_pops` takes a stack of numbers. Pop one number at a time. Count every pop. If the number is even, push half of it back onto the stack. If the number is odd, do nothing more. Return the total count. Example: a stack with only 8 gives 4 pops: 8, then 4, then 2, then 1.',
      hint: 'Where does the count go up: once per loop run, or only for some numbers? How can you tell, with arithmetic only, that a number is even? What must happen to the stack after an even number is popped?',
      starter: r`fn count_pops(mut stack: Vec<i32>) -> i32 {
    let mut pops = 0;
    while let Some(top) = stack.pop() {
    }
    pops
}

fn main() {
    println!("{}", count_pops(vec![8]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn eight_halves_until_odd() {
        assert_eq!(count_pops(vec![8]), 4);
    }

    #[test]
    fn mixed_stack_counts_every_pop() {
        assert_eq!(count_pops(vec![3, 6]), 3);
    }
}
`,
      patch: [['    while let Some(top) = stack.pop() {\n    }', '    while let Some(top) = stack.pop() {\n        pops = pops + 1;\n        if top % 2 == 0 {\n            stack.push(top / 2);\n        }\n    }']],
    },
  },
};
