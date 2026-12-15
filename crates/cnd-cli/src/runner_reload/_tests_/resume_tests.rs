//! The memory resume command succeeds only when another process image of the runner connected.

use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};

use unimock::{MockFn, Unimock, matching};

use crate::runner_reload::client::RunnerClientMock;
use crate::runner_reload::error::Error;
use crate::runner_reload::messages::{RunnerReply, RunnerRequest};
use crate::runner_reload::resume::{ResumeClockMock, memory_resume};

fn accepted(image: &str) -> RunnerReply {
    RunnerReply::Accepted {
        image: image.into(),
    }
}

fn status(image: &str, connected: bool) -> RunnerReply {
    RunnerReply::Status {
        image: image.into(),
        connected,
    }
}

#[tokio::test]
async fn a_runner_without_the_socket_fails_at_once() {
    let effects = Unimock::new(
        RunnerClientMock::call
            .next_call(matching!(RunnerRequest::MemoryResume))
            .returns(Err(Error::internal_message("connection refused"))),
    );
    let result = memory_resume(&effects, &effects).await;
    assert!(matches!(result, Err(Error::Unavailable)), "{result:?}");
}

#[tokio::test]
async fn a_runner_that_cannot_read_its_settings_in_place_fails_at_once() {
    let effects = Unimock::new(
        RunnerClientMock::call
            .next_call(matching!(RunnerRequest::MemoryResume))
            .returns(Ok(RunnerReply::Unsupported)),
    );
    let result = memory_resume(&effects, &effects).await;
    assert!(matches!(result, Err(Error::Unsupported)), "{result:?}");
}

#[tokio::test]
async fn succeeds_only_when_another_process_image_reports_its_first_welcome() {
    let checks = Arc::new(AtomicUsize::new(0));
    let counted = checks.clone();
    let effects = Unimock::new((
        RunnerClientMock::call
            .next_call(matching!(RunnerRequest::MemoryResume))
            .returns(Ok(accepted("old"))),
        RunnerClientMock::call
            .next_call(matching!(RunnerRequest::Status))
            .returns(Err(Error::internal_message("no socket during the exec"))),
        RunnerClientMock::call
            .next_call(matching!(RunnerRequest::Status))
            .returns(Ok(status("old", true))),
        RunnerClientMock::call
            .next_call(matching!(RunnerRequest::Status))
            .returns(Ok(status("new", false))),
        RunnerClientMock::call
            .next_call(matching!(RunnerRequest::Status))
            .returns(Ok(status("new", true))),
        ResumeClockMock::expired
            .each_call(matching!())
            .returns(false),
        ResumeClockMock::pause
            .each_call(matching!())
            .answers_arc(Arc::new(move |_| {
                counted.fetch_add(1, Ordering::SeqCst);
            })),
    ));
    let result = memory_resume(&effects, &effects).await;
    assert!(matches!(result, Ok(())), "{result:?}");
    assert_eq!(checks.load(Ordering::SeqCst), 4);
}

#[tokio::test]
async fn fails_when_no_other_process_image_connects_before_the_limit() {
    let effects = Unimock::new((
        RunnerClientMock::call
            .next_call(matching!(RunnerRequest::MemoryResume))
            .returns(Ok(accepted("old"))),
        ResumeClockMock::expired
            .next_call(matching!())
            .returns(false),
        ResumeClockMock::pause.next_call(matching!()).returns(()),
        RunnerClientMock::call
            .next_call(matching!(RunnerRequest::Status))
            .returns(Ok(status("old", true))),
        ResumeClockMock::expired
            .next_call(matching!())
            .returns(true),
    ));
    let result = memory_resume(&effects, &effects).await;
    assert!(matches!(result, Err(Error::NotConnected)), "{result:?}");
}
