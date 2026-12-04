// Chapter 21 exam: 10 questions, one per topic (request line, response, route, handle_connection, ThreadPool, Job, Arc<Mutex<Receiver>>, worker loop, Drop).
// Questions with `expect` are compiled by build.js. `text: true` questions show no program run (code '' or a short block) and are not compiled.
const r = String.raw;

module.exports = [
  { id: 'e1', expect: { stdout: 'GET /a HTTP/1.1\n' },
    ask: 'The browser sends a request. The program reads it and prints one line. What does it print?',
    code: r`use std::io::{BufRead, BufReader};

fn request_line(stream: &mut impl std::io::Read) -> String {
    let reader = BufReader::new(stream);
    reader.lines().next().unwrap().unwrap()
}

fn main() {
    let mut stream: &[u8] = b"GET /a HTTP/1.1\r\nHost: x\r\n\r\n";
    println!("{}", request_line(&mut stream));
}
`,
    options: ['Host: x', 'GET /a HTTP/1.1\r\nHost: x', 'GET /a HTTP/1.1', 'An empty line'], answer: 2,
    say: 'The first call to `next()` gives [[only the first line]]. `lines()` also removes the `\\r\\n` at the end of it.' },
  { id: 'e2', expect: { stdout: '"HTTP/1.1 200 OK\\r\\nContent-Length: 2\\r\\n\\r\\nhi"\n' },
    ask: 'The program builds an answer and prints it with `{:?}`. What does it print?',
    code: r`fn response(status: &str, body: &str) -> String {
    format!("{}\r\nContent-Length: {}\r\n\r\n{}", status, body.len(), body)
}

fn main() {
    println!("{:?}", response("HTTP/1.1 200 OK", "hi"));
}
`,
    options: ['"HTTP/1.1 200 OK\\r\\nContent-Length: 2\\r\\n\\r\\nhi"', '"HTTP/1.1 200 OK\\r\\nContent-Length: 3\\r\\n\\r\\nhi"', '"HTTP/1.1 200 OK\\nContent-Length: 2\\n\\nhi"', 'HTTP/1.1 200 OK, Content-Length: 2, and hi, each on its own line'], answer: 0,
    say: 'The browser counts the body with [[Content-Length]]: `hi` is 2 bytes, so the number is 2. `{:?}` shows each line break as `\\r\\n`.' },
  { id: 'e3', text: true, code: '',
    ask: 'The server knows only the page `/`. Why does `route` answer 404 for every other request line, instead of panicking?',
    options: ['Every unknown request is a bug, and a 404 tells the browser to ask again later', 'A panic only stops the one worker, so the browser would still get an answer', 'The status line is optional, and 404 is the browser\'s own default', 'A missing page is a normal case. A 404 is a clear answer the browser can show, and the server keeps running'], answer: 3,
    say: 'A request for a page that does not exist is [[a normal answer]], not a crash. The browser shows "not found", and the next connection still works.' },
  { id: 'e4', text: true,
    code: `HTTP/1.1 200 OK
`,
    ask: 'In the status line above, which part is the status code, and what does it tell the browser?',
    options: ['`HTTP/1.1` is the status code: it says the page loaded', '`OK` is the status code, and `200` is only the reason text', '`200` is the status code: it tells the browser whether the answer worked, and `OK` is a short text for people', '`200` is the number of bytes in the body'], answer: 2,
    say: '[[200]] is the status code. `OK` is only a short reason text. The byte count is in `Content-Length`, not in the status code.' },
  { id: 'e5', text: true, code: '',
    ask: 'Why does `handle_connection` take a generic stream type, instead of a `TcpStream`?',
    options: ['A generic function runs faster than one that names a type', 'The function only reads and writes bytes, so a test can pass a type that keeps them in memory, with no network', 'A `TcpStream` cannot be borrowed with `&mut`', 'The traits open the network port before the answer is sent'], answer: 1,
    say: 'Any type with [[both traits]] can be passed in, so a test can use a fake stream that keeps the bytes in memory.' },
  { id: 'e6', expect: { panic: 'assertion failed: size > 0' },
    ask: 'The person calls `ThreadPool::new(0)`. What happens?',
    code: r`struct ThreadPool {
    size: usize,
}

impl ThreadPool {
    fn new(size: usize) -> ThreadPool {
        assert!(size > 0);
        ThreadPool { size }
    }
}

fn main() {
    let pool = ThreadPool::new(0);
    println!("{}", pool.size);
}
`,
    options: ['The program panics with "assertion failed: size > 0"', 'It prints 0 and goes on', 'It makes a pool with no workers, and the program goes on', 'It does not compile, because size must be bigger than 0'], answer: 0,
    say: 'The `assert!` line [[stops the program]] when `size` is 0. This is why `new` checks the size before it makes any workers.' },
  { id: 'e7', expect: { stdout: 'first\nsecond\n' },
    ask: 'The program sends two jobs into a channel, then runs them. What does it print?',
    code: r`use std::sync::mpsc;

type Job = Box<dyn FnOnce() + Send + 'static>;

fn main() {
    let (tx, rx) = mpsc::channel::<Job>();
    tx.send(Box::new(|| println!("first"))).unwrap();
    tx.send(Box::new(|| println!("second"))).unwrap();
    drop(tx);
    for job in rx {
        job();
    }
}
`,
    options: ['second, then first, one per line', 'first and second on one line', 'Nothing, because a Box cannot hold a closure', 'first, then second, one per line'], answer: 3,
    say: 'The channel [[keeps the order]]: the first job sent is the first one received. `Box<dyn FnOnce()>` lets one type hold different closures.' },
  { id: 'e8', text: true, code: '',
    ask: 'Several workers take jobs from the same receiver. Why does the code wrap the receiver in `Arc<Mutex<...>>`?',
    options: ['`Arc` makes the receiver faster, and `Mutex` lets it send more jobs at once', 'A `Receiver` cannot be copied. `Arc` lets many workers hold one copy, and `Mutex` lets only one worker use it at a time', '`Arc` copies the receiver for every worker, and `Mutex` gives each copy its own jobs', '`Arc` is needed only for the sender, so the receiver does not need it'], answer: 1,
    say: 'The lock makes [[each worker take its turn]] at the receiver. The other workers wait for the lock.' },
  { id: 'e9', text: true,
    code: `// version A
let message = receiver.lock().unwrap().recv();

// version B
while let Ok(job) = receiver.lock().unwrap().recv() {
    job();
}
`,
    ask: 'Version B is a worker loop. What is the main difference from version A?',
    options: ['Version B is faster, because it asks for the lock fewer times', 'Version A does not compile, because `recv` cannot be called on a lock', 'In version B the lock stays held while the job runs, so the other workers wait. In version A the lock is released before the job runs', 'Both versions run the job with the lock held, so they behave the same'], answer: 2,
    say: 'In `while let`, the lock lives until the end of the loop body. In version A, the [[lock is dropped at the end of the let line]], so the job runs without it.' },
  { id: 'e10', expect: { stdout: 'made 2\npool drop\nsender was Some("tx")\nleft None\n' },
    ask: 'The program makes a pool and then lets it go out of scope. What does it print?',
    code: r`struct Pool {
    names: Vec<&'static str>,
    sender: Option<&'static str>,
}

impl Drop for Pool {
    fn drop(&mut self) {
        println!("pool drop");
        let s = self.sender.take();
        println!("sender was {:?}", s);
        println!("left {:?}", self.sender);
    }
}

fn main() {
    let pool = Pool { names: vec!["w0", "w1"], sender: Some("tx") };
    println!("made {}", pool.names.len());
}
`,
    options: ['made 2, then pool drop, then sender was Some("tx"), then left None', 'made 2, then sender was Some("tx"), then pool drop, then left None', 'made 2, then pool drop, then left Some("tx"), then sender was None', 'made 2, then pool drop, then sender was Some("tx"), then left Some("tx")'], answer: 0,
    say: '`take()` [[moves the value out and leaves None]] in the field. The pool uses this to take its sender out, so dropping it closes the channel.' },
];
