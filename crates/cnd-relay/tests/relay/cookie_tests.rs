//! The port cookie of each provider never reaches the previewed server.

use tokio::net::TcpListener;

use crate::support::fixture::Fixture;
use crate::support::wire::{TestResult, head, reply};

#[tokio::test]
async fn drops_each_provider_port_cookie_and_keeps_app_cookies_in_order() -> TestResult {
    let target = TcpListener::bind(("127.0.0.1", 0)).await?;
    let port = target.local_addr()?.port();
    let served = tokio::spawn(async move {
        let (mut stream, _) = target.accept().await?;
        let incoming = head(&mut stream).await?;
        reply(&mut stream, "200 OK", "", "ready").await?;
        TestResult::Ok(incoming)
    });
    let relay = Fixture::new().await?;
    let result = relay
        .send(&format!(
            "{}Cookie: theme=dark; __Host-instabox_port_auth=ibp_secret; x_port_auth=kept\r\nCookie: _port_auth=secret; session=kept\r\nCookie: __Host-instabox_port_auth=ibp_again\r\n",
            relay.headers(port)
        ))
        .await?;
    assert!(result.starts_with("HTTP/1.1 200"), "{result}");
    let incoming = served.await??;
    let cookies: Vec<_> = incoming
        .lines()
        .filter_map(|line| line.split_once(':'))
        .filter(|(name, _)| name.eq_ignore_ascii_case("cookie"))
        .map(|(_, value)| value.trim().to_owned())
        .collect();
    assert_eq!(cookies, ["theme=dark; x_port_auth=kept", "session=kept"]);
    assert!(!incoming.contains("ibp_"), "{incoming}");
    Ok(())
}
