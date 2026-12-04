// p6 (7.5: modules in separate files, text only). Which file mod loads. Words part: no code runs.
const r = String.raw;
module.exports = {
  id: 'p6', brown: '7.5', words: true, title: 'Modules in their own files',
  focus: 'A long `main.rs` is hard to read. Rust lets one module live in its own file. A line `mod name;` with a semicolon tells the compiler to load that file.',
  hook: {
    id: 'h1', text: true,
    code: r`src/main.rs   (400 lines)
├── struct Garden          (40 lines)
├── fn plant_seeds         (60 lines)
├── fn water_plants        (50 lines)
├── fn vegetable_names     (90 lines)
└── fn main                (160 lines)
`,
    ask: 'All of this is in one 400-line `main.rs`. Which parts would you move into their own file, and what would `main.rs` keep?',
  },
  worked: [
    { id: 'w1', text: true,
      code: r`src/
├── main.rs              // mod garden;
├── garden.rs            // mod vegetables;
└── garden/
    └── vegetables.rs
`,
      read: [
        'The line `mod garden;` in `main.rs` makes Rust load the file [[src/garden.rs]]. Rust reads that file as the body of the module `garden`. The other way is a folder with a [[mod.rs]] file, `src/garden/mod.rs`. Older projects use it, and it works the same.',
        'Inside `garden.rs`, the line `mod vegetables;` makes Rust look for `src/garden/vegetables.rs`. The folder name is the parent module name, so the file sits one level below its parent file.',
        'A module written with braces, like `mod tools { ... }`, needs no file. The braces are its body. Only the form with a semicolon loads a file.',
      ],
      words: [
        ['src/garden.rs', 'The file Rust loads for `mod garden;`. The file name must match the module name.'],
        ['mod.rs', 'An older way to name a module file: `src/garden/mod.rs` holds the module `garden`. It works the same as `src/garden.rs`.'],
      ] },
    { id: 'w2', text: true,
      code: r`[package]
name = "garden"

[dependencies]
rand = "0.8"
`,
      read: [
        '`Cargo.toml` is the file `cargo new` makes. `[package]` gives the package its name. This is the file that sits next to `src/`, not inside it.',
        'The last section lists the packages this program needs. `rand = "0.8"` asks Cargo to fetch the package `rand`. This page only shows the text and cannot run it.',
        'You do not need this section for this chapter. Read the card only to know that the file exists.',
      ] },
  ],
  predict: [
    { id: 'q1', text: true,
      code: r`src/
├── main.rs              // mod garden;
└── garden/
    └── mod.rs           // mod vegetables;
`,
      ask: 'This is the worked example with one change: `garden.rs` is now `garden/mod.rs`. Which file does `mod garden;` in `main.rs` load?',
      options: ['`src/garden.rs`', '`src/main/garden.rs`', '`src/garden/mod.rs`', '`garden.rs` next to `Cargo.toml`'], answer: 2,
      say: 'The folder form `src/garden/mod.rs` is the older way to name the same module file. Rust loads it for `mod garden;`, and it works the same as `src/garden.rs`.',
      twin: {
        id: 'q1t', text: true,
        code: r`src/
├── main.rs              // mod shop;
└── shop/
    ├── mod.rs           // mod stock;
    └── stock.rs
`,
        ask: 'Different project, same rule. Which file does `mod stock;` inside `shop/mod.rs` load?',
        options: ['`src/stock.rs`', '`src/shop/stock.rs`', '`src/shop/mod/stock.rs`', '`stock.rs` next to `main.rs`'], answer: 1,
        say: 'A `mod` line inside a module file looks in that module folder. Here the folder is `src/shop/`, so `mod stock;` loads `src/shop/stock.rs`.' } },
    { id: 'q2', text: true,
      code: r`// src/main.rs
mod tools {
    pub fn hammer() {}
}
`,
      ask: 'Does Rust look for a file for `mod tools` in this program?',
      options: ['No: the body in braces is the module, so no file is loaded', 'Yes: it loads `src/tools.rs`', 'Yes: it loads `src/main/tools.rs`', 'Only if `Cargo.toml` names it'], answer: 0,
      say: 'A module with braces holds its own code. A file is loaded only for `mod name;` with a semicolon and no braces.' },
    { id: 'q3', text: true,
      code: '// src/main.rs\n// (a line is missing here)\nfn main() {}\n',
      ask: 'Which line in `main.rs` makes Rust load `src/garden.rs`?',
      options: ['`use garden;`', '`mod garden;`', '`garden::load();`', '`pub fn garden() {}`'], answer: 1,
      say: '`mod garden;` declares the module, and Rust finds its file from the name. `use garden;` only brings in a name that already exists. `garden::load()` calls a path that is not declared yet.' },
  ],
  rules: [
    '`mod name;` with a semicolon tells Rust to load the module from a file.',
    'The file is `src/name.rs`, or `src/name/mod.rs` in the older form.',
    'A `mod` line inside `name.rs` looks in the folder `src/name/`.',
    '`mod name { ... }` with braces needs no file.',
    'The file name must match the module name.',
  ],
  codes: [],
  sum: {
    ask: 'In your own words: when does a module need its own file, and where does Rust look for it?',
    ref: 'Cut a long file into modules, and give a module its own file when it grows. Write `mod name;` with a semicolon. Rust looks for `src/name.rs` or `src/name/mod.rs`. A `mod` line inside that file looks in the folder `src/name/`. A module with braces needs no file.',
    points: ['mod name; with a semicolon loads a file', 'the file is src/name.rs or src/name/mod.rs', 'a mod line inside the file looks in the folder src/name/'],
  },
};
