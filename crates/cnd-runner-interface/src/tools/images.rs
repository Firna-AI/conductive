//! Requests and replies for the image generation Worker route.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Quality of an image request. An omitted quality uses Auto.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "lowercase")]
pub enum ImageQuality {
    /// Let OpenAI select the quality.
    Auto,
    /// Low quality.
    Low,
    /// Medium quality.
    Medium,
    /// High quality.
    High,
}

/// The JSON `request` part of an image call. Reference files are separate parts.
#[derive(Clone, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct GenerateImageRequest {
    /// Description of the image to make.
    pub prompt: String,
    /// Pixel dimensions as WIDTHxHEIGHT, or auto. The default is auto.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub size: Option<String>,
    /// Quality of the image.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub quality: Option<ImageQuality>,
}

/// One PNG from the Worker. It is consumed by the tool before it replies.
#[derive(Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct GenerateImageResponse {
    /// Base64 PNG data.
    pub image_base64: String,
    /// The revised prompt, when OpenAI supplies one.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub revised_prompt: Option<String>,
}
