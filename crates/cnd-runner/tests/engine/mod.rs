//! Session, output, restart, and cancellation integration tests.

mod background_notice_tests;
mod background_tests;
mod busy_tests;
mod failure_tests;
mod helpers;
mod input_tests;
mod lifecycle_tests;
mod notice_failure_tests;
mod notice_tests;
mod repository;
mod stop_tests;
mod support;
mod tool_end_tests;

mod helper_process_tests;
mod helper_repair_tests;
mod release_repairs;

mod builders;
mod memory;

mod held_store;
mod pending_tests;

mod skills;
mod skills_tests;
