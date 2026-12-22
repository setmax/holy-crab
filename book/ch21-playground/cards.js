// Teaching cards (read cards) for the ch21 live steps. Compiled by build.js, except `text: true` cards (shown as text, never run).
// FAKE = the fake stream. The page adds it to the bottom of the learner's file from step 4 on (`append`), and card r4 shows the same code.
const FAKE = String.raw`
struct FakeStream {
    input: Vec<u8>,
    pos: usize,
    output: Vec<u8>,
}

impl FakeStream {
    fn new(text: &str) -> FakeStream {
        FakeStream { input: text.as_bytes().to_vec(), pos: 0, output: Vec::new() }
    }

    fn written(&self) -> String {
        String::from_utf8(self.output.clone()).unwrap()
    }
}

impl std::io::Read for FakeStream {
    fn read(&mut self, buf: &mut [u8]) -> std::io::Result<usize> {
        let n = std::cmp::min(buf.len(), self.input.len() - self.pos);
        buf[..n].copy_from_slice(&self.input[self.pos..self.pos + n]);
        self.pos += n;
        Ok(n)
    }
}

impl std::io::Write for FakeStream {
    fn write(&mut self, buf: &[u8]) -> std::io::Result<usize> {
        self.output.extend_from_slice(buf);
        Ok(buf.len())
    }

    fn flush(&mut self) -> std::io::Result<()> {
        Ok(())
    }
}
`;

