// "Senior context" (Solana / systems bridge) for the Chapter 10 playground: one list of tabs per module.
// Text is HTML (shown inside a div, so <p> and <ul> are fine). A tab may carry `code` + `expect` (same format
// as content.js): build.js compiles it with rustc, checks the output and embeds the real result.
// Rule: examples use std only (no Solana crates on this Mac), and every Solana claim is a fact you can look up
// in the Solana docs or the Anchor source. Version-dependent things say so.

const m1 = [
  { tab: 'Big picture', title: 'Why generics matter on Solana', text: `
<p>A Solana program runs inside a small, metered machine. Every instruction gets a <b>compute budget</b> (200,000 compute units, called CU, by default; at most 1.4 million per transaction), a <b>32 KiB heap</b> and a <b>4 KiB stack frame</b> for each function. You pay for every operation, and nothing cleans up memory for you.</p>
<p>Generics fit this world well because they cost <b>nothing at run time</b>. The compiler writes one specialised copy of the function for each type (monomorphization), so there is no lookup and no boxing. What you pay instead is <b>binary size</b> (a bigger program costs more to deploy) and <b>layout</b> (each type has its own size and padding).</p>
<p>The next tabs follow that cost: heap memory (and what <code>Vec::new</code> really uses), field order and rent, big arrays against the 4 KiB stack, compute units, and the <code>Pod</code> bound behind zero-copy accounts. The last tab is a small program you can read and run in your head.</p>` },

  { tab: 'Heap or inline', title: 'Memory: Vec on the heap, arrays inline', text: `
<p><code>Vec&lt;T&gt;</code> keeps its items on the <b>heap</b>. On Solana the default heap is a <b>bump allocator</b> of 32 KiB: it only moves a pointer forward and <b>never frees</b>. A program can ask for a bigger heap (up to 256 KiB) with a compute-budget instruction, but that is a workaround, not a design.</p>
<ul>
<li><b>Growing is expensive.</b> When a <code>Vec</code> is full, it allocates a bigger buffer and drops the old one. On a bump allocator the old space is not reused, so a loop of <code>push</code> calls leaves every old buffer behind and can use much more than the final size. Use <code>Vec::with_capacity(n)</code> when you know <code>n</code>.</li>
<li><b>Arrays are free.</b> A const-generic array <code>[T; N]</code> sits inline: in the stack frame, or directly in the account data. Its size is known at compile time, with no allocation.</li>
<li><b>Out of memory is a hard stop.</b> When the 32 KiB are used up, the instruction fails. There is no way to free one big vector to make room.</li>
</ul>
<p>Rule of thumb: <b>fixed size on chain, flexible size in your tests</b>. Fixed arrays such as <code>[u8; 32]</code> and <code>[Pubkey; N]</code> are the normal tools in account structs.</p>` },

  { tab: "Bump math", title: "Bump math: what Vec::new really costs", text: `
<p>Solana's default allocator is a <b>bump allocator</b> that lives inside your program (a few instructions of pointer math, not a system call). It has two jobs only: <code>alloc</code> moves the pointer, and <code>dealloc</code> does <b>nothing</b>. It does not define <code>realloc</code>, so a growing <code>Vec</code> uses the default one: allocate a new buffer, copy, "free" the old one. The old bytes stay used.</p>
<p>This program counts allocated bytes with a small allocator that never gives bytes back, like Solana's. <code>Vec::new</code> grows by doubling (the first buffer holds 4 items; that is how today's std does it, a detail that can change). Read the numbers:</p>
<ul>
<li><b>100 keys</b> need 3,200 bytes, but <code>Vec::new</code> leaves 8,064 bytes behind. That is about 2.5 times.</li>
<li><b>450 keys</b> need 14,400 bytes, and <code>Vec::new</code> uses 32,640 of the 32,768. One more doubling and the instruction is out of memory.</li>
<li><b>513 keys</b> need only 16,416 bytes, yet the growth path needs 65,408, so it fails. <code>with_capacity(n)</code> asks once and uses exactly what you need.</li>
<li><b>An inline array</b> <code>[Pubkey; 100]</code> uses 0 heap bytes.</li>
</ul>
<p><b>Where the 8,064 comes from (100 keys, 32 bytes each).</b> A buffer grows only when it is <b>full</b>: the next push makes a new buffer of double the size, copies the items over, and the old buffer stays on the heap, never freed.</p>
<ul>
<li>Buffer of 4 items (128 bytes). Full at 4, so the 5th push makes:</li>
<li>Buffer of 8 items (256 bytes). Full at 8, so the 9th push makes:</li>
<li>Buffer of 16 items (512 bytes). Full at 16, so the 17th push makes:</li>
<li>Buffer of 32 items (1,024 bytes). Full at 32, so the 33rd push makes:</li>
<li>Buffer of 64 items (2,048 bytes). Full at 64, so the 65th push makes:</li>
<li>Buffer of 128 items (4,096 bytes). It holds all 100 keys and has room for 28 more.</li>
</ul>
<p>Total: 128 + 256 + 512 + 1,024 + 2,048 + 4,096 = <b>8,064 bytes</b>. Only the last buffer is in use. The first five (3,968 bytes) are waste that Solana never takes back. The same chain up to 512 items gives the 32,640 for 450 keys, and the next buffer (1,024 items = 32,768 bytes) is what breaks the 32 KiB heap at 513 keys.</p>
<p>Rule: the final size is not the cost. The <b>sum of every buffer along the way</b> is. If you know <code>n</code>, say it with <code>with_capacity</code>, or use a fixed array.</p>`,
    code: `use std::alloc::{GlobalAlloc, Layout, System};
use std::sync::atomic::{AtomicUsize, Ordering::Relaxed};

// A counting allocator that behaves like Solana's bump allocator in one way:
// the counter only goes up. Freeing gives nothing back.
struct Bump;
static USED: AtomicUsize = AtomicUsize::new(0);

unsafe impl GlobalAlloc for Bump {
    unsafe fn alloc(&self, l: Layout) -> *mut u8 {
        USED.fetch_add(l.size(), Relaxed);
        System.alloc(l)
    }
    unsafe fn dealloc(&self, p: *mut u8, l: Layout) {
        System.dealloc(p, l) // the counter is NOT lowered
    }
}

#[global_allocator]
static A: Bump = Bump;

#[derive(Clone, Copy)]
struct Pubkey([u8; 32]);

const HEAP: usize = 32 * 1024;

fn grown(n: usize) -> usize {
    let before = USED.load(Relaxed);
    let mut v: Vec<Pubkey> = Vec::new();
    for _ in 0..n {
        v.push(Pubkey([0; 32]));
    }
    let used = USED.load(Relaxed) - before;
    drop(v);
    used
}

fn presized(n: usize) -> usize {
    let before = USED.load(Relaxed);
    let mut v: Vec<Pubkey> = Vec::with_capacity(n);
    for _ in 0..n {
        v.push(Pubkey([0; 32]));
    }
    let used = USED.load(Relaxed) - before;
    drop(v);
    used
}

fn inline_array() -> usize {
    let before = USED.load(Relaxed);
    let a = [Pubkey([0; 32]); 100];
    std::hint::black_box(&a);
    USED.load(Relaxed) - before
}

fn main() {
    for n in [10usize, 100, 450, 513] {
        let need = n * 32;
        let a = grown(n);
        let b = presized(n);
        println!("{n:>3} keys: need {need:>6} | Vec::new {a:>6} {} | with_capacity {b:>6}",
            if a > HEAP { "OOM" } else { "ok " });
    }
    println!("[Pubkey; 100] heap bytes = {}", inline_array());
}
`,
    expect: { stdout: " 10 keys: need    320 | Vec::new    896 ok  | with_capacity    320\n100 keys: need   3200 | Vec::new   8064 ok  | with_capacity   3200\n450 keys: need  14400 | Vec::new  32640 ok  | with_capacity  14400\n513 keys: need  16416 | Vec::new  65408 OOM | with_capacity  16416\n[Pubkey; 100] heap bytes = 0\n" } },

  { tab: 'Fixed layout', title: 'Const generics, padding and account size', text: `
<p>An account has a fixed number of bytes, chosen when it is created, and rent depends on that number. So you must be able to compute the size of your data type <b>exactly</b>.</p>
<ul>
<li><b>Const generics</b> let one type cover many sizes: <code>Slots&lt;const N: usize&gt;</code> has a different, known size for every <code>N</code>.</li>
<li><b>Padding.</b> With <code>#[repr(C)]</code> fields stay in order, and the compiler adds empty bytes so each field is aligned (a <code>u64</code> must start at a multiple of 8). Hidden padding is a problem for zero-copy (see the Pod tab), so programs write the padding <b>by hand</b> as <code>_pad: [u8; 7]</code>. Use the Layout Probe lab to see padding appear.</li>
<li><b>Two different sizes.</b> <code>size_of::&lt;T&gt;()</code> is the size in <i>memory</i>. The size on the <i>wire</i> (Borsh) is different: a <code>String</code> takes 24 bytes in memory but 4 + its length in Borsh, a <code>Vec&lt;T&gt;</code> takes 4 + n items, and an <code>Option&lt;T&gt;</code> takes 1 + the size of <code>T</code>.</li>
<li><b>Anchor helps.</b> <code>#[derive(InitSpace)]</code> adds a constant <code>INIT_SPACE</code>, and <code>#[max_len(10)]</code> tells it how long a <code>String</code> or <code>Vec</code> can get. The usual account size is <code>8 + INIT_SPACE</code>, where 8 bytes hold Anchor's discriminator (the account type tag).</li>
</ul>
<p>Account data can be at most 10 MiB, and an instruction can grow an account (with <code>realloc</code>) by at most 10 KiB more than its length at the start of the instruction, so plan the size early.</p>` },

  { tab: "Field order", title: "Field order: sort by alignment, then name the padding", text: `
<p>With <code>#[repr(C)]</code> each field starts at a multiple of its own alignment, and the struct size is rounded up to the biggest alignment. Size and alignment are different things: a <code>Pubkey</code> is 32 bytes but its alignment is only <b>1</b> (it is <code>[u8; 32]</code>), so it can sit anywhere. A <code>u64</code> has alignment 8.</p>
<ul>
<li><b>Loose order costs space.</b> The same 8 fields hold 50 bytes of data. Written in a careless order they take 64 bytes (14 bytes of gaps). Sorted by alignment, biggest first, they take 56.</li>
<li><b>Sorting removes the gaps between fields, not always the tail.</b> A struct with a <code>u64</code> and a <code>u8</code> is 16 bytes, so 7 bytes at the end are padding no matter the order.</li>
<li><b>Name the tail.</b> The compiler adds tail padding silently. A struct with hidden padding cannot be <code>Pod</code>, so write it yourself (<code>_pad: [u8; 6]</code>). The size stays 56, but now nothing is hidden.</li>
<li><b>Plain Rust is different.</b> Without <code>repr(C)</code> the compiler may reorder fields for you. Order matters when you promise a layout, like in account data.</li>
</ul>
<p><b>Rent.</b> Every account must hold a minimum balance: (128 bytes of fixed overhead + data length) times a price per byte, about 6,960 lamports per byte at the time of writing (the way it is stated can change; check the current docs). This is a <b>deposit you get back when the account is closed</b>, not a yearly fee. Saving 8 bytes on 10,000 accounts locks 556,800,000 fewer lamports, about 0.56 SOL.</p>`,
    code: `use std::mem::{align_of, size_of};

#[repr(C)]
struct Pubkey([u8; 32]); // 32 bytes, alignment 1

// Fields in the order you might write them first.
#[repr(C)]
struct Loose {
    is_active: bool, // 1
    owner: Pubkey,   // 32
    version: u8,     // 1
    volume: u64,     // 8
    bump: u8,        // 1
    trades: u32,     // 4
    fee_tier: u16,   // 2
    reserved: u8,    // 1
}

// Same fields, biggest alignment first, and the tail padded by hand.
#[repr(C)]
struct Sorted {
    volume: u64,
    trades: u32,
    fee_tier: u16,
    is_active: bool,
    version: u8,
    bump: u8,
    reserved: u8,
    owner: Pubkey,
    _pad: [u8; 6],
}

// Sorted, but no hand-written tail.
#[repr(C)]
struct SortedNoTail {
    volume: u64,
    trades: u32,
    fee_tier: u16,
    is_active: bool,
    version: u8,
    bump: u8,
    reserved: u8,
    owner: Pubkey,
}

// Two fields only: sorting cannot help, the tail is the problem.
#[repr(C)]
struct Tiny {
    amount: u64,
    flag: u8,
}

fn main() {
    let data = 1 + 32 + 1 + 8 + 1 + 4 + 2 + 1;
    println!("data bytes          = {data}");
    println!("Loose               = {} (align {})", size_of::<Loose>(), align_of::<Loose>());
    println!("SortedNoTail        = {}", size_of::<SortedNoTail>());
    println!("Sorted + _pad [6]   = {}", size_of::<Sorted>());
    println!("Tiny (u64 + u8)     = {}", size_of::<Tiny>());
    let extra = size_of::<Loose>() - size_of::<Sorted>();
    println!("bytes saved per account = {extra}");
    println!("rent saved, 10_000 accounts = {} lamports", extra * 6_960 * 10_000);
}
`,
    expect: { stdout: "data bytes          = 50\nLoose               = 64 (align 8)\nSortedNoTail        = 56\nSorted + _pad [6]   = 56\nTiny (u64 + u8)     = 16\nbytes saved per account = 8\nrent saved, 10_000 accounts = 556800000 lamports\n" } },

  { tab: "Big arrays", title: "Big arrays: free on the heap, not free on the stack", text: `
<p>A const-generic array <code>[T; N]</code> uses no heap. But it is a plain value, and it lives <b>where you put it</b>. If you build one as a local variable, it goes into the function's stack frame, and a frame is only <b>4 KiB</b> on SBF (the call depth is limited to 64 frames, but the size limit is per frame, not for the whole chain).</p>
<ul>
<li><b>Measure it.</b> An <code>Order</code> is 56 bytes. <code>Book&lt;32&gt;</code> is 1,800 bytes and fits. <code>Book&lt;64&gt;</code> is 3,592 bytes and leaves almost no room for other locals. <code>Book&lt;128&gt;</code> is 7,176 bytes and can never fit in a frame.</li>
<li><b>Where it should live.</b> Big fixed layouts belong in <b>account data</b>, read in place (zero-copy, next tab). Do not build them as locals, and do not copy them out of the account.</li>
<li><b>Inlining adds up.</b> When the compiler inlines a function, its locals join the caller's frame. Several inlined helpers with big buffers can break the 4 KiB limit even if each one is small.</li>
<li><b>Boxing is not a free fix.</b> <code>Box</code> moves the value to the heap, and on a bump allocator that memory is never returned. Use it for one-off values, not in loops.</li>
</ul>
<p>The honest picture: const generics remove the <i>heap</i> cost, and zero-copy removes the <i>stack</i> cost. You need both for big accounts.</p>`,
    code: `use std::mem::size_of;

#[derive(Clone, Copy)]
#[repr(C)]
struct Order {
    owner: [u8; 32],
    price: u64,
    qty: u64,
    side: u8,
    _pad: [u8; 7],
}

#[repr(C)]
struct Book<const N: usize> {
    len: u64,
    orders: [Order; N],
}

const STACK_FRAME: usize = 4096;

fn main() {
    println!("Order = {} bytes", size_of::<Order>());
    println!("Book<32>  = {} bytes", size_of::<Book<32>>());
    println!("Book<64>  = {} bytes", size_of::<Book<64>>());
    println!("Book<128> = {} bytes", size_of::<Book<128>>());
    println!("max Orders in one 4 KiB frame = {}", (STACK_FRAME - 8) / size_of::<Order>());
}
`,
    expect: { stdout: "Order = 56 bytes\nBook<32>  = 1800 bytes\nBook<64>  = 3592 bytes\nBook<128> = 7176 bytes\nmax Orders in one 4 KiB frame = 73\n" } },

  { tab: 'Compute Units', title: 'Compute Unit view: static dispatch and code size', text: `
<p>With <b>static dispatch</b> there is no vtable and the compiler can inline everything, so a generic helper costs the same as one you wrote by hand. The cost moves to <b>code size</b>: twelve instantiations are twelve copies in the program binary (Drill 7 counts them).</p>
<ul>
<li><b>Stack frames.</b> Each function gets a stack frame of at most <b>4 KiB</b> on SBF (the machine code Solana runs). A generic function with a big local array gets its own frame in <i>every</i> instantiation. If the frame is too big, the build warns about the stack offset, or the program fails at run time. Keep big buffers in account data or on the heap, not in locals.</li>
<li><b>Count your instances.</b> Hot generic helpers used with many types can make the program much bigger. Often one <code>#[inline(never)]</code> non-generic core function plus a thin generic wrapper is enough.</li>
<li><b>Measure, do not guess.</b> The transaction log prints a line like "consumed N of M compute units" for each program. Build both versions and compare that line.</li>
</ul>` },

  { tab: 'Pod and zero-copy', title: 'The Pod bound and zero-copy accounts', text: `
<p>Zero-copy means: do not copy the account bytes into a new struct, but <b>treat the bytes as the struct</b>. That is only safe when <i>every</i> bit pattern is a valid value. The <code>bytemuck</code> crate states this as a bound: <code>T: Pod</code>. That bound is what keeps generic code like <code>fn view&lt;T: Pod&gt;(bytes: &amp;[u8]) -&gt; &amp;T</code> safe.</p>
<ul>
<li><b>What is Pod:</b> integers, floats, arrays of Pod, and <code>#[repr(C)]</code> structs of Pod fields with <b>no padding</b>. A byte array <code>[u8; 32]</code> (a <code>Pubkey</code>) qualifies.</li>
<li><b>What is not Pod:</b> <code>bool</code> (the byte 2 is not a valid bool), <code>char</code>, enums with data, references, <code>Vec</code>, <code>String</code>, <code>Option&lt;Box&lt;T&gt;&gt;</code>.</li>
<li><b>Alignment.</b> A <code>u64</code> field must sit at an address that is a multiple of 8. <code>bytemuck::from_bytes</code> panics on a bad address and <code>try_from_bytes</code> returns an error. Anchor puts an 8-byte discriminator first, so your struct starts at byte 8.</li>
<li><b>Why bother.</b> A normal <code>Account&lt;T&gt;</code> deserializes (copies) the whole account into <code>T</code> on the stack or heap. For big accounts that does not fit and it burns CU. <code>#[account(zero_copy)]</code> plus <code>AccountLoader</code> reads the bytes in place.</li>
</ul>
<p><code>#[account(zero_copy)]</code> adds <code>#[repr(C)]</code> and the <code>Pod + Zeroable</code> derives for you. When you know the bound, the macro stops being magic, and its error messages (usually "padding bytes" or "not Pod") make sense.</p>` },

  { tab: "Zero-copy view", title: "Zero-copy view: a generic function with a Pod bound", text: `
<p>This program writes a tiny version of what <code>bytemuck</code> does. <code>unsafe trait Pod</code> means: you promise every bit pattern is valid and there is no padding. One generic function <code>view&lt;T: Pod&gt;</code> then covers every such type: it checks the length, checks the alignment, and casts the pointer. It copies nothing.</p>
<ul>
<li><b>Lifetime.</b> The returned <code>&amp;T</code> borrows from <code>bytes</code> (the compiler fills in the lifetime). So the view cannot outlive the bytes. That is the zero-copy safety, with no garbage collector.</li>
<li><b>Misaligned start.</b> At byte 1 the view fails. In <code>bytemuck</code>, <code>try_from_bytes</code> returns an error and <code>from_bytes</code> panics. Account data starts on an 8-byte boundary, and Anchor's 8-byte discriminator keeps your struct on one.</li>
<li><b>Cost.</b> A length check, an alignment check, and a cast: no loop over the bytes. Borsh visits every field, and allocates for each <code>Vec</code> and <code>String</code>. Measure both and compare the "consumed" log line.</li>
<li><b>Byte order.</b> Solana is little-endian, so a cast <code>u64</code> reads the same bytes as <code>to_le_bytes</code>.</li>
</ul>
<p><b>On chain the bytes sit inside a <code>RefCell</code>.</b> A function that borrows the data and returns <code>&amp;T</code> to a local guard fails (E0515). Return the guard instead: Anchor's <code>AccountLoader::load_mut</code> returns <code>RefMut::map(data, |data| bytemuck::from_bytes_mut(...))</code>. See the Lifetimes module, tab Guards.</p>`,
    code: `use std::mem::{align_of, size_of};

// Our own tiny version of bytemuck's Pod. unsafe means YOU promise: every bit
// pattern is a valid value, and there are no padding bytes.
unsafe trait Pod: Copy {}
unsafe impl Pod for u8 {}
unsafe impl Pod for u32 {}
unsafe impl Pod for u64 {}
unsafe impl<T: Pod, const N: usize> Pod for [T; N] {}

#[repr(C)]
#[derive(Clone, Copy)]
struct Header {
    count: u64,
    fee: u32,
    kind: u8,
    _pad: [u8; 3], // written by hand: no hidden padding
}
unsafe impl Pod for Header {}

#[derive(Debug)]
enum ViewError {
    TooShort,
    Misaligned,
}

// One generic function covers every Pod type.
fn view<T: Pod>(bytes: &[u8]) -> Result<&T, ViewError> {
    if bytes.len() < size_of::<T>() {
        return Err(ViewError::TooShort);
    }
    if bytes.as_ptr() as usize % align_of::<T>() != 0 {
        return Err(ViewError::Misaligned);
    }
    Ok(unsafe { &*(bytes.as_ptr() as *const T) }) // zero copy: same memory
}

// A buffer that starts on a multiple of 8, like account data does.
#[repr(C, align(8))]
struct Buf([u8; 32]);

fn main() {
    let mut buf = Buf([0; 32]);
    buf.0[..8].copy_from_slice(&7u64.to_le_bytes());
    buf.0[8..12].copy_from_slice(&250u32.to_le_bytes());
    buf.0[12] = 2;

    match view::<Header>(&buf.0) {
        Ok(h) => println!("aligned: count={} fee={} kind={}", h.count, h.fee, h.kind),
        Err(e) => println!("aligned: {e:?}"),
    }
    println!("start at byte 1: {:?}", view::<Header>(&buf.0[1..]).err());
    println!("start at byte 8: {:?}", view::<u64>(&buf.0[8..]).map(|v| *v > 0));
    println!("too short:       {:?}", view::<Header>(&buf.0[..10]).err());
    println!("Header = {} bytes, align {}", size_of::<Header>(), align_of::<Header>());
}
`,
    expect: { stdout: "aligned: count=7 fee=250 kind=2\nstart at byte 1: Some(Misaligned)\nstart at byte 8: Ok(true)\ntoo short:       Some(TooShort)\nHeader = 16 bytes, align 8\n" } },

  { tab: 'Anchor generics', title: 'Reading Anchor\'s generic types', text: `
<p>Anchor's account wrappers are plain generic structs. Reading their bounds tells you what your type must promise:</p>
<ul>
<li><code>Account&lt;'info, T&gt;</code> where <code>T: AccountSerialize + AccountDeserialize + Clone</code>. This is a checked, copied account. <code>#[account]</code> on your struct writes those impls for you.</li>
<li><code>AccountLoader&lt;'info, T&gt;</code> where <code>T: ZeroCopy + Owner</code>. This is the zero-copy version, so <code>T</code> must be <code>Pod</code>.</li>
<li><code>Program&lt;'info, T&gt;</code>, where the impls need <code>T: Id</code>. The type <code>T</code> (for example <code>System</code> or <code>Token</code>) says which program id is accepted.</li>
<li><code>Sysvar&lt;'info, T&gt;</code> where <code>T: Sysvar</code>. For example <code>Clock</code> or <code>Rent</code>.</li>
<li><code>Signer&lt;'info&gt;</code>, <code>SystemAccount&lt;'info&gt;</code> and <code>UncheckedAccount&lt;'info&gt;</code> are not generic over a data type: they check less (or only who signed).</li>
</ul>
<p>When the compiler says "the trait bound <code>X: AccountSerialize</code> is not satisfied", you did not forget to write code. You forgot the <code>#[account]</code> attribute. Learn to read the bound as a to-do list.</p>
<p>Exact names and bounds change a little between Anchor versions. Check the version in your <code>Cargo.toml</code>.</p>` },

  { tab: 'Try it', title: 'Try it: a fixed-size account, measured by rustc', text: `
<p>This program uses only <code>std</code>, but the shape is the same as a zero-copy account. Predict each number before you read the output: <code>Pubkey</code> is 32 bytes, <code>balance</code> is 8, <code>flags</code> is 1, and <code>_pad</code> fills up to a multiple of 8. A <code>Slots&lt;N&gt;</code> has an 8-byte header and <code>N</code> vaults.</p>`,
    code: `use std::mem::size_of;

#[repr(C)]
#[derive(Clone, Copy)]
struct Pubkey([u8; 32]);

#[repr(C)]
#[derive(Clone, Copy)]
struct Vault {
    owner: Pubkey,  // 32 bytes
    balance: u64,   // 8 bytes
    flags: u8,      // 1 byte
    _pad: [u8; 7],  // written by hand, so there is no hidden padding
}

#[repr(C)]
struct Slots<const N: usize> {
    used: u32,
    _pad: u32,
    items: [Vault; N],
}

const DISCRIMINATOR: usize = 8; // Anchor writes an 8-byte type tag first

fn main() {
    println!("Vault = {} bytes", size_of::<Vault>());
    println!("Slots<4> = {} bytes", size_of::<Slots<4>>());
    println!("Slots<10> = {} bytes", size_of::<Slots<10>>());
    println!("account space for Slots<4> = {}", DISCRIMINATOR + size_of::<Slots<4>>());
    println!("Option<Pubkey> = {} bytes (one extra tag byte)", size_of::<Option<Pubkey>>());
    println!("Vec<Vault> handle = {} bytes (the items are on the heap)", size_of::<Vec<Vault>>());
}
`,
    expect: { stdout: 'Vault = 48 bytes\nSlots<4> = 200 bytes\nSlots<10> = 488 bytes\naccount space for Slots<4> = 208\nOption<Pubkey> = 33 bytes (one extra tag byte)\nVec<Vault> handle = 24 bytes (the items are on the heap)\n' } },
];

