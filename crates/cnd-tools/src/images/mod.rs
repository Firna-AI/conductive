//! Input and printable results shared by the CLI and MCP image tool.

use std::fmt;
use std::path::PathBuf;

use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

use cnd_runner_interface::json::decoder;
use cnd_runner_interface::tools::images::{GenerateImageRequest, GenerateImageResponse};

use crate::error::{Error, InputError, Result};

mod cancellation;
pub(crate) mod files;
mod png;

pub use self::cancellation::ImageCancellation;
pub use self::png::CheckedPng;

const PNG_SIGNATURE: &[u8] = b"\x89PNG\r\n\x1a\n";

#[derive(Clone, Deserialize)]
pub(crate) struct ImageInput {
    #[serde(flatten)]
    pub(crate) request: GenerateImageRequest,
    #[serde(default)]
    pub(crate) reference: Vec<PathBuf>,
    pub(crate) out: Option<PathBuf>,
    #[serde(skip)]
    pub(crate) cancellation: ImageCancellation,
}

impl ImageInput {
    pub(crate) fn parse(fields: &Map<String, Value>) -> Result<Self> {
        if ["model", "size", "quality", "out"]
            .into_iter()
            .any(|field| fields.get(field).is_some_and(Value::is_null))
        {
            return Err(Error::Input(InputError::ImageFields));
        }
        match serde_json::from_value(Value::Object(fields.clone())) {
            Ok(input) => Ok(input),
            Err(_) => Err(Error::Input(InputError::ImageFields)),
        }
    }
}

impl fmt::Debug for ImageInput {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.debug_struct("ImageInput").finish_non_exhaustive()
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct SavedImage {
    pub(crate) path: PathBuf,
    width: u32,
    height: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    revised_prompt: Option<String>,
}

pub(crate) fn read_reply(path: PathBuf, body: &str) -> Result<(SavedImage, CheckedPng)> {
    let Ok(response) = decoder::decode::<GenerateImageResponse>(body.as_bytes()) else {
        return Err(Error::Reply { mac: false });
    };
    let Ok(bytes) = STANDARD.decode(response.image_base64) else {
        return Err(Error::Reply { mac: false });
    };
    let png = CheckedPng::decode(bytes)?;
    let (width, height) = png.dimensions();
    Ok((
        SavedImage {
            path,
            width,
            height,
            revised_prompt: response.revised_prompt,
        },
        png,
    ))
}
