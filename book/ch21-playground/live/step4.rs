use std::io::{BufRead, BufReader, Read, Write};

fn request_line(stream: &mut impl Read) -> String {
    let reader = BufReader::new(stream);
    match reader.lines().next() {
        Some(Ok(line)) => line,
        _ => String::new(), // the stream ended before a line came
    }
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
    if line.is_empty() {
        return; // nobody asked for anything
    }
    let (status, body) = route(&line);
    // the browser may be gone already: a panic here would end the worker
    let _ = stream.write_all(response(status, body).as_bytes());
}

fn main() {
    let mut stream = FakeStream::new("GET / HTTP/1.1\r\n\r\n");
    handle_connection(&mut stream);
    println!("{:?}", stream.written());
}
