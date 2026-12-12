//! A provider proxy that names its loopback address in `Host` sends the public name in
//! `X-Forwarded-Host`, as the Instabox port proxy does.

use std::sync::Arc;

use tokio::net::TcpListener;

use crate::support::fixture::Fixture;
use crate::support::ingress::TestIngress;
use crate::support::wire::{TestResult, head, reply};

const LABEL: &str = "agrfljgf56auo6bfo6jmgauzgu";

fn request(host: &str, forwarded: &[&str], target: u16) -> String {
    let forwarded: String = forwarded
        .iter()
        .map(|name| format!("X-Forwarded-Host: {name}\r\n"))
        .collect();
    format!("Host: {host}\r\n{forwarded}X-Conductive-Preview-Port: {target}\r\n")
}

#[tokio::test]
async fn accepts_the_forwarded_alias_only_with_the_loopback_host_of_a_listed_domain() -> TestResult
{
    let target = TcpListener::bind(("127.0.0.1", 0)).await?;
    let port = target.local_addr()?.port();
    let served = tokio::spawn(async move {
        let (mut stream, _) = target.accept().await?;
        let incoming = head(&mut stream).await?;
        reply(&mut stream, "200 OK", "", "app response").await?;
        TestResult::Ok(incoming.to_lowercase())
    });
    let identity = Arc::new(TestIngress::with_domain(LABEL, "instabox.tech"));
    let relay = Fixture::with_ingress(identity.clone()).await?;
    identity.alias(relay.port, relay.port);
    let public = format!("{}-{LABEL}.instabox.tech", relay.port);
    let loopback = format!("127.0.0.1:{}", relay.port);
    let answer = relay.send(&request(&loopback, &[&public], port)).await?;
    assert!(answer.starts_with("HTTP/1.1 200"), "{answer}");
    assert!(answer.ends_with("app response"));
    let local = format!("localhost:{}", relay.port);
    let other = format!("{}-other.instabox.tech", relay.port);
    for (host, forwarded) in [
        (loopback.as_str(), vec![]),
        (loopback.as_str(), vec![other.as_str()]),
        (loopback.as_str(), vec![public.as_str(), public.as_str()]),
        (local.as_str(), vec![public.as_str()]),
        ("evil.example", vec![public.as_str()]),
    ] {
        let answer = relay.send(&request(host, &forwarded, port)).await?;
        assert!(
            answer.starts_with("HTTP/1.1 403"),
            "{host} {forwarded:?}: {answer}"
        );
    }
    let unlisted = Arc::new(TestIngress::with_domain(LABEL, "eu.e2b.test"));
    let exact = Fixture::with_ingress(unlisted.clone()).await?;
    unlisted.alias(exact.port, exact.port);
    let answer = exact
        .send(&request(
            &format!("127.0.0.1:{}", exact.port),
            &[&format!("{}-{LABEL}.eu.e2b.test", exact.port)],
            port,
        ))
        .await?;
    assert!(answer.starts_with("HTTP/1.1 403"), "{answer}");
    let incoming = served.await??;
    assert!(
        incoming.contains(&format!("host: localhost:{port}\r\n")),
        "{incoming}"
    );
    assert!(!incoming.contains("x-forwarded-"), "{incoming}");
    Ok(())
}
