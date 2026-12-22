use std::io::{BufRead, BufReader, Read};

const REQUEST: &[u8] = b"GET / HTTP/1.1\r\nHost: localhost\r\n\r\n";

fn request_line(stream: &mut impl Read) -> String {
    let reader = BufReader::new(stream);
    match reader.lines().next() {
        Some(Ok(line)) => line,
        _ => String::new(), // the stream ended before a line came
    }
}

fn main() {
    let mut stream = REQUEST;
    let line = request_line(&mut stream);
    println!("Request line: {line}");
}
