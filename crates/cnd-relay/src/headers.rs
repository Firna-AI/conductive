//! Host and target validation, hop headers, and removal of each provider's port cookie.

use hyper::{
    HeaderMap, StatusCode,
    header::{CONNECTION, COOKIE, HOST, HeaderValue},
};

use crate::ingress::IngressIdentity;
use crate::ingress_config::configuration;

pub(crate) const MARK: &str = "x-conductive-relay";
pub(crate) const PORT: &str = "x-conductive-preview-port";
const FORWARDED_HOST: &str = "x-forwarded-host";

pub(crate) fn target(
    headers: &HeaderMap,
    relay_port: u16,
    ingress: &IngressIdentity,
) -> Result<u16, StatusCode> {
    let host = headers
        .get(HOST)
        .and_then(|h| h.to_str().ok())
        .unwrap_or_default();
    let suffix = format!("-{relay_port}.on.boat.dev");
    let alias = match ingress {
        IngressIdentity::Current(identity) => {
            identity.aliases.get(&relay_port.to_string()).copied()
        }
        _ => None,
    };
    let private = match ingress {
        IngressIdentity::Missing => host.strip_suffix(&suffix).is_some_and(|prefix| {
            !prefix.is_empty()
                && prefix
                    .bytes()
                    .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-')
        }),
        IngressIdentity::Untrusted => false,
        IngressIdentity::Current(identity) => alias.is_some_and(|alias| {
            let public = format!("{alias}-{}.{}", identity.sandbox_id, identity.domain);
            alias != 0
                && headers.get_all(HOST).iter().count() == 1
                && (host == public
                    || forwarded_public_host(headers, &identity.domain, host, relay_port, &public))
        }),
    };
    if !private {
        return Err(StatusCode::FORBIDDEN);
    }
    let mut values = headers.get_all(PORT).iter();
    let value = values
        .next()
        .and_then(|h| h.to_str().ok())
        .unwrap_or_default();
    if values.next().is_some() || value.is_empty() || !value.bytes().all(|c| c.is_ascii_digit()) {
        return Err(StatusCode::BAD_REQUEST);
    }
    match value.parse::<u16>() {
        Ok(port) if port != 0 && port != 7682 && port != relay_port && Some(port) != alias => {
            Ok(port)
        }
        _ => Err(StatusCode::BAD_REQUEST),
    }
}

/// A listed provider's port proxy names its loopback address in `Host` and the public name of
/// the port in one `X-Forwarded-Host` header. A DNS-rebinding page cannot send that `Host`.
fn forwarded_public_host(
    headers: &HeaderMap,
    domain: &str,
    host: &str,
    relay_port: u16,
    public: &str,
) -> bool {
    let mut values = headers.get_all(FORWARDED_HOST).iter();
    configuration().is_some_and(|config| config.forwarded_host_domains.iter().any(|d| d == domain))
        && host == format!("127.0.0.1:{relay_port}")
        && values.next().and_then(|value| value.to_str().ok()) == Some(public)
        && values.next().is_none()
}

fn forwarded(headers: &HeaderMap) -> HeaderMap {
    let mut result = headers.clone();
    for value in headers.get_all(CONNECTION) {
        if let Ok(value) = value.to_str() {
            for name in value.split(',').map(str::trim) {
                result.remove(name);
            }
        }
    }
    for name in [
        "connection",
        "keep-alive",
        "proxy-authenticate",
        "proxy-authorization",
        "proxy-connection",
        "te",
        "trailer",
        "transfer-encoding",
        "upgrade",
    ] {
        result.remove(name);
    }
    result
}

pub(crate) fn request(headers: &HeaderMap, port: u16) -> HeaderMap {
    let mut result = forwarded(headers);
    let removed: Vec<_> = result
        .keys()
        .filter(|name| {
            *name == HOST
                || *name == PORT
                || *name == "forwarded"
                || configuration().is_some_and(|config| {
                    config
                        .private_headers
                        .values()
                        .any(|private| name.as_str() == private)
                })
                || name.as_str().starts_with("x-forwarded-")
        })
        .cloned()
        .collect();
    for name in removed {
        result.remove(name);
    }
    result.insert(
        HOST,
        HeaderValue::from_str(&format!("localhost:{port}"))
            .unwrap_or_else(|_| HeaderValue::from_static("localhost")),
    );
    let cookies: Vec<_> = result.get_all(COOKIE).iter().cloned().collect();
    result.remove(COOKIE);
    for value in &cookies {
        if let Ok(value) = value.to_str() {
            let cookie = value
                .split(';')
                .map(str::trim)
                .filter(|pair| !port_cookie(pair.split('=').next().unwrap_or_default().trim()))
                .collect::<Vec<_>>()
                .join("; ");
            if !cookie.is_empty()
                && let Ok(value) = HeaderValue::from_str(&cookie)
            {
                result.append(COOKIE, value);
            }
        }
    }
    result
}

fn port_cookie(name: &str) -> bool {
    configuration().is_some_and(|config| config.port_cookies.values().any(|cookie| cookie == name))
}

pub(crate) fn response(headers: &HeaderMap) -> HeaderMap {
    let mut result = forwarded(headers);
    result.insert(MARK, HeaderValue::from_static("1"));
    result
}
