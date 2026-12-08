//! Warnings for missing or malformed workspace context.

#![allow(clippy::unwrap_used)]

use std::sync::{Arc, Mutex};

use cnd_runner_interface::agents::Agent;
use tracing::field::{Field, Visit};
use tracing::span::{Attributes, Id, Record};
use tracing::{Event, Level, Metadata, Subscriber};

use crate::error::Result;

use super::{configured, instructions, settings};

#[derive(Clone, Default)]
struct Warnings(Arc<Mutex<Vec<String>>>);

#[derive(Default)]
struct Message(String);

impl Visit for Message {
    fn record_debug(&mut self, field: &Field, value: &dyn std::fmt::Debug) {
        if field.name() == "message" {
            self.0 = format!("{value:?}");
        }
    }
}

impl Subscriber for Warnings {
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
        let mut message = Message::default();
        event.record(&mut message);
        self.0.lock().unwrap().push(message.0);
    }
}

#[test]
fn warns_once_and_omits_missing_or_malformed_context() -> Result<()> {
    for (key, value) in [
        ("CONDUCTIVE_WORKSPACE_LINK", None),
        ("CONDUCTIVE_WORKSPACE_DEPTH", None),
        ("CONDUCTIVE_WORKSPACE_MAX_DEPTH", None),
        ("CONDUCTIVE_WORKSPACE_LINK", Some("not-a-link")),
        ("CONDUCTIVE_WORKSPACE_LINK", Some("file:///private/path")),
        ("CONDUCTIVE_WORKSPACE_DEPTH", Some("1.0")),
        ("CONDUCTIVE_WORKSPACE_DEPTH", Some("-1")),
        ("CONDUCTIVE_WORKSPACE_DEPTH", Some("+1")),
        ("CONDUCTIVE_WORKSPACE_DEPTH", Some("4")),
        ("CONDUCTIVE_WORKSPACE_MAX_DEPTH", Some("0")),
        ("CONDUCTIVE_WORKSPACE_MAX_DEPTH", Some("not-a-depth")),
        ("CONDUCTIVE_PARENT_WORKSPACE_ID", None),
        ("CONDUCTIVE_PARENT_WORKSPACE_ID", Some(" ")),
        ("CONDUCTIVE_PARENT_WORKSPACE_LINK", None),
        ("CONDUCTIVE_PARENT_WORKSPACE_LINK", Some("bad-parent-link")),
    ] {
        let mut env = configured("1");
        match value {
            Some(value) => {
                env.insert(key.into(), value.into());
            }
            None => {
                env.remove(key);
            }
        }
        let warnings = Warnings::default();
        let result = tracing::subscriber::with_default(warnings.clone(), || {
            instructions(&env, &Agent::Codex)
        });
        assert_eq!(result?, Vec::<String>::new(), "{key}: {value:?}");
        assert_eq!(
            *warnings.0.lock().unwrap(),
            vec!["The workspace tree context is unavailable. Agent instructions will omit it."],
            "{key}: {value:?}"
        );
    }
    let warnings = Warnings::default();
    let result = tracing::subscriber::with_default(warnings.clone(), || {
        instructions(&settings(), &Agent::Codex)
    });
    assert_eq!(result?, Vec::<String>::new());
    assert_eq!(warnings.0.lock().unwrap().len(), 1);
    Ok(())
}
