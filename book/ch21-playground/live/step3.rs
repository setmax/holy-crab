use std::io::{BufRead, BufReader, Read};

const REQUEST: &[u8] = b"GET / HTTP/1.1\r\nHost: localhost\r\n\r\n";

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

fn main() {
    for line in ["GET / HTTP/1.1", "GET /nothing HTTP/1.1"] {
        let (status, body) = route(line);
        println!("{:?}", response(status, body));
    }
}
