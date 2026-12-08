//! Replaceable effects for HTTP, file access, polling, and stdio.

use std::fmt;
use std::path::PathBuf;

use async_trait::async_trait;

use cnd_runner_interface::tools::images::GenerateImageRequest;

use crate::error::Result;
pub use crate::images::{CheckedPng, ImageCancellation};

/// One authenticated fixed-route HTTP request.
#[derive(Clone)]
pub struct HttpRequest<Body = Option<String>> {
    /// Absolute URL on the configured machine origin.
    pub url: String,
    /// Workspace bearer token. Never include this struct in diagnostics.
    pub token: String,
    /// Active turn identity, when supplied.
    pub turn_id: Option<String>,
    /// Request body. For JSON calls, absence selects GET and presence selects POST.
    pub body: Body,
}

/// The raw file format identified from a reference's signature.
#[derive(Clone)]
pub enum ImageFormat {
    /// Portable Network Graphics.
    Png,
    /// JPEG.
    Jpeg,
    /// WebP.
    Webp,
}

/// A checked reference file for one multipart part.
#[derive(Clone)]
pub struct ImageReference {
    /// Format found in the file header.
    pub format: ImageFormat,
    /// Original file bytes.
    pub bytes: Vec<u8>,
}

/// Inputs for the image generation multipart request.
pub struct ImageForm {
    /// JSON part of the request.
    pub request: GenerateImageRequest,
    /// Raw reference file parts in input order.
    pub references: Vec<ImageReference>,
}

/// Files prepared before sending an image request.
pub struct ImageFiles {
    /// Absolute destination for the generated PNG.
    pub destination: PathBuf,
    /// Checked reference files.
    pub references: Vec<ImageReference>,
}

/// The response before typed contract decoding.
#[derive(Clone)]
pub struct HttpResponse {
    /// HTTP status code.
    pub status: u16,
    /// Raw response body, never exposed in failure diagnostics.
    pub body: String,
}

impl fmt::Debug for HttpResponse {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter
            .debug_struct("HttpResponse")
            .field("status", &self.status)
            .finish_non_exhaustive()
    }
}

/// HTTP boundary with redirect following disabled.
#[cfg_attr(test, unimock::unimock(api = HttpMock))]
#[async_trait]
pub trait Http: Send + Sync {
    /// Send one authenticated request.
    async fn send(&self, request: HttpRequest) -> Result<HttpResponse>;
    /// Send one authenticated multipart image request.
    async fn send_image(&self, request: HttpRequest<ImageForm>) -> Result<HttpResponse>;
}

/// Local file access, request identities, and Mac polling waits.
#[cfg_attr(test, unimock::unimock(api = RuntimeMock))]
#[async_trait]
pub trait Runtime: Send + Sync {
    /// Read a saved UTF-8 message, or raw stdin when path is `-`.
    async fn message(&self, path: &str) -> Result<String>;
    /// Make a new opaque retry identity.
    fn request_id(&self) -> String;
    /// Wait before the next Mac result read.
    async fn wait(&self);
    /// Check references and prepare the destination before a paid request.
    async fn prepare_image(
        &self,
        reference_paths: Vec<PathBuf>,
        out: Option<PathBuf>,
        repository: Option<PathBuf>,
    ) -> Result<ImageFiles>;
    /// Publish the checked PNG if the request is active and the destination is free.
    async fn save_image(
        &self,
        destination: PathBuf,
        png: CheckedPng,
        cancellation: ImageCancellation,
    ) -> Result<()>;
}

/// MCP lines and command output streams.
#[cfg_attr(test, unimock::unimock(api = StreamsMock))]
#[async_trait]
pub trait Streams: Send + Sync {
    /// Read a protocol line. None marks EOF.
    async fn line(&self) -> Result<Option<String>>;
    /// Write intended command or protocol output.
    async fn stdout(&self, text: &str) -> Result<()>;
    /// Write a safe command error.
    async fn stderr(&self, text: &str) -> Result<()>;
}
