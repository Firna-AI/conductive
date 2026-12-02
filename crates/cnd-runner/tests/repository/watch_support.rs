//! Folder permissions and thread-local warning capture for native watch tests.

#![allow(clippy::unwrap_used)]

use std::fmt::Debug;
use std::fs::{DirBuilder, Permissions};
use std::io::ErrorKind;
use std::os::unix::fs::{DirBuilderExt, PermissionsExt};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

use tracing::field::{Field, Visit};
use tracing::span::{Attributes, Id, Record};
use tracing::{Event, Level, Metadata, Subscriber};

/// Restore access before the temporary directory is removed, even after a test fails.
pub(super) struct UnreadableFolder(PathBuf);

impl UnreadableFolder {
    /// Create a folder with no permissions. Skip if the test user can still read it.
    pub(super) fn create(path: PathBuf) -> Option<Self> {
        DirBuilder::new().mode(0o000).create(&path).unwrap();
        let folder = Self(path);
        let access = std::fs::read_dir(&folder.0);
        if access.is_ok() {
            eprintln!("Skipping watcher test because the test user can read the mode-000 folder.");
            return None;
        }
        assert_eq!(access.unwrap_err().kind(), ErrorKind::PermissionDenied);
        Some(folder)
    }

    /// Return the path used to create the unreadable folder.
    pub(super) fn path(&self) -> &Path {
        &self.0
    }
}

impl Drop for UnreadableFolder {
    fn drop(&mut self) {
        let _ = std::fs::set_permissions(&self.0, Permissions::from_mode(0o700));
    }
}

/// Record the folder field of every warning while the test installs this subscriber.
#[derive(Clone, Default)]
pub(super) struct WarningLog(Arc<Mutex<Vec<Option<String>>>>);

impl WarningLog {
    /// Check that the only warning names the expected folder.
    #[track_caller]
    pub(super) fn assert_one_for(&self, folder: &Path) {
        let folders = self.0.lock().unwrap().clone();
        assert_eq!(
            folders,
            [Some(folder.display().to_string())],
            "the watcher logs one warning for the unreadable folder"
        );
    }
}

impl Subscriber for WarningLog {
    fn enabled(&self, metadata: &Metadata<'_>) -> bool {
        *metadata.level() == Level::WARN
    }

    fn new_span(&self, _: &Attributes<'_>) -> Id {
        Id::from_u64(1)
    }

    fn record(&self, _: &Id, _: &Record<'_>) {}
    fn record_follows_from(&self, _: &Id, _: &Id) {}
    fn enter(&self, _: &Id) {}
    fn exit(&self, _: &Id) {}

    fn event(&self, event: &Event<'_>) {
        let mut folder = FolderField::default();
        event.record(&mut folder);
        self.0.lock().unwrap().push(folder.0);
    }
}

#[derive(Default)]
struct FolderField(Option<String>);

impl Visit for FolderField {
    fn record_debug(&mut self, field: &Field, value: &dyn Debug) {
        if field.name() == "folder" {
            self.0 = Some(format!("{value:?}"));
        }
    }

    fn record_str(&mut self, field: &Field, value: &str) {
        if field.name() == "folder" {
            self.0 = Some(value.to_owned());
        }
    }
}
