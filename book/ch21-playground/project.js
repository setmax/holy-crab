// Chapter 21 project: "hello_server", 7 live steps IN THE PAGE (one file that grows, real run on this Mac) + 1 final step in the terminal (a real server).
// Same machinery as ch12 (see ../ch12-playground/README.md). The page has NO network, so nothing here opens a port: steps 1-7 write the logic
// of the server and drive it with bytes in memory (steps 1-3), a fake stream (step 4, `append`) and hidden tests (steps 5-7). Step 8 runs the real server.
// Plan: the chapter plan (private) (6 plan steps became 7 live steps: the pool is split in two, the answer text in two).
// live/stepN.rs = the reference code that ends step N (the code of step N-1 must FAIL step N). `append` = hidden code the page adds after the learner's code.
const C = require('./cards.js');
const OK = { code: 0, stderrEmpty: true, only: true };
const N = 8;
const J = ['read the first line of a request', 'choose the answer for that line', 'build the exact text of the answer', 'answer one connection, from any stream', 'serve many connections with a fixed pool of workers', 'stop the pool cleanly'];
const job = (n) => `Job ${n} of 6: ${J[n - 1]}.`;
const TESTS_OK = (...names) => ({ test: true, expect: { stdout: [...names.map((x) => `${x} ... ok`), ' 0 failed'], code: 0 } });
const cfgTest = (body) => `\n#[cfg(test)]\nmod check {\n    use super::*;\n\n${body}}\n`;

const H1 = cfgTest('    #[test]\n    fn page_check() {\n        let mut stream: &[u8] = b"POST /form HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n";\n        assert_eq!("POST /form HTTP/1.1", request_line(&mut stream));\n        let mut empty: &[u8] = b"";\n        assert_eq!("", request_line(&mut empty));\n    }\n');
const H2 = cfgTest('    #[test]\n    fn page_check() {\n        let (status, body) = route("GET / HTTP/1.1");\n        assert_eq!(status, "HTTP/1.1 200 OK");\n        assert_eq!(body, "hello");\n        let (status, body) = route("GET /other HTTP/1.1");\n        assert_eq!(status, "HTTP/1.1 404 NOT FOUND");\n        assert_eq!(body, "not found");\n    }\n');
const H3 = cfgTest('    #[test]\n    fn page_check() {\n        assert_eq!("HTTP/1.1 200 OK\\r\\nContent-Length: 2\\r\\n\\r\\nhi", response("HTTP/1.1 200 OK", "hi"));\n        assert_eq!("HTTP/1.1 404 NOT FOUND\\r\\nContent-Length: 0\\r\\n\\r\\n", response("HTTP/1.1 404 NOT FOUND", ""));\n    }\n');
const H4 = C.FAKE + cfgTest('    #[test]\n    fn page_check() {\n        let mut stream = FakeStream::new("GET /x HTTP/1.1\\r\\n\\r\\n");\n        handle_connection(&mut stream);\n        assert_eq!("HTTP/1.1 404 NOT FOUND\\r\\nContent-Length: 9\\r\\n\\r\\nnot found", stream.written());\n        let mut empty = FakeStream::new("");\n        handle_connection(&mut empty);\n        assert_eq!("", empty.written());\n    }\n');
const H5 = C.FAKE + cfgTest('    #[test]\n    fn page_check() {\n        let pool = ThreadPool::new(3);\n        assert_eq!(3, pool.workers.len());\n        assert_eq!(2, pool.workers[2].id);\n    }\n\n    #[test]\n    #[should_panic]\n    fn zero_panics() {\n        ThreadPool::new(0);\n    }\n');
const H6 = C.FAKE + cfgTest('    #[test]\n    fn page_check() {\n        let pool = ThreadPool::new(4);\n        let (tx, rx) = std::sync::mpsc::channel();\n        for n in 1..=4 {\n            let tx = tx.clone();\n            pool.execute(move || {\n                tx.send(n * 10).unwrap();\n            });\n        }\n        let total: i32 = (0..4).map(|_| rx.recv().unwrap()).sum();\n        assert_eq!(100, total);\n    }\n');
const H7 = C.FAKE + cfgTest('    #[test]\n    fn page_check() {\n        let counter = std::sync::Arc::new(std::sync::Mutex::new(0));\n        let pool = ThreadPool::new(2);\n        for _ in 0..4 {\n            let counter = std::sync::Arc::clone(&counter);\n            pool.execute(move || {\n                std::thread::sleep(std::time::Duration::from_millis(30));\n                *counter.lock().unwrap() += 1;\n            });\n        }\n        drop(pool);\n        assert_eq!(4, *counter.lock().unwrap());\n    }\n');
const RESP = (st, body) => `"${st}\\r\\nContent-Length: ${body.length}\\r\\n\\r\\n${body}"`;

