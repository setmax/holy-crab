// Lesson parts for Module 3 (Brown 10.3: lifetimes). Same format as lesson-m1.js. Every snippet is compiled by build.js.
const r = String.raw;

module.exports = [
  // ------------------------------------------------------------------ 3.1 dangling references
  {
    id: 'p14', brown: '10.3', title: 'Dangling references',
    focus: 'A reference must never outlive the value it points to. Rust rejects code where that could happen, at compile time.',
    pre: [
      { id: 'a1', expect: 'E0597', code: r`fn main() {
    let r;
    {
        let x = 5;
        r = &x;
    }
    println!("r: {r}");
}
` },
      { id: 'a2', expect: { stdout: 'r: 5\n' }, code: r`fn main() {
    let x = 5;
    let r;
    {
        r = &x;
    }
    println!("r: {r}");
}
` },
    ],
    learn: [
      { id: 'c1', expect: 'E0106',
        code: r`fn dangle() -> &String {
    let s = String::from("hello");
    &s
}

fn main() {
    let r = dangle();
    println!("{r}");
}
`,
        say: 'The function returns a reference, but it has [[no input to borrow from]], and <code>s</code> is dropped at the closing brace. The compiler asks for a lifetime ("missing lifetime specifier") because there is nothing it could point to. The fix is to return the <code>String</code> itself.' },
      { id: 'c2', expect: { stdout: 'hello\n' },
        code: r`fn no_dangle() -> String {
    let s = String::from("hello");
    s
}

fn main() {
    let s = no_dangle();
    println!("{s}");
}
`,
        ask: 'How does returning the String fix the problem?',
        options: ['Ownership moves out to the caller, so the value is not dropped at the end of the function.', 'The String is copied into a global area.', 'The compiler extends the life of s.'], answer: 0,
        say: 'If a function creates a value, it should return it (move), not a reference to it. This is the usual fix for "returns a reference to a local".' },
      { id: 'c3', expect: { stdout: '5\n' },
        code: r`fn main() {
    let len;
    {
        let s = String::from("hello");
        len = s.len();
    }
    println!("{}", len);
}
`,
        ask: 's is dropped at the closing brace, but len is used after. Why is this fine?',
        options: ['len is a plain usize copied out. It does not borrow s.', 'The compiler keeps s alive.', 'It is not fine: it fails to compile.'], answer: 0,
        say: 'A dangling reference needs a <i>reference</i>. Copying a number out of a value that later dies is always safe. Only a live borrow of a dead value is rejected.' },
    ],
    rules: [
      'A reference [[must not outlive the value it points to]].',
      'Rust checks this at compile time. There is no run-time cost and no dangling pointer bug.',
      'Never return a reference to a local variable. Return the owned value instead.',
      'A value is dropped at the closing brace of the scope that owns it.',
    ],
    interview: 'What is a dangling reference and how does Rust stop it? The borrow checker compares how long the reference is used with how long the value lives, and rejects it if the value dies first.',
    bug: {
      id: 'b15', title: 'Bug · Returning a reference to a local',
      brief: 'The function must hand a greeting back to the caller. Which fix is correct?',
      code: r`fn dangle() -> &String {
    let s = String::from("hello");
    &s
}

fn main() {
    let r = dangle();
    println!("{r}");
}
`,
      expect: 'E0106',
      options: [
        { label: 'Return the <code>String</code> by value: <code>-&gt; String</code> and <code>s</code>', patch: [['fn dangle() -> &String {', 'fn dangle() -> String {'], ['    &s\n', '    s\n']], correct: true, expect: 'ok', why: 'The value moves to the caller, so it is not dropped when the function ends.' },
        { label: "Promise it lives forever: <code>-&gt; &amp;'static String</code>", patch: [['fn dangle() -> &String {', "fn dangle() -> &'static String {"]], expect: 'err', why: 'A lifetime name does not make <code>s</code> live longer. It still dies at the closing brace.' },
        { label: 'Return a mutable reference: <code>-&gt; &amp;mut String</code>', patch: [['fn dangle() -> &String {', 'fn dangle() -> &mut String {']], expect: 'err', why: 'Same problem: there is still nothing for the reference to borrow from.' },
        { label: 'Return a string slice: <code>-&gt; &amp;str</code>', patch: [['fn dangle() -> &String {', 'fn dangle() -> &str {']], expect: 'err', why: 'Still nothing to borrow from: <code>s</code> dies at the closing brace, so the missing lifetime error stays.' },
      ],
    },
    ex: {
      name: 'owned_results', goal: 'Return owned Strings built from borrowed input: `slug` (lowercase, spaces become "-") and `initials` (first letters, uppercase).',
      hint: '`title.to_lowercase().replace(\' \', "-")`. For initials: loop over `name.as_bytes()` with an index `i`. Keep a `prev_space` flag that starts as true, and push the uppercase letter of each non-space byte where the flag is set.',
      starter: r`// "Hello World" -> "hello-world"
fn slug(title: &str) -> String {
    todo!()
}

// "ada lovelace" -> "AL"
fn initials(name: &str) -> String {
    todo!()
}

fn main() {
    println!("{} {}", slug("Hello World"), initials("ada lovelace"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slugs() {
        assert_eq!(slug("Hello World"), "hello-world");
        assert_eq!(slug("Rust"), "rust");
    }

    #[test]
    fn initials_work() {
        assert_eq!(initials("ada lovelace"), "AL");
        assert_eq!(initials("grace"), "G");
    }
}
`,
      patch: [
        [r`fn slug(title: &str) -> String {
    todo!()
}`, r`fn slug(title: &str) -> String {
    title.to_lowercase().replace(' ', "-")
}`],
        [r`fn initials(name: &str) -> String {
    todo!()
}`, r`fn initials(name: &str) -> String {
    let bytes = name.as_bytes();
    let mut out = String::new();
    let mut prev_space = true;
    for i in 0..bytes.len() {
        if prev_space && bytes[i] != b' ' {
            out.push((bytes[i] as char).to_ascii_uppercase());
        }
        prev_space = bytes[i] == b' ';
    }
    out
}`],
      ],
    },
    sum: {
      ask: 'What is a dangling reference, why does Rust reject it, and what do you usually return instead of a reference to a local?',
      ref: 'A dangling reference points to memory whose owner has already been dropped. Rust rejects code that could create one: the compiler checks that every reference is used [[only while the value it borrows is still alive]] (a value is dropped at the end of its scope). A function that creates a value should return it by value (move ownership to the caller), not a reference to it.',
      points: ['a reference outliving its value points to freed memory', 'checked at compile time by comparing scopes', 'return the owned value instead of a reference to a local'],
    },
  },

  // ------------------------------------------------------------------ 3.2 borrow checker
  {
    id: 'p15', brown: '10.3', title: 'The borrow checker: data must outlive its references',
    focus: 'A borrow lasts from where the reference is created to its last use. While it is alive, the owner may not be changed, moved or dropped.',
    pre: [
      { id: 'a1', expect: { stdout: '1\n' }, code: r`fn main() {
    let r: &i32;
    {
        let a = 1;
        r = &a;
        println!("{}", r);
    }
}
` },
      { id: 'a2', expect: 'E0502', code: r`fn main() {
    let mut v = vec![1, 2, 3];
    let first = &v[0];
    v.push(4);
    println!("{}", first);
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: '1\n[1, 2, 3, 4]\n' },
        code: r`fn main() {
    let mut v = vec![1, 2, 3];
    let first = &v[0];
    println!("{}", first);
    v.push(4);
    println!("{:?}", v);
}
`,
        ask: 'Why does this compile when the pre-quiz version did not?',
        options: ['A borrow lasts only until its last use. first is not used after the println, so push is allowed.', 'println! copies the whole vector.', 'Rust ignores borrows of a Vec.'], answer: 0,
        say: 'This is <b>non-lexical lifetimes</b> (NLL): [[the borrow ends at the last <i>use</i>]], not at the closing brace. Old Rust (before 2018) rejected this. Moving the <code>println</code> after the <code>push</code> makes it fail again.' },
      { id: 'c2', expect: 'E0597',
        code: r`fn main() {
    let a = String::from("long string");
    let r;
    {
        let b = String::from("xyz");
        r = if a.len() > b.len() { &a } else { &b };
    }
    println!("{}", r);
}
`,
        say: '<code>r</code> may point to <code>a</code> or to <code>b</code>. The compiler does not know which, so it assumes the worst: <code>r</code> must be valid for every use, so <code>b</code> must live that long. It does not.' },
      { id: 'c3', expect: 'E0505',
        code: r`fn main() {
    let s1 = String::from("hi");
    let r = &s1;
    drop(s1);
    println!("{}", r);
}
`,
        say: 'While a borrow is alive the owner cannot be mutated (E0502/E0506), moved or dropped (E0505). All of these are the same rule: <b>the data must outlive its references</b>.' },
    ],
    rules: [
      'A borrow lives from creation to its last use (NLL), not to the end of the scope.',
      'While a borrow is alive, [[the owner cannot be mutated, moved or dropped]].',
      'If a reference might point to either of two values, both must outlive its uses.',
      'Error E0597 = "does not live long enough". E0502 = conflicting borrow. E0505 = moved while borrowed.',
    ],
    interview: 'Why does <code>let first = &amp;v[0]; v.push(4); use(first)</code> fail? <code>push</code> may reallocate the vector, which would leave <code>first</code> dangling.',
    bug: {
      id: 'b16', title: 'Bug · The inner scope ends too early',
      brief: 'Keep <code>x</code> declared inside the inner block. Which fix is correct?',
      code: r`fn main() {
    let r;
    {
        let x = 5;
        r = &x;
    }
    println!("r: {}", r);
}
`,
      expect: 'E0597',
      options: [
        { label: 'Use <code>r</code> inside the block, while <code>x</code> is still alive', patch: [['        r = &x;\n    }\n    println!("r: {}", r);', '        r = &x;\n        println!("r: {}", r);\n    }']], correct: true, expect: 'ok', why: '[[The borrow ends at its last use]], and now that is before <code>x</code> is dropped.' },
        { label: "Annotate it: <code>let r: &amp;'static i32;</code>", patch: [['    let r;', "    let r: &'static i32;"]], expect: 'E0597', why: 'An annotation describes a requirement. It cannot make <code>x</code> live longer, and now it must live forever.' },
        { label: 'Call <code>drop(x)</code> at the end of the block', patch: [['        r = &x;\n', '        r = &x;\n        drop(x);\n']], expect: 'E0597', why: '<code>x</code> is still dropped at the closing brace, before the <code>println!</code>. Dropping it yourself does not help.' },
        { label: 'Borrow a clone: <code>r = &amp;x.clone();</code>', patch: [['r = &x;', 'r = &x.clone();']], expect: 'E0716', why: 'The clone is a temporary that is freed at the end of that statement, so <code>r</code> dangles even sooner.' },
      ],
    },
    ex: {
      name: 'refs_into_slice', goal: 'Return references into the input slice: `first_last` gives `Some((first, last))` and `nth_from_end(v, 0)` is the last item, `1` the one before it.',
      hint: '`Some((v.first()?, v.last()?))`. For `nth_from_end`: `v.len().checked_sub(n + 1)` then `v.get(index)`.',
      starter: r`// References into the slice: nothing is copied or allocated.
fn first_last(v: &[i32]) -> Option<(&i32, &i32)> {
    todo!()
}

// nth_from_end(v, 0) is the last item, 1 is the one before it, ...
fn nth_from_end(v: &[i32], n: usize) -> Option<&i32> {
    todo!()
}

fn main() {
    println!("{:?}", first_last(&[1, 2, 3]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_and_last() {
        assert_eq!(first_last(&[1, 2, 3]), Some((&1, &3)));
        assert_eq!(first_last(&[7]), Some((&7, &7)));
        assert_eq!(first_last(&[]), None);
    }

    #[test]
    fn from_end() {
        let v = [10, 20, 30];
        assert_eq!(nth_from_end(&v, 0), Some(&30));
        assert_eq!(nth_from_end(&v, 2), Some(&10));
        assert_eq!(nth_from_end(&v, 3), None);
    }
}
`,
      patch: [
        [r`fn first_last(v: &[i32]) -> Option<(&i32, &i32)> {
    todo!()
}`, r`fn first_last(v: &[i32]) -> Option<(&i32, &i32)> {
    Some((v.first()?, v.last()?))
}`],
        [r`fn nth_from_end(v: &[i32], n: usize) -> Option<&i32> {
    todo!()
}`, r`fn nth_from_end(v: &[i32], n: usize) -> Option<&i32> {
    let i = v.len().checked_sub(n + 1)?;
    v.get(i)
}`],
      ],
    },
    sum: {
      ask: 'Explain in your own words how long a borrow lasts, and name two things you cannot do to the owner while a reference to it is still going to be used.',
      ref: 'A borrow lasts from where the reference is created [[until its last use]] (non-lexical lifetimes), not until the end of the scope. While a reference will still be used, the owner cannot be mutated (for example pushing to a Vec that is borrowed), moved, or dropped; each of these would leave the reference dangling or see inconsistent data.',
      points: ['borrow lasts until the last use (NLL)', 'owner cannot be mutated, moved or dropped while a borrow is still used', 'the data must outlive every reference to it'],
    },
  },

  // ------------------------------------------------------------------ 3.3 generic lifetimes in functions
  {
    id: 'p16', brown: '10.3', title: 'Generic lifetimes in functions',
    focus: 'When a function returns a reference and has several reference inputs, tell the compiler which input the output comes from. Lifetime names relate references.',
    pre: [
      { id: 'a1', expect: 'E0106', code: r`fn longest(x: &str, y: &str) -> &str {
    if x.len() > y.len() {
        x
    } else {
        y
    }
}

fn main() {
    println!("{}", longest("abcd", "xyz"));
}
` },
      { id: 'a2', expect: { stdout: 'abcd\n' }, code: r`fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() {
        x
    } else {
        y
    }
}

fn main() {
    println!("{}", longest("abcd", "xyz"));
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: 'The longest string is long string is long\n' },
        code: r`fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() {
        x
    } else {
        y
    }
}

fn main() {
    let s1 = String::from("long string is long");
    let s2 = String::from("xyz");
    let result = longest(s1.as_str(), s2.as_str());
    println!("The longest string is {result}");
}
`,
        ask: 'What does `\'a` on both inputs and the output promise?',
        options: ['The returned reference is valid for as long as BOTH inputs are, so the shorter of the two.', 'The returned reference lives forever.', 'The returned reference is always the first argument.'], answer: 0,
        say: 'Without the annotation the compiler cannot tell whether the result borrows from <code>x</code> or <code>y</code> (the <code>if</code> picks at run time). <code>\'a</code> says: "[[the result is good for the overlap of both]]".' },
      { id: 'c2', expect: 'E0597',
        code: r`fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() {
        x
    } else {
        y
    }
}

fn main() {
    let string1 = String::from("long string is long");
    let result;
    {
        let string2 = String::from("xyz");
        result = longest(string1.as_str(), string2.as_str());
    }
    println!("The longest string is {result}");
}
`,
        say: 'The signature says <code>result</code> lives no longer than the <i>shorter</i> input, <code>string2</code>. Using <code>result</code> after that block is rejected, even though here <code>string1</code> would be the answer. The compiler [[checks the signature, not the values]].' },
      { id: 'c3', expect: { stdout: 'The longest string is long string is long\n' },
        code: r`fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() {
        x
    } else {
        y
    }
}

fn main() {
    let string1 = String::from("long string is long");
    {
        let string2 = String::from("xyz");
        let result = longest(string1.as_str(), string2.as_str());
        println!("The longest string is {result}");
    }
}
`,
        ask: 'Same function, same strings. Why does this one compile?',
        options: ['result is used only while both inputs are alive.', 'result is declared inside the block.', 'The compiler trusts the programmer here.'], answer: 0,
        say: 'Lifetimes are about <b>uses</b>. Moving the <code>println!</code> into the block shortens how long <code>result</code> must stay valid, and the overlap is enough.' },
    ],
    rules: [
      'Lifetime parameters are declared in <code>&lt;&gt;</code> like type parameters: <code>fn f&lt;\'a&gt;</code>.',
      '<code>\'a</code> on several references says: the output is [[valid for the overlap of those inputs]].',
      'Annotations describe relationships. They [[never change how long a value lives]].',
      'The compiler checks the signature, not the run-time values.',
    ],
    interview: 'Why does <code>fn longest(x: &amp;str, y: &amp;str) -> &amp;str</code> not compile? The compiler cannot tell which input the output borrows from.',
    bug: {
      id: 'b17', title: 'Bug · Which input is the output?',
      brief: 'The function returns whichever input is longer. Which fix is correct?',
      code: r`fn longest(x: &str, y: &str) -> &str {
    if x.len() > y.len() {
        x
    } else {
        y
    }
}

fn main() {
    let a = String::from("abcd");
    let b = String::from("xyz");
    println!("{}", longest(&a, &b));
}
`,
      expect: 'E0106',
      options: [
        { label: "Name one lifetime for both inputs and the output: <code>longest&lt;'a&gt;(x: &amp;'a str, y: &amp;'a str) -&gt; &amp;'a str</code>", patch: [['fn longest(x: &str, y: &str) -> &str {', "fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {"]], correct: true, expect: 'ok', why: 'The output can be either input, so it must be [[tied to both]].' },
        { label: "Tie only <code>x</code>: <code>(x: &amp;'a str, y: &amp;str) -&gt; &amp;'a str</code>", patch: [['fn longest(x: &str, y: &str) -> &str {', "fn longest<'a>(x: &'a str, y: &str) -> &'a str {"]], expect: 'err', why: 'The body can return <code>y</code>, which is not tied to <code>\'a</code>. The compiler rejects it.' },
        { label: "Promise <code>'static</code>: <code>-&gt; &amp;'static str</code>", patch: [['fn longest(x: &str, y: &str) -> &str {', "fn longest(x: &str, y: &str) -> &'static str {"]], expect: 'err', why: 'The inputs are not <code>\'static</code>, so returning them as such is a lie the compiler refuses.' },
        { label: 'Return a mutable reference: <code>-&gt; &amp;mut str</code>', patch: [['fn longest(x: &str, y: &str) -> &str {', 'fn longest(x: &str, y: &str) -> &mut str {']], expect: 'E0106', why: 'This does not change anything about the missing lifetime, and the body returns shared references.' },
      ],
    },
    ex: {
      name: 'longest_across', goal: 'Return the longest string across two lists (or None if both are empty). The result borrows from the lists, so add the lifetime annotations yourself.',
      hint: 'Add `<\'a>` and tie both slices and the result to it. Keep the best string so far in an `Option`. Loop over `a`, then `b`, with an index. Use a `match` on the best so far to replace it when the new string is longer.',
      starter: r`// The longest string across both lists, or None if both are empty.
fn longest_across(a: &[String], b: &[String]) -> Option<&str> {
    todo!()
}

fn main() {
    let a = vec![String::from("aa"), String::from("bbbb")];
    let b = vec![String::from("ccc")];
    println!("{:?}", longest_across(&a, &b));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picks_longest() {
        let a = vec![String::from("aa"), String::from("bbbb")];
        let b = vec![String::from("ccc")];
        assert_eq!(longest_across(&a, &b), Some("bbbb"));
    }

    #[test]
    fn empty() {
        assert_eq!(longest_across(&[], &[]), None);
    }
}
`,
      patch: [[r`fn longest_across(a: &[String], b: &[String]) -> Option<&str> {
    todo!()
}`, r`fn longest_across<'a>(a: &'a [String], b: &'a [String]) -> Option<&'a str> {
    let mut best: Option<&'a str> = None;
    for i in 0..a.len() {
        let s = a[i].as_str();
        match best {
            Some(b) if b.len() >= s.len() => {}
            _ => best = Some(s),
        }
    }
    for i in 0..b.len() {
        let s = b[i].as_str();
        match best {
            Some(b) if b.len() >= s.len() => {}
            _ => best = Some(s),
        }
    }
    best
}`]],
    },
    sum: {
      ask: "Why does `fn longest(x: &str, y: &str) -> &str` fail, and what does `<'a>` on the inputs and output tell the compiler?",
      ref: "The output reference may come from x or y depending on a run-time condition, and the compiler cannot tell which, so it does not know how long the result is valid and reports a missing lifetime specifier. Writing fn longest<'a>(x: &'a str, y: &'a str) -> &'a str says the result is [[valid for as long as both inputs are]], i.e. the shorter of the two. It describes the relationship; it [[does not change how long any value lives]].",
      points: ['the compiler cannot tell which input the output borrows from', "'a ties the output to both inputs: valid for the shorter of them", 'annotations describe relationships and do not extend lifetimes'],
    },
  },

  // ------------------------------------------------------------------ 3.4 annotation syntax
  {
    id: 'p17', brown: '10.3', title: 'Lifetime annotations: the syntax and the relationships',
    focus: "A lifetime name starts with an apostrophe, is declared in <> and then used after &. It is a label for relationships, never a duration: tie the output only to the inputs it really comes from. An annotation cannot rescue a reference to a local value.",
    pre: [
      { id: 'a1', expect: { stdout: '2\n' }, code: r`fn first<'a>(x: &'a mut i32) -> &'a mut i32 {
    x
}

fn main() {
    let mut n = 1;
    *first(&mut n) += 1;
    println!("{}", n);
}
` },
      { id: 'a2', expect: 'E0261', code: r`fn first(x: &'a i32) -> &'a i32 {
    x
}

fn main() {
    println!("{}", first(&5));
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: '1\n' },
        code: r`fn pick<'a>(x: &'a i32, _y: &i32) -> &'a i32 {
    x
}

fn main() {
    let a = 1;
    let r;
    {
        let b = 2;
        r = pick(&a, &b);
    }
    println!("{}", r);
}
`,
        ask: 'b dies before r is used. Why is this fine?',
        options: ["The output is tied only to x ('a). y has a separate, unrelated lifetime.", 'The compiler forgot to check y.', 'Because b is a number.'], answer: 0,
        say: 'Annotations tell the compiler <b>which references are connected</b>. <code>_y</code> is not connected to the result, so [[its early death does not matter]].' },
      { id: 'c2', expect: 'err:lifetime may not live long enough',
        code: r`fn pick<'a, 'b>(x: &'a str, y: &'b str) -> &'a str {
    y
}

fn main() {
    println!("{}", pick("a", "b"));
}
`,
        say: 'The signature promises the result is tied to <code>\'a</code>. The body returns <code>y</code>, which is <code>\'b</code>. The compiler checks that the body keeps the promise made in the signature.' },
      { id: 'c3', expect: 'E0515',
        code: r`fn longest<'a>(x: &str, y: &str) -> &'a str {
    let result = String::from("really long string");
    result.as_str()
}

fn main() {
    println!("{}", longest("a", "b"));
}
`,
        say: 'The annotation says "the result lives for <code>\'a</code>", but <code>result</code> dies at the closing brace. <b>An annotation cannot make a local value live longer.</b> The fix is to return an owned <code>String</code>.' },
      { id: 'c4', expect: { stdout: 'hello\n' },
        code: r`fn first_word_of<'a>(text: &'a str, _sep: &str) -> &'a str {
    &text[..5]
}

