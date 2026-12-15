//! Concurrent stdio MCP lifecycle and dispatch.

use std::collections::HashMap;
use std::sync::Arc;

use async_trait::async_trait;
use tokio::task::{self, JoinSet};

use crate::call::Call;
use crate::client::Dispatch;
use crate::error::{ErrorResultExt, Result};
use crate::input;
use crate::ports::{ImageCancellation, Runtime, Streams};
use crate::reply::Reply;
use crate::services::tools::ServiceTools;

use super::id::Id;
use super::protocol::{self, Action, Phase, Response};

/// A stdio server that handles independent tool calls concurrently.
#[async_trait]
pub(crate) trait Mcp: Send + Sync {
    async fn serve(&self, runtime: Arc<dyn Runtime>, streams: Arc<dyn Streams>) -> Result<u8>;
}

pub(crate) struct Server {
    client: Arc<dyn Dispatch>,
    services: Option<Arc<dyn ServiceTools>>,
}

impl Server {
    pub(crate) fn new(client: Arc<dyn Dispatch>) -> Self {
        Self {
            client,
            services: None,
        }
    }

    pub(crate) fn with_services(mut self, services: Option<Arc<dyn ServiceTools>>) -> Self {
        self.services = services;
        self
    }
}

#[async_trait]
impl Mcp for Server {
    async fn serve(&self, runtime: Arc<dyn Runtime>, streams: Arc<dyn Streams>) -> Result<u8> {
        let mut phase = Phase::New;
        let mut pending = JoinSet::new();
        let mut images = HashMap::<task::Id, (Id, ImageCancellation)>::new();
        let mut failed = false;
        let input_result = loop {
            let line = match streams.line().await {
                Ok(Some(line)) => line,
                Ok(None) => break Ok(()),
                Err(error) => break Err(error),
            };
            match protocol::prepare(&line, &mut phase, || self.client.image_tool_enabled()) {
                Action::Immediate(response) => {
                    if let Some(response) = response
                        && let Err(error) = emit(&*streams, response).await
                    {
                        break Err(error);
                    }
                }
                Action::CancelImage(request_id) => {
                    for (id, cancellation) in images.values() {
                        if id.matches(&request_id) {
                            cancellation.cancel();
                        }
                    }
                }
                Action::Tool { id, name, fields } => {
                    let client = Arc::clone(&self.client);
                    let streams = Arc::clone(&streams);
                    let call = input::parse(name, &fields, &runtime.request_id());
                    let cancellation = match &call {
                        Ok(Call::GenerateImage(input)) => Some(input.cancellation.clone()),
                        _ => None,
                    };
                    let image = cancellation
                        .as_ref()
                        .map(|cancellation| (id.clone(), cancellation.clone()));
                    let task = pending.spawn(async move {
                        let result = match call {
                            Ok(call) => client.execute(call).await,
                            Err(error) => Err(error),
                        };
                        if cancellation.is_some_and(|signal| signal.is_cancelled()) {
                            return false;
                        }
                        let response = match result {
                            Ok(reply) => Response::tool(id, reply),
                            Err(error) => Response::tool_error(id, error.message()),
                        };
                        match emit(&*streams, response).await {
                            Ok(()) => false,
                            Err(_) => {
                                let _ = streams
                                    .stderr("The workspace request failed. Try again.\n")
                                    .await;
                                true
                            }
                        }
                    });
                    if let Some(image) = image {
                        images.insert(task.id(), image);
                    }
                }
                Action::Services { id, name, fields } => {
                    let services = self.services.clone();
                    let request_id = runtime.request_id();
                    let streams = streams.clone();
                    pending.spawn(async move {
                        let response = match services {
                            Some(services) => match services.mcp(name, fields, &request_id).await {
                                Ok(reply) => Response::tool(id, Reply::Services(reply)),
                                Err(error) => Response::tool_error(id, error.message()),
                            },
                            None => Response::tool_error(id, "The service manager is not available. Try again after the software updates.".into()),
                        };
                        emit(&*streams, response).await.is_err()
                    });
                }
            }
            while let Some(result) = pending.try_join_next_with_id() {
                let id = match result {
                    Ok((id, task_failed)) => {
                        failed |= task_failed;
                        id
                    }
                    Err(error) => {
                        failed = true;
                        error.id()
                    }
                };
                images.remove(&id);
            }
        };
        for (_, cancellation) in images.into_values() {
            cancellation.cancel();
        }
        while let Some(result) = pending.join_next().await {
            failed |= result.unwrap_or(true);
        }
        input_result?;
        Ok(u8::from(failed))
    }
}

async fn emit(streams: &dyn Streams, response: Response) -> Result<()> {
    streams
        .stdout(&format!(
            "{}\n",
            serde_json::to_string(&response).internal()?
        ))
        .await
}

#[cfg(test)]
#[path = "../_tests_/mcp_tests.rs"]
mod mcp_tests;
