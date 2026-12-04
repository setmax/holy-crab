// p5 ladder: look up a price with get and match, default 0 (easy); add up every value of a map (hard).
const r = String.raw;
module.exports = {
  p5: {
    easy: {
      name: 'the price of an item', want: '2 passed',
      goal: 'The function `price` should give the price of `item` from the map, or 0 when the item is not in the map. Right now it always gives 0. Fix it.',
      hint: 'What should the function give back when the item is not in the map? Which way of asking the map for one key gives you a chance to answer "nothing there"?',
      starter: r`use std::collections::HashMap;

fn price(m: &HashMap<String, u32>, item: &str) -> u32 {
    0
}

fn main() {
    let mut m = HashMap::new();
    m.insert(String::from("pen"), 4);
    println!("{}", price(&m, "pen"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn found() {
        let mut m = HashMap::new();
        m.insert(String::from("pen"), 4);
        assert_eq!(price(&m, "pen"), 4);
    }

    #[test]
    fn missing() {
        let m: HashMap<String, u32> = HashMap::new();
        assert_eq!(price(&m, "pen"), 0);
    }
}
`,
      patch: [['    0\n}', '    match m.get(item) {\n        Some(p) => *p,\n        None => 0,\n    }\n}']],
    },
    hard: {
      name: 'add up the scores', want: '2 passed',
      goal: 'The function `total` should add up every value in the map and give the sum. Right now it always gives 0. Fix it.',
      hint: 'What does the loop hand you for each value, and how do you get the number out of it?',
      starter: r`use std::collections::HashMap;

fn total(m: &HashMap<String, u32>) -> u32 {
    0
}

fn main() {
    let mut m = HashMap::new();
    m.insert(String::from("pen"), 4);
    m.insert(String::from("cup"), 9);
    println!("{}", total(&m));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sums_all() {
        let mut m = HashMap::new();
        m.insert(String::from("pen"), 4);
        m.insert(String::from("cup"), 9);
        assert_eq!(total(&m), 13);
    }

    #[test]
    fn empty_is_zero() {
        let m: HashMap<String, u32> = HashMap::new();
        assert_eq!(total(&m), 0);
    }
}
`,
      patch: [['    0\n}', '    let mut sum = 0;\n    for pair in m {\n        sum += *pair.1;\n    }\n    sum\n}']],
    },
  },
};
