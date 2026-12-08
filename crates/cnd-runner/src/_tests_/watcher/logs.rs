//! Capture the warnings and the info lines of the watch service on the test thread.

use std::fmt::Debug;
use std::sync::{Arc, Mutex};

use tracing::field::{Field, Visit};
use tracing::span::{Attributes, Id, Record};
use tracing::{Event, Level, Metadata, Subscriber};

use crate::error::Error;

/// One captured log line. The tests build the expected lines with the constructors below.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct Line {
    level: Level,
    message: String,
    error: Option<String>,
}

impl Line {
    /// The warning when the watch fails, with its error.
    pub(super) fn unavailable(error: &Error) -> Self {
        Self {
            level: Level::WARN,
            message: "The repository watcher is unavailable.".into(),
            error: Some(error.to_string()),
        }
    }

    /// The info line when the watch works again after it failed.
    pub(super) fn works_again() -> Self {
        Self {
            level: Level::INFO,
            message: "The repository watcher works again.".into(),
            error: None,
        }
    }
}

/// Record each warning and info line while this subscriber is the default of the test thread.
/// The paused-clock tests run the service tasks on that thread too.
#[derive(Clone, Default)]
pub(super) struct Logs(Arc<Mutex<Vec<Line>>>);

impl Logs {
    /// Return the lines in the order of their events.
    pub(super) fn lines(&self) -> Vec<Line> {
        self.0.lock().unwrap().clone()
    }
}

impl Subscriber for Logs {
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
        let mut line = Line {
            level: *event.metadata().level(),
            message: String::new(),
            error: None,
        };
        event.record(&mut line);
        self.0.lock().unwrap().push(line);
    }
}

impl Visit for Line {
    fn record_debug(&mut self, field: &Field, value: &dyn Debug) {
        match field.name() {
            "message" => self.message = format!("{value:?}"),
            "error" => self.error = Some(format!("{value:?}")),
            _ => {}
        }
    }
}