fn main() {
    println!("{}", first_word_of("hello world", " "));
}
`,
        ask: 'Why is only `text` annotated?',
        options: ['The output is a slice of text. sep is only read, so it needs no link to the output.', 'sep is not allowed to have a lifetime.', 'Because text is the first parameter.'], answer: 0,
        say: 'Rule: <b>tie the output to the inputs it really comes from</b>, and nothing more. Fewer ties means fewer restrictions on callers.' },
    ],
    rules: [
      "Write a lifetime as <code>'a</code>: declare it in <code>&lt;&gt;</code> (lifetimes first: <code>&lt;'a, T&gt;</code>), use it after the <code>&amp;</code>. An undeclared name is E0261.",
      'A lifetime name [[relates references to each other]]. It does not say how long anything lives.',
      'Tie the output to the inputs it really comes from. Leave the others unannotated.',
      'You [[cannot return a reference to a local value]], whatever the annotation says (E0515).',
      'E0621 means: a parameter needs an explicit lifetime because the body returns it.',
    ],
    interview: "How do you decide which lifetimes to write? Ask: where does the returned reference point into? Tie it to exactly those inputs.",
    bug: {
      id: 'b19', title: 'Bug · An input left out of the relationship',
      brief: 'The body can return <code>x</code> or <code>y</code>. Which fix is correct?',
      code: r`fn longest<'a>(x: &'a str, y: &str) -> &'a str {
    if x.len() > y.len() {
        x
    } else {
        y
    }
}

