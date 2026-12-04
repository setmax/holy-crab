// p4 (4.1 clone): .clone() makes a second heap place with the same contents, so both names stay usable. Wrong belief: "`clone` is free". E0382 fixed by .clone().
const r = String.raw;
const W1 = r`fn main() {
    let mut s = String::from("abc");
    let t = s.clone();
    s.push_str("d");
    println!("{} {}", s, t);
}
`;
module.exports = {
  id: 'p4', brown: '4.1', title: '`.clone()`: when you really need both',
  focus: 'A [[move]] leaves one owner. When you need two separate values, [[clone]] makes a second area on the heap with the same contents, and each name owns its own.',
  hook: {
    id: 'h1', expect: { stdout: 'ana\n' },
    code: r`fn main() {
    let mut names = Vec::new();
    names.push(String::from("ana"));
    let last = names;
    println!("{}", last[0]);
}
`,
    ask: 'What does the program print? After `let last = names;`, the `Vec` belongs to `last`. If the next line also needed `names`, what would go wrong?',
  },
  worked: [
    { id: 'w1', expect: { stdout: 'abcd abc\n' },
      code: W1,
      read: [
        'The call `s.clone()` makes a second area on the heap that holds the same letters. `t` owns that new place, and `s` keeps the first one.',
        'Now each name owns its own text. `push_str` grows only the place that `s` owns, so `t` stays `abc`. {{early:string-api}}',
        'Cloning takes time and memory, because the data is made again. Use it when both names are really needed.',
      ],
      words: [
        ['clone', 'Make a new value with the same contents, on its own heap place. The old owner keeps its value.'],
      ] },
    { id: 'w2', text: true,
      code: `line                              stack (frame of main)              heap
let mut s = String::from("abc");   s -> pointer, length 3             [a b c]
let t = s.clone();                 s -> pointer, length 3             [a b c]    (first place)
                                   t -> pointer, length 3             [a b c]    (second place)
s.push_str("d");                   s -> pointer, length 4             [a b c d]  (first place grew)
                                   t -> pointer, length 3             [a b c]    (untouched)
end of main                        s and t go out of scope            both places are freed
`,
      read: [
        'After `clone` there are two heap areas, and each name points to one of them. Changing one area does not touch the other.',
        'The `push_str` call changes only the area that `s` points to. Read the second area in the table: it does not change. {{early:string-api}}',
        'Each area is freed once, by its own owner, at the end of `main`.',
      ] },
  ],
  predict: [
    { id: 'q1', expect: { stdout: 'abc abcd\n' },
      code: W1.replace('println!("{} {}", s, t);', 'println!("{} {}", t, s);'),
      ask: 'This is the worked example with one change: the `println!` now prints `t` first, then `s`. What does the program print? {{early:string-api}}',
      options: ['`abcd abc`, the same as before', '`abc abcd`', '`abcd abcd`, because `clone` links the two names', 'It does not compile: `t` cannot be printed after `s` changed'], answer: 1,
      say: '`t` still holds the first text, `abc`. `s` got the `d` after the clone, so it prints `abcd`. The two names do not share one area.',
      twin: {
        id: 'q1t', expect: { stdout: 'xy xy\n' },
        code: r`fn main() {
    let s = String::from("xy");
    let t = s.clone();
    let u = t;
    println!("{} {}", s, u);
}
`,
        ask: 'Different program, same idea. `s` is cloned into `t`, then `t` moves to `u`. What does the program print?',
        options: ['`xy xy`', 'It does not compile: `s` cannot be used after `clone`', '`xy` only, because `u` is the only owner left', 'It prints `xy` and then nothing, because `t` was moved'], answer: 0,
        say: 'The clone gave `t` its own area, and `s` never moved. `t` then moved to `u`, which does not touch `s`, so both names print `xy`.' } },
    { id: 'q2', expect: 'E0382',
      code: r`fn main() {
    let s = String::from("xy");
    let t = s;
    let u = s.clone();
    println!("{} {}", t, u);
}
`,
      ask: 'What happens? The clone is made on the line after the move.',
      options: ['`xy xy`, because `clone` gives back the name `s`', '`xy xy`, because `clone` ignores moves', 'It does not compile: `s` was moved into `t`, so `s.clone()` cannot use it', 'It does not compile: `clone` cannot be used on a `String`'], answer: 2,
      say: 'A clone needs the name to still own the text. `s` gave its text to `t` on the line before, so `s.clone()` is a use after the move: `E0382`.' },
    { id: 'q3', text: true,
      code: r`let t = s.clone();
`,
      ask: 'What does `.clone()` cost?',
      options: ['Nothing: the two names share one area on the heap', 'A second area on the heap is made and the data is written into it again, so the time and memory grow with the data', 'Only the name changes; the text is not touched', 'The first name is freed as soon as the clone is made'], answer: 1,
      say: 'A clone makes a second heap area and fills it again. For a long text or a big `Vec`, that is real work, so clone only when you need both values.' },
  ],
  rules: [
    '`.clone()` makes a second area on the heap with the same contents, and the new name owns it.',
    'After a clone, both names own their own data, and both can be used.',
    'A clone needs the name to still own its value: after a move, the old name cannot be cloned.',
    'Cloning costs time and memory, so use it only when both values are really needed.',
  ],
  codes: [
    '`E0382` = a value was used after it moved. A clone of a moved name is also a use after the move.',
  ],
  bug: {
    id: 'b1', title: 'Make the second value on its own', expect: 'E0382',
    brief: 'The program should print `hi hi`. The compiler stops the build. Read the error first, then pick the fix.',
    code: r`fn main() {
    let mut words = Vec::new();
    words.push(String::from("hi"));
    let copy_of = words;
    println!("{} {}", words[0], copy_of[0]);
}
`,
    options: [
      { label: 'Print `words[0]` twice', patch: [['println!("{} {}", words[0], copy_of[0]);', 'println!("{} {}", words[0], words[0]);']],
        why: 'The move happened on the line before. Every read of `words` after it fails the same way.' },
      { label: 'Write `words.clone()` in the `let copy_of` line', patch: [['let copy_of = words;', 'let copy_of = words.clone();']], expect: { stdout: 'hi hi\n' }, correct: true,
        why: '[[clone]] makes a second area on the heap for `words`. `words` never moves, so both names keep their own data.' },
      { label: 'Delete the line `let mut words = Vec::new();`', patch: [['    let mut words = Vec::new();\n', '']],
        why: 'Without `words` there is nothing to push to or move, so the program still does not build.' },
      { label: 'Add `mut` to `copy_of`', patch: [['let copy_of = words;', 'let mut copy_of = words;']],
        why: '`mut` lets a value change. It does not stop `words` from being moved into `copy_of`.' },
    ],
  },
  sum: {
    ask: 'In your own words: what does `.clone()` do, and what does it cost?',
    ref: '`.clone()` makes a second area on the heap with the same contents and gives it to the new name. The old name keeps its own data and can still be used. It costs time and memory, because the data is made again.',
    points: ['it makes a second area on the heap with the same contents', 'both names stay usable', 'it costs time and memory for the data'],
  },
};
