//! Recursive repository watches, their retries, and one-shot restore-marker refresh.

pub mod boundary;
pub mod linux;
mod monitor;
mod reports;
pub mod service;
mod walk;
