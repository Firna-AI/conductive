//! Authenticated request orchestration with typed reply validation.

use std::path::PathBuf;
use std::sync::Arc;

use async_trait::async_trait;
use serde::Deserialize;

use cnd_runner_interface::json::decoder;
use cnd_runner_interface::tools::images::GenerateImageRequest;
use cnd_runner_interface::tools::secret_results::RunWithSecretsResult;
use cnd_runner_interface::tools::secrets::RunWithSecretsResponse;

use crate::call::{Call, Name};
use crate::error::{Error, ErrorResultExt, InputError, Result};
use crate::images::{self, ImageCancellation, ImageInput};
use crate::ports::{Http, HttpRequest, HttpResponse, ImageForm, Runtime};
use crate::process::Process;
use crate::reply::{self, Reply};
use crate::request::{self, Request};
use crate::secrets::environment::SecretEnvironment;
use crate::secrets::response;

/// Validated runtime configuration, without printable credentials.
#[derive(Clone)]
pub struct Configuration {
    origin: String,
    token: String,
    turn_id: Option<String>,
    pub(crate) repository_dir: Option<PathBuf>,
}

impl Configuration {
    #[cfg(test)]
    pub(crate) fn context(&self) -> (&str, &str, Option<&str>) {
        (&self.origin, &self.token, self.turn_id.as_deref())
    }

    /// Validate the machine origin without making a network request.
    pub fn new(
        origin: Option<String>,
        token: Option<String>,
        turn_id: Option<String>,
    ) -> Result<Self> {
        let (Some(origin), Some(token)) = (
            origin.filter(|v| !v.is_empty()),
            token.filter(|v| !v.is_empty()),
        ) else {
            return Err(Error::Input(InputError::Credentials));
        };
        let url = match reqwest::Url::parse(&origin) {
            Ok(url) => url,
            Err(_) => return Err(Error::Input(InputError::Address)),
        };
        if !matches!(url.scheme(), "http" | "https")
            || url.host_str().is_none()
            || !url.username().is_empty()
            || url.password().is_some()
            || url.path() != "/"
            || url.query().is_some()
            || url.fragment().is_some()
        {
            return Err(Error::Input(InputError::Address));
        }
        Ok(Self {
            origin: origin.trim_end_matches('/').into(),
            token,
            turn_id: turn_id.filter(|v| !v.is_empty()),
            repository_dir: None,
        })
    }
}

/// Workspace tools composed with replaceable HTTP and runtime effects.
pub(crate) struct Client {
    configuration: Configuration,
    http: Arc<dyn Http>,
    runtime: Arc<dyn Runtime>,
    process: Arc<dyn Process>,
}

impl Client {
    /// Construct the shared CLI/MCP client.
    pub(crate) fn new(
        configuration: Configuration,
        http: Arc<dyn Http>,
        runtime: Arc<dyn Runtime>,
        process: Arc<dyn Process>,
    ) -> Self {
        Self {
            configuration,
            http,
            runtime,
            process,
        }
    }
}

#[async_trait]
pub(crate) trait Dispatch: Send + Sync {
    fn image_tool_enabled(&self) -> bool {
        false
    }
    async fn execute(&self, call: Call) -> Result<Reply>;
}

#[async_trait]
impl Dispatch for Client {
    async fn execute(&self, call: Call) -> Result<Reply> {
        let name = call.name();
        if matches!(name, Name::RunMacCommand | Name::GenerateImage)
            && self.configuration.turn_id.is_none()
        {
            return Err(Error::Input(InputError::ActiveTurn));
        }
        if let Call::GenerateImage(input) = call {
            return self.generate_image(input).await;
        }
        if let Call::RunWithSecrets(input, command) = &call {
            let environment = SecretEnvironment::new(&input.names)?;
            let body = self.body(name, request::request(&call)?).await?;
            let response = response::parse(&body, &input.names)?;
            let result = match response {
                RunWithSecretsResponse::Allowed { values, .. } => {
                    let result = self
                        .process
                        .run(command.clone(), environment.values(&values)?)
                        .await?;
                    RunWithSecretsResult::Completed {
                        result,
                        environment_variables: environment.variables(),
                    }
                }
                response => match response::into_result(response) {
                    Some(result) => result,
                    None => return Err(Error::Reply { mac: false }),
                },
            };
            return Ok(Reply::RunWithSecrets(result));
        }
        let mut reply = self.read(name, request::request(&call)?).await?;
        while let Some(key) = reply.pending_mac() {
            let path = format!("/v1/tools/mac-command/{}", request::component(key));
            self.runtime.wait().await;
            reply = self.read(name, Request { path, body: None }).await?;
        }
        Ok(reply)
    }
}

