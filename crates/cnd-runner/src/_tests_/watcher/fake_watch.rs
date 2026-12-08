//! A fake repository watch: events from a channel, and skipped-folder answers from shared state.

use std::collections::VecDeque;
use std::future::pending;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};

use async_trait::async_trait;
use futures_util::future::BoxFuture;
use tokio::sync::mpsc;
use unimock::{MockFn, Unimock, matching};

use crate::error::Result;
use crate::watcher::boundary::RepositoryWatch;

#[unimock::unimock(api = EventsMock)]
trait Events: Send + Sync {
    fn next(&self) -> BoxFuture<'static, Result<()>>;
    fn closed(&self);
}

/// A fake watch. Unimock answers its events and its close. State that the test sets through
/// its `WatchHandle` answers its retry methods, because unimock fails a mock that no call uses.
struct Watch {
    events: Unimock,
    skipped: Arc<AtomicBool>,
    retries: Arc<AtomicUsize>,
    retry_results: Arc<Mutex<VecDeque<Result<bool>>>>,
}

#[async_trait]
impl RepositoryWatch for Watch {
    async fn changed(&self) -> Result<()> {
        Events::next(&self.events).await
    }
    async fn close(&self) {
        Events::closed(&self.events);
    }
    fn skipped(&self) -> bool {
        self.skipped.load(Ordering::SeqCst)
    }
    fn retry(&self) -> Result<bool> {
        self.retries.fetch_add(1, Ordering::SeqCst);
        let result = self
            .retry_results
            .lock()
            .unwrap()
            .pop_front()
            .unwrap_or(Ok(false));
        if matches!(result, Ok(true)) {
            self.skipped.store(false, Ordering::SeqCst);
        }
        result
    }
}

/// A fake watch with the channel of its events, its retry answers, and its counters.
pub(super) struct WatchHandle {
    pub(super) watch: Arc<dyn RepositoryWatch>,
    pub(super) events: mpsc::UnboundedSender<Result<()>>,
    pub(super) skipped: Arc<AtomicBool>,
    pub(super) retries: Arc<AtomicUsize>,
    pub(super) retry_results: Arc<Mutex<VecDeque<Result<bool>>>>,
    pub(super) closes: Arc<AtomicUsize>,
}

/// Create a fake watch. A closed event channel makes `changed` wait forever.
/// A retry with no queued result recovers nothing.
pub(super) fn watch_handle() -> WatchHandle {
    let (events, receiver) = mpsc::unbounded_channel();
    let receiver = Arc::new(tokio::sync::Mutex::new(receiver));
    let closes = Arc::new(AtomicUsize::new(0));
    let skipped = Arc::new(AtomicBool::new(false));
    let retries = Arc::new(AtomicUsize::new(0));
    let retry_results = Arc::new(Mutex::new(VecDeque::new()));
    let watch: Arc<dyn RepositoryWatch> = Arc::new(Watch {
        events: Unimock::new((
            EventsMock::next
                .each_call(matching!())
                .answers_arc(Arc::new(move |_| {
                    let receiver = receiver.clone();
                    Box::pin(async move {
                        match receiver.lock().await.recv().await {
                            Some(event) => event,
                            None => pending().await,
                        }
                    })
                })),
            EventsMock::closed.each_call(matching!()).answers_arc({
                let closes = closes.clone();
                Arc::new(move |_| {
                    closes.fetch_add(1, Ordering::SeqCst);
                })
            }),
        )),
        skipped: skipped.clone(),
        retries: retries.clone(),
        retry_results: retry_results.clone(),
    });
    WatchHandle {
        watch,
        events,
        skipped,
        retries,
        retry_results,
        closes,
    }
}
