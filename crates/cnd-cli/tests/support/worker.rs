//! Loopback HTTP helpers for executable tests of workspace tools.

use serde_json::Value;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpStream;

use cnd_tools::error::{Error, ErrorResultExt, Result};

pub(super) async fn request(stream: &mut TcpStream) -> Result<(String, Vec<u8>)> {
    let mut bytes = Vec::new();
    let mut buffer = [0; 4096];
    let boundary = loop {
        let length = stream.read(&mut buffer).await.internal()?;
        if length == 0 {
            return Err(Error::Reply { mac: false });
        }
        bytes.extend_from_slice(&buffer[..length]);
        if let Some(index) = bytes.windows(4).position(|part| part == b"\r\n\r\n") {
            break index + 4;
        }
    };
    let headers = String::from_utf8(bytes[..boundary].to_vec()).internal()?;
    let length = header(&headers, "content-length")
        .and_then(|value| value.parse::<usize>().ok())
        .unwrap_or(0);
    while bytes.len() - boundary < length {
        let read = stream.read(&mut buffer).await.internal()?;
        if read == 0 {
            return Err(Error::Reply { mac: false });
        }
        bytes.extend_from_slice(&buffer[..read]);
    }
    Ok((headers, bytes[boundary..boundary + length].to_vec()))
}

pub(super) fn header<'a>(headers: &'a str, key: &str) -> Option<&'a str> {
    headers.lines().find_map(|line| {
        let (name, value) = line.split_once(':')?;
        name.eq_ignore_ascii_case(key).then(|| value.trim())
    })
}

pub(super) async fn respond(stream: &mut TcpStream, status: &str, response: Value) -> Result<()> {
    let body = response.to_string();
    let reply = format!(
        "HTTP/1.1 {status}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    stream.write_all(reply.as_bytes()).await.internal()?;
    Ok(())
}
