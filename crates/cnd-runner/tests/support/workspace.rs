//! In-memory workspace endpoint: hello, cursors, gaps, duplicates, and refusals.

use std::future::pending;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};

use async_trait::async_trait;
use cnd_runner::config::ConnectionRequest;
use cnd_runner::error::{Error, Result};
use cnd_runner::json::{codec, commands::workspace_message};
use cnd_runner::socket::{Connector, Inbound, Socket};
use cnd_runner_interface::runner_handshake::{
    RunnerConfirm, RunnerEventEnvelope, RunnerHello, RunnerProtocolVersion, RunnerResend,
    RunnerToWorkspace, RunnerWelcome, WorkspaceToRunner,
};
use tokio::sync::{Mutex, mpsc};

use super::workspace_state::State;

pub(crate) fn request() -> ConnectionRequest {
    ConnectionRequest {
        url: "wss://machines.test/v1/runner".into(),
        workspace_token: "workspace-token".into(),
    }
}

#[derive(Default)]
pub(crate) struct Endpoint {
    pub state: Mutex<State>,
    incoming: Mutex<Option<mpsc::UnboundedSender<Frame>>>,
}

impl Endpoint {
    pub(crate) async fn inject(&self, message: WorkspaceToRunner) {
        self.raw(codec::encode(&message).unwrap()).await;
    }

    pub(crate) async fn raw(&self, bytes: Vec<u8>) {
        self.incoming
            .lock()
            .await
            .as_ref()
            .unwrap()
            .send(Frame::Bytes(bytes))
            .unwrap();
    }

    pub(crate) async fn disconnect(&self) {
        self.incoming
            .lock()
            .await
            .as_ref()
            .unwrap()
            .send(Frame::End)
            .unwrap();
    }
}

pub(crate) struct EndpointConnector(pub Arc<Endpoint>);

enum Frame {
    Bytes(Vec<u8>),
    Heartbeat,
    End,
}

struct Connection {
    endpoint: Arc<Endpoint>,
    input: Mutex<mpsc::UnboundedReceiver<Frame>>,
    output: mpsc::UnboundedSender<Frame>,
    sender: Mutex<()>,
    stream: Mutex<Option<String>>,
    closed: AtomicBool,
}

#[async_trait]
impl Connector for EndpointConnector {
    async fn connect(&self, input: &ConnectionRequest) -> Result<Arc<dyn Socket>> {
        if input.url != request().url || input.workspace_token != request().workspace_token {
            return Err(Error::Disconnected);
        }
        let held = {
            let mut state = self.0.state.lock().await;
            state.connect_attempts += 1;
            if std::mem::take(&mut state.fail_next_connect) {
                return Err(Error::Disconnected);
            }
            state.hold_next_connect.take()
        };
        if let Some(held) = held {
            held.await.unwrap()?;
        }
        let (sender, receiver) = mpsc::unbounded_channel();
        *self.0.incoming.lock().await = Some(sender.clone());
        Ok(Arc::new(Connection {
            endpoint: self.0.clone(),
            input: Mutex::new(receiver),
            output: sender,
            sender: Mutex::new(()),
            stream: Mutex::new(None),
            closed: AtomicBool::new(false),
        }))
    }
}

impl Connection {
    fn deliver(&self, message: WorkspaceToRunner) {
        self.output
            .send(Frame::Bytes(codec::encode(&message).unwrap()))
            .unwrap();
    }
}

#[async_trait]
impl Socket for Connection {
    async fn send(&self, message: &RunnerToWorkspace) -> Result<()> {
        if matches!(message, RunnerToWorkspace::RunnerRepositoryMoveRefused(_)) {
            self.endpoint.state.lock().await.move_refusal_attempts += 1;
        }
        let _sender = self.sender.lock().await;
        if self.closed.load(Ordering::SeqCst) {
            return Err(Error::Disconnected);
        }
        let held = self.endpoint.state.lock().await.take_held_send(message);
        if let Some(held) = held {
            held.await.unwrap()?;
        }
        let message: RunnerToWorkspace = codec::decode(&codec::encode(message)?).unwrap();
        let mut state = self.endpoint.state.lock().await;
        state.received.push(message.clone());
        match message {
            RunnerToWorkspace::RunnerHello(RunnerHello::Hello {
                stream_id,
                workspace_id,
                ..
            }) => {
                assert_eq!(workspace_id, "workspace");
                *self.stream.lock().await = Some(stream_id.clone());
                if state.welcome {
                    self.deliver(WorkspaceToRunner::RunnerWelcome(RunnerWelcome::Welcome {
                        complete_tool_details: state.complete_tool_details,
                        services: state.services,
                        protocol_version: RunnerProtocolVersion,
                        confirmed_through: *state.cursors.get(&stream_id).unwrap_or(&0),
                        stream_id,
                    }));
                }
            }
            RunnerToWorkspace::RunnerEventEnvelope(ref envelope) => {
                let RunnerEventEnvelope::Event {
                    stream_id,
                    event_number,
                    ..
                } = envelope;
                assert_eq!(
                    self.stream.lock().await.as_deref(),
                    Some(stream_id.as_str())
                );
                if state.drop_next {
                    state.drop_next = false;
                    return Ok(());
                }
                let through = *state.cursors.get(stream_id).unwrap_or(&0);
                if *event_number > through + 1 {
                    self.deliver(WorkspaceToRunner::RunnerResend(RunnerResend::Resend {
                        stream_id: stream_id.clone(),
                        from_event_number: through + 1,
                    }));
                    return Ok(());
                }
                if *event_number == through + 1 {
                    if state.refuse.contains(event_number) {
                        state.refusals.push(*event_number);
                    } else {
                        state.events.push(envelope.clone());
                    }
                    state.cursors.insert(stream_id.clone(), *event_number);
                }
                if state.confirm {
                    self.deliver(WorkspaceToRunner::RunnerConfirm(RunnerConfirm::Confirm {
                        stream_id: stream_id.clone(),
                        through_event_number: *state.cursors.get(stream_id).unwrap_or(&0),
                    }));
                }
            }
            _ => {}
        }
        Ok(())
    }

    async fn ping(&self) -> Result<()> {
        let _sender = self.sender.lock().await;
        if self.closed.load(Ordering::SeqCst) {
            return Err(Error::Disconnected);
        }
        let mut state = self.endpoint.state.lock().await;
        state.pings += 1;
        if state.answer_pings {
            self.output.send(Frame::Heartbeat).unwrap();
        }
        Ok(())
    }

    async fn receive(&self) -> Result<Option<Inbound>> {
        match self.input.lock().await.recv().await {
            Some(Frame::Bytes(bytes)) => Ok(Some(Inbound::Message(workspace_message(&bytes)?))),
            Some(Frame::Heartbeat) => Ok(Some(Inbound::Heartbeat)),
            Some(Frame::End) | None => Ok(None),
        }
    }

    async fn close(&self) -> Result<()> {
        let _sender = self.sender.lock().await;
        let stall = {
            let mut state = self.endpoint.state.lock().await;
            state.close_attempts += 1;
            std::mem::take(&mut state.stall_next_close)
        };
        if stall {
            pending::<()>().await;
        }
        self.closed.store(true, Ordering::SeqCst);
        self.endpoint.state.lock().await.closed_sockets += 1;
        let _ = self.output.send(Frame::End);
        Ok(())
    }
}
