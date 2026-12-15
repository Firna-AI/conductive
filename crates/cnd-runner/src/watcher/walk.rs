//! Recursive inotify walks and the folders that one watch skipped.

use std::collections::{BTreeMap, BTreeSet};
use std::io::{self, ErrorKind};
use std::os::fd::OwnedFd;
use std::path::{Path, PathBuf};

use rustix::fs::inotify::{self, WatchFlags};

use crate::error::{Error, Result};

/// The watched folders of one watch, and the folders that it could not read.
#[derive(Default)]
pub(super) struct Folders {
    /// The folder of each watch descriptor.
    watched: BTreeMap<i32, PathBuf>,
    /// The folders that wait for a retry. The walk added nothing below them.
    skipped: BTreeSet<PathBuf>,
    /// A skipped folder left the skipped set with its watch since `retry` cleared this flag.
    recovered: bool,
}

/// What the walk did with one folder.
enum Visit {
    /// The folder has its watch, and its child folders wait in the walk.
    Watched,
    /// The walk adds nothing at or below the folder.
    Skipped,
}

/// Why the walk cannot use a path. Any other error fails the watch.
enum Gap {
    /// The path is gone, so nothing waits for a retry.
    Vanished,
    /// The runner cannot read the path, so the folder waits for a retry.
    Denied(io::Error),
}

/// Sort a walk error: the walk goes on after a vanished or a denied path.
#[track_caller]
fn gap(error: io::Error) -> Result<Gap> {
    match error.kind() {
        ErrorKind::NotFound | ErrorKind::NotADirectory => Ok(Gap::Vanished),
        ErrorKind::PermissionDenied => Ok(Gap::Denied(error)),
        _ => Err(Error::internal(error)),
    }
}

impl Folders {
    /// Walk a new watch from its root.
    /// Keep a shared warning only for a folder that this walk skipped,
    /// because the walk visited every folder that still exists and that it can reach.
    pub(super) fn open(fd: &OwnedFd, root: &Path, warned: &mut BTreeSet<PathBuf>) -> Result<Self> {
        let mut folders = Self::default();
        folders.add_tree(fd, root, warned)?;
        warned.retain(|folder| folders.skipped.contains(folder));
        Ok(folders)
    }

    /// Return the folder of a watch descriptor.
    pub(super) fn folder(&self, descriptor: i32) -> Option<&Path> {
        self.watched.get(&descriptor).map(PathBuf::as_path)
    }

    /// Forget the folder of a watch that the kernel removed.
    /// A skipped folder that is gone leaves the skipped set at its next retry.
    pub(super) fn forget(&mut self, descriptor: i32) {
        self.watched.remove(&descriptor);
    }

    /// Report whether a folder waits for a retry.
    pub(super) fn has_skipped(&self) -> bool {
        !self.skipped.is_empty()
    }

    /// Walk each skipped folder again. Return true when one of them got its watch back.
    /// A folder that a walk outside this retry brought back does not count.
    pub(super) fn retry(&mut self, fd: &OwnedFd, warned: &mut BTreeSet<PathBuf>) -> Result<bool> {
        self.recovered = false;
        for folder in self.skipped.clone() {
            if self.skipped.contains(&folder) {
                self.add_tree(fd, &folder, warned)?;
            }
        }
        Ok(self.recovered)
    }

    /// Watch a folder and each folder below it that the walk can read.
    pub(super) fn add_tree(
        &mut self,
        fd: &OwnedFd,
        root: &Path,
        warned: &mut BTreeSet<PathBuf>,
    ) -> Result<()> {
        let mut pending = vec![root.to_path_buf()];
        while let Some(folder) = pending.pop() {
            let siblings = pending.len();
            if let Visit::Skipped = self.add_folder(fd, &folder, warned, &mut pending)? {
                pending.truncate(siblings);
            }
        }
        Ok(())
    }

    /// Watch a folder before listing it so that inotify catches concurrent changes.
    /// The walk can skip a folder when it cannot watch or list it.
    /// It adds no further watches for a skipped folder or any folder below it.
    /// Any watch already in place stays, even if the folder loses access later.
    /// A skipped folder that the walk watches and lists sets the flag that `retry` returns.
    fn add_folder(
        &mut self,
        fd: &OwnedFd,
        folder: &Path,
        warned: &mut BTreeSet<PathBuf>,
        pending: &mut Vec<PathBuf>,
    ) -> Result<Visit> {
        let descriptor = match inotify::add_watch(
            fd,
            folder,
            WatchFlags::MODIFY
                | WatchFlags::ATTRIB
                | WatchFlags::CREATE
                | WatchFlags::DELETE
                | WatchFlags::DELETE_SELF
                | WatchFlags::MOVE_SELF
                | WatchFlags::MOVED_FROM
                | WatchFlags::MOVED_TO
                | WatchFlags::CLOSE_WRITE
                | WatchFlags::ONLYDIR
                | WatchFlags::DONT_FOLLOW,
        ) {
            Ok(descriptor) => descriptor,
            Err(error) => return Ok(self.skip(folder, gap(error.into())?, None, warned)),
        };
        let had_watch = self.watched.insert(descriptor, folder.to_owned()).is_some();
        let entries = match std::fs::read_dir(folder) {
            Ok(entries) => entries,
            Err(error) => return Ok(self.skip(folder, gap(error)?, Some(had_watch), warned)),
        };
        for entry in entries {
            let entry = match entry {
                Ok(entry) => entry,
                Err(error) => return Ok(self.skip(folder, gap(error)?, Some(had_watch), warned)),
            };
            match entry.file_type() {
                Ok(kind) if kind.is_dir() => pending.push(entry.path()),
                Ok(_) => {}
                Err(error) => match gap(error)? {
                    Gap::Vanished => {}
                    denied => return Ok(self.skip(folder, denied, Some(had_watch), warned)),
                },
            }
        }
        if self.skipped.remove(folder) {
            self.recovered = true;
        }
        if warned.remove(folder) {
            tracing::info!(folder = %folder.display(), "The repository watcher watches the folder again.");
        }
        Ok(Visit::Watched)
    }

    /// Record a folder that the walk cannot use.
    /// Warn once for a denied folder until it gets its watch, but not for a folder that kept
    /// a watch from before this walk. `had_watch` is None when the kernel refused the watch.
    /// Only then the walk looks among the watched folders, and only for a new skip.
    fn skip(
        &mut self,
        folder: &Path,
        gap: Gap,
        had_watch: Option<bool>,
        warned: &mut BTreeSet<PathBuf>,
    ) -> Visit {
        match gap {
            Gap::Vanished => {
                self.skipped.remove(folder);
                warned.remove(folder);
            }
            Gap::Denied(error) => {
                if self.skipped.insert(folder.to_owned())
                    && !had_watch
                        .unwrap_or_else(|| self.watched.values().any(|path| path == folder))
                    && warned.insert(folder.to_owned())
                {
                    tracing::warn!(folder = %folder.display(), %error, "The repository watcher skips a folder that it cannot read.");
                }
            }
        }
        Visit::Skipped
    }
}
