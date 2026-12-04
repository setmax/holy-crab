// PARKED 2026-11-09, for the trait-objects chapter, not loaded.
// Module 2 snippet "Associated types, static vs dynamic dispatch", cut from content.js unchanged.
const r = String.raw;

module.exports = {
      id: 's2',
      title: 'Associated types, static vs dynamic dispatch',
      code: r`trait Codec {
    type Output;
    fn decode(&self, raw: &[u8]) -> Option<Self::Output>;
}

struct U32Le;

impl Codec for U32Le {
    type Output = u32;

    fn decode(&self, raw: &[u8]) -> Option<u32> {
        let bytes: [u8; 4] = raw.get(..4)?.try_into().ok()?;
        Some(u32::from_le_bytes(bytes))
    }
}

// Static dispatch: monomorphized per C, can inline.
fn read_static<C: Codec>(c: &C, raw: &[u8]) -> Option<C::Output> {
    c.decode(raw)
}

// Dynamic dispatch: one copy, a vtable call. The associated type must be pinned.
fn read_dyn(c: &dyn Codec<Output = u32>, raw: &[u8]) -> Option<u32> {
    c.decode(raw)
}

fn main() {
    let raw = [1, 0, 0, 0, 99];
    println!("{:?}", read_static(&U32Le, &raw));
    println!("{:?}", read_dyn(&U32Le, &raw[..2]));
}
`,
      expect: { stdout: 'Some(1)\nNone\n' },
      notes: [
        { at: 'type Output;', title: 'Associated type', text: 'Each implementor picks exactly one <code>Output</code>. A generic trait <code>Codec&lt;O&gt;</code> would allow many impls per type, but callers would then need annotations. <code>Iterator::Item</code> is the model: one natural item per iterator.' },
        { at: 'struct U32Le;', title: 'Zero-sized type', text: 'Size 0. Passing <code>&amp;U32Le</code> carries no data, so the codec is pure behavior. Static dispatch on a ZST compiles to a direct call.' },
        { at: 'raw.get(..4)?.try_into().ok()?', title: 'View first, copy last', text: '<code>get(..4)</code> is a bounds-checked view, no copy. <code>try_into</code> turns <code>&amp;[u8]</code> into <code>[u8; 4]</code>, which copies exactly four bytes. Both <code>?</code> exits return <code>None</code> on short input.' },
        { at: 'fn read_static<C: Codec>', title: 'Static dispatch', text: 'One copy per codec type. <code>C::Output</code> is known at compile time, so the result type needs no boxing.' },
        { at: 'fn read_dyn(c: &dyn Codec<Output = u32>', title: 'Dynamic dispatch', text: 'One copy of the function and an indirect call through the vtable. The pointer is "fat": data pointer plus vtable pointer (16 bytes). A trait with an associated type is only usable as <code>dyn</code> when you pin it: <code>dyn Codec&lt;Output = u32&gt;</code>.' },
        { at: 'read_dyn(&U32Le, &raw[..2])', title: 'Short input', text: 'Two bytes cannot make a <code>u32</code>, so <code>get(..4)</code> returns <code>None</code> and the whole chain returns <code>None</code>. No panic.' },
      ],
    };
