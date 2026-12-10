//! The local socket of the running runner. A memory resume starts only after its reply.

use std::fs::Permissions;
use std::io::ErrorKind;
use std::os::unix::fs::PermissionsExt;
use std::path::PathBuf;
use std::sync::Arc;

use cnd_runner::startup_log::ProcessStartupLog;
use tokio::io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader};
use tokio::net::{UnixListener, UnixStream};
use tokio::sync::watch;
use tokio::task::JoinSet;

use super::error::{Error, ErrorResultExt, Result};
use super::messages::{REQUEST_LIMIT, RunnerReply, RunnerRequest};
use super::stop::RunnerStop;

/// What the socket of one process image answers.
pub struct RunnerAnswers {
    /// Random ID of this process image. It never leaves the sandbox.
    pub image: String,
    /// The startup log of this process image, which records its first welcome.
    pub startup: Arc<ProcessStartupLog>,
    /// The shutdown that an accepted memory resume starts.
    pub stop: Arc<RunnerStop>,
    /// False when this runner runs no launcher, such as a development build.
    pub relaunch: bool,
}

impl RunnerAnswers {
    fn reply(&self, request: Option<RunnerRequest>) -> RunnerReply {
        match request {
            Some(RunnerRequest::MemoryResume) if self.relaunch => RunnerReply::Accepted {
                image: self.image.clone(),
            },
            Some(RunnerRequest::Status) => RunnerReply::Status {
                image: self.image.clone(),
                connected: self.startup.has_welcomed(),
            },
            Some(RunnerRequest::MemoryResume) | None => RunnerReply::Unsupported,
        }
    }
}

/// The bound socket of the running runner, for its user and root only.
pub struct UnixRunnerSocket {
    path: PathBuf,
    listener: UnixListener,
    answers: Arc<RunnerAnswers>,
}

impl UnixRunnerSocket {
    /// Bind in a private folder. Replace a socket file that no runner answers on, such as one left by an exec.
    pub async fn bind(path: PathBuf, answers: RunnerAnswers) -> Result<Self> {
        let folder = path
            .parent()
            .ok_or_else(|| Error::internal_message("runner socket folder missing"))?;
        tokio::fs::create_dir_all(folder).await.internal()?;
        tokio::fs::set_permissions(folder, Permissions::from_mode(0o700))
            .await
            .internal()?;
        if UnixStream::connect(&path).await.is_ok() {
            return Err(Error::internal_message(
                "another runner answers on its socket",
            ));
        }
        match tokio::fs::remove_file(&path).await {
            Err(error) if error.kind() != ErrorKind::NotFound => return Err(error).internal(),
            _ => {}
        }
        let listener = UnixListener::bind(&path).internal()?;
        tokio::fs::set_permissions(&path, Permissions::from_mode(0o600))
            .await
            .internal()?;
        Ok(Self {
            path,
            listener,
            answers: Arc::new(answers),
        })
    }

    /// Answer each connection until the shutdown watch is true, then remove the socket file.
    pub async fn serve(self, mut shutdown: watch::Receiver<bool>) -> Result<()> {
        let mut requests = JoinSet::new();
        while !*shutdown.borrow() {
            tokio::select! {
                changed = shutdown.changed() => { if changed.is_err() { break; } }
                accepted = self.listener.accept() => {
                    let (stream, _) = accepted.internal()?;
                    let answers = self.answers.clone();
                    requests.spawn(async move {
                        if respond(stream, &answers).await.is_err() {
                            tracing::warn!("The local runner request could not be answered.");
                        }
                    });
                }
            }
            while requests.try_join_next().is_some() {}
        }
        requests.abort_all();
        while requests.join_next().await.is_some() {}
        tokio::fs::remove_file(&self.path).await.internal()
    }
}

async fn respond(stream: UnixStream, answers: &RunnerAnswers) -> Result<()> {
    let (read, mut write) = stream.into_split();
    let mut line = Vec::new();
    BufReader::new(read.take(REQUEST_LIMIT))
        .read_until(b'\n', &mut line)
        .await
        .internal()?;
    let reply = answers.reply(serde_json::from_slice(&line).ok());
    let mut bytes = serde_json::to_vec(&reply).internal()?;
    bytes.push(b'\n');
    write.write_all(&bytes).await.internal()?;
    if matches!(reply, RunnerReply::Accepted { .. }) {
        tracing::info!("A memory resume asked the runner to read its settings again.");
        answers.stop.reload();
    }
    Ok(())
}
