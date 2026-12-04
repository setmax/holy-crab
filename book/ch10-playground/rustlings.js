// Rustlings (6.5.0, MIT) exercises that belong to chapter 10. The starters are FROZEN copies from rust-ex/rustlings/exercises
// (your own copies change as you solve them). The solutions are written here as patches on the starter: the real solution files
// in rust-ex stay placeholders until you finish an exercise in the Rustlings app. build.js checks that every starter FAILS
// and every solution PASSES (tests pass / program exits 0) with the local rustc.
module.exports = {
 "m1": [
  {
   "name": "generics1",
   "level": "Easy",
   "min": 5,
   "mode": "run",
   "goal": "Annotate the vector so the code compiles.",
   "hint": "The call to `into()` needs a target type. Pick one integer type that both `u8` and `i8` fit into, like `i16`.",
   "starter": "// `Vec<T>` is generic over the type `T`. In most cases, the compiler is able to\n// infer `T`, for example after pushing a value with a concrete type to the vector.\n// But in this exercise, the compiler needs some help through a type annotation.\n\nfn main() {\n    // TODO: Fix the compiler error by annotating the type of the vector\n    // `Vec<T>`. Choose `T` as some integer type that can be created from\n    // `u8` and `i8`.\n    let mut numbers = Vec::new();\n\n    // Don't change the lines below.\n    let n1: u8 = 42;\n    numbers.push(n1.into());\n    let n2: i8 = -1;\n    numbers.push(n2.into());\n\n    println!(\"{numbers:?}\");\n}\n",
   "patch": [
    [
     "let mut numbers = Vec::new();",
     "let mut numbers: Vec<i16> = Vec::new();"
    ]
   ]
  },
  {
   "name": "generics2",
   "level": "Easy",
   "min": 8,
   "mode": "test",
   "goal": "Make `Wrapper` generic so both tests pass.",
   "hint": "Put `<T>` after the struct name and after `impl`, and use `T` instead of `u32`.",
   "starter": "// This powerful wrapper provides the ability to store a positive integer value.\n// TODO: Rewrite it using a generic so that it supports wrapping ANY type.\nstruct Wrapper {\n    value: u32,\n}\n\n// TODO: Adapt the struct's implementation to be generic over the wrapped value.\nimpl Wrapper {\n    fn new(value: u32) -> Self {\n        Wrapper { value }\n    }\n}\n\nfn main() {\n    // You can optionally experiment here.\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn store_u32_in_wrapper() {\n        assert_eq!(Wrapper::new(42).value, 42);\n    }\n\n    #[test]\n    fn store_str_in_wrapper() {\n        assert_eq!(Wrapper::new(\"Foo\").value, \"Foo\");\n    }\n}\n",
   "patch": [
    [
     "struct Wrapper {\n    value: u32,\n}",
     "struct Wrapper<T> {\n    value: T,\n}"
    ],
    [
     "impl Wrapper {\n    fn new(value: u32) -> Self {",
     "impl<T> Wrapper<T> {\n    fn new(value: T) -> Self {"
    ]
   ]
  }
 ],
 "m2": [
  {
   "name": "traits1",
   "level": "Easy",
   "min": 4,
   "mode": "test",
   "goal": "Implement `AppendBar` for `String`.",
   "hint": "A `String` can be joined with a `&str` using `+`.",
   "starter": "// The trait `AppendBar` has only one function which appends \"Bar\" to any object\n// implementing this trait.\ntrait AppendBar {\n    fn append_bar(self) -> Self;\n}\n\nimpl AppendBar for String {\n    // TODO: Implement `AppendBar` for the type `String`.\n}\n\nfn main() {\n    let s = String::from(\"Foo\");\n    let s = s.append_bar();\n    println!(\"s: {s}\");\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn is_foo_bar() {\n        assert_eq!(String::from(\"Foo\").append_bar(), \"FooBar\");\n    }\n\n    #[test]\n    fn is_bar_bar() {\n        assert_eq!(String::from(\"\").append_bar().append_bar(), \"BarBar\");\n    }\n}\n",
   "patch": [
    [
     "    // TODO: Implement `AppendBar` for the type `String`.",
     "    fn append_bar(self) -> Self {\n        self + \"Bar\"\n    }"
    ]
   ]
  },
  {
   "name": "traits2",
   "level": "Easy",
   "min": 6,
   "mode": "test",
   "goal": "Implement `AppendBar` for `Vec<String>`.",
   "hint": "The method takes `self` by value. Write `mut self`, push `String::from(\"Bar\")`, return `self`.",
   "starter": "trait AppendBar {\n    fn append_bar(self) -> Self;\n}\n\n// TODO: Implement the trait `AppendBar` for a vector of strings.\n// `append_bar` should push the string \"Bar\" into the vector.\n\nfn main() {\n    // You can optionally experiment here.\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn is_vec_pop_eq_bar() {\n        let mut foo = vec![String::from(\"Foo\")].append_bar();\n        assert_eq!(foo.pop().unwrap(), \"Bar\");\n        assert_eq!(foo.pop().unwrap(), \"Foo\");\n    }\n}\n",
   "patch": [
    [
     "// TODO: Implement the trait `AppendBar` for a vector of strings.\n// `append_bar` should push the string \"Bar\" into the vector.",
     "impl AppendBar for Vec<String> {\n    fn append_bar(mut self) -> Self {\n        self.push(String::from(\"Bar\"));\n        self\n    }\n}"
    ]
   ]
  },
  {
   "name": "traits3",
   "level": "Easy",
   "min": 5,
   "mode": "test",
   "goal": "Give `licensing_info` a default body.",
   "hint": "A trait method can have a body. Return `\"Default license\".to_string()`.",
   "starter": "trait Licensed {\n    // TODO: Add a default implementation for `licensing_info` so that\n    // implementors like the two structs below can share that default behavior\n    // without repeating the function.\n    // The default license information should be the string \"Default license\".\n    fn licensing_info(&self) -> String;\n}\n\nstruct SomeSoftware {\n    version_number: i32,\n}\n\nstruct OtherSoftware {\n    version_number: String,\n}\n\nimpl Licensed for SomeSoftware {} // Don't edit this line.\nimpl Licensed for OtherSoftware {} // Don't edit this line.\n\nfn main() {\n    // You can optionally experiment here.\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn is_licensing_info_the_same() {\n        let licensing_info = \"Default license\";\n        let some_software = SomeSoftware { version_number: 1 };\n        let other_software = OtherSoftware {\n            version_number: \"v2.0.0\".to_string(),\n        };\n        assert_eq!(some_software.licensing_info(), licensing_info);\n        assert_eq!(other_software.licensing_info(), licensing_info);\n    }\n}\n",
   "patch": [
    [
     "    fn licensing_info(&self) -> String;",
     "    fn licensing_info(&self) -> String {\n        \"Default license\".to_string()\n    }"
    ]
   ]
  },
  {
   "name": "traits4",
   "level": "Medium",
   "min": 6,
   "mode": "test",
   "goal": "Fix the function signature with a trait bound.",
   "hint": "Replace each `???` with `impl Licensed`.",
   "starter": "trait Licensed {\n    fn licensing_info(&self) -> String {\n        \"Default license\".to_string()\n    }\n}\n\nstruct SomeSoftware;\nstruct OtherSoftware;\n\nimpl Licensed for SomeSoftware {}\nimpl Licensed for OtherSoftware {}\n\n// TODO: Fix the compiler error by only changing the signature of this function.\nfn compare_license_types(software1: ???, software2: ???) -> bool {\n    software1.licensing_info() == software2.licensing_info()\n}\n\nfn main() {\n    // You can optionally experiment here.\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn compare_license_information() {\n        assert!(compare_license_types(SomeSoftware, OtherSoftware));\n    }\n\n    #[test]\n    fn compare_license_information_backwards() {\n        assert!(compare_license_types(OtherSoftware, SomeSoftware));\n    }\n}\n",
   "patch": [
    [
     "software1: ???, software2: ???",
     "software1: impl Licensed, software2: impl Licensed"
    ]
   ]
  },
  {
   "name": "traits5",
   "level": "Medium",
   "min": 6,
   "mode": "test",
   "goal": "Require two traits in one signature.",
   "hint": "Use the `+` syntax: `impl SomeTrait + OtherTrait`.",
   "starter": "trait SomeTrait {\n    fn some_function(&self) -> bool {\n        true\n    }\n}\n\ntrait OtherTrait {\n    fn other_function(&self) -> bool {\n        true\n    }\n}\n\nstruct SomeStruct;\nimpl SomeTrait for SomeStruct {}\nimpl OtherTrait for SomeStruct {}\n\nstruct OtherStruct;\nimpl SomeTrait for OtherStruct {}\nimpl OtherTrait for OtherStruct {}\n\n// TODO: Fix the compiler error by only changing the signature of this function.\nfn some_func(item: ???) -> bool {\n    item.some_function() && item.other_function()\n}\n\nfn main() {\n    // You can optionally experiment here.\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn test_some_func() {\n        assert!(some_func(SomeStruct));\n        assert!(some_func(OtherStruct));\n    }\n}\n",
   "patch": [
    [
     "item: ???",
     "item: impl SomeTrait + OtherTrait"
    ]
   ]
  }
 ],
 "m3": [
  {
   "name": "lifetimes1",
   "level": "Medium",
   "min": 5,
   "mode": "test",
   "goal": "Add lifetimes so `longest` compiles.",
   "hint": "Read the compiler message. Name one lifetime and use it on both inputs and on the output.",
   "starter": "// The Rust compiler needs to know how to check whether supplied references are\n// valid, so that it can let the programmer know if a reference is at risk of\n// going out of scope before it is used. Remember, references are borrows and do\n// not own their own data. What if their owner goes out of scope?\n\n// TODO: Fix the compiler error by updating the function signature.\nfn longest(x: &str, y: &str) -> &str {\n    if x.len() > y.len() {\n        x\n    } else {\n        y\n    }\n}\n\nfn main() {\n    // You can optionally experiment here.\n}\n\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn test_longest() {\n        assert_eq!(longest(\"abcd\", \"123\"), \"abcd\");\n        assert_eq!(longest(\"abc\", \"1234\"), \"1234\");\n    }\n}\n",
   "patch": [
    [
     "fn longest(x: &str, y: &str) -> &str {",
     "fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {"
    ]
   ]
  },
  {
   "name": "lifetimes2",
   "level": "Medium",
   "min": 5,
   "mode": "run",
   "goal": "Move one line so it compiles. Do not change `longest`.",
   "hint": "`string2` dies at the end of the inner block, but `result` is used after it. Declare `string2` earlier.",
   "starter": "// Don't change this function.\nfn longest<'a>(x: &'a str, y: &'a str) -> &'a str {\n    if x.len() > y.len() {\n        x\n    } else {\n        y\n    }\n}\n\nfn main() {\n    // TODO: Fix the compiler error by moving one line.\n\n    let string1 = String::from(\"long string is long\");\n    let result;\n    {\n        let string2 = String::from(\"xyz\");\n        result = longest(&string1, &string2);\n    }\n    println!(\"The longest string is '{result}'\");\n}\n",
   "patch": [
    [
     "    let result;\n    {\n        let string2 = String::from(\"xyz\");\n        result = longest(&string1, &string2);\n    }\n",
     "    let string2 = String::from(\"xyz\");\n    let result;\n    {\n        result = longest(&string1, &string2);\n    }\n"
    ]
   ]
  },
  {
   "name": "lifetimes3",
   "level": "Medium",
   "min": 6,
   "mode": "run",
   "goal": "Add a lifetime to the struct.",
   "hint": "A struct that holds `&str` needs `<'a>` on the struct and `&'a str` on each field.",
   "starter": "// Lifetimes are also needed when structs hold references.\n\n// TODO: Fix the compiler errors about the struct.\nstruct Book {\n    author: &str,\n    title: &str,\n}\n\nfn main() {\n    let book = Book {\n        author: \"George Orwell\",\n        title: \"1984\",\n    };\n\n    println!(\"{} by {}\", book.title, book.author);\n}\n",
   "patch": [
    [
     "struct Book {\n    author: &str,\n    title: &str,\n}",
     "struct Book<'a> {\n    author: &'a str,\n    title: &'a str,\n}"
    ]
   ]
  }
 ]
};
