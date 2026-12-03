//! Injectable time for event dates, connection limits, and retries.

use std::time::{Duration, SystemTime, UNIX_EPOCH};

use async_trait::async_trait;
use tokio::time::Instant;

use crate::error::{Error, ErrorResultExt, Result};

/// The runner's clock and retry scheduler.
#[cfg_attr(test, unimock::unimock(api = ClockMock))]
#[async_trait]
pub trait Clock: Send + Sync {
    /// Unix milliseconds for an event or recovered turn.
    fn now(&self) -> Result<i64>;
    /// Monotonic time for idle intervals, independent of event date corrections.
    fn monotonic(&self) -> Instant {
        Instant::now()
    }
    /// Wait one second before reconnecting.
    async fn reconnect_delay(&self);
    /// Allow 30 seconds for connect and hello, doubled for each stall, up to 4 minutes.
    async fn connect_limit(&self, stalls: u32) {
        tokio::time::sleep(handshake_limit(30, stalls)).await;
    }
    /// Allow 60 seconds after hello for welcome, doubled for each stall, up to 4 minutes.
    async fn welcome_limit(&self, stalls: u32) {
        tokio::time::sleep(handshake_limit(60, stalls)).await;
    }
    /// Wait 30 seconds before the next WebSocket Ping.
    async fn ping_delay(&self) {
        tokio::time::sleep(Duration::from_secs(30)).await;
    }
    /// Wait 90 seconds without an incoming frame to check for silence.
    async fn silence_limit(&self) {
        tokio::time::sleep(Duration::from_secs(90)).await;
    }
    /// Allow 5 seconds for the socket to close.
    async fn close_limit(&self) {
        tokio::time::sleep(Duration::from_secs(5)).await;
    }
    /// Wait one minute before the next local idle-update check.
    async fn update_delay(&self) {
        tokio::time::sleep(Duration::from_secs(60)).await;
    }
    /// Wait one second before a waiting repository move checks the turns again.
    async fn move_delay(&self) {
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    /// Wait for an independent service observation without changing other timers.
    async fn service_delay(&self) {
        tokio::time::sleep(Duration::from_secs(2)).await;
    }
}

fn handshake_limit(initial_seconds: u64, stalls: u32) -> Duration {
    let seconds = initial_seconds.saturating_mul(2_u64.saturating_pow(stalls));
    Duration::from_secs(seconds.min(240))
}

/// System time and Tokio's cancellable scheduler.
pub struct SystemClock;

#[async_trait]
impl Clock for SystemClock {
    fn now(&self) -> Result<i64> {
        let elapsed = SystemTime::now().duration_since(UNIX_EPOCH).internal()?;
        let millis = i64::try_from(elapsed.as_millis()).internal()?;
        if millis > 9_007_199_254_740_991 {
            return Err(Error::InvalidNumber);
        }
        Ok(millis)
    }

    async fn reconnect_delay(&self) {
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
}
