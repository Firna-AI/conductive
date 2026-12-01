//! Report completion preserves received commands and releases sends before close.

mod support;

#[path = "deadlock_tests.rs"]
mod deadlock_tests;
#[path = "receive_tests.rs"]
mod receive_tests;