fn main() {
    println!("{}", longest("abc", "de"));
}
`,
      expect: 'E0621',
      options: [
        { label: "Give <code>y</code> the same lifetime: <code>y: &amp;'a str</code>", patch: [['y: &str) -> &', "y: &'a str) -> &"]], correct: true, expect: 'ok', why: 'The output can be <code>y</code>, so <code>y</code> [[must be tied to the output lifetime]].' },
        { label: 'Drop the output lifetime: <code>-&gt; &amp;str</code>', patch: [["-> &'a str {", '-> &str {']], expect: 'err', why: 'With two reference inputs the compiler cannot guess which one the output follows, so it asks again.' },
        { label: "Promise <code>'static</code>: <code>-&gt; &amp;'static str</code>", patch: [["-> &'a str {", "-> &'static str {"]], expect: 'err', why: 'The inputs are not <code>\'static</code>. This only moves the error.' },
        { label: "Give <code>y</code> its own lifetime: <code>y: &amp;'b str</code>", patch: [['<\'a>(x: &\'a str, y: &str)', "<'a, 'b>(x: &'a str, y: &'b str)"]], expect: 'err', why: "A separate lifetime is exactly what is <i>not</i> wanted: the output may be <code>y</code>, so <code>y</code> must be tied to the output." },
      ],
    },
    ex: {
      name: 'after_prefix', goal: 'Return what comes after `prefix` in `s` (or None). The result is a slice of `s` only: `prefix` may be dropped earlier. Add the annotation yourself.',
      hint: "`fn after_prefix<'a>(s: &'a str, prefix: &str) -> Option<&'a str>` and `s.strip_prefix(prefix)`.",
      starter: r`// "user:ann" with prefix "user:" -> Some("ann"). No match -> None.
fn after_prefix(s: &str, prefix: &str) -> Option<&str> {
    todo!()
}

fn main() {
    println!("{:?}", after_prefix("user:ann", "user:"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strips() {
        assert_eq!(after_prefix("user:ann", "user:"), Some("ann"));
        assert_eq!(after_prefix("admin:bob", "user:"), None);
    }

    #[test]
    fn prefix_may_die_first() {
        let s = String::from("user:ann");
        let out;
        {
            let p = String::from("user:");
            out = after_prefix(&s, &p);
        }
        assert_eq!(out, Some("ann"));
    }
}
`,
      patch: [[r`fn after_prefix(s: &str, prefix: &str) -> Option<&str> {
    todo!()
}`, r`fn after_prefix<'a>(s: &'a str, prefix: &str) -> Option<&'a str> {
    s.strip_prefix(prefix)
}`]],
    },
    sum: {
      ask: 'How do you choose which lifetimes to write on a function signature, and why can no annotation save a function that returns a reference to a local variable?',
      ref: 'Ask where the returned reference points into and [[tie the output only to those inputs]]; inputs that are only read stay unannotated, which gives callers more freedom. A lifetime annotation only describes relationships between references that already exist; it cannot make a local value outlive its function, so returning a reference to a local is [[always an error]] (E0515) and the fix is to return an owned value.',
      points: ['tie the output to the inputs it comes from, nothing more', 'annotations describe, they do not extend lifetimes', 'returning a reference to a local is E0515: return an owned value'],
    },
  },


  // ------------------------------------------------------------------ 3.6 structs
  {
    id: 'p19', brown: '10.3', title: 'Lifetimes in struct definitions',
    focus: 'A struct that holds a reference needs a lifetime parameter. The struct can never outlive the data it borrows.',
    pre: [
      { id: 'a1', expect: 'E0106', code: r`struct Excerpt {
    part: &str,
}

fn main() {
    let e = Excerpt { part: "hi" };
    println!("{}", e.part);
}
` },
      { id: 'a2', expect: { stdout: 'hi\n' }, code: r`struct Excerpt<'a> {
    part: &'a str,
}

fn main() {
    let e = Excerpt { part: "hi" };
    println!("{}", e.part);
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: 'Call me Ishmael\n' },
        code: r`struct ImportantExcerpt<'a> {
    part: &'a str,
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let first_sentence = &novel[..15];
    let i = ImportantExcerpt { part: first_sentence };
    println!("{}", i.part);
}
`,
        ask: "What does `'a` on the struct promise?",
        options: ['An ImportantExcerpt cannot outlive the string its part points into.', 'The struct owns the string.', 'The string lives as long as the program.'], answer: 0,
        say: 'A struct with a reference field <b>borrows</b>. The lifetime parameter is the link between the struct and the data. Types like this are cheap (no copy), but they are [[tied to their source]].' },
      { id: 'c2', expect: 'E0597',
        code: r`struct Excerpt<'a> {
    part: &'a str,
}

fn main() {
    let e;
    {
        let s = String::from("a b");
        e = Excerpt { part: &s };
    }
    println!("{}", e.part);
}
`,
        say: 'The struct is [[used after its data is dropped]]. The rule is the same as for plain references. The parameter on the struct is what lets the compiler see it.' },
      { id: 'c3', expect: { stdout: 'v1 -> v2\n' },
        code: r`struct Diff<'a, 'b> {
    old: &'a str,
    new: &'b str,
}

fn main() {
    let old = String::from("v1");
    let d;
    {
        let new = String::from("v2");
        d = Diff { old: &old, new: &new };
        println!("{} -> {}", d.old, d.new);
    }
}
`,
        ask: 'When would you use two lifetimes in one struct?',
        options: ['When the references come from unrelated sources and you need to keep using one after the other is gone.', 'Always: one per field.', 'Never: one is always enough.'], answer: 0,
        say: 'Start with one lifetime. Add a second only when the compiler complains that two sources must outlive each other for no good reason. Often the better design is to <b>own</b> the data (<code>String</code>) instead of borrowing it.' },
    ],
    rules: [
      'A struct with a reference field [[needs a lifetime parameter]]: <code>struct S&lt;\'a&gt; { x: &amp;\'a str }</code>.',
      'The struct [[cannot outlive the data it points to]].',
      'One lifetime is the default. Use more only when sources are truly unrelated.',
      'If the lifetimes get awkward, own the data: use <code>String</code> instead of <code>&amp;str</code>.',
    ],
    interview: 'When would you store a <code>&amp;str</code> in a struct and when a <code>String</code>? Borrow for short-lived views (parsers); own for data that must be stored or sent elsewhere.',
    bug: {
      id: 'b20', title: 'Bug · A struct that borrows',
      brief: 'The struct must hold a <em>borrowed</em> slice of the novel, with no copy. Which fix is correct?',
      code: r`struct Excerpt {
    part: &str,
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let first = &novel[..15];
    let e = Excerpt { part: first };
    println!("{}", e.part);
}
`,
      expect: 'E0106',
      options: [
        { label: "Add a lifetime parameter: <code>struct Excerpt&lt;'a&gt; { part: &amp;'a str }</code>", patch: [['struct Excerpt {\n    part: &str,\n}', "struct Excerpt<'a> {\n    part: &'a str,\n}"]], correct: true, expect: 'ok', why: 'The parameter ties each <code>Excerpt</code> to [[the string it borrows from]].' },
        { label: "Make it static: <code>part: &amp;'static str</code>", patch: [['part: &str,', "part: &'static str,"]], expect: 'E0597', why: "The data comes from a local <code>String</code>, which is not <code>'static</code>." },
        { label: "Use the name without declaring it: <code>part: &amp;'a str</code>", patch: [['part: &str,', "part: &'a str,"]], expect: 'E0261', why: "<code>'a</code> must be declared on the struct first: <code>struct Excerpt&lt;'a&gt;</code>." },
        { label: 'Own a copy: <code>part: String</code>', patch: [['part: &str,', 'part: String,']], expect: 'err', why: 'The brief asks for a borrowed slice, not a copy. <code>first</code> is a <code>&amp;str</code>, so the types do not match.' },
      ],
    },
    ex: {
      name: 'parser_words', goal: 'Finish `Parser<\'a>::next_word`: it returns the next whitespace-separated word as a slice of the original input (not tied to the `&mut self` borrow) and moves forward. The tests keep earlier words while calling it again.',
      hint: 'Trim leading space, return None when empty, `find(\' \')`, then `split_at` and store the rest. `split_at` on a `&\'a str` gives `&\'a str` parts.',
      starter: r`struct Parser<'a> {
    rest: &'a str,
}

impl<'a> Parser<'a> {
    fn new(input: &'a str) -> Self {
        Parser { rest: input }
    }

    // The next word, or None when the input is used up.
    fn next_word(&mut self) -> Option<&'a str> {
        todo!()
    }
}

fn main() {
    let mut p = Parser::new("hello big world");
    println!("{:?}", p.next_word());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn words_in_order() {
        let text = String::from("hello big  world");
        let mut p = Parser::new(&text);
        let a = p.next_word();
        let b = p.next_word();
        assert_eq!(a, Some("hello"));
        assert_eq!(b, Some("big"));
        assert_eq!(p.next_word(), Some("world"));
        assert_eq!(p.next_word(), None);
    }

    #[test]
    fn empty_input() {
        let mut p = Parser::new("   ");
        assert_eq!(p.next_word(), None);
    }
}
`,
      patch: [[r`    fn next_word(&mut self) -> Option<&'a str> {
        todo!()
    }`, r`    fn next_word(&mut self) -> Option<&'a str> {
        let s = self.rest.trim_start();
        if s.is_empty() {
            self.rest = s;
            return None;
        }
        let end = s.find(' ').unwrap_or(s.len());
        let (word, rest) = s.split_at(end);
        self.rest = rest;
        Some(word)
    }`]],
    },
    sum: {
      ask: 'Why does a struct that holds a &str need a lifetime parameter, and what does it promise? When would you store a String instead?',
      ref: "A reference field points into data owned elsewhere, so the struct [[must not outlive that data]]. The lifetime parameter (struct Excerpt<'a> { part: &'a str }) records that link, and the compiler rejects any use of the struct after its data is gone. [[Store a String (own the data)]] when the struct must outlive the source, be stored, or be sent to another thread; borrow for short-lived views like parsers.",
      points: ['the struct borrows, so it cannot outlive the data', "the parameter 'a links the struct to its source", 'own the data (String) when the struct must outlive or move away from the source'],
    },
  },

  // ------------------------------------------------------------------ 3.7 elision
  {
    id: 'p20', brown: '10.3', title: 'Lifetime elision',
    focus: 'The compiler fills in lifetimes for you with three fixed rules. When the rules do not give one answer, it asks.',
    pre: [
      { id: 'a1', expect: { stdout: 'hello\n' }, code: r`fn first_word(s: &str) -> &str {
    &s[..5]
}

fn main() {
    println!("{}", first_word("hello world"));
}
` },
      { id: 'a2', expect: 'E0106', code: r`fn pick(a: &str, b: &str) -> &str {
    if a.len() > b.len() { a } else { b }
}

fn main() {
    println!("{}", pick("ab", "c"));
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: 'h h\n' },
        code: r`fn first<'a>(s: &'a str) -> &'a str {
    &s[..1]
}

fn first_elided(s: &str) -> &str {
    &s[..1]
}

fn main() {
    println!("{} {}", first("hello"), first_elided("hello"));
}
`,
        ask: 'What does the compiler do for `fn first_elided(s: &str) -> &str`?',
        options: ["It fills in one shared lifetime by rule: the same as fn first_elided<'a>(s: &'a str) -> &'a str.", "It makes the output 'static.", 'It skips the lifetime check.'], answer: 0,
        say: 'The three rules: <b>1)</b> every elided input reference gets its own lifetime. <b>2)</b> if there is exactly one input lifetime, the output gets it. <b>3)</b> if one input is <code>&amp;self</code> or <code>&amp;mut self</code>, the output gets self\'s lifetime. [[If the output still has none, error]].' },
      { id: 'c2', expect: { stdout: 'Attention: hi\np\n' },
        code: r`struct Excerpt<'a> {
    part: &'a str,
}

