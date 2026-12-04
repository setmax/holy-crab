// p2 ladder: double every item with &mut and * (easy); sum a Vec of enum values with a loop and match (hard).
const r = String.raw;
module.exports = {
  p2: {
    easy: {
      name: 'double every item', want: '2 passed',
      goal: 'The function `double_all` takes a `Vec`, should double each number in place, and give the `Vec` back. Right now it gives it back unchanged. Fix it.',
      hint: 'Every item has to change where it sits. What does the loop variable stand for, and what must you write to reach the number it points at?',
      starter: r`fn double_all(mut v: Vec<i32>) -> Vec<i32> {
    v
}

fn main() {
    println!("{:?}", double_all(vec![1, 2, 3]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doubles() {
        assert_eq!(double_all(vec![1, 2, 3]), vec![2, 4, 6]);
    }

    #[test]
    fn empty_stays_empty() {
        assert_eq!(double_all(vec![]), vec![]);
    }
}
`,
      patch: [['    v\n}', '    for x in &mut v {\n        *x *= 2;\n    }\n    v\n}']],
    },
    hard: {
      name: 'add up the values', want: '2 passed',
      goal: 'The function `total` adds up a list of values: a `Num` counts its number, a `Half` counts half of its number, and a `Text` counts nothing. Right now it always gives 0.0. Fix it.',
      hint: 'Each value is one of three kinds. How do you visit every value, and how do you ask which kind you got? Note that `values` is already a borrow when it comes in.',
      starter: r`enum Value {
    Num(f64),
    Half(f64),
    Text(String),
}

fn total(values: &Vec<Value>) -> f64 {
    0.0
}

fn main() {
    let values = vec![Value::Num(3.5), Value::Text(String::from("hi"))];
    println!("{}", total(&values));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mixed() {
        let values = vec![Value::Num(3.5), Value::Half(8.0), Value::Text(String::from("hi"))];
        assert_eq!(total(&values), 7.5);
    }

    #[test]
    fn empty() {
        let values: Vec<Value> = vec![];
        assert_eq!(total(&values), 0.0);
    }
}
`,
      patch: [['    0.0\n}', '    let mut sum = 0.0;\n    for c in values {\n        match c {\n            Value::Num(n) => sum += *n,\n            Value::Half(n) => sum += *n / 2.0,\n            Value::Text(_) => {}\n        }\n    }\n    sum\n}']],
    },
  },
};
