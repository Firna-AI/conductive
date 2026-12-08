//! Requests and replies for the image generation Worker route.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

fn is_false(value: &bool) -> bool {
    !*value
}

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

/// OpenAI image model supported by the image tool.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
pub enum ImageModel {
    /// Detailed image work.
    #[serde(rename = "gpt-image-2.6-sunburst")]
    #[ts(rename = "gpt-image-2.6-sunburst")]
    Sunburst,
    /// Fast image iteration.
    #[serde(rename = "gpt-image-2.6-flare")]
    #[ts(rename = "gpt-image-2.6-flare")]
    Flare,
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
    /// Image model. The Worker defaults to Sunburst.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub model: Option<ImageModel>,
    /// Marks the one resend after a renewed ChatGPT login.
    #[serde(default, skip_serializing_if = "is_false")]
    pub resend: bool,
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