module.exports = {
  title: 'hello_server',
  intro: 'In this chapter you write the heart of a small web server. A browser sends a request, the server reads it, and the server sends back a page. When it is finished, the server can answer many browsers at once and stop cleanly. It does six jobs:\n1. read the first line of a request\n2. choose the answer for that line\n3. build the exact text of the answer\n4. answer one connection, from any stream\n5. serve many connections with a fixed pool of workers\n6. stop the pool cleanly\n\nThis page has no network, so it cannot open a port. Steps 1 to 7 write the real logic and test it without a network: first with bytes kept in memory, then with a fake stream that the page gives you, then with small tests that the page adds to your file. The last step is in your terminal: you put the same code in a real crate, run the server, and ask it for a page with `curl`.\n\nEach step starts from your own code. Some steps open with a short card: a program, its real output and what it means. Then you write the code and press **Run**: the page compiles your program on this Mac, runs it and checks the result. The checks name the exact line that is wrong.',
  steps: [
    {
      kind: 'live', name: 'request_line', title: 'Read the first line of a request', worked: [C.t1, C.r1], job: job(1),
      about: `Step 1 of ${N}. Every answer depends on one thing: what did the browser ask for? That is in the first line of the request.`,
      know: ['The request is text. The page gives it to you as `REQUEST`, a slice of bytes, because a slice of bytes can be read like a stream.', 'Your function takes `&mut impl Read`: a mutable borrow, so that in step 4 the same stream can be read and then written to.', 'A connection can close before it sends a line. Then `next()` gives `None`, and an `unwrap` would panic and stop the thread that answers. So check for that case.', 'The page also runs a small test of its own, named `check::page_check`, with a different request and with an empty one. Printing the same text every time will not pass it.'],
      todo: ['Write a function named `request_line`. It takes the stream and gives back the first line as a `String`. When there is no line to read, it gives back an empty `String`.', 'In `main`, read the first line of `REQUEST` and print it as <<Request line: >> followed by the line. The output is exactly <<Request line: GET / HTTP/1.1>>.', 'Print nothing else.'],
      hint: 'Which wrapper from the card cuts a stream into lines? What does it give back for each line, and how do you take only the first one? What do you get when there is no first one? Which `use` lines does that need?',
      starter: 'const REQUEST: &[u8] = b"GET / HTTP/1.1\\r\\nHost: localhost\\r\\n\\r\\n";\n\nfn main() {\n    \n}\n',
      append: H1, source: [{ has: 'fn request_line' }],
      runs: [
        { args: [], expect: { lines: ['Request line: GET / HTTP/1.1'], ...OK } },
        TESTS_OK('check::page_check'),
      ],
      after: 'Your function reads one line from anything that can be read. A request has other lines too, but the server needs only this one. Next it decides what to answer.',
    },
    {
      kind: 'live', name: 'route', title: 'Choose the answer', worked: [C.r2], job: job(2),
      about: `Step 2 of ${N}. A request line tells you what the person wants. This step turns it into two things: the status line and the body of the answer.`,
      know: ['The server knows one page: `GET / HTTP/1.1`. For every other request line it answers 404, "not found".', 'The status line and the body are written in your code, like `"hello"`, so both can be `&\'static str`: text that lives for the whole program.', 'The page runs a test of its own with other request lines, so each line must really be checked.'],
      todo: ['Write `route`. It takes a request line (`&str`) and gives back a pair: the status line and the body.', 'For <<GET / HTTP/1.1>> the pair is <<HTTP/1.1 200 OK>> and <<hello>>. For anything else it is <<HTTP/1.1 404 NOT FOUND>> and <<not found>>.', 'Replace what `main` prints. For each of these three lines print <<line -> status | body>>: `GET / HTTP/1.1`, `GET /nothing HTTP/1.1`, `POST / HTTP/1.1`. The first output line is <<GET / HTTP/1.1 -> HTTP/1.1 200 OK | hello>>.', 'Print nothing else.'],
      hint: 'What type holds two values together? How does the function say "this exact line" and "everything else"? Which loop goes over three request lines?',
      append: H2, source: [{ has: 'fn route' }],
      runs: [
        { args: [], expect: { lines: ['GET / HTTP/1.1 -> HTTP/1.1 200 OK | hello', 'GET /nothing HTTP/1.1 -> HTTP/1.1 404 NOT FOUND | not found', 'POST / HTTP/1.1 -> HTTP/1.1 404 NOT FOUND | not found'], ...OK } },
        TESTS_OK('check::page_check'),
      ],
      after: '`route` is a plain function: text in, text out. That makes it easy to test, and the real server will call it without changing it.',
    },
    {
      kind: 'live', name: 'response', title: 'Build the text of the answer', worked: [C.r3], job: job(3),
      about: `Step 3 of ${N}. The browser reads the answer byte by byte, so the text must be exact: the status line, \`Content-Length\`, a blank line, the body.`,
      know: ['Every line ends with `\\r\\n`, and `Content-Length` is the number of bytes in the body. The card showed the whole shape.', 'The prints use `{:?}` so you can see the `\\r\\n`.'],
      todo: ['Write `response`. It takes the status line and the body (both `&str`) and gives back the whole answer as a `String`.', 'Replace what `main` prints. For `GET / HTTP/1.1` and then `GET /nothing HTTP/1.1`: call `route`, then `response`, and print the answer with `{:?}`.', 'The first printed line is exactly <<"HTTP/1.1 200 OK\\r\\nContent-Length: 5\\r\\n\\r\\nhello">>, quotes included.', 'Print nothing else.'],
      hint: 'Which macro from the card builds a `String`? Which method of the body gives the number for `Content-Length`? Where does each `\\r\\n` go?',
      tools: [['format!', 'builds a new `String`. `format!("{a}-{}", b.len())` puts the value of `a` and then the length of `b` in the text.']],
      append: H3, source: [{ has: 'fn response' }],
      runs: [
        { args: [], expect: { lines: [RESP('HTTP/1.1 200 OK', 'hello'), RESP('HTTP/1.1 404 NOT FOUND', 'not found')], ...OK } },
        TESTS_OK('check::page_check'),
      ],
      after: 'You have the three small pieces: read the line, choose the answer, build the text. Next they work together on a stream.',
    },
    {
      kind: 'live', name: 'handle_connection', title: 'Answer one connection', worked: [C.r4], job: job(4),
      about: `Step 4 of ${N}. A connection is a stream. The server reads the request from it and writes the answer back into it. A real server gets a \`TcpStream\`; a test gets a \`FakeStream\`.`,
      know: ['The function is generic: `S: Read + Write`. It takes `&mut S`, so it can read and then write to the same stream.', 'The page adds `FakeStream` to the bottom of your file (the card showed it). You use it in `main`.', 'Writing needs the `Write` trait in scope, and `write_all` takes bytes.', 'The browser may be gone when you write. Then `write_all` gives an `Err`, and an `unwrap` would panic. `let _ = ...;` ignores the result: nobody is left to read the answer.'],
      todo: ['Write `handle_connection`. It reads the request line from the stream, chooses the answer with `route`, builds the text with `response`, and writes it to the stream. When the request line is empty, it writes nothing.', 'Replace what `main` prints. Make a `FakeStream` with the text <<GET / HTTP/1.1>> followed by `\\r\\n\\r\\n`, call `handle_connection`, and print `stream.written()` with `{:?}`.', 'The printed line is exactly <<"HTTP/1.1 200 OK\\r\\nContent-Length: 5\\r\\n\\r\\nhello">>.', 'Print nothing else.'],
      hint: 'What bounds does the type of the stream need, so it can be read and written? Which method of a string gives bytes you can pass to `write_all`? What must you import to call `write_all`?',
      append: H4, source: [{ has: 'fn handle_connection' }],
      runs: [
        { args: [], expect: { lines: [RESP('HTTP/1.1 200 OK', 'hello')], ...OK } },
        TESTS_OK('check::page_check'),
      ],
      after: 'This is the part of a web server that matters, and it ran without a network. A real `TcpStream` will go through the same function in step 8.',
    },
    {
      kind: 'live', name: 'thread_pool', title: 'A pool of workers', worked: [C.t5, C.r5], job: job(5),
      about: `Step 5 of ${N}. One connection at a time is slow, and one new thread for every connection is risky. This step builds a pool: a fixed number of workers made at the start.`,
      know: ['A pool keeps its workers in a `Vec`. Each worker has an `id` and the thread it owns.', 'Use these names: the struct `ThreadPool` with the field `workers`, the struct `Worker` with the fields `id` and `thread`. The page\'s tests use them.', 'A pool of size 0 makes no sense, so `new` stops with `assert!` when the size is 0.'],
      todo: ['Write `ThreadPool::new(size)`: it stops when `size` is 0, makes `size` workers with ids from 0, and keeps them in `workers`.', 'Write `Worker::new(id)`: it starts a thread that does nothing (`thread::spawn(|| {})`) and keeps it.', 'Replace what `main` prints: make a pool of 4 and print <<pool size: 4>> using the length of `workers`.', 'Print nothing else. The page also checks that a pool of 3 has the last id 2 and that a pool of 0 panics.'],
      hint: 'What type holds a list of workers? Which kind of list can hold workers? Which type does `thread::spawn` give back, and which field must hold it?',
      tools: [['thread::JoinHandle<()>', 'what `thread::spawn` gives back. You keep it to wait for the thread later (`join`).'], ['assert!', '`assert!(size > 0)` does nothing when the test is true and panics when it is false.']],
      append: H5, source: [{ has: 'struct ThreadPool' }, { has: 'struct Worker' }],
      runs: [
        { args: [], expect: { lines: ['pool size: 4'], ...OK } },
        TESTS_OK('check::page_check', 'check::zero_panics - should panic'),
      ],
      after: 'The workers exist but they do nothing yet. Next they get jobs through a channel.',
    },
    {
      kind: 'live', name: 'execute', title: 'Send jobs to the workers', worked: [C.r6], job: job(5),
      about: `Step 6 of ${N}. A worker needs jobs. The pool sends them through a channel, and the workers share one end of it.`,
      know: ['Study the card. It shows a `Job`, a shared `Arc<Mutex<Receiver<Job>>>` and the loop of one worker, whole.', 'The pool keeps the sending end in a field named `sender`. `execute` boxes the closure and sends it.', 'Take the lock in its own `let`, as the card does. A lock that stays held while the job runs makes the workers do one job at a time.', 'The page runs a test: 4 jobs each send a number back on another channel, and the test adds the 4 numbers.'],
      todo: ['Add `type Job = Box<dyn FnOnce() + Send + \'static>;`.', 'In `ThreadPool::new`: make a channel, put its receiver in an `Arc<Mutex<...>>`, and give each worker a clone of it. Keep the sender in the pool.', 'Change `Worker::new` to take the shared receiver and run the loop from the card in its thread.', 'Write `execute`. It takes a closure with `FnOnce() + Send + \'static`, boxes it and sends it.', 'Press Run. `main` can stay as it is: it still prints <<pool size: 4>>.'],
      hint: 'Why can the receiver not simply be cloned for every worker? Which two types make one value shared and safe to use from many threads? What must the closure promise, so a worker on another thread can run it?',
      append: H6, source: [{ has: 'fn execute' }, { has: 'type Job' }],
      runs: [
        { args: [], expect: { lines: ['pool size: 4'], ...OK } },
        TESTS_OK('check::page_check'),
      ],
      after: 'The pool now runs real work on its workers. The last piece: what happens when the pool goes away?',
    },
    {
      kind: 'live', name: 'graceful_shutdown', title: 'Stop the pool cleanly', worked: [C.r7], job: job(6),
      about: `Step 7 of ${N}. When the pool is dropped, the workers may still hold jobs. Without a clean stop, the program can end and throw those jobs away.`,
      know: ['`Drop` is a trait. Its `drop` method runs when a value goes away. Put your stop code there.', 'Dropping the sender closes the channel, so every worker\'s `recv` gives `Err` and its loop breaks. Then you join every worker.', 'The sender and the thread handles sit in `Option`, so `take()` can move them out from behind `&mut self`.', 'The page runs a test: a pool of 2 gets 4 slow jobs, then it is dropped, and a counter must be 4 right after.'],
      todo: ['Make the `sender` field `Option<mpsc::Sender<Job>>` and the `thread` field `Option<thread::JoinHandle<()>>`. Fix `new`, `Worker::new` and `execute` for that change.', 'Write `impl Drop for ThreadPool`. Close the channel by dropping the sender (`take()` it first). Then join every worker\'s thread (`take()` it first).', 'Press Run. The test must pass.'],
      hint: 'Which workers can stop only when the channel closes? What must happen before you join them? Why does `take()` fit a value that you must move out from behind `&mut self`?',
      append: H7, source: [{ has: 'impl Drop for ThreadPool' }],
      runs: [
        { args: [], expect: { lines: ['pool size: 4'], ...OK } },
        TESTS_OK('check::page_check'),
      ],
      after: 'The pool now stops cleanly: no job is lost, and no worker is left running. All six jobs work. One step is left: run it for real.',
    },
    {
      kind: 'crate',
      name: 'real_server',
      title: 'Run a real server (in your terminal)',
      inputs: [],
      goal: `Step 8 of ${N}, in your terminal. Run \`cargo new hello_server\` and \`cd hello_server\`. Put your whole page file into \`src/lib.rs\`, without \`main\` and without the \`FakeStream\` code that the page added. Mark \`request_line\`, \`route\`, \`response\`, \`handle_connection\`, \`ThreadPool\`, \`new\` and \`execute\` with \`pub\`. Move the \`FakeStream\` (from step 4) into a \`mod tests\` at the bottom of \`lib.rs\`, start the module with \`use super::*;\`, and add two tests: a fake request for \`/\` gets the 200 answer, and a fake request for \`/nothing\` gets an answer that starts with the 404 status line. Put the real server in \`src/main.rs\` (both files are shown below). \`curl\` is a program that asks a server for a page, like a browser without a window. Run the commands and compare. Press Ctrl-C to stop the server in your terminal, and open \`http://127.0.0.1:7878\` in a browser if you like.`,
      hint: 'Which items does `main.rs` use from the library? Which of them need `pub`? Why does the closure given to `execute` need `move`?',
      cmds: [
        { dir: 'server', cmd: 'cargo test', contains: ['2 passed; 0 failed'] },
        { dir: 'server', cmd: 'cargo build -q && ("$CARGO_TARGET_DIR/debug/hello_server" & P=$!; for i in 1 2 3 4 5; do sleep 1; curl -s -i 127.0.0.1:7878 && break; done; echo; echo; curl -s -i 127.0.0.1:7878/nothing; kill $P)', show: '# terminal 1: cargo run\n# terminal 2:\ncurl -i 127.0.0.1:7878\ncurl -i 127.0.0.1:7878/nothing', contains: ['HTTP/1.1 200 OK', 'hello', 'HTTP/1.1 404 NOT FOUND', 'not found'] },
      ],
      after: 'In terminal 1 the server runs until you press Ctrl-C; in terminal 2, `curl` is a browser without a window. The same `handle_connection` that you tested with a `FakeStream` answered a real connection, and the pool ran each request on a worker. Your web server is done, and so is the book.',
      files: [{ dir: 'server', path: 'src/lib.rs' }, { dir: 'server', path: 'src/main.rs' }],
    },
  ],
};
