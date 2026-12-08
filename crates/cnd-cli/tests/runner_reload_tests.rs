//! The memory resume client and the runner socket over a real Unix socket.

use std::error::Error;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::Duration;

use cnd_cli::runner_reload::client::{RunnerClient, UnixRunnerClient};
use cnd_cli::runner_reload::messages::{RunnerReply, RunnerRequest};
use cnd_cli::runner_reload::server::{RunnerAnswers, UnixRunnerSocket};
use cnd_cli::runner_reload::stop::RunnerStop;
use cnd_cli::runner_reload::welcome::WelcomeLog;
use cnd_runner::startup_log::StartupLog;
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::UnixStream;
use tokio::sync::watch;

type TestResult = Result<(), Box<dyn Error>>;

struct QuietLog;

impl StartupLog for QuietLog {
    fn connected(&self) {}
    fn welcomed(&self) {}
    fn scanned(&self, _duration: Duration, _file_count: usize) {}
    fn ready(&self) {}
}

struct Runner {
    path: PathBuf,
    welcome: Arc<WelcomeLog>,
    stop: Arc<RunnerStop>,
    shutdown: watch::Receiver<bool>,
}

async fn serve(folder: &Path, relaunch: bool) -> Result<Runner, Box<dyn Error>> {
    let path = folder.join("runner/control.sock");
    let welcome = Arc::new(WelcomeLog::new(Arc::new(QuietLog)));
    let (stop, shutdown) = RunnerStop::channel();
    let answers = RunnerAnswers {
        image: "image-a".into(),
        welcome: welcome.clone(),
        stop: stop.clone(),
        relaunch,
    };
    let socket = UnixRunnerSocket::bind(path.clone(), answers).await?;
    tokio::spawn(socket.serve(shutdown.clone()));
    Ok(Runner {
        path,
        welcome,
        stop,
        shutdown,
    })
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
    runner.welcome.welcomed();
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
async fn a_runner_without_a_launcher_refuses_a_memory_resume_and_an_unknown_request() -> TestResult
{
    let folder = tempfile::tempdir()?;
    let runner = serve(folder.path(), false).await?;
    let client = UnixRunnerClient {
        path: runner.path.clone(),
    };
    let refused = client.call(RunnerRequest::MemoryResume).await?;
    assert_eq!(refused, RunnerReply::Unsupported);
    let mut stream = UnixStream::connect(&runner.path).await?;
    stream.write_all(b"{\"kind\":\"later\"}\n").await?;
    let mut line = String::new();
    BufReader::new(stream).read_line(&mut line).await?;
    let unknown: RunnerReply = serde_json::from_str(&line)?;
    assert_eq!(unknown, RunnerReply::Unsupported);
    assert!(!*runner.shutdown.borrow());
    assert!(!runner.stop.relaunch());
    Ok(())
}

#[tokio::test]
async fn binding_replaces_a_socket_file_that_no_runner_answers_on() -> TestResult {
    let folder = tempfile::tempdir()?;
    let stale = folder.path().join("runner/control.sock");
    std::fs::create_dir_all(folder.path().join("runner"))?;
    {
        let _earlier_image = std::os::unix::net::UnixListener::bind(&stale)?;
    }
    assert!(stale.exists());
    let runner = serve(folder.path(), true).await?;
    let client = UnixRunnerClient { path: runner.path };
    let status = RunnerReply::Status {
        image: "image-a".into(),
        connected: false,
    };
    assert_eq!(client.call(RunnerRequest::Status).await?, status);
    Ok(())
}
