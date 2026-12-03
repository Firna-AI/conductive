//! A started state-file replacement keeps its place after its caller is canceled.

#![allow(clippy::unwrap_used)]

use std::io;
use std::path::Path;
use std::sync::Arc;

use async_trait::async_trait;
use futures_util::poll;
use tokio::sync::{Notify, mpsc};
use tokio::task::JoinHandle;
use unimock::{MockFn, Unimock, matching};

use crate::disk_files::StateFiles;

use super::{AtomicDisk, Disk};

#[derive(Debug, PartialEq, Eq)]
enum ReplaceEvent {
    Start(String),
    End(String),
}

#[unimock::unimock(api = ReplaceMock)]
trait ReplaceWork: Send + Sync {
    fn start(&self, bytes: &[u8]) -> JoinHandle<()>;
}

struct SpawnedFiles(Unimock);

#[async_trait]
impl StateFiles for SpawnedFiles {
    async fn replace(&self, _: &Path, bytes: &[u8]) -> io::Result<()> {
        self.0.start(bytes).await.unwrap();
        Ok(())
    }

    async fn free_reserve(&self) -> io::Result<()> {
        self.0.free_reserve().await
    }
}

#[tokio::test]
async fn finishes_a_canceled_callers_save_before_starting_the_next_save() {
    let (events, mut observed) = mpsc::unbounded_channel();
    let release = Arc::new(Notify::new());
    let first_release = release.clone();
    let files = SpawnedFiles(Unimock::new(
        ReplaceMock::start
            .each_call(matching!(_))
            .answers_arc(Arc::new(move |_, bytes| {
                let name = String::from_utf8(bytes.to_vec()).unwrap();
                events.send(ReplaceEvent::Start(name.clone())).unwrap();
                let release = first_release.clone();
                let events = events.clone();
                tokio::spawn(async move {
                    if name == "first" {
                        release.notified().await;
                    }
                    events.send(ReplaceEvent::End(name)).unwrap();
                })
            })),
    ));
    let disk = AtomicDisk::with_files("runner-state.json".into(), Arc::new(files));

    let first_started = {
        let mut first = disk.write(b"first");
        assert!(poll!(&mut first).is_pending());
        observed.recv().await.unwrap()
    };

    let mut second = disk.write(b"second");
    assert!(poll!(&mut second).is_pending());
    release.notify_one();
    second.await.unwrap();

    assert_eq!(
        [
            first_started,
            observed.recv().await.unwrap(),
            observed.recv().await.unwrap(),
            observed.recv().await.unwrap(),
        ],
        [
            ReplaceEvent::Start("first".into()),
            ReplaceEvent::End("first".into()),
            ReplaceEvent::Start("second".into()),
            ReplaceEvent::End("second".into()),
        ],
        "state-file replaces must finish in order after a caller is canceled"
    );
}
