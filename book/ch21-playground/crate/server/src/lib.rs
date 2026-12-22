use std::io::{BufRead, BufReader, Read, Write};
use std::sync::{mpsc, Arc, Mutex};
use std::thread;

pub fn request_line(stream: &mut impl Read) -> String {
    let reader = BufReader::new(stream);
    match reader.lines().next() {
        Some(Ok(line)) => line,
        _ => String::new(), // the stream ended before a line came
    }
}

pub fn route(request_line: &str) -> (&'static str, &'static str) {
    if request_line == "GET / HTTP/1.1" {
        ("HTTP/1.1 200 OK", "hello")
    } else {
        ("HTTP/1.1 404 NOT FOUND", "not found")
    }
}

pub fn response(status: &str, body: &str) -> String {
    format!("{status}\r\nContent-Length: {}\r\n\r\n{body}", body.len())
}

pub fn handle_connection<S: Read + Write>(stream: &mut S) {
    let line = request_line(stream);
    if line.is_empty() {
        return; // nobody asked for anything
    }
    let (status, body) = route(&line);
    // the browser may be gone already: a panic here would end the worker
    let _ = stream.write_all(response(status, body).as_bytes());
}

pub type Job = Box<dyn FnOnce() + Send + 'static>;

pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: Option<mpsc::Sender<Job>>,
}

pub struct Worker {
    id: usize,
    thread: Option<thread::JoinHandle<()>>,
}

impl ThreadPool {
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0);
        let (sender, receiver) = mpsc::channel();
        let receiver = Arc::new(Mutex::new(receiver));
        let mut workers = Vec::with_capacity(size);
        for id in 0..size {
            workers.push(Worker::new(id, Arc::clone(&receiver)));
        }
        ThreadPool { workers, sender: Some(sender) }
    }

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    {
        self.sender.as_ref().unwrap().send(Box::new(f)).unwrap();
    }
}

impl Drop for ThreadPool {
    fn drop(&mut self) {
        drop(self.sender.take());
        for worker in &mut self.workers {
            if let Some(thread) = worker.thread.take() {
                thread.join().unwrap();
            }
        }
    }
}

impl Worker {
    pub fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        let thread = thread::spawn(move || loop {
            let message = receiver.lock().unwrap().recv();
            match message {
                Ok(job) => job(),
                Err(_) => break,
            }
        });
        Worker { id, thread: Some(thread) }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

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

    #[test]
    fn answers_the_home_page() {
        let mut stream = FakeStream::new("GET / HTTP/1.1\r\n\r\n");
        handle_connection(&mut stream);
        assert_eq!("HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nhello", stream.written());
    }

    #[test]
    fn answers_404_for_other_paths() {
        let mut stream = FakeStream::new("GET /nothing HTTP/1.1\r\n\r\n");
        handle_connection(&mut stream);
        assert!(stream.written().starts_with("HTTP/1.1 404 NOT FOUND"));
    }
}
