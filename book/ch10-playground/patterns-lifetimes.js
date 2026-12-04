// Design patterns for module 3 (Lifetimes). Same shape as patterns.js (see the header there).
// Ideas from https://rust-unofficial.github.io/patterns/ (MPL-2.0). All text and programs are our own.
const r = String.raw;

module.exports = [
  {
    id: 'raii', kind: 'Pattern', title: 'RAII guards', min: 12, src: 'patterns/behavioural/RAII.html',
    text: `
<p><b>The idea.</b> Take a resource (a lock, an open file, a borrowed account) when you <b>create</b> a guard object, and give it back in the guard's <b>destructor</b> (<code>Drop</code>). While the guard lives, it is the only way to reach the resource. The guard holds a reference to the resource, so its type has a <b>lifetime</b>: <code>Guard&lt;'a&gt;</code>.</p>
<p><b>Why.</b> "Remember to release" is the bug nobody finds: an early <code>return</code> or a <code>?</code> skips the release line. With a guard the compiler runs the release for you on <i>every normal way out</i> (a crash or an endless loop are the exceptions). And because the guard borrows the resource, the borrow checker stops you from keeping a reference that outlives the guard.</p>
<p><b>Real examples in std.</b> <code>MutexGuard</code>, <code>RefMut</code> (from <code>RefCell</code>), and the <code>Ref</code> you get from <code>borrow()</code>.</p>`,
    blocks: [
      { label: 'Manual release: an early return skips it', expect: { stdout: 'still locked: true\n' },
        say: 'The error path returns before <code>locked = false</code>. The lock is stuck for the next caller.',
        code: r`struct Lock { locked: bool }

fn work(lock: &mut Lock, fail: bool) -> Result<(), String> {
    lock.locked = true;
    if fail {
        return Err("failed".to_string()); // forgot to unlock!
    }
    lock.locked = false;
    Ok(())
}

fn main() {
    let mut l = Lock { locked: false };
    let _ = work(&mut l, true);
    println!("still locked: {}", l.locked);
}
` },
      { label: 'A guard: Drop releases it on every way out', expect: { stdout: 'still locked: false\n' },
        say: '<code>Guard</code> locks in <code>new</code> and unlocks in <code>drop</code>. The early return now drops <code>_g</code> and the lock is free.',
        code: r`struct Lock { locked: bool }

struct Guard<'a> { lock: &'a mut Lock }

impl<'a> Guard<'a> {
    fn new(lock: &'a mut Lock) -> Guard<'a> {
        lock.locked = true;
        Guard { lock }
    }
}

impl Drop for Guard<'_> {
    fn drop(&mut self) {
        self.lock.locked = false;
    }
}

fn work(lock: &mut Lock, fail: bool) -> Result<(), String> {
    let _g = Guard::new(lock);
    if fail {
        return Err("failed".to_string());
    }
    Ok(())
}

fn main() {
    let mut l = Lock { locked: false };
    let _ = work(&mut l, true);
    println!("still locked: {}", l.locked);
}
` },
      { label: 'The lifetime stops you keeping data past the guard', expect: 'E0597',
        say: '<code>get()</code> borrows from the guard. When the guard is dropped at the end of the block, <code>leaked</code> would point at unlocked data, so the compiler refuses.',
        code: r`struct Data { value: i32 }

struct Guard<'a> { data: &'a mut Data }

impl<'a> Guard<'a> {
    fn get(&self) -> &i32 {
        &self.data.value
    }
}

impl Drop for Guard<'_> {
    fn drop(&mut self) {
        println!("unlocked");
    }
}

fn lock(d: &mut Data) -> Guard<'_> {
    println!("locked");
    Guard { data: d }
}

fn main() {
    let mut d = Data { value: 5 };
    let leaked: &i32;
    {
        let g = lock(&mut d);
        leaked = g.get();
    }
    println!("{}", leaked);
}
` },
    ],
    solana: `<p>You already use guards on every instruction. <code>account.try_borrow_mut_data()?</code> returns a <code>RefMut</code> guard. While it lives, a second borrow of the same account fails at run time with <code>AccountBorrowFailed</code>, and dropping the guard releases it. A very common bug: you hold the data guard and then call another program (a CPI) that needs the same account. Fix: give the guard its own small <code>{ }</code> block, or call <code>drop(data)</code> before the CPI.</p>`,
    question: 'In the first program the lock stays locked after an error. Why does the guard version not have this problem? And what does the `Guard<\'a>` lifetime protect in the third program?',
    hint: 'When does `Drop::drop` run? What does `\'a` say about how long the guard may live compared with the data it borrows?',
    ref: 'In the first program the unlock line is skipped by the early return, so the lock stays locked. A guard locks in its constructor and unlocks in Drop, and Rust runs drop on every way out of the scope (normal end, early return, ?), so the release is hard to forget (not guaranteed if the process crashes or loops forever). The guard borrows the resource, so its type has a lifetime Guard<\'a>: references taken from the guard (get()) cannot outlive the guard, so the borrow checker rejects code that keeps data after the guard is dropped (E0597). So access is always mediated by the guard.',
    points: ['the release runs in Drop on every normal way out of the scope (return, ?, end of block), though destructors are not a guarantee', 'the guard locks when it is created, so the resource cannot be used without it', 'the lifetime ties references to the guard, so nothing can outlive it (E0597)'],
  },

  {
    id: 'finally', kind: 'Idiom', title: 'Finalisation in destructors', min: 10, src: 'idioms/dtor-finally.html',
    text: `
<p><b>The problem.</b> Rust has no <code>finally</code>. You have code that must run when a function ends, whatever way it ends: normal return, early <code>return</code>, a <code>?</code> on an error, a panic.</p>
<p><b>The idiom.</b> Put that code in the <code>drop</code> of a small value and keep the value alive until the end of the function: <code>let _cleanup = Cleanup;</code>. It is a cousin of the RAII guard, but without a resource: only the "do this on exit" part.</p>
<p><b>Careful.</b> (1) The variable must have a name (<code>_cleanup</code>). A bare <code>let _ = Cleanup;</code> drops the value <b>at once</b>. (2) Destructors are not a guarantee: if the process crashes or is stuck in a loop, they do not run, so do not use them for things that must happen. (3) It is implicit: a reader does not see the code that runs at the end.</p>`,
    blocks: [
      { label: 'Cleanup written at the end: the early exit skips it', expect: { stdout: 'start\ncleanup\nOk(1)\nstart\nErr("too big")\n' },
        say: 'The second call exits at the <code>?</code>, so <code>"cleanup"</code> is never printed.',
        code: r`fn step(n: u32) -> Result<u32, String> {
    if n > 2 { Err("too big".to_string()) } else { Ok(n) }
}

fn job(n: u32) -> Result<u32, String> {
    println!("start");
    let a = step(n)?; // early exit: the next line is skipped
    println!("cleanup");
    Ok(a)
}

fn main() {
    println!("{:?}", job(1));
    println!("{:?}", job(5));
}
` },
      { label: 'A named value with Drop: cleanup on every exit', expect: { stdout: 'start\ncleanup\nOk(1)\nstart\ncleanup\nErr("too big")\n' },
        say: 'Both calls print <code>cleanup</code>, also the one that leaves early. The value is dropped when the function ends.',
        code: r`struct Cleanup;

impl Drop for Cleanup {
    fn drop(&mut self) {
        println!("cleanup");
    }
}

fn step(n: u32) -> Result<u32, String> {
    if n > 2 { Err("too big".to_string()) } else { Ok(n) }
}

fn job(n: u32) -> Result<u32, String> {
    println!("start");
    let _cleanup = Cleanup;
    let a = step(n)?;
    Ok(a)
}

fn main() {
    println!("{:?}", job(1));
    println!("{:?}", job(5));
}
` },
      { label: 'The trap: let _ = … drops it immediately', expect: { stdout: 'start\ncleanup\nworking\n' },
        say: 'With a bare <code>_</code> nothing keeps the value, so <code>cleanup</code> prints <i>before</i> <code>working</code>. Use <code>_cleanup</code>.',
        code: r`struct Cleanup;

impl Drop for Cleanup {
    fn drop(&mut self) {
        println!("cleanup");
    }
}

fn job() {
    println!("start");
    let _ = Cleanup; // dropped right here
    println!("working");
}

fn main() {
    job();
}
` },
    ],
    solana: `<p>Be modest with this on chain. If an instruction fails, the runtime already <b>throws away every account change</b> of the transaction, so you do not need <code>Drop</code> to undo state (the fee is still charged). Where <code>Drop</code> does help is the <b>borrow guards</b> from the last pattern (the account data is released at the end of the scope). Do not hide must-happen logic in a destructor: it is implicit, it costs compute units like any code, and the source book itself warns that destructors are not guaranteed to run.</p>`,
    question: 'In the first program "cleanup" is skipped for `job(5)`. Why does the second program print it, and what happens in the third program?',
    hint: 'When is a value dropped? What is the difference between `_cleanup` and `_`?',
    ref: 'In the first program the print is a normal line after the ?, so the early return skips it. In the second program the cleanup is in drop of a value kept in a named variable (_cleanup), and Rust drops locals when the function ends on every path (normal return, ?, early return), so it runs (nearly) always. In the third program the pattern _ does not bind the value, so it is dropped immediately at the end of that statement: cleanup prints before working. The variable needs a name starting with an underscore. Limits: destructors are not guaranteed (crash, infinite loop), and the code is implicit.',
    points: ['locals are dropped when the function ends on every normal path, so Drop code runs (nearly) always, but it is not guaranteed', 'a bare `_` drops at once; the variable must have a name like `_cleanup`', 'limits: not guaranteed (crash, loop) and implicit code'],
  },

  {
    id: 'compose', kind: 'Pattern', title: 'Compose structs for independent borrowing', min: 12, src: 'patterns/structural/compose-structs.html',
    text: `
<p><b>The problem.</b> The borrow checker can see that two <b>fields</b> are different. But the moment you call a method that takes the <b>whole</b> <code>&amp;self</code>, it must assume the method touches every field. So <code>let n = &amp;mut s.name;</code> followed by <code>s.describe()</code> fails, even if <code>describe</code> never touches <code>name</code>.</p>
<p><b>The pattern.</b> Split the big struct into smaller structs (<code>Info</code>, <code>Stats</code>) and put the struct together from them. Methods now live on the part that really needs them, so calling <code>s.stats.describe()</code> borrows only <code>stats</code>.</p>
<p><b>Bonus and cost.</b> It often gives a better design: the parts are small and reusable, and each one has a clear job. But it is more typing, and a split that does not match real units of the program is just noise.</p>`,
    blocks: [
      { label: 'A whole-struct method blocks a field borrow', expect: 'E0502',
        say: '<code>describe(&amp;self)</code> may read <code>name</code>, which is mutably borrowed, so the compiler says no.',
        code: r`struct Server {
    name: String,
    hits: u32,
}

impl Server {
    fn describe(&self) -> String {
        format!("{} hits", self.hits)
    }
}

fn main() {
    let mut s = Server { name: "api".to_string(), hits: 3 };
    let name = &mut s.name;
    println!("{}", s.describe());
    name.push_str("-v2");
    println!("{}", s.name);
}
` },
      { label: 'Split into parts: each borrow is independent', expect: { stdout: '3 hits\napi-v2\n' },
        say: '<code>describe</code> lives on <code>Stats</code>, so it only borrows <code>s.stats</code>. The <code>&amp;mut s.info.name</code> stays valid.',
        code: r`struct Info { name: String }
struct Stats { hits: u32 }

struct Server {
    info: Info,
    stats: Stats,
}

impl Stats {
    fn describe(&self) -> String {
        format!("{} hits", self.hits)
    }
}

fn main() {
    let mut s = Server { info: Info { name: "api".to_string() }, stats: Stats { hits: 3 } };
    let name = &mut s.info.name;
    println!("{}", s.stats.describe());
    name.push_str("-v2");
    println!("{}", s.info.name);
}
` },
      { label: 'The parts are reusable in other structs', expect: { stdout: '3 hits\n7 hits\n' },
        say: '<code>Stats</code> is now a unit of its own, so a second struct can reuse it, with the same method.',
        code: r`struct Stats { hits: u32 }

impl Stats {
    fn describe(&self) -> String {
        format!("{} hits", self.hits)
    }
}

struct Server { stats: Stats }
struct Cache { stats: Stats, size: usize }

fn main() {
    let s = Server { stats: Stats { hits: 3 } };
    let c = Cache { stats: Stats { hits: 7 }, size: 128 };
    println!("{}", s.stats.describe());
    println!("{}", c.stats.describe());
    let _ = c.size;
}
` },
    ],
    solana: `<p>This is the Anchor <code>Context</code> problem. <code>ctx.accounts</code> is one struct with many accounts (<code>vault</code>, <code>user</code>, <code>config</code>). You may borrow two different fields at once, but a helper written as <code>ctx.accounts.do_transfer()</code> takes <b>all</b> of <code>&amp;mut self</code>, so you cannot hold <code>&amp;mut ctx.accounts.vault</code> at the same time. Fix: write the helper as a plain function that takes only the accounts it needs (<code>fn transfer(from: &amp;mut Account&lt;..&gt;, to: &amp;mut Account&lt;..&gt;)</code>). The same advice holds for a big state struct stored in an account: split it into small structs.</p>`,
    question: 'Why does the first program fail even though `describe` never touches `name`? How does splitting the struct fix it?',
    hint: 'What does the borrow checker know about a method that takes `&self`? What does it know about `s.stats.describe()`?',
    ref: 'The borrow checker looks at the method signature, not its body. describe(&self) borrows the whole Server, so the compiler must assume it can read name, which is already mutably borrowed: E0502. With the struct split into Info and Stats, describe is on Stats and borrows only s.stats, which is a different field from s.info.name, so both borrows can live at the same time. It also gives small reusable units (Stats can be used in other structs). On Solana, a helper that takes all of ctx.accounts as &mut self blocks field borrows the same way; a function taking only the needed accounts fixes it.',
    points: ['the checker uses the signature: &self borrows the whole struct', 'the method on the part borrows only that field, so borrows of other fields stay valid', 'small parts are reusable (cost: more code, and a bad split is a poor abstraction); on Solana helpers should take only the accounts they need'],
  },

  {
    id: 'cloneanti', kind: 'Anti-pattern', title: 'Clone to satisfy the borrow checker', min: 10, src: 'anti_patterns/borrow_clone.html',
    text: `
<p><b>The trap.</b> The compiler says <code>cannot borrow as mutable because it is also borrowed as immutable</code>. You add <code>.clone()</code>, the red goes away, you move on. It compiles, but you did not fix the problem: you <b>made a copy</b> so that the two uses no longer touch the same data.</p>
<p><b>Why it matters.</b> (1) A clone is a <b>second, separate</b> value: changes to one do not show in the other, so a bug can hide here. (2) Cloning big data costs time and memory. (3) The error was often a hint that two things were mixed in one step.</p>
<p><b>Not always wrong.</b> Clone on purpose is fine: when you are learning, in a prototype, or when readability matters more than speed. <code>Rc</code> and <code>Arc</code> clones are cheap (they only count). The anti-pattern is cloning <i>only to silence</i> the compiler without understanding the error.</p>`,
    blocks: [
      { label: 'The error: push while looping over the same Vec', expect: 'E0502',
        say: 'The loop holds a shared borrow of <code>v</code> for the whole loop, and <code>push</code> needs a mutable one.',
        code: r`fn main() {
    let mut v = vec![1, 2, 3];
    for x in &v {
        if *x == 2 {
            v.push(4);
        }
    }
    println!("{:?}", v);
}
` },
      { label: 'The quick silence: clone the whole Vec', expect: { stdout: '[1, 2, 3, 4]\n' },
        say: 'It works, but we copied the whole vector to read it. The loop looks at the old copy, not the vector it changes.',
        code: r`fn main() {
    let mut v = vec![1, 2, 3];
    for x in v.clone() {
        if x == 2 {
            v.push(4);
        }
    }
    println!("{:?}", v);
}
` },
      { label: 'The real fix: decide first, change after', expect: { stdout: '[1, 2, 3, 4]\n' },
        say: 'Read in one step (<code>any</code>), change in the next. No copy, and the order is clear.',
        code: r`fn main() {
    let mut v = vec![1, 2, 3];
    let has_two = v.iter().any(|x| *x == 2);
    if has_two {
        v.push(4);
    }
    println!("{:?}", v);
}
` },
    ],
    solana: `<p>Two Solana reasons to be strict. (1) <b>Heap:</b> the default heap is 32 KiB and never frees, so every <code>clone()</code> of a <code>Vec</code> or <code>String</code> eats it for the rest of that program run. (2) <b>Silent lost writes:</b> if you clone account data (<code>let mut cfg = ctx.accounts.config.clone();</code>) and then change <code>cfg</code>, you changed a copy. The account on chain is not updated, the transaction succeeds, and the bug shows up later. Change the account through its own reference, and clone only when you really want a snapshot.</p>`,
    question: 'The second program compiles with `v.clone()`. Why is that still called an anti-pattern here, and what is the better fix shown in the third program?',
    hint: 'Think about what `clone` does to the data (and the heap), and what the compiler error was really telling you.',
    ref: 'The clone only hides the error: it copies the whole vector, so the loop reads a separate copy, with extra time and memory (on Solana the 32 KiB bump heap never frees). Changes to a clone are not seen by the original, which can hide bugs (for example changing a cloned account instead of the account). The real cause was reading and changing the same data in one step. The fix is to separate them: first decide (read with any), then change (push), so no copy is needed. Clones are fine when deliberate (prototype, learning, Rc/Arc which only count references).',
    points: ['clone only hides the error and copies the data (time, memory, the Solana heap)', 'a clone is a separate value: changes are not seen by the original (silent bugs)', 'the fix is to split reading and changing into two steps'],
  },

  {
    id: 'memtake', kind: 'Idiom', title: 'mem::take and mem::replace', min: 12, src: 'idioms/mem-replace.html',
    text: `
<p><b>The problem.</b> You have <code>&amp;mut State</code> and want to change it to another variant and <b>keep an owned field</b> (a <code>String</code>) from the old one. You cannot move the <code>String</code> out of a mutable reference, because something must stay there. Cloning works but is the anti-pattern from the last page.</p>
<p><b>The idiom.</b> <code>std::mem::take(&amp;mut x)</code> swaps in the default value (an empty <code>String</code> does not allocate) and gives you the old value, owned. <code>std::mem::replace(&amp;mut x, new)</code> does the same with a value you choose. For <code>Option</code> there is the short form <code>opt.take()</code>.</p>
<p><b>Why it is safe.</b> The place is never empty: at every moment it holds a valid value, so the borrow checker is happy.</p>
<p><b>Limit.</b> <code>mem::take</code> needs the type to implement <code>Default</code>. If it does not, use <code>mem::replace</code> and pass the new value yourself.</p>`,
    blocks: [
      { label: 'Moving out of a &mut reference does not compile', expect: 'E0507',
        say: 'You cannot leave the <code>String</code> behind in an invalid state, so the compiler refuses to move it out.',
        code: r`enum State {
    Running { log: String },
    Done { log: String },
}

fn finish(s: &mut State) {
    if let State::Running { log } = s {
        *s = State::Done { log: *log };
    }
}

fn main() {
    let mut s = State::Running { log: "started".to_string() };
    finish(&mut s);
    if let State::Done { log } = &s {
        println!("{}", log);
    }
}
` },
      { label: 'The anti-pattern fix: clone (works, allocates)', expect: { stdout: 'started\n' },
        say: 'It compiles. The log is copied, then the old one is thrown away. For a big log that is a waste.',
        code: r`enum State {
    Running { log: String },
    Done { log: String },
}

fn finish(s: &mut State) {
    if let State::Running { log } = s {
        *s = State::Done { log: log.clone() };
    }
}

fn main() {
    let mut s = State::Running { log: "started".to_string() };
    finish(&mut s);
    if let State::Done { log } = &s {
        println!("{}", log);
    }
}
` },
      { label: 'The idiom: mem::take swaps in an empty String', expect: { stdout: 'started\n' },
        say: 'No copy. The old <code>String</code> moves into the new variant and an empty one (no allocation) stays behind until the assignment replaces it.',
        code: r`use std::mem;

enum State {
    Running { log: String },
    Done { log: String },
}

fn finish(s: &mut State) {
    if let State::Running { log } = s {
        *s = State::Done { log: mem::take(log) };
    }
}

fn main() {
    let mut s = State::Running { log: "started".to_string() };
    finish(&mut s);
    if let State::Done { log } = &s {
        println!("{}", log);
    }
}
` },
    ],
    solana: `<p>Programs are full of small state machines stored in accounts (<code>Status::Open</code>, <code>Status::Settled</code>). When you move an account from one state to another and carry a <code>Vec</code> or <code>String</code> along, <code>mem::take</code> moves it without a copy, and a copy would burn the 32 KiB heap. For optional fields use <code>Option::take()</code>. Remember that account data is a plain byte array whose length you must plan for (it can be resized with limits): <code>take</code> is for the in-memory (deserialized) form, before you serialize it back.</p>`,
    question: 'Why can you not write `State::Done { log: *log }` in the first program, and how does `mem::take` make it work without cloning?',
    hint: 'What would `log` hold after you moved the `String` out, while `s` is still a live `&mut` reference?',
    ref: 'log is a &mut String borrowed from *s. Moving the String out would leave the place behind the reference empty (invalid) while s is still in use, so the compiler refuses (E0507). mem::take(log) swaps the value for its default (an empty String, which does not allocate) and returns the old value as an owned String, so the place always holds a valid value. The old String moves into the new variant with no copy. This avoids the clone anti-pattern. Option::take() is the same idea; mem::replace lets you choose the new value.',
    points: ['moving out of a &mut would leave an invalid hole, so it is refused (E0507)', 'mem::take swaps in the default and returns the old value owned: the place is never empty', 'no clone and no allocation (empty String); limit: take needs Default, otherwise use mem::replace; Option::take is the same idea'],
  },

  {
    id: 'consumed', kind: 'Idiom', title: 'Return the consumed argument on error', min: 10, src: 'idioms/return-consumed-arg-on-error.html',
    text: `
<p><b>The problem.</b> A function takes its argument <b>by value</b> (it consumes it), and it can fail, for example <code>send(message)</code>. If it fails, the message is gone, and you cannot retry. The usual work-around is to clone the argument before every call.</p>
<p><b>The idiom.</b> Put the argument <b>back inside the error</b>: <code>Err(SendError(message))</code>. The caller takes it out and tries again, with no clone. Std does this: <code>String::from_utf8(bytes)</code> returns an error from which <code>into_bytes()</code> gives you the original vector.</p>
<p><b>Cost.</b> The error type is a little more complex (it carries data, so it is not just a code).</p>`,
    blocks: [
      { label: 'The argument is consumed: you cannot retry', expect: 'E0382',
        say: '<code>send(value, 1)</code> moved <code>value</code> in. After a failure we have nothing left to try again.',
        code: r`fn send(v: String, attempt: u32) -> Result<(), String> {
    if attempt < 2 {
        Err("busy".to_string())
    } else {
        println!("sent {v}");
        Ok(())
    }
}

fn main() {
    let value = "hello".to_string();
    if send(value, 1).is_err() {
        send(value, 2).unwrap();
    }
}
` },
      { label: 'The idiom: the error gives the value back', expect: { stdout: 'sent hello\ndone on try 2\n' },
        say: 'No clone. After a failure the loop gets the same <code>String</code> back from the error and sends it again.',
        code: r`struct SendError(String);

fn send(v: String, attempt: u32) -> Result<(), SendError> {
    if attempt < 2 {
        Err(SendError(v))
    } else {
        println!("sent {v}");
        Ok(())
    }
}

fn main() {
    let mut value = "hello".to_string();
    for attempt in 1..=3 {
        value = match send(value, attempt) {
            Ok(()) => {
                println!("done on try {attempt}");
                return;
            }
            Err(SendError(v)) => v,
        };
    }
}
` },
      { label: 'The same idea in std: String::from_utf8', expect: { stdout: 'not utf8, got the 3 bytes back\n' },
        say: 'The bytes were not valid text, but the <code>Vec</code> is not lost: <code>into_bytes()</code> returns it.',
        code: r`fn main() {
    let bytes = vec![104, 105, 255];
    match String::from_utf8(bytes) {
        Ok(s) => println!("ok {s}"),
        Err(e) => {
            let back = e.into_bytes();
            println!("not utf8, got the {} bytes back", back.len());
        }
    }
}
` },
    ],
    solana: `<p>On chain, errors are small codes (<code>ProgramError</code>, a <code>u32</code> custom error), so a program rarely carries a buffer inside an error. The idea still matters for helpers that consume a <code>Vec</code> or <code>String</code> (for example a function that builds instruction data), in off-chain clients and tests, and as a general rule: <b>do not clone just to keep a copy for a retry</b>. Each clone on chain uses the 32 KiB bump heap, which never frees.</p>`,
    question: 'Why does the first program fail to compile, and how does returning the value inside the error fix it without a `clone()`?',
    hint: 'After `send(value, 1)`, who owns the `String`? What would the `Err` have to contain for the caller to get it back?',
    ref: 'send takes the String by value, so the first call moves value into it and the caller can no longer use it (E0382, use of moved value). If the error type carries the String (Err(SendError(v))), then on failure the caller gets ownership back from the error, assigns it to value again and retries, with no clone. Std does this too: String::from_utf8 returns an error whose into_bytes() gives the original Vec. Cost: the error type is a little more complex because it carries data. It saves a clone per call, which matters on Solana where the 32 KiB heap never frees.',
    points: ['by-value arguments are moved into the function, so the caller cannot reuse them after a failure (E0382)', 'the error carries the value back, so the caller retries without a clone', 'cost: a slightly more complex error type; std example String::from_utf8 / into_bytes'],
  },
];
