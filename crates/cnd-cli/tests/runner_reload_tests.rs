//! The memory resume client and the runner socket over a real Unix socket.

use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::Duration;

use cnd_cli::runner_reload::client::{RunnerClient, UnixRunnerClient};
use cnd_cli::runner_reload::error::Error;
use cnd_cli::runner_reload::messages::{REQUEST_LIMIT, RunnerReply, RunnerRequest};
use cnd_cli::runner_reload::server::{RunnerAnswers, UnixRunnerSocket};
use cnd_cli::runner_reload::stop::RunnerStop;
use cnd_runner::startup_log::{ProcessStartupLog, StartupLog};
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::UnixStream;
use tokio::sync::watch;
use tokio::time::Instant;

type Failure = Box<dyn std::error::Error>;

type TestResult = Result<(), Failure>;

struct Runner {
    path: PathBuf,
    startup: Arc<ProcessStartupLog>,
    stop: Arc<RunnerStop>,
    shutdown: watch::Receiver<bool>,
}

async fn serve(folder: &Path, relaunch: bool) -> Result<Runner, Failure> {
    let path = folder.join("runner/control.sock");
    let startup = Arc::new(ProcessStartupLog::new(Instant::now()));
    let (stop, shutdown) = RunnerStop::channel();
    let answers = RunnerAnswers {
        image: "image-a".into(),
        startup: startup.clone(),
        stop: stop.clone(),
        relaunch,
    };
    let socket = UnixRunnerSocket::bind(path.clone(), answers).await?;
    tokio::spawn(socket.serve(shutdown.clone()));
    Ok(Runner {
        path,
        startup,
        stop,
        shutdown,
    })
}

/// Send one raw line on a new connection, and read the one reply.
async fn send_line(path: &Path, line: &[u8]) -> Result<RunnerReply, Failure> {
    let mut stream = UnixStream::connect(path).await?;
    stream.write_all(line).await?;
    let mut reply = String::new();
    BufReader::new(stream).read_line(&mut reply).await?;
    Ok(serde_json::from_str(&reply)?)
}

#[tokio::test]
async fn status_reports_the_first_welcome_and_an_accepted_memory_resume_stops_the_round()
-> TestResult {
    let folder = tempfile::tempdir()?;
    let mut runner = serve(folder.path(), true).await?;
    let client = UnixRunnerClient {
        path: runner.path.clone(),
    };
    let before = RunnerReply::Status {
        image: "image-a".into(),
        connected: false,
    };
    assert_eq!(client.call(RunnerRequest::Status).await?, before);
    runner.startup.welcomed();
    let after = RunnerReply::Status {
        image: "image-a".into(),
        connected: true,
    };
    assert_eq!(client.call(RunnerRequest::Status).await?, after);
    assert!(!*runner.shutdown.borrow());
    let accepted = RunnerReply::Accepted {
        image: "image-a".into(),
    };
    assert_eq!(client.call(RunnerRequest::MemoryResume).await?, accepted);
    let stopped = runner.shutdown.wait_for(|stopped| *stopped);
    tokio::time::timeout(Duration::from_secs(10), stopped).await??;
    assert!(runner.stop.relaunch());
    Ok(())
}

#[tokio::test]
async fn a_runner_without_a_launcher_refuses_a_memory_resume_an_unknown_request_and_a_long_line()
-> TestResult {
    let folder = tempfile::tempdir()?;
    let runner = serve(folder.path(), false).await?;
    let client = UnixRunnerClient {
        path: runner.path.clone(),
    };
    let refused = client.call(RunnerRequest::MemoryResume).await?;
    assert_eq!(refused, RunnerReply::Unsupported);
    let unknown = send_line(&runner.path, b"{\"kind\":\"later\"}\n").await?;
    assert_eq!(unknown, RunnerReply::Unsupported, "unknown request");
    let mut long = vec![b' '; usize::try_from(REQUEST_LIMIT)?];
    long.extend(serde_json::to_vec(&RunnerRequest::Status)?);
    long.push(b'\n');
    let cut = send_line(&runner.path, &long).await?;
    assert_eq!(cut, RunnerReply::Unsupported, "line longer than the limit");
    assert!(!*runner.shutdown.borrow());
    assert!(!runner.stop.relaunch());
    Ok(())
}

#[tokio::test]
async fn binding_replaces_a_socket_file_that_no_runner_answers_on_and_refuses_a_live_one()
-> TestResult {
    let folder = tempfile::tempdir()?;
    let stale = folder.path().join("runner/control.sock");
    std::fs::create_dir_all(folder.path().join("runner"))?;
    {
        let _earlier_image = std::os::unix::net::UnixListener::bind(&stale)?;
    }
    assert!(stale.exists());
    let runner = serve(folder.path(), true).await?;
    let client = UnixRunnerClient {
        path: runner.path.clone(),
    };
    let status = RunnerReply::Status {
        image: "image-a".into(),
        connected: false,
    };
    assert_eq!(client.call(RunnerRequest::Status).await?, status);
    let (stop, _shutdown) = RunnerStop::channel();
    let second = RunnerAnswers {
        image: "image-b".into(),
        startup: Arc::new(ProcessStartupLog::new(Instant::now())),
        stop,
        relaunch: true,
    };
    let taken = UnixRunnerSocket::bind(runner.path.clone(), second)
        .await
        .map(|_| ());
    assert!(matches!(taken, Err(Error::Internal(_))), "{taken:?}");
    let still = client.call(RunnerRequest::Status).await.ok();
    assert_eq!(still, Some(status), "the first runner still answers");
    Ok(())
}

#[tokio::test(start_paused = true)]
async fn a_call_to_a_runner_that_never_replies_fails_after_five_seconds() -> TestResult {
    let folder = tempfile::tempdir()?;
    let path = folder.path().join("control.sock");
    let _silent = std::os::unix::net::UnixListener::bind(&path)?;
    let client = UnixRunnerClient { path };
    let call = tokio::spawn(async move { client.call(RunnerRequest::Status).await });
    tokio::time::sleep(Duration::from_millis(4_999)).await;
    assert!(!call.is_finished(), "the call ended before 5 seconds");
    tokio::time::sleep(Duration::from_millis(2)).await;
    assert!(call.is_finished(), "the call still waits after 5 seconds");
    let result = call.await?;
    assert!(matches!(result, Err(Error::Internal(_))), "{result:?}");
    Ok(())
}
