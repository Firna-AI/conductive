//! Native recursive Linux watches, with folder retries and a reopen after a restore.

use std::collections::BTreeSet;
use std::mem::MaybeUninit;
use std::os::fd::OwnedFd;
use std::path::PathBuf;
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
use std::time::Duration;

use async_trait::async_trait;
use rustix::fs::inotify::{self, CreateFlags, ReadFlags};
use rustix::io::Errno;
use tokio::io::unix::AsyncFd;
use tokio::sync::watch;

use crate::error::{Error, ErrorResultExt, Result};

use super::boundary::{RepositoryWatch, WatchDriver};
use super::walk::Folders;

/// Linux watch and Tokio timing implementation.
/// The watches that one driver opens share its warned folders, so that a try of a failed
/// watch or a reopen after a restore does not warn again for the same folder.
#[derive(Default)]
pub struct LinuxWatchDriver {
    warned: Arc<Mutex<BTreeSet<PathBuf>>>,
}

struct LinuxWatch {
    fd: AsyncFd<OwnedFd>,
    root: PathBuf,
    folders: Mutex<Folders>,
    warned: Arc<Mutex<BTreeSet<PathBuf>>>,
    closed: watch::Sender<bool>,
}

struct NativeEvent {
    descriptor: i32,
    flags: ReadFlags,
    name: Option<PathBuf>,
}

/// Lock a mutex, and keep its data after a panic of another holder.
fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(PoisonError::into_inner)
}

fn drain(fd: &OwnedFd) -> Result<Vec<NativeEvent>> {
    let mut buffer = [MaybeUninit::uninit(); 65536];
    let mut reader = inotify::Reader::new(fd, &mut buffer);
    let mut events = vec![];
    loop {
        match reader.next() {
            Ok(event) => events.push(NativeEvent {
                descriptor: event.wd(),
                flags: event.events(),
                name: event
                    .file_name()
                    .map(|name| PathBuf::from(name.to_string_lossy().into_owned())),
            }),
            Err(Errno::AGAIN) => break,
            Err(error) => return Err(Error::internal(error)),
        }
    }
    Ok(events)
}

impl LinuxWatch {
    /// Watch each new folder of a batch, or the whole tree again after lost events.
    fn apply(&self, events: Vec<NativeEvent>) -> Result<()> {
        let mut folders = lock(&self.folders);
        let mut warned = lock(&self.warned);
        for event in events {
            if event.flags.contains(ReadFlags::QUEUE_OVERFLOW) {
                folders.add_tree(self.fd.get_ref(), &self.root, &mut warned)?;
            } else if event.flags.contains(ReadFlags::ISDIR)
                && event
                    .flags
                    .intersects(ReadFlags::CREATE | ReadFlags::MOVED_TO)
                && let Some(parent) = folders.folder(event.descriptor)
                && let Some(name) = event.name
            {
                let folder = parent.join(name);
                folders.add_tree(self.fd.get_ref(), &folder, &mut warned)?;
            }
            if event.flags.contains(ReadFlags::IGNORED) {
                folders.forget(event.descriptor);
            }
        }
        Ok(())
    }
}

#[async_trait]
impl RepositoryWatch for LinuxWatch {
    async fn changed(&self) -> Result<()> {
        let mut closed = self.closed.subscribe();
        if *closed.borrow() {
            return Err(Error::Disconnected);
        }
        loop {
            tokio::select! {
                biased;
                _ = async { let _ = closed.wait_for(|value| *value).await; } => return Err(Error::Disconnected),
                ready = self.fd.readable() => {
                    let mut ready = ready.internal()?;
                    let events = drain(self.fd.get_ref())?;
                    ready.clear_ready();
                    if events.is_empty() { continue; }
                    self.apply(events)?;
                    return Ok(());
                },
            }
        }
    }

    async fn close(&self) {
        self.closed.send_replace(true);
    }

    fn skipped(&self) -> bool {
        lock(&self.folders).has_skipped()
    }

    fn retry(&self) -> Result<bool> {
        let mut folders = lock(&self.folders);
        folders.retry(self.fd.get_ref(), &mut lock(&self.warned))
    }
}

#[async_trait]
impl WatchDriver for LinuxWatchDriver {
    async fn open(&self, root: PathBuf) -> Result<Arc<dyn RepositoryWatch>> {
        let fd = inotify::init(CreateFlags::NONBLOCK | CreateFlags::CLOEXEC).internal()?;
        let folders = Folders::open(&fd, &root, &mut lock(&self.warned))?;
        #[expect(
            deprecated,
            reason = "OwnedFd owns the descriptor throughout the AsyncFd lifetime"
        )]
        let fd = AsyncFd::new(fd).internal()?;
        Ok(Arc::new(LinuxWatch {
            fd,
            root,
            folders: Mutex::new(folders),
            warned: self.warned.clone(),
            closed: watch::channel(false).0,
        }))
    }
    async fn exists(&self, marker: PathBuf) -> bool {
        tokio::fs::metadata(marker).await.is_ok()
    }
    async fn delay(&self, duration: Duration) {
        tokio::time::sleep(duration).await;
    }
}