impl<'a> Excerpt<'a> {
    fn announce(&self, announcement: &str) -> &str {
        println!("Attention: {announcement}");
        self.part
    }
}

fn main() {
    let e = Excerpt { part: "p" };
    println!("{}", e.announce("hi"));
}
`,
        ask: 'Two reference inputs and a reference output, yet no annotations. Why is this allowed?',
        options: ["Rule 3: in a method with &self, the output gets self's lifetime.", 'Because the struct has a lifetime.', 'Rule 2 handles it.'], answer: 0,
        say: 'Methods are friendly: if you take <code>&amp;self</code>, returning a reference needs no annotation. The compiler assumes the output borrows from <code>self</code>.' },
      { id: 'c3', expect: 'err:lifetime may not live long enough',
        code: r`struct Excerpt<'a> {
    part: &'a str,
}

impl<'a> Excerpt<'a> {
    fn announce(&self, announcement: &str) -> &str {
        announcement
    }
}

fn main() {
    let e = Excerpt { part: "p" };
    println!("{}", e.announce("hi"));
}
`,
        say: 'Elision tied the output to <code>self</code>. Returning <code>announcement</code> breaks that promise. When the output should follow another input, [[write the lifetimes out yourself]].' },
    ],
    rules: [
      'Rule 1: each elided input reference gets [[its own lifetime]].',
      'Rule 2: if there is exactly one input lifetime, [[the output gets it]].',
      'Rule 3: if one input is <code>&amp;self</code> / <code>&amp;mut self</code>, the output gets self\'s lifetime.',
      'If the output has no lifetime after the rules, the compiler asks you to write it.',
    ],
    interview: 'Why does <code>fn first_word(s: &amp;str) -> &amp;str</code> compile without annotations? Elision rule 2. And <code>fn longest(a: &amp;str, b: &amp;str) -> &amp;str</code>? Two inputs, no self, so no rule applies.',
    bug: {
      id: 'b21', title: 'Bug · The rules give up',
      brief: 'The output comes from <code>a</code> only. <code>b</code> is just looked at. Which fix is correct?',
      code: r`fn trim_both(a: &str, b: &str) -> &str {
    let _ = b;
    a.trim()
}

