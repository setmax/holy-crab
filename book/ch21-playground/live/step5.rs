use std::io::{BufRead, BufReader, Read, Write};
use std::thread;

fn request_line(stream: &mut impl Read) -> String {
    let reader = BufReader::new(stream);
    reader.lines().next().unwrap().unwrap()
}

fn route(request_line: &str) -> (&'static str, &'static str) {
    if request_line == "GET / HTTP/1.1" {
        ("HTTP/1.1 200 OK", "hello")
    } else {
        ("HTTP/1.1 404 NOT FOUND", "not found")
    }
}

fn response(status: &str, body: &str) -> String {
    format!("{status}\r\nContent-Length: {}\r\n\r\n{body}", body.len())
}

fn handle_connection<S: Read + Write>(stream: &mut S) {
    let line = request_line(stream);
    let (status, body) = route(&line);
    stream.write_all(response(status, body).as_bytes()).unwrap();
}

struct ThreadPool {
    workers: Vec<Worker>,
}

struct Worker {
    id: usize,
    thread: thread::JoinHandle<()>,
}

impl ThreadPool {
    fn new(size: usize) -> ThreadPool {
        assert!(size > 0);
        let mut workers = Vec::with_capacity(size);
        for id in 0..size {
            workers.push(Worker::new(id));
        }
        ThreadPool { workers }
    }
}

impl Worker {
    fn new(id: usize) -> Worker {
        let thread = thread::spawn(|| {});
        Worker { id, thread }
    }
}

fn main() {
    let pool = ThreadPool::new(4);
    println!("pool size: {}", pool.workers.len());
}