const m2 = [
  { tab: 'Big picture', title: 'Why traits matter on Solana', text: `
<p>Anchor, and most Solana libraries, are built from traits. When you write <code>#[account]</code> or <code>#[derive(Accounts)]</code>, a macro writes trait impls for you. Knowing the traits lets you read what the macro did, and fix an error when it fails.</p>
<ul>
<li><b>Which account is it?</b> <code>Owner</code> (which program owns it) and <code>Discriminator</code> (an 8-byte tag for the type).</li>
<li><b>How do bytes become a struct?</b> <code>AccountSerialize</code>, <code>AccountDeserialize</code>, or Borsh's <code>BorshSerialize</code> and <code>BorshDeserialize</code>.</li>
<li><b>How big is it?</b> <code>Space</code> with the constant <code>INIT_SPACE</code> (from <code>#[derive(InitSpace)]</code>).</li>
<li><b>Which program is this?</b> <code>Id</code>, used by <code>Program&lt;'info, System&gt;</code>.</li>
<li><b>Can I cast the bytes?</b> <code>Pod</code> and <code>Zeroable</code> (from <code>bytemuck</code>), combined as <code>ZeroCopy</code>.</li>
<li><b>Which accounts does this instruction need?</b> <code>Accounts&lt;'info&gt;</code>, written by <code>#[derive(Accounts)]</code>.</li>
</ul>
<p>The tabs after this one cover the memory and CU cost of trait choices, errors with <code>From</code> and <code>?</code>, the orphan rule, and a small program you can run.</p>` },

  { tab: 'Dispatch', title: 'Memory: dyn Trait or enum?', text: `
<p>A <code>&amp;dyn Trait</code> is 16 bytes (a data pointer and a vtable pointer). A <code>Box&lt;dyn Trait&gt;</code> also needs a heap allocation, from the small bump allocator that never frees. Both are legal on Solana, but you pay in memory.</p>
<ul>
<li><b>An enum with one variant per implementor</b> keeps all data inline. Its size is the size of the biggest variant plus a tag. The compiler turns <code>match</code> into a jump, so no vtable is needed.</li>
<li><b>A generic parameter</b> (<code>fn run&lt;S: Strategy&gt;(s: S)</code>) also keeps data inline, and the compiler can inline the calls.</li>
<li><b>Instructions are enums.</b> The normal way to read instruction data is an <code>enum Instruction</code> with Borsh: the first byte is the variant number, and <code>match</code> picks the handler. Anchor does the same with an 8-byte tag.</li>
<li><b>Zero-sized types are free.</b> A marker like <code>U32Le</code> in the lesson has no data, so passing it costs nothing. "Strategy" structs with no fields cost 0 bytes.</li>
</ul>
<p>Use <code>dyn</code> when the set of types is truly open (plugins). A program's instruction set is closed, so an enum almost always wins.</p>` },

  { tab: 'Compute Units', title: 'Compute Unit view: what is free and what is not', text: `
<p>Trait bounds and blanket impls are resolved at compile time. <code>impl&lt;T: Pod&gt; View for T</code> costs nothing when the program runs. The same is true for <b>associated constants</b>: <code>T::SIZE</code> becomes a plain number in the code, so you can use it for sizes and tags without any run-time work.</p>
<ul>
<li><b>Default methods</b> in a trait are compiled for each implementing type, and can be inlined, like any other method.</li>
<li><b><code>dyn</code> calls are indirect.</b> They block inlining and add a few CU per call. With a default budget of 200,000 CU per instruction this matters in loops over many accounts, so keep <code>dyn</code> out of hot paths.</li>
<li><b>Iterator chains</b> (<code>map</code>, <code>filter</code>, <code>sum</code>) usually compile to the same code as a hand-written loop. They are normally fine on chain.</li>
<li><b>Measure.</b> Build both versions and compare the log line "consumed N of M compute units". Do not guess.</li>
</ul>` },

  { tab: 'Anchor traits', title: 'What the macros write for you', text: `
<p>Roughly, this is what the attributes expand to. You do not write it, but you should be able to picture it:</p>
<ul>
<li><code>#[account]</code> on a struct implements <code>Owner</code> (your program id), <code>Discriminator</code> (the tag, 8 bytes by default, taken from a hash of the type name: the first 8 bytes of <code>sha256("account:TypeName")</code>), and <code>AccountSerialize</code> and <code>AccountDeserialize</code> (which write and check the tag and use Borsh for the rest).</li>
<li><code>#[derive(InitSpace)]</code> adds the constant <code>INIT_SPACE</code>, by adding up the fields.</li>
<li><code>#[derive(Accounts)]</code> implements <code>Accounts&lt;'info&gt;</code>: a function that reads the accounts one by one and checks every constraint you wrote (<code>mut</code>, <code>signer</code>, <code>has_one</code>, <code>seeds</code>, ...).</li>
<li><code>declare_id!</code> defines the program id constant (<code>ID</code>) and <code>id()</code>. The <code>#[program]</code> macro creates a type for your program and implements <code>Id</code> for it.</li>
</ul>
<p><b>Why this matters:</b> an account of the wrong type fails because the <code>Discriminator</code> bytes do not match. That check is the reason one program cannot confuse a <code>Vault</code> with a <code>Config</code>, and the lesson's "Try it" tab builds the same idea with an associated constant.</p>
<p>Names and details differ between Anchor versions (for example the discriminator became an associated constant in newer ones).</p>` },

  { tab: 'Errors', title: 'Errors: From and the ? operator', text: `
<p>Solana functions return a <code>Result</code> whose error is a <code>ProgramError</code>. The <code>?</code> operator does two things: on <code>Err(e)</code> it returns early, and it converts the error with <b><code>From::from(e)</code></b>. So if you write <code>impl From&lt;MyError&gt; for ProgramError</code>, then <code>?</code> turns your error into a <code>ProgramError</code> for free. (In Anchor, <code>#[error_code]</code> writes the <code>From</code> impl for Anchor's own error type instead, and your function returns <code>anchor_lang::Result</code>. The idea is the same. The first variant gets code 6000.)</p>
<ul>
<li><b>Native programs</b> write that impl by hand, so each variant maps to a custom error number.</li>
<li><b>Anchor</b> does it with <code>#[error_code]</code>. Your first error gets the number <b>6000</b>, the next 6001, and so on, so they do not clash with built-in errors. <code>require!(cond, MyError::X)</code> is a short form of "if not, return this error".</li>
<li><b>Why a number:</b> the runtime and clients see only a number (and a log line), not your enum. Keep the list stable once the program is deployed.</li>
</ul>
<p>This is also a good example of a trait you get "for free": <code>?</code> works with any error type, as long as the right <code>From</code> impl exists. If it does not, the error is E0277: "the trait bound ... From ... is not satisfied".</p>` },

  { tab: 'Orphan rule', title: 'Orphan rule on chain: newtypes and extension traits', text: `
<p>You may implement a trait for a type only if the trait or the type is <b>yours</b>. On Solana you meet this when a type comes from another crate (for example <code>Pubkey</code> from the SDK) and a trait from a third crate (for example <code>Pod</code> or <code>Display</code>).</p>
<p>Two stable patterns:</p>
<ul>
<li><b>A newtype wrapper</b> (Bug 2.1): <code>struct MyKey(Pubkey)</code> is a type you own, so you can implement any trait for it. Add <code>Deref</code> if you want its methods to keep working. With <code>#[repr(transparent)]</code> the wrapper has exactly the same layout as the inner type, so it stays zero-copy friendly.</li>
<li><b>Your own extension trait with a blanket impl</b> (the <code>IterExt</code> pattern): <code>trait KeyExt { fn short(&amp;self) -&gt; String; }</code> and <code>impl KeyExt for Pubkey { ... }</code>. The trait is yours, so it is allowed.</li>
</ul>
<p><b>Associated consts</b> on a trait are a clean way to attach a per-type constant, such as a discriminator or a byte size. They are checked at compile time and read like a normal constant.</p>` },

  { tab: 'Serialization', title: 'Serialization traits: Borsh and TryFrom', text: `
<p>Account data and instruction data are bytes. Borsh is the usual format, with a fixed, simple layout: integers are little-endian, <code>Vec</code> and <code>String</code> start with a 4-byte length, an <code>Option</code> starts with a 1-byte tag, and an enum starts with a 1-byte variant number. <code>#[derive(BorshSerialize, BorshDeserialize)]</code> writes the impls.</p>
<ul>
<li><b>Generic loaders.</b> A helper such as <code>fn load&lt;T: BorshDeserialize&gt;(data: &amp;[u8]) -&gt; Result&lt;T, ProgramError&gt;</code> works for every account type, because the bound says what it needs.</li>
<li><b><code>try_from_slice</code></b> fails if bytes are left over. That strict check is useful: it catches data with the wrong length.</li>
<li><b><code>TryFrom&lt;&amp;[u8]&gt;</code></b> is the standard-library way to say "this type can be parsed from bytes, and parsing can fail". Implement it for your instruction type and call <code>Instruction::try_from(data)?</code>.</li>
<li><b>Allocation.</b> Deserializing a type with <code>String</code> or <code>Vec</code> allocates from the heap. Fixed arrays and numbers do not.</li>
</ul>` },

  { tab: 'Try it', title: 'Try it: a typed account check with an associated const', text: `
<p>Read the program, then predict the three lines of output. <code>check::&lt;T&gt;</code> is generic over any <code>T: Account</code>. It reads <code>T::SIZE</code> and <code>T::DISCRIMINATOR</code>, which are constants for each type. The <code>?</code> converts <code>MyError</code> into <code>ProgramError</code> through <code>From</code>, like on chain.</p>`,
    code: `#[derive(Debug)]
enum ProgramError {
    InvalidAccountData,
    Custom(u32),
}

#[derive(Debug)]
enum MyError {
    WrongType,
    TooShort,
}

impl From<MyError> for ProgramError {
    fn from(e: MyError) -> Self {
        match e {
            MyError::WrongType => ProgramError::Custom(6000),
            MyError::TooShort => ProgramError::InvalidAccountData,
        }
    }
}

trait Account {
    const DISCRIMINATOR: [u8; 2];
    const SIZE: usize;
}

struct Vault;
struct Config;

impl Account for Vault {
    const DISCRIMINATOR: [u8; 2] = [1, 0];
    const SIZE: usize = 48;
}
impl Account for Config {
    const DISCRIMINATOR: [u8; 2] = [2, 0];
    const SIZE: usize = 16;
}

fn check<T: Account>(data: &[u8]) -> Result<(), MyError> {
    if data.len() < T::SIZE {
        return Err(MyError::TooShort);
    }
    if data[..2] != T::DISCRIMINATOR {
        return Err(MyError::WrongType);
    }
    Ok(())
}

fn process_vault(data: &[u8]) -> Result<(), ProgramError> {
    check::<Vault>(data)?; // MyError becomes ProgramError here
    Ok(())
}

fn main() {
    let mut vault = [0u8; 48];
    vault[0] = 1;
    let mut config = [0u8; 48];
    config[0] = 2;
    println!("{:?}", process_vault(&vault));
    println!("{:?}", process_vault(&config));
    println!("{:?}", process_vault(&vault[..10]));
    println!("config is a Config: {}", check::<Config>(&config).is_ok());
}
`,
    expect: { stdout: 'Ok(())\nErr(Custom(6000))\nErr(InvalidAccountData)\nconfig is a Config: true\n' } },
];