const cards = {
  t1: {
    id: 't1', title: 'How a real server listens (shown, not run)', text: true,
    code: 'use std::net::TcpListener;\n\nfn main() {\n    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();\n\n    for stream in listener.incoming() {\n        let stream = stream.unwrap();\n        println!("Connection established!");\n    }\n}\n',
    read: [
      '`TcpListener::bind` asks the computer for a [[port]]. `127.0.0.1` means "this computer only". `7878` is the port number: a browser on your Mac reaches the program at `127.0.0.1:7878`.',
      '`incoming()` gives one `stream` each time a browser connects. A stream is a pipe: you read the request from it and write the answer back into it.',
      'This page has no network, so it cannot run this code. Steps 1 to 7 use bytes in memory instead of a pipe. In the last step you run a real server on your Mac.',
    ],
    words: [['port', 'a number that tells the computer which program a connection is for'], ['TcpListener', 'waits for connections on one address and port']],
  },
  r1: {
    id: 'r1', title: 'A request is plain text', expect: { stdout: '"GET / HTTP/1.1"\n"Host: localhost"\n""\n' },
    code: 'use std::io::{BufRead, BufReader};\n\nfn main() {\n    let request: &[u8] = b"GET / HTTP/1.1\\r\\nHost: localhost\\r\\n\\r\\n";\n\n    for line in BufReader::new(request).lines() {\n        println!("{:?}", line.unwrap());\n    }\n}\n',
    read: [
      'A browser sends a request as lines of text. `BufReader` + `lines()` cut the bytes into lines. A slice of bytes (`&[u8]`) can be read like a stream, so we use one instead of a network.',
      'The first line is the [[request line]]: the method (`GET`), the path (`/`) and the version. The prints use `{:?}` so you can see the quotes.',
      '`lines()` removes the `\\r\\n` at the end of each line. The empty last line is the blank line that ends the head of the request (the lines before the body). This step needs only the first line.',
    ],
    words: [['BufReader', 'wraps something you can read and lets you read it line by line'], ['lines', 'gives each line of text, without the line ending'], ['request line', 'the first line of a request: method, path, version']],
  },
  r2: {
    id: 'r2', title: 'What a request line and an answer look like', expect: { stdout: '["GET", "/nothing", "HTTP/1.1"]\n"HTTP/1.1 404 NOT FOUND\\r\\n\\r\\n"\n' },
    code: 'fn main() {\n    let line = "GET /nothing HTTP/1.1";\n    let parts: Vec<&str> = line.split(\' \').collect();\n    println!("{:?}", parts);\n\n    let reply = "HTTP/1.1 404 NOT FOUND\\r\\n\\r\\n";\n    println!("{:?}", reply);\n}\n',
    read: [
      'A request line has three words: the method, the path and the version. The path `/nothing` is what the person asked for.',
      'An answer starts with a [[status line]]: the version, a number and a short text. `200 OK` means "here it is". `404 NOT FOUND` means "there is nothing at that path".',
      'Every line ends with `\\r\\n` ([[CRLF]]), and a blank line ends the head (the lines before the body). Browsers need exactly this, so the next step builds it with care.',
    ],
    words: [['status line', 'the first line of an answer, like `HTTP/1.1 200 OK`'], ['CRLF', 'the two characters `\\r\\n` that end a line in HTTP']],
  },
  r3: {
    id: 'r3', title: 'The whole answer text', expect: { stdout: '"HTTP/1.1 200 OK\\r\\nContent-Length: 5\\r\\n\\r\\nhello"\n' },
    code: 'fn main() {\n    let body = "hello";\n    let text = format!("HTTP/1.1 200 OK\\r\\nContent-Length: {}\\r\\n\\r\\n{body}", body.len());\n    println!("{:?}", text);\n}\n',
    read: [
      'An answer has four parts: the status line, a `Content-Length` header, a blank line, and the body. Look for each `\\r\\n` in the printed text.',
      '`Content-Length` is the number of bytes in the body. `body.len()` counts bytes. If the number is wrong, the browser waits for bytes that never come, or cuts the page.',
      '`format!` builds a `String` the way `println!` prints one: it gives the text back instead of printing it.',
    ],
    words: [['Content-Length', 'a header that says how many bytes the body has'], ['format!', 'like `println!`, but returns the text as a `String`']],
  },
  r4: {
    id: 'r4', title: 'A fake stream, so a test needs no network', expect: { stdout: '"hello"\n' },
    code: 'use std::io::{Read, Write};\n' + FAKE + '\nfn echo<S: Read + Write>(stream: &mut S) {\n    let mut buf = [0u8; 5];\n    let n = stream.read(&mut buf).unwrap();\n    stream.write_all(&buf[..n]).unwrap();\n}\n\nfn main() {\n    let mut stream = FakeStream::new("hello world");\n    echo(&mut stream);\n    println!("{:?}", stream.written());\n}\n',
    read: [
      'A real `TcpStream` can be read and written. `FakeStream` can too: it implements `Read` and `Write`. The input is text we choose, and everything written is kept so we can look at it.',
      '`echo` is generic over `S: Read + Write`, so it works with a `TcpStream` in the server and with a `FakeStream` in a test. It takes `&mut S`: it reads and then writes to the same stream.',
      'From this step on the page adds `FakeStream` to the bottom of your file. You do not write it, and you can use it in `main`: `FakeStream::new("text")` and `stream.written()`.',
    ],
    words: [['Read', 'a trait for things you can read bytes from'], ['Write', 'a trait for things you can write bytes to']],
  },
  t5: {
    id: 't5', title: 'One thread for every request (shown, not run)', text: true,
    code: 'for stream in listener.incoming() {\n    let mut stream = stream.unwrap();\n\n    thread::spawn(move || {\n        handle_connection(&mut stream);\n    });\n}\n',
    read: [
      'This server makes a new thread for each person who connects. It works for a few people.',
      'A thousand people at once means a thousand threads, and a million means the computer runs out of memory. Anyone can send that many requests on purpose.',
      'The fix is a [[thread pool]]: a fixed number of threads made at the start. They take requests one by one, and extra requests wait in a line.',
    ],
    words: [['thread pool', 'a fixed group of threads that wait for work and do it one job at a time']],
  },
  r5: {
    id: 'r5', title: 'Threads made at the start', expect: { stdout: 'worker finished with 0\nworker finished with 10\nworker finished with 20\nworker finished with 30\n' },
    code: 'use std::thread;\n\nfn main() {\n    let mut handles = Vec::new();\n\n    for id in 0..4 {\n        handles.push(thread::spawn(move || id * 10));\n    }\n\n    for handle in handles {\n        println!("worker finished with {}", handle.join().unwrap());\n    }\n}\n',
    read: [
      'Four threads start at once and their handles are kept in a `Vec`. This is the shape of a pool: a list of [[workers]], each owning one thread.',
      '`join` waits for a thread and gives back what its closure returned. We join in order, so the lines always come out in the same order.',
      'In your pool each `Worker` has an `id` and its thread. For now the thread does nothing: `thread::spawn(|| {})`. Step 6 gives the workers real work.',
    ],
    words: [['worker', 'one thread in the pool, together with its number']],
  },
  r6: {
    id: 'r6', title: 'Workers that share one line of jobs', expect: { stdout: 'total: 10\n' },
    code: 'use std::sync::{mpsc, Arc, Mutex};\nuse std::thread;\n\ntype Job = Box<dyn FnOnce() + Send + \'static\'>;\n\nfn main() {\n    let (sender, receiver) = mpsc::channel::<Job>();\n    let receiver = Arc::new(Mutex::new(receiver));\n    let total = Arc::new(Mutex::new(0));\n\n    let mut handles = Vec::new();\n    for _ in 0..2 {\n        let receiver = Arc::clone(&receiver);\n        handles.push(thread::spawn(move || loop {\n            let message = receiver.lock().unwrap().recv();\n            match message {\n                Ok(job) => job(),\n                Err(_) => break,\n            }\n        }));\n    }\n\n    for n in 1..=4 {\n        let total = Arc::clone(&total);\n        sender.send(Box::new(move || *total.lock().unwrap() += n)).unwrap();\n    }\n\n    drop(sender);\n    for handle in handles {\n        handle.join().unwrap();\n    }\n    println!("total: {}", total.lock().unwrap());\n}\n'.replace("'static'", "'static"),
    read: [
      'A `Job` is a closure in a `Box`: [[FnOnce]] (it runs once), `Send` (it may move to another thread) and `\'static` (it owns everything it uses). Different closures have different sizes, so they need a `Box<dyn ...>`.',
      'A channel has one receiver and it cannot be cloned. Workers share it as `Arc<Mutex<Receiver<Job>>>`. The line `let message = receiver.lock().unwrap().recv();` takes the lock, waits for a job, and lets go of the lock at the `;`, so the job runs while other workers take other jobs.',
      'Do not write `while let Ok(job) = receiver.lock().unwrap().recv()`: the lock would stay held while the job runs, and the workers would run one job at a time. `Err` means every sender is gone, so the worker leaves its loop.',
    ],
    words: [['FnOnce', 'a closure that can be called one time'], ['Job', 'a boxed closure that a worker runs']],
  },
  r7: {
    id: 'r7', title: 'Closing the pool', expect: { stdout: 'closing the channel\nwaiting for the worker\nworker finished\ntotal: 3\n' },
    code: 'use std::sync::{mpsc, Arc, Mutex};\nuse std::thread;\n\nstruct Pool {\n    sender: Option<mpsc::Sender<i32>>,\n    handle: Option<thread::JoinHandle<()>>,\n}\n\nimpl Drop for Pool {\n    fn drop(&mut self) {\n        println!("closing the channel");\n        drop(self.sender.take());\n\n        println!("waiting for the worker");\n        if let Some(handle) = self.handle.take() {\n            handle.join().unwrap();\n        }\n        println!("worker finished");\n    }\n}\n\nfn main() {\n    let (sender, receiver) = mpsc::channel::<i32>();\n    let total = Arc::new(Mutex::new(0));\n    let total_in_worker = Arc::clone(&total);\n    let handle = thread::spawn(move || {\n        for n in receiver {\n            *total_in_worker.lock().unwrap() += n;\n        }\n    });\n\n    let pool = Pool { sender: Some(sender), handle: Some(handle) };\n    pool.sender.as_ref().unwrap().send(1).unwrap();\n    pool.sender.as_ref().unwrap().send(2).unwrap();\n\n    drop(pool);\n    println!("total: {}", total.lock().unwrap());\n}\n',
    read: [
      'When a value goes away, Rust calls its `Drop::drop`. Here `drop(pool)` runs our code first: close the channel, then wait for the worker. Without the wait, `total` could be read before the worker added the numbers.',
      'The sender sits in an `Option` so `take()` can move it out and leave `None`. Writing `drop(self.sender)` inside `drop` does not compile: `drop` only has `&mut self`, and E0507 says you cannot move a field out from behind a reference.',
      'Dropping the sender closes the channel: the worker\'s `for` loop ends (in your pool, `recv` gives `Err` and the loop breaks). Then `join` waits for it to finish. The thread is in an `Option` for the same reason as the sender.',
    ],
    words: [['Drop', 'a trait: its `drop` method runs when a value goes away'], ['take', 'moves the value out of an `Option` and leaves `None` in its place']],
  },
};
module.exports = { FAKE, ...cards };
