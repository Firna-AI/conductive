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

pub(crate) mod files;

const PNG_SIGNATURE: &[u8] = b"\x89PNG\r\n\x1a\n";

#[derive(Clone, Deserialize)]
pub(crate) struct ImageInput {
    #[serde(flatten)]
    pub(crate) request: GenerateImageRequest,
    #[serde(default)]
    pub(crate) reference: Vec<PathBuf>,
    pub(crate) out: Option<PathBuf>,
}

impl ImageInput {
    pub(crate) fn parse(fields: &Map<String, Value>) -> Result<Self> {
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

pub(crate) fn read_reply(path: PathBuf, body: &str) -> Result<(SavedImage, Vec<u8>)> {
    let Ok(response) = decoder::decode::<GenerateImageResponse>(body.as_bytes()) else {
        return Err(Error::Reply { mac: false });
    };
    let Ok(bytes) = STANDARD.decode(response.image_base64) else {
        return Err(Error::Reply { mac: false });
    };
    let Some((width, height)) = dimensions(&bytes) else {
        return Err(Error::Reply { mac: false });
    };
    Ok((
        SavedImage {
            path,
            width,
            height,
            revised_prompt: response.revised_prompt,
        },
        bytes,
    ))
}

fn dimensions(bytes: &[u8]) -> Option<(u32, u32)> {
    let header = bytes.strip_prefix(PNG_SIGNATURE)?;
    let ihdr = header.strip_prefix(b"\0\0\0\x0dIHDR")?;
    let width = u32::from_be_bytes(ihdr.get(..4)?.try_into().ok()?);
    let height = u32::from_be_bytes(ihdr.get(4..8)?.try_into().ok()?);
    (ihdr.len() >= 17 && width > 0 && height > 0).then_some((width, height))
}