const m3 = [
  { tab: 'Big picture', title: 'Why lifetimes matter on Solana', text: `
<p>A Solana program does not own its input. The runtime puts all accounts and the instruction data into one buffer and calls your entry point with <b>borrowed</b> views of it:</p>
<p><code>fn process_instruction(program_id: &amp;Pubkey, accounts: &amp;[AccountInfo], data: &amp;[u8]) -&gt; ProgramResult</code></p>
<p>Everything you read is a reference into that buffer, so lifetimes are not an extra topic here: they are the shape of every program. The buffer lives until your instruction ends, and the compiler makes sure no reference outlives it.</p>
<p>The tabs ahead cover: copying versus borrowing (memory and CU), the <code>AccountInfo</code> type, Anchor's <code>'info</code> lifetime, run-time borrow guards, PDA signer seeds, and the borrow errors you will really meet.</p>` },

  { tab: 'Memory', title: 'Memory: borrow instead of copy', text: `
<p>Deserializing with Borsh into a struct with <code>String</code> or <code>Vec&lt;u8&gt;</code> <b>allocates and copies every byte</b>. A view struct with <code>&amp;'a str</code> and <code>&amp;'a [u8]</code> allocates nothing: it points into the account buffer.</p>
<ul>
<li>With a bump allocator that never frees, avoiding allocations in the instruction path is a real saving, not a style choice.</li>
<li><code>Account&lt;'info, T&gt;</code> in Anchor <b>copies</b> the data into <code>T</code> (that is why <code>T: Clone</code>). <code>AccountLoader</code> does <b>not</b> copy: it hands you a reference into the buffer.</li>
<li>A view struct needs a lifetime parameter: <code>struct Header&lt;'a&gt; { name: &amp;'a [u8] }</code>. Read it as "a <code>Header</code> cannot outlive the bytes it points into".</li>
<li>If you need the data after the instruction ends, copy it into an owned type (or write it back into an account) before you return.</li>
</ul>` },

  { tab: 'Compute Units', title: 'Compute Unit view: copy, slice and check', text: `
<p>Copying costs CU in proportion to the number of bytes. Slicing and pointer casts cost only a bounds check.</p>
<ul>
<li><code>str::from_utf8</code> is O(n): it looks at every byte. Use <code>&amp;[u8]</code> for binary fields and validate text only where you must.</li>
<li>Read small fixed fields by value (<code>u64::from_le_bytes</code>) and borrow only the big ones.</li>
<li>Prefer <code>get(range)</code> over indexing when the data comes from outside: it returns <code>None</code> instead of panicking, and a panic aborts the whole instruction.</li>
<li>Zero-copy and views save CU, but each bounds check and each guard is still a few instructions. In a loop over thousands of items, keep the guard outside the loop.</li>
</ul>` },

  { tab: 'AccountInfo', title: 'AccountInfo<\'a>: where the lifetimes come from', text: `
<p>The SDK type <code>AccountInfo&lt;'a&gt;</code> has, simplified, these fields: <code>key: &amp;'a Pubkey</code>, <code>owner: &amp;'a Pubkey</code>, <code>lamports: Rc&lt;RefCell&lt;&amp;'a mut u64&gt;&gt;</code> and <code>data: Rc&lt;RefCell&lt;&amp;'a mut [u8]&gt;&gt;</code>. The <code>'a</code> is the life of the runtime's input buffer.</p>
<ul>
<li><b>Why <code>RefCell</code>?</b> The runtime gives you a shared slice of <code>AccountInfo</code>, but you must be able to change the data and the lamports. <code>RefCell</code> moves the borrow check to <b>run time</b>: <code>borrow_mut()</code> panics if someone else holds a guard, and <code>try_borrow_mut_data()</code> returns an error instead.</li>
<li><b>Duplicates.</b> If a client passes the <i>same</i> account twice, you get two <code>AccountInfo</code> values that share the same <code>RefCell</code>. Borrowing both mutably fails at run time. That is why you can add a constraint such as <code>constraint = a.key() != b.key()</code> in Anchor.</li>
<li><b>Two lifetimes.</b> <code>next_account_info</code> is generic over any iterator. For a slice iterator it has the shape <code>fn next_account_info&lt;'a, 'b&gt;(iter: &amp;mut Iter&lt;'a, AccountInfo&lt;'b&gt;&gt;) -&gt; Result&lt;&amp;'a AccountInfo&lt;'b&gt;, ProgramError&gt;</code>. The returned reference lives as long as the <i>slice</i> ('a), while the account data lives as long as the <i>buffer</i> ('b). This is exactly Drill 6: two lifetimes, because the result depends on two different things.</li>
</ul>` },

  { tab: "Anchor 'info", title: "Anchor and the 'info lifetime", text: `
<p>Every Anchor account struct has a lifetime parameter named <code>'info</code>:</p>
<p><code>#[derive(Accounts)] pub struct Deposit&lt;'info&gt; { pub vault: Account&lt;'info, Vault&gt;, pub user: Signer&lt;'info&gt; }</code></p>
<ul>
<li><code>'info</code> is the same buffer lifetime as above: every field is a wrapper around a reference to an <code>AccountInfo&lt;'info&gt;</code>. The struct cannot outlive the instruction.</li>
<li><b>Why you cannot return or store these.</b> A function that returns <code>&amp;ctx.accounts.vault</code> is fine inside the instruction. Storing it in a long-lived place (a static, a thread) is E0597 or E0521, because <code>'info</code> ends when the instruction ends.</li>
<li><b>Context and CPI.</b> <code>Context&lt;T&gt;</code> and <code>CpiContext&lt;T&gt;</code> carry <code>'info</code> as well. <code>CpiContext</code> still has four lifetimes (<code>'a, 'b, 'c, 'info</code>) in current Anchor. <code>Context</code> was simplified to just <code>'info</code> (plus its <code>Bumps</code> type). The meaning is the same: borrowed accounts plus borrowed seeds.</li>
<li><b>Reading an error.</b> "lifetime may not live long enough" near <code>'info</code> usually means a helper function takes <code>&amp;AccountInfo</code> with an unrelated lifetime. Tie the lifetimes together in the signature (Drill 6, Bug 3.3).</li>
</ul>` },

  { tab: 'Guards', title: 'Guards and zero-copy: Ref, RefMut and self-reference', text: `
<p>On chain, <code>AccountInfo.data</code> is a <code>RefCell</code> around the account bytes. Calling <code>.data.borrow()</code> gives a <code>Ref</code> <b>guard</b>, and a slice of it borrows the <b>guard</b>, not the cell (Assessment Q14).</p>
<ul>
<li><b>Keep the guard alive</b> for the whole parse. If you drop it (end of a block), every slice taken from it ends too, and the compiler tells you (E0597).</li>
<li><b>Return the guard</b> instead of a slice: <code>Ref::map(guard, |bytes| &amp;bytes[8..])</code> gives a new guard that points at part of the data, so the caller keeps the run-time borrow flag set. <code>AccountLoader::load()</code> and <code>load_mut()</code> return such guards, and <code>load_init()</code> is for a just-created account.</li>
<li><b>Run-time flags.</b> A second <code>load_mut()</code> while the first guard is alive fails at run time. The compile-time rules (one writer or many readers) apply again, one level down.</li>
<li><b>Self-reference.</b> A struct that must point into its own buffer cannot be written in safe Rust. Store <b>offsets</b> (<code>Range&lt;usize&gt;</code>) instead, and slice when you need the bytes (Q15).</li>
</ul>` },

  { tab: 'Seeds', title: 'PDA seeds and signer seeds', text: `
<p>A PDA (program derived address) is made from <b>seeds</b>: byte slices such as <code>b"vault"</code> and a user's key. The call <code>Pubkey::find_program_address(&amp;[b"vault", user.as_ref()], &amp;program_id)</code> returns the address and a bump number.</p>
<ul>
<li><b>Seeds are borrowed bytes.</b> <code>b"vault"</code> is a <code>&amp;'static [u8; 5]</code> and <code>user.as_ref()</code> borrows the key. The slice of seeds is built from references, so it cannot outlive them.</li>
<li><b>Signer seeds have three levels.</b> To sign a CPI as a PDA you pass <code>&amp;[&amp;[&amp;[u8]]]</code>: a list of signers, each one a list of seeds, each seed a list of bytes. This looks scary but it is just borrowed slices inside borrowed slices. That is why <code>CpiContext::new_with_signer</code> has extra lifetime parameters.</li>
<li><b>Build the seeds in a local variable first.</b> A temporary (for example <code>&amp;[bump]</code> in the middle of an expression) can be dropped too early, which gives E0716 ("temporary value dropped while borrowed"). Bind the bump to a name, then borrow it.</li>
<li><b><code>'static</code> data</b> such as constants, string literals and <code>declare_id!</code> ids has no such problem, because it lives for the whole program.</li>
</ul>` },

  { tab: 'Real errors', title: 'The borrow errors you will really meet', text: `
<ul>
<li><b>E0499, two mutable borrows.</b> Taking <code>&amp;mut</code> of two accounts out of one <code>Vec</code> or slice. Borrowing two different <i>fields</i> of one struct is fine, but borrowing through two method calls on the same value is not. Fix: <code>split_at_mut</code>, destructure the struct, or read one value into a local number before you borrow the second.</li>
<li><b>E0502, read while writing.</b> Reading a lamport balance while holding a mutable guard on the same account. Fix: copy the number into a local first (it is a <code>u64</code>, so it is <code>Copy</code>), then borrow.</li>
<li><b>E0597, borrowed value does not live long enough.</b> A slice taken from a guard that ends too soon (Tab "Guards"), or from a local <code>Vec</code> that dies at the end of a block.</li>
<li><b>E0515, returning a reference to a local.</b> Building a <code>Vec</code> or <code>String</code> inside a function and returning <code>&amp;vec[..]</code>. Fix: return the owned value (Bug 3.1, Assessment Q14).</li>
<li><b>E0716, temporary dropped.</b> A temporary borrowed in a long expression, as in the seeds tab. Fix: bind it to a name.</li>
<li><b>Run-time, not compile-time.</b> "AccountBorrowFailed", or a panic "already borrowed": two guards on one account (often the same account passed twice). The compiler cannot see this; a unit test with duplicate accounts can.</li>
</ul>` },

  { tab: 'Try it', title: 'Try it: borrowing through RefCell, like AccountInfo', text: `
<p>This is a tiny copy of how <code>AccountInfo</code> works, using only <code>std</code>. <code>next_account</code> has the two-lifetime shape of <code>next_account_info</code>. <code>parse</code> returns a <code>Header</code> that <b>borrows</b> the bytes: no allocation, no copy. While the <code>Ref</code> guard is alive, a second mutable borrow fails at <b>run time</b>. Predict each line before you read the output.</p>`,
    code: `use std::cell::RefCell;

struct AccountInfo<'a> {
    key: &'a [u8; 4],
    data: RefCell<&'a mut [u8]>,
}

// Same shape as solana_program::next_account_info:
// the result lives as long as the slice ('a); the account data lives as long as the buffer ('b).
fn next_account<'a, 'b>(
    it: &mut std::slice::Iter<'a, AccountInfo<'b>>,
) -> Result<&'a AccountInfo<'b>, &'static str> {
    it.next().ok_or("NotEnoughAccountKeys")
}

// A view: it points into the bytes and allocates nothing.
struct Header<'a> {
    kind: u8,
    name: &'a [u8],
}

fn parse(bytes: &[u8]) -> Option<Header<'_>> {
    let (&kind, rest) = bytes.split_first()?;
    let len = *rest.first()? as usize;
    let name = rest.get(1..1 + len)?;
    Some(Header { kind, name })
}

fn main() {
    let key = [9u8; 4];
    let mut buf = [7u8, 3, b'a', b'b', b'c', 0];
    let accounts = [AccountInfo { key: &key, data: RefCell::new(&mut buf[..]) }];
    let mut it = accounts.iter();

    let acc = next_account(&mut it).unwrap();
    {
        let guard = acc.data.borrow(); // like account_info.data.borrow()
        let h = parse(&guard).unwrap(); // h borrows the guard
        println!("kind={} name={}", h.kind, String::from_utf8_lossy(h.name));
        println!("mutable borrow fails while the guard is alive: {}", acc.data.try_borrow_mut().is_err());
    }
    println!("mutable borrow works after the guard is dropped: {}", acc.data.try_borrow_mut().is_ok());
    println!("key[0] = {}", acc.key[0]);
    println!("a second account is missing: {}", next_account(&mut it).is_err());
}
`,
    expect: { stdout: 'kind=7 name=abc\nmutable borrow fails while the guard is alive: true\nmutable borrow works after the guard is dropped: true\nkey[0] = 9\na second account is missing: true\n' } },
];

module.exports = { m1, m2, m3 };
