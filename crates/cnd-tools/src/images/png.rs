//! Bounded decoding of the PNG returned by the Worker.

use std::io::Cursor;

use png::{Decoder, Limits};

use crate::error::{Error, Result};

const DECODE_LIMIT: usize = 64 * 1024 * 1024;

/// Original PNG bytes and dimensions verified by decoding the image.
pub struct CheckedPng {
    bytes: Vec<u8>,
    dimensions: (u32, u32),
}

impl CheckedPng {
    pub(super) fn decode(bytes: Vec<u8>) -> Result<Self> {
        let Some(dimensions) = decode_dimensions(&bytes) else {
            return Err(Error::Reply { mac: false });
        };
        Ok(Self { bytes, dimensions })
    }

    pub(super) fn dimensions(&self) -> (u32, u32) {
        self.dimensions
    }

    /// The complete PNG as received from the Worker.
    pub fn as_bytes(&self) -> &[u8] {
        &self.bytes
    }
}

fn decode_dimensions(bytes: &[u8]) -> Option<(u32, u32)> {
    let mut source = Cursor::new(bytes);
    let dimensions = {
        let mut decoder = Decoder::new_with_limits(
            &mut source,
            Limits {
                bytes: DECODE_LIMIT,
            },
        );
        decoder.ignore_checksums(false);
        let mut reader = decoder.read_info().ok()?;
        let info = reader.info();
        let dimensions = info.size();
        let frames = info.animation_control.map_or(1, |animation| {
            animation.num_frames as usize + usize::from(info.frame_control.is_none())
        });
        if reader.output_buffer_size()?.checked_mul(frames)? > DECODE_LIMIT {
            return None;
        }
        for frame in 0..frames {
            if frame > 0 {
                reader.next_frame_info().ok()?;
            }
            while reader.next_row().ok()?.is_some() {}
        }
        reader.finish().ok()?;
        dimensions
    };
    (source.position() == bytes.len() as u64).then_some(dimensions)
}