impl Client {
    async fn generate_image(&self, input: ImageInput) -> Result<Reply> {
        let cancellation = input.cancellation;
        cancellation.check()?;
        let files = self
            .runtime
            .prepare_image(
                input.reference,
                input.out,
                self.configuration.repository_dir.clone(),
            )
            .await?;
        let mut request = input.request;
        let response = self
            .send_image(&request, &files.references, &cancellation)
            .await?;
        let response = if image_login_renewed(&response) {
            request.resend = true;
            self.send_image(&request, &files.references, &cancellation)
                .await?
        } else {
            response
        };
        let body = self.response_body(Name::GenerateImage, Ok(response))?;
        let (reply, png) =
            tokio::task::spawn_blocking(move || images::read_reply(files.destination, &body))
                .await
                .internal()??;
        cancellation.check()?;
        match self
            .runtime
            .save_image(reply.path.clone(), png, cancellation)
            .await
        {
            Ok(()) => {}
            Err(Error::Input(InputError::ImageOutputExists)) => {
                return Err(Error::ImageSaveOutputExists);
            }
            Err(Error::Input(InputError::ImageOutput)) => return Err(Error::ImageSaveOutput),
            Err(error) => return Err(error),
        }
        Ok(Reply::GenerateImage(reply))
    }

    async fn send_image(
        &self,
        request: &GenerateImageRequest,
        references: &[crate::ports::ImageReference],
        cancellation: &ImageCancellation,
    ) -> Result<HttpResponse> {
        let request = self.http_request(
            "/v1/tools/images/generate",
            ImageForm {
                request: request.clone(),
                references: references.to_vec(),
            },
        );
        tokio::select! {
            biased;
            _ = cancellation.cancelled() => Err(Error::ImageCancelled),
            response = self.http.send_image(request) => response,
        }
    }

    fn http_request<B>(&self, path: &str, body: B) -> HttpRequest<B> {
        HttpRequest {
            url: format!("{}{path}", self.configuration.origin),
            token: self.configuration.token.clone(),
            turn_id: self.configuration.turn_id.clone(),
            body,
        }
    }

    async fn read(&self, name: Name, request: Request) -> Result<Reply> {
        reply::parse(name, &self.body(name, request).await?)
    }

    async fn body(&self, name: Name, request: Request) -> Result<String> {
        let body = request
            .body
            .map(|body| if body == "null" { "{}".into() } else { body });
        let response = self.http.send(self.http_request(&request.path, body)).await;
        self.response_body(name, response)
    }

    fn response_body(&self, name: Name, response: Result<HttpResponse>) -> Result<String> {
        let mac = name == Name::RunMacCommand;
        let response = match response {
            Ok(response) => response,
            Err(_) => return Err(Error::Network { mac }),
        };
        if !(200..300).contains(&response.status) {
            if let Ok(failure) = decoder::decode::<Failure>(response.body.as_bytes())
                && !failure.error.code.is_empty()
            {
                let code = failure
                    .error
                    .code
                    .replace(&self.configuration.token, "[redacted]");
                let mut message = failure
                    .error
                    .message
                    .replace(&self.configuration.token, "[redacted]");
                if mac && response.status == 403 && failure.error.code == "calling_turn_required" {
                    message.push_str(
                        " The agent turn ended. The tool cannot read the Mac command result.",
                    );
                }
                return Err(Error::Worker {
                    status: response.status,
                    code,
                    message,
                });
            }
            return Err(Error::Status {
                mac,
                status: response.status,
            });
        }
        Ok(response.body)
    }
}

#[derive(Deserialize)]
struct Failure {
    error: WorkerFailure,
}
#[derive(Deserialize)]
struct WorkerFailure {
    code: String,
    message: String,
}

fn image_login_renewed(response: &HttpResponse) -> bool {
    response.status == 409
        && decoder::decode::<Failure>(response.body.as_bytes())
            .is_ok_and(|failure| failure.error.code == "image_login_renewed")
}

#[cfg(test)]
#[path = "_tests_/client/mod.rs"]
mod client_tests;
