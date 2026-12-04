// p5 ladder: add a re-export so a short path works; write one nested use for three names.
const r = String.raw;
module.exports = {
  p5: {
    easy: {
      name: 'shop short path', want: '2 passed',
      goal: 'The tests call `shop::price()`, but `price` lives in the private module `inner`. Add one `pub use` line inside `shop` so the short path works. Do not make `inner` public.',
      hint: 'What could the parent module do so that callers find the name at the parent\'s own level, while the child stays private?',
      starter: r`mod shop {
    mod inner {
        pub fn price() -> u32 {
            20
        }
    }

    // add the re-export here
}

fn main() {
    println!("{}", shop::price());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn short_path() {
        assert_eq!(shop::price(), 20);
    }

    #[test]
    fn twice_is_forty() {
        assert_eq!(shop::price() * 2, 40);
    }
}
`,
      patch: [['    // add the re-export here', '    pub use self::inner::price;']],
    },
    hard: {
      name: 'tools one line', want: '4 passed',
      goal: 'Module `tools` has `add`, `sub` and `mul`. Inside it, the child module `extra` has `double` and `zero`. Write ONE `use` line at the top level that brings all five names into the file. Then write `fn total()` that returns add(2, 3) + sub(9, 4) + mul(4, 3) + double(4) + zero(). The tests call the short names and `total()`.',
      hint: 'The names sit at two different depths inside `tools`. Can the braces of one `use` line hold more than plain names?',
      starter: r`mod tools {
    pub fn add(a: u32, b: u32) -> u32 {
        a + b
    }

    pub fn sub(a: u32, b: u32) -> u32 {
        a - b
    }

    pub fn mul(a: u32, b: u32) -> u32 {
        a * b
    }

    pub mod extra {
        pub fn double(n: u32) -> u32 {
            n * 2
        }

        pub fn zero() -> u32 {
            0
        }
    }
}

// write one use line and fn total() here

fn main() {
    println!("{}", add(2, 3));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds() {
        assert_eq!(add(2, 3), 5);
    }

    #[test]
    fn subtracts() {
        assert_eq!(sub(9, 4), 5);
    }

    #[test]
    fn multiplies() {
        assert_eq!(mul(4, 3), 12);
    }

    #[test]
    fn total_is_thirty() {
        assert_eq!(total(), 30);
    }
}
`,
      patch: [['// write one use line and fn total() here', 'use tools::{add, mul, sub, extra::{double, zero}};\n\nfn total() -> u32 {\n    let a = add(2, 3);\n    let b = sub(9, 4);\n    let c = mul(4, 3);\n    let d = double(4);\n    let e = zero();\n    a + b + c + d + e\n}']],
    },
  },
};