fn main() {
    println!("[{}]", trim_both("  hi  ", "x"));
}
`,
      expect: 'E0106',
      options: [
        { label: "Tie the output to <code>a</code> only: <code>trim_both&lt;'a&gt;(a: &amp;'a str, b: &amp;str) -&gt; &amp;'a str</code>", patch: [['fn trim_both(a: &str, b: &str) -> &str {', "fn trim_both<'a>(a: &'a str, b: &str) -> &'a str {"]], correct: true, expect: 'ok', why: 'The output is a slice of <code>a</code>, so tie it to <code>a</code>. <code>b</code> stays free.' },
        { label: "Output lifetime from nowhere: <code>fn trim_both&lt;'a&gt;(a: &amp;str, b: &amp;str) -&gt; &amp;'a str</code>", patch: [['fn trim_both(a: &str, b: &str) -> &str {', "fn trim_both<'a>(a: &str, b: &str) -> &'a str {"]], expect: 'err', why: "An output lifetime that no input carries cannot be proven: the body returns a borrow of <code>a</code>, not of <code>'a</code>." },
        { label: "Promise <code>'static</code>", patch: [['fn trim_both(a: &str, b: &str) -> &str {', "fn trim_both(a: &str, b: &str) -> &'static str {"]], expect: 'err', why: 'The data is not static. The compiler checks the promise and rejects it.' },
        { label: "Use the anonymous lifetime: <code>-&gt; &amp;'_ str</code>", patch: [['fn trim_both(a: &str, b: &str) -> &str {', "fn trim_both(a: &str, b: &str) -> &'_ str {"]], expect: 'E0106', why: "<code>'_</code> just asks elision to decide, and elision cannot decide between two inputs." },
      ],
    },
    ex: {
      name: 'elided_helpers', goal: 'Write two helpers with no lifetime annotations (elision does the work): `first_two_words` returns the first two words (the second is "" if missing) and `last_word` returns the last word.',
      hint: 'Use `split_once(\' \')`, which gives an `Option<(&str, &str)>`. For the second word, split the rest the same way. `last_word`: `rsplit_once(\' \')` splits at the last space.',
      starter: r`// "a b c" -> ("a", "b").  "a" -> ("a", "").  "" -> ("", "")
fn first_two_words(s: &str) -> (&str, &str) {
    todo!()
}

// "a b c" -> "c".  "" -> ""
fn last_word(s: &str) -> &str {
    todo!()
}

fn main() {
    println!("{:?} {}", first_two_words("a b c"), last_word("a b c"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_words() {
        assert_eq!(first_two_words("a b c"), ("a", "b"));
        assert_eq!(first_two_words("a"), ("a", ""));
        assert_eq!(first_two_words(""), ("", ""));
    }

    #[test]
    fn last() {
        assert_eq!(last_word("a b c"), "c");
        assert_eq!(last_word(""), "");
    }
}
`,
      patch: [
        [r`fn first_two_words(s: &str) -> (&str, &str) {
    todo!()
}`, r`fn first_two_words(s: &str) -> (&str, &str) {
    let s = s.trim();
    match s.split_once(' ') {
        None => (s, ""),
        Some((first, rest)) => match rest.split_once(' ') {
            None => (first, rest),
            Some((second, _)) => (first, second),
        },
    }
}`],
        [r`fn last_word(s: &str) -> &str {
    todo!()
}`, r`fn last_word(s: &str) -> &str {
    match s.rsplit_once(' ') {
        Some((_, last)) => last,
        None => s,
    }
}`],
      ],
    },
    sum: {
      ask: 'State the three lifetime elision rules in your own words, and say when you still have to write lifetimes by hand.',
      ref: "Rule 1: each elided reference in the inputs gets its own lifetime. Rule 2: if there is exactly one input lifetime, it is given to all elided output lifetimes. Rule 3: if one of the inputs is &self or &mut self, the output gets self's lifetime. You must write lifetimes yourself when, after applying the rules, [[an output reference still has no lifetime]] (for example two reference inputs and no self), or when the output should follow a different input than the rules choose.",
      points: ['rule 1: each input reference gets its own lifetime', 'rule 2: one input lifetime goes to the output; rule 3: &self lifetime goes to the output', 'write them by hand when the rules leave the output undecided or choose the wrong input'],
    },
  },

  // ------------------------------------------------------------------ 3.8 methods
  {
    id: 'p21', brown: '10.3', title: "Lifetimes in methods, and the 'static lifetime",
    focus: "impl<'a> declares the struct's lifetime. A method's output may borrow from self (rule 3) or from the struct's data ('a): they are not the same. 'static means the data can live for the whole run: string literals do. A T: 'static bound means \"holds no short-lived borrows\", not \"lives forever\".",
    pre: [
      { id: 'a1', expect: { stdout: '3\n' }, code: r`struct Excerpt<'a> {
    part: &'a str,
}

impl<'a> Excerpt<'a> {
    fn level(&self) -> i32 {
        3
    }
}

fn main() {
    let e = Excerpt { part: "p" };
    println!("{}", e.level());
}
` },
      { id: 'a2', expect: 'E0726', code: r`struct Excerpt<'a> {
    part: &'a str,
}

impl Excerpt {
    fn level(&self) -> i32 {
        3
    }
}

fn main() {
    let e = Excerpt { part: "p" };
    println!("{}", e.level());
}
` },
    ],
    learn: [
      { id: 'c1', expect: { stdout: 'a. b\n' },
        code: r`struct Excerpt<'a> {
    part: &'a str,
}

impl<'a> Excerpt<'a> {
    fn part(&self) -> &str {
        self.part
    }
}

fn main() {
    let text = String::from("a. b");
    let e = Excerpt { part: &text };
    println!("{}", e.part());
}
`,
        ask: 'What lifetime does the output of `part(&self) -> &str` get?',
        options: ['The lifetime of &self (rule 3): it cannot outlive the borrow of e.', "'a, the struct's own parameter.", "'static."], answer: 0,
        say: 'By elision rule 3 the output follows <code>&amp;self</code>. That is safe but a little restrictive: the result is tied to the <i>struct value</i>, not directly to the text.' },
      { id: 'c2', expect: { stdout: 'hello world\n' },
        code: r`struct Excerpt<'a> {
    part: &'a str,
}

impl<'a> Excerpt<'a> {
    fn part(&self) -> &'a str {
        self.part
    }
}

fn main() {
    let text = String::from("hello world");
    let p;
    {
        let e = Excerpt { part: &text };
        p = e.part();
    }
    println!("{}", p);
}
`,
        ask: 'e is gone but p still works. Why?',
        options: ["The method returns &'a str, tied to the text, not to the borrow of e.", 'p was copied.', 'e is not dropped until the end of main.'], answer: 0,
        say: 'Writing <code>&amp;\'a str</code> says: "this points into the original text". The result can then [[outlive the struct value]], which is often exactly what a parser or view needs.' },
      { id: 'c3', expect: { stdout: 'hello\n' },
        code: r`fn greeting() -> &'static str {
    "hello"
}

fn main() {
    let g = greeting();
    println!("{}", g);
}
`,
        ask: 'Why can this function return a reference without owning anything?',
        options: ['A string literal is stored in the program binary, so it lives for the whole run.', 'The compiler copies it to the heap.', 'It is a dangling reference the compiler missed.'], answer: 0,
        say: 'All string literals have type <code>&amp;\'static str</code>. <code>static</code> items do too. This is the one safe way to return a reference with no input to borrow from.' },
      { id: 'c4', expect: { stdout: 'done\n' },
        code: r`fn needs_static<T: 'static>(_t: T) {}

fn main() {
    let name = String::from("ann");
    needs_static(name);
    println!("done");
}
`,
        ask: "A local String passes `T: 'static`. Why?",
        options: ["T: 'static means the type holds no short-lived borrows. An owned String borrows nothing.", 'It does not: this is a compiler bug.', 'The String is moved to the heap forever.'], answer: 0,
        say: 'Common mistake: <b>\'static does not mean "lives forever"</b>. As a bound it means "contains no non-static references". [[Owned data satisfies it]]. This is why you <code>move</code> values into threads.' },
    ],
    rules: [
      "Declare the struct's [[lifetime on the impl]]: <code>impl&lt;'a&gt; Excerpt&lt;'a&gt;</code>. Writing <code>impl Excerpt</code> is E0726. <code>impl Excerpt&lt;'_&gt;</code> also works.",
      "An elided output follows <code>&amp;self</code>. Write <code>&amp;'a T</code> to tie it to the struct's data, so the result can outlive the struct value.",
      "String literals and <code>static</code> items are <code>&amp;'static</code>: valid for the whole program. Do not use <code>&amp;'static T</code> to silence the compiler.",
      "<code>T: 'static</code> means T [[holds no short-lived borrows]]. Owned types satisfy it; a reference to a local does not (E0597).",
      "Typical place you meet it: <code>thread::spawn</code>, which needs values that own their data.",
    ],
    interview: "What does <code>T: 'static</code> mean? No non-static borrows inside T. It does not mean the value lives forever, and owned types such as <code>String</code> satisfy it.",
    bug: {
      id: 'b23', title: "Bug · A borrow where 'static is required",
      brief: 'The function needs a value that may live for the whole run. Keep the bound <code>T: \'static</code>. Which fix is correct?',
      code: r`fn needs_static<T: 'static>(_t: T) {}

fn main() {
    let name = String::from("ann");
    needs_static(&name);
}
`,
      expect: 'E0597',
      options: [
        { label: 'Pass the owned String: <code>needs_static(name)</code>', patch: [['needs_static(&name);', 'needs_static(name);']], correct: true, expect: 'ok', why: "An owned <code>String</code> [[contains no borrows]], so it satisfies <code>'static</code>." },
        { label: 'Borrow a clone: <code>needs_static(&amp;name.clone())</code>', patch: [['needs_static(&name);', 'needs_static(&name.clone());']], expect: 'err', why: 'The clone is a temporary that dies at the end of the statement, and a reference to it is still not <code>\'static</code>.' },
        { label: 'Shadow it with a reference first', patch: [['    needs_static(&name);', '    let name = &name;\n    needs_static(name);']], expect: 'E0597', why: 'It is still a reference to a local variable.' },
        { label: "Loosen the bound: <code>T: 'static + Sized</code>", patch: [["T: 'static>", "T: 'static + Sized>"]], expect: 'E0597', why: "<code>Sized</code> is already implied. The reference is still not <code>'static</code>." },
      ],
    },
    ex: {
      name: 'cursor', goal: "Make the tests compile: a result from `rest()` must stay valid after `advance()` changes the cursor. Fix the signature of `rest` (one lifetime change).",
      hint: "`fn rest(&self) -> &'a str` instead of `-> &str`. The text outlives the cursor borrow.",
      starter: r`struct Cursor<'a> {
    text: &'a str,
    pos: usize,
}

impl<'a> Cursor<'a> {
    fn new(text: &'a str) -> Self {
        Cursor { text, pos: 0 }
    }

    fn rest(&self) -> &str {
        &self.text[self.pos..]
    }

    fn advance(&mut self, n: usize) {
        self.pos = (self.pos + n).min(self.text.len());
    }
}

fn main() {
    let mut c = Cursor::new("hello world");
    c.advance(6);
    println!("{}", c.rest());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rest_survives_advance() {
        let text = String::from("hello world");
        let mut c = Cursor::new(&text);
        let r = c.rest();
        c.advance(6);
        assert_eq!(r, "hello world");
        assert_eq!(c.rest(), "world");
    }
}
`,
      patch: [[r`    fn rest(&self) -> &str {`, r`    fn rest(&self) -> &'a str {`]],
    },
    sum: {
      ask: "In your own words: a struct `Excerpt<'a>` holds a `&'a str`. Why does a method on it need `impl<'a>`? What is the difference between returning `&str` and `&'a str` from a method that takes `&self`? And what does `T: 'static` mean?",
      ref: "The impl block [[must declare the struct's lifetime parameter]] (impl<'a> Excerpt<'a>) so the methods can use it. With &self, an elided output follows the borrow of self (rule 3), so the result cannot outlive the struct value; returning &'a str ties the result to the data the struct points to, so it can outlive the struct value. &'static T is valid for the whole run (string literals are the example). As a bound, T: 'static means T holds no short-lived borrows, not that it lives forever; owned types such as String satisfy it, a reference to a local does not.",
      points: ["impl<'a> declares the struct's lifetime", "an elided output follows &self; &'a str ties the result to the underlying data so it can outlive self", "T: 'static means T holds no short-lived borrows, not that it lives forever; owned types satisfy it"],
    },
  },

  // ------------------------------------------------------------------ 3.10 combined
  {
    id: 'p23', brown: '10.3', title: 'Generics, bounds and lifetimes together',
    focus: 'One signature can carry a lifetime, a type parameter and a trait bound. Read it left to right: lifetimes first, then types, then the where clause.',
    pre: [
      { id: 'a1', expect: { stdout: 'Announcement! go\nabcd\n' }, code: r`use std::fmt::Display;

fn longest_with_an_announcement<'a, T>(x: &'a str, y: &'a str, ann: T) -> &'a str
where
    T: Display,
{
    println!("Announcement! {ann}");
    if x.len() > y.len() { x } else { y }
}

fn main() {
    println!("{}", longest_with_an_announcement("abcd", "xyz", "go"));
}
` },
      { id: 'a2', expect: 'E0277', code: r`fn longest_with_an_announcement<'a, T>(x: &'a str, y: &'a str, ann: T) -> &'a str {
    println!("Announcement! {ann}");
    if x.len() > y.len() { x } else { y }
}

fn main() {
    println!("{}", longest_with_an_announcement("abcd", "xyz", "go"));
}
` },
    ],
    learn: [
      { id: 'c1', expect: 'err:must be declared prior',
        code: r`fn pick<T, 'a>(x: &'a T) -> &'a T {
    x
}

fn main() {}
`,
        say: 'Lifetime parameters always come <b>before</b> type and const parameters in the same <code>&lt;&gt;</code>. It is [[a hard rule, not a style choice]].' },
      { id: 'c2', expect: { stdout: '42\n' },
        code: r`struct Holder<'a, T> {
    item: &'a T,
}

fn main() {
    let n = 42;
    let h = Holder { item: &n };
    println!("{}", h.item);
}
`,
        ask: "Do you have to write `T: 'a` on the struct?",
        options: ["No. Since Rust 2018 the compiler infers that T must outlive 'a.", 'Yes, always.', 'Only for functions.'], answer: 0,
        say: 'The compiler adds the "T outlives \'a" requirement for you (inferred outlives). Older code and docs still show <code>T: \'a</code> written out. You may leave it off.' },
      { id: 'c3', expect: { stdout: '9\nzebra\n' },
        code: r`fn largest_ref<'a, T: PartialOrd>(items: &'a [T]) -> &'a T {
    let mut best = &items[0];
    for item in items {
        if item > best {
            best = item;
        }
    }
    best
}

fn main() {
    println!("{}", largest_ref(&[3, 9, 4]));
    println!("{}", largest_ref(&["pear", "zebra", "apple"]));
}
`,
        ask: 'Which three tools are in this one signature?',
        options: ["A lifetime ('a), a generic type (T) and a trait bound (PartialOrd).", 'Only generics.', 'A copy of the string at run time.'], answer: 0,
        say: 'This is the whole of chapter 10 in one line: <b>generics</b> for any type, a <b>bound</b> for what the body needs, a <b>lifetime</b> for how the output relates to the input.' },
    ],
    rules: [
      "Order inside <code>&lt;&gt;</code>: [[lifetimes first]], then type and const parameters: <code>&lt;'a, T&gt;</code>.",
      'Bounds go inline (<code>T: Display</code>) or in a <code>where</code> clause.',
      "<code>struct S&lt;'a, T&gt;</code>: the compiler infers that T outlives 'a.",
      'Read a signature as three questions: [[which types? what can they do? how long do the borrows live?]]',
    ],
    interview: "Walk me through <code>fn f&lt;'a, T: Display&gt;(x: &amp;'a str, t: T) -> &amp;'a str</code>. Lifetime ties output to x; T is any Display type; each T gets its own compiled copy.",
    bug: {
      id: 'b24', title: 'Bug · The missing ability',
      brief: 'The body prints <code>ann</code> with <code>{}</code>. Which bound fixes it?',
      code: r`fn longest_with_an_announcement<'a, T>(x: &'a str, y: &'a str, ann: T) -> &'a str {
    println!("Announcement! {ann}");
    if x.len() > y.len() { x } else { y }
}

fn main() {
    println!("{}", longest_with_an_announcement("abcd", "xyz", "go"));
}
`,
      expect: 'E0277',
      options: [
        { label: 'Add a <code>where T: Display</code> clause', patch: [["fn longest_with_an_announcement<'a, T>(x: &'a str, y: &'a str, ann: T) -> &'a str {", "fn longest_with_an_announcement<'a, T>(x: &'a str, y: &'a str, ann: T) -> &'a str\nwhere\n    T: std::fmt::Display,\n{"]], correct: true, expect: 'ok', why: '<code>{}</code> needs <code>Display</code>. The bound is on <code>T</code>, [[not on the lifetime]].' },
        { label: 'Add <code>T: Debug</code>', patch: [["<'a, T>(x: &'a str", "<'a, T: std::fmt::Debug>(x: &'a str"]], expect: 'E0277', why: '<code>Debug</code> is for <code>{:?}</code>. The code uses <code>{}</code>, which needs <code>Display</code>.' },
        { label: 'Add <code>T: Clone</code>', patch: [["<'a, T>(x: &'a str", "<'a, T: Clone>(x: &'a str"]], expect: 'E0277', why: 'Cloning has nothing to do with printing.' },
        { label: "Add a lifetime bound on a: <code>'a: 'static</code>", patch: [["<'a, T>(x: &'a str", "<'a: 'static, T>(x: &'a str"]], expect: 'E0277', why: 'The problem is a missing trait ability on <code>T</code>, not a lifetime.' },
      ],
    },
    ex: {
      name: 'labeled_longest', goal: 'Write `longest_labeled`: return the longer of two strings together with a label line "<label>: <winner>". Add the lifetime and the bound yourself.',
      hint: "`fn longest_labeled<'a, T: Display>(a: &'a str, b: &'a str, label: T) -> (&'a str, String)`.",
      starter: r`use std::fmt::Display;

// Returns the longer string and the line "<label>: <winner>".
fn longest_labeled<T>(a: &str, b: &str, label: T) -> (&str, String) {
    todo!()
}

fn main() {
    println!("{:?}", longest_labeled("abcd", "xyz", "pick"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picks_and_labels() {
        assert_eq!(longest_labeled("abcd", "xyz", "pick"), ("abcd", String::from("pick: abcd")));
        assert_eq!(longest_labeled("ab", "xyz", 7), ("xyz", String::from("7: xyz")));
    }
}
`,
      patch: [[r`fn longest_labeled<T>(a: &str, b: &str, label: T) -> (&str, String) {
    todo!()
}`, r`fn longest_labeled<'a, T: Display>(a: &'a str, b: &'a str, label: T) -> (&'a str, String) {
    let winner = if a.len() >= b.len() { a } else { b };
    (winner, format!("{}: {}", label, winner))
}`]],
    },
    sum: {
      ask: "Take `fn f<'a, T: Display>(x: &'a str, t: T) -> &'a str` and explain, piece by piece, what the lifetime, the type parameter and the bound each do.",
      ref: "'a ties the returned reference to the input x: the output is valid only as long as x is. T is a generic type parameter, so the function works for many types and the compiler makes one copy per concrete type. The bound T: Display promises that T can be formatted with {}, which is what lets the body print or format t. [[Lifetimes are declared before type parameters]], and lifetimes have no run-time effect.",
      points: ["'a relates the output reference to the input x", 'T is a generic type: one compiled copy per type', 'T: Display is the ability the body relies on; lifetimes first in <>'],
    },
  },
];
