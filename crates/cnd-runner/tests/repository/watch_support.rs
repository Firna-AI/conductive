//! Folder permissions, event floods, and thread-local log capture for native watch tests.

#![allow(clippy::unwrap_used)]

use std::fmt::Debug;
use std::fs::{DirBuilder, Permissions};
use std::io::{self, ErrorKind};
use std::os::unix::fs::{DirBuilderExt, PermissionsExt};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

use rustix::io::Errno;
use rustix::thread::{CapabilitySet, CapabilitySets, capabilities, set_capabilities};
use tracing::field::{Field, Visit};
use tracing::span::{Attributes, Id, Record};
use tracing::{Event, Level, Metadata, Subscriber};

/// Restore access and the capabilities of the test thread before the temporary directory is
/// removed, even after a test fails.
pub(super) struct UnreadableFolder {
    path: PathBuf,
    capabilities: CapabilitySets,
}

impl UnreadableFolder {
    /// Create a folder with no permissions for the current test thread.
    /// The thread loses the capabilities that let root read any folder until the fixture drops.
    pub(super) fn create(path: PathBuf) -> Self {
        let folder = Self {
            path,
            capabilities: capabilities(None).unwrap(),
        };
        let mut restricted_capabilities = folder.capabilities;
        restricted_capabilities
            .effective
            .remove(CapabilitySet::DAC_OVERRIDE | CapabilitySet::DAC_READ_SEARCH);
        set_capabilities(None, restricted_capabilities).unwrap();
        DirBuilder::new().mode(0o000).create(&folder.path).unwrap();
        let access = std::fs::read_dir(&folder.path);
        assert!(
            access.is_err(),
            "the test user can read the mode-000 folder after its capabilities were restricted"
        );
        assert_eq!(access.unwrap_err().kind(), ErrorKind::PermissionDenied);
        folder
    }

    /// Return the path used to create the unreadable folder.
    pub(super) fn path(&self) -> &Path {
        &self.path
    }

    /// Change the mode of the folder, to repair it or to deny it again.
    pub(super) fn set_mode(&self, mode: u32) {
        std::fs::set_permissions(&self.path, Permissions::from_mode(mode)).unwrap();
    }
}

impl Drop for UnreadableFolder {
    fn drop(&mut self) {
        let _ = std::fs::set_permissions(&self.path, Permissions::from_mode(0o700));
        let _ = set_capabilities(None, self.capabilities);
    }
}

/// Change the mode of two files in turn until the event queue of the watch passes its limit.
/// Each change queues one `ATTRIB` event during the call, and two events in a row never
/// have the same name, so the kernel merges none. Events of writes do not count reliably:
/// a child process that another test forks can hold a file open past its close.
pub(super) fn overflow_the_event_queue(folder: &Path) {
    let limit = std::fs::read_to_string("/proc/sys/fs/inotify/max_queued_events").unwrap();
    let limit = limit.trim().parse::<usize>().unwrap();
    let files = [folder.join("a.txt"), folder.join("b.txt")];
    for file in &files {
        std::fs::write(file, b"event").unwrap();
    }
    for index in 0..=limit {
        std::fs::set_permissions(&files[index % 2], Permissions::from_mode(0o600)).unwrap();
    }
}

/// The warning for a folder that the watcher cannot read.
const SKIP_WARNING: &str = "The repository watcher skips a folder that it cannot read.";
/// The info line for a skipped folder that has its watch again.
const RECOVERY_INFO: &str = "The repository watcher watches the folder again.";

/// Record the fields of each warning and of each info line while this subscriber is active.
#[derive(Clone, Default)]
pub(super) struct WarningLog {
    warnings: Arc<Mutex<Vec<Fields>>>,
    infos: Arc<Mutex<Vec<Fields>>>,
}

impl WarningLog {
    /// Check that the only warning gives the expected folder and permission error.
    #[track_caller]
    pub(super) fn assert_one_for(&self, folder: &Path) {
        assert_eq!(
            self.warnings.lock().unwrap().clone(),
            [Fields::skip(folder)],
            "the watcher logs one warning with the unreadable folder and its permission error"
        );
    }

    /// Check the warnings in their order, each with its folder and the permission error.
    #[track_caller]
    pub(super) fn assert_for(&self, folders: &[&Path]) {
        let expected = folders
            .iter()
            .map(|folder| Fields::skip(folder))
            .collect::<Vec<_>>();
        assert_eq!(
            self.warnings.lock().unwrap().clone(),
            expected,
            "the watcher logs these warnings, each with its unreadable folder and its permission error"
        );
    }

    /// Check the info lines in their order, one for each folder that has its watch again.
    #[track_caller]
    pub(super) fn assert_recovered(&self, folders: &[&Path]) {
        let expected = folders
            .iter()
            .map(|folder| Fields {
                message: Some(RECOVERY_INFO.to_owned()),
                folder: Some(folder.display().to_string()),
                error: None,
            })
            .collect::<Vec<_>>();
        assert_eq!(
            self.infos.lock().unwrap().clone(),
            expected,
            "the watcher logs one info line for each skipped folder that has its watch again"
        );
    }
}

impl Subscriber for WarningLog {
    fn enabled(&self, metadata: &Metadata<'_>) -> bool {
        matches!(*metadata.level(), Level::WARN | Level::INFO)
    }

    fn new_span(&self, _: &Attributes<'_>) -> Id {
        Id::from_u64(1)
    }

    fn record(&self, _: &Id, _: &Record<'_>) {}
    fn record_follows_from(&self, _: &Id, _: &Id) {}
    fn enter(&self, _: &Id) {}
    fn exit(&self, _: &Id) {}

    fn event(&self, event: &Event<'_>) {
        let mut fields = Fields::default();
        event.record(&mut fields);
        let lines = match *event.metadata().level() {
            Level::WARN => &self.warnings,
            _ => &self.infos,
        };
        lines.lock().unwrap().push(fields);
    }
}

#[derive(Clone, Debug, Default, PartialEq, Eq)]
struct Fields {
    message: Option<String>,
    folder: Option<String>,
    error: Option<String>,
}

impl Fields {
    /// The warning for an unreadable folder, with the permission error.
    fn skip(folder: &Path) -> Self {
        let error = io::Error::from_raw_os_error(Errno::ACCESS.raw_os_error());
        Self {
            message: Some(SKIP_WARNING.to_owned()),
            folder: Some(folder.display().to_string()),
            error: Some(error.to_string()),
        }
    }

    fn record_field(&mut self, field: &Field, value: String) {
        match field.name() {
            "message" => self.message = Some(value),
            "folder" => self.folder = Some(value),
            "error" => self.error = Some(value),
            _ => {}
        }
    }
}

impl Visit for Fields {
    fn record_debug(&mut self, field: &Field, value: &dyn Debug) {
        self.record_field(field, format!("{value:?}"));
    }

    fn record_str(&mut self, field: &Field, value: &str) {
        self.record_field(field, value.to_owned());
    }
}
