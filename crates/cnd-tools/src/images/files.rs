//! Native preflight and no-clobber publication of image files.

use std::env;
use std::fs::{self, File};
use std::io::{ErrorKind, Read, Write};
use std::os::unix::fs::PermissionsExt;
use std::path::{Path, PathBuf};

use tempfile::NamedTempFile;
use time::OffsetDateTime;
use time::macros::format_description;
use uuid::Uuid;

use crate::error::{Error, ErrorResultExt, InputError, Result};
use crate::ports::{ImageFiles, ImageFormat, ImageReference};

use super::{CheckedPng, ImageCancellation, PNG_SIGNATURE};

const MAX_REFERENCES: usize = 4;
const MAX_REFERENCE_BYTES: usize = 20 * 1024 * 1024;

pub(crate) fn prepare(
    reference_paths: Vec<PathBuf>,
    out: Option<PathBuf>,
    repository: Option<PathBuf>,
) -> Result<ImageFiles> {
    let references = references(reference_paths)?;
    let path = match out {
        Some(path) => path,
        None => {
            let time = OffsetDateTime::now_utc()
                .format(format_description!(
                    "[year][month][day]T[hour][minute][second]Z"
                ))
                .internal()?;
            let id = Uuid::new_v4().simple().to_string();
            repository
                .unwrap_or_default()
                .join(format!(".context/images/{time}-{}.png", &id[..8]))
        }
    };
    let destination = destination(&path)?;
    Ok(ImageFiles {
        destination,
        references,
    })
}

fn destination(path: &Path) -> Result<PathBuf> {
    let absolute = match env::current_dir() {
        Ok(folder) => folder.join(path),
        Err(_) => return Err(Error::Input(InputError::ImageOutput)),
    };
    let (Some(parent), Some(name)) = (absolute.parent(), absolute.file_name()) else {
        return Err(Error::Input(InputError::ImageOutput));
    };
    if fs::create_dir_all(parent).is_err() {
        return Err(Error::Input(InputError::ImageOutput));
    }
    let Ok(parent) = parent.canonicalize() else {
        return Err(Error::Input(InputError::ImageOutput));
    };
    let path = parent.join(name);
    match fs::symlink_metadata(&path) {
        Ok(_) => return Err(Error::Input(InputError::ImageOutputExists)),
        Err(error) if error.kind() == ErrorKind::NotFound && path.to_str().is_some() => {}
        Err(_) => return Err(Error::Input(InputError::ImageOutput)),
    }
    let Ok(probe) = NamedTempFile::new_in(parent) else {
        return Err(Error::Input(InputError::ImageOutput));
    };
    if probe.close().is_err() {
        return Err(Error::Input(InputError::ImageOutput));
    }
    Ok(path)
}

fn references(paths: Vec<PathBuf>) -> Result<Vec<ImageReference>> {
    if paths.len() > MAX_REFERENCES {
        return Err(Error::Input(InputError::ImageReferenceCount));
    }
    let mut remaining = MAX_REFERENCE_BYTES;
    paths
        .into_iter()
        .map(|path| {
            let image = reference(&path, remaining)?;
            remaining -= image.bytes.len();
            Ok(image)
        })
        .collect()
}

fn reference(path: &Path, remaining: usize) -> Result<ImageReference> {
    let Ok(metadata) = fs::metadata(path) else {
        return Err(Error::Input(InputError::ImageReferenceFile));
    };
    if !metadata.is_file() {
        return Err(Error::Input(InputError::ImageReferenceFile));
    }
    let Some(length) = usize::try_from(metadata.len())
        .ok()
        .filter(|len| *len <= remaining)
    else {
        return Err(Error::Input(InputError::ImageReferenceBytes));
    };
    let Ok(file) = File::open(path) else {
        return Err(Error::Input(InputError::ImageReferenceFile));
    };
    let mut bytes = Vec::with_capacity(length);
    if file
        .take(remaining as u64 + 1)
        .read_to_end(&mut bytes)
        .is_err()
    {
        return Err(Error::Input(InputError::ImageReferenceFile));
    }
    if bytes.len() > remaining {
        return Err(Error::Input(InputError::ImageReferenceBytes));
    }
    let format = if bytes.starts_with(PNG_SIGNATURE) {
        ImageFormat::Png
    } else if bytes.starts_with(b"\xff\xd8\xff") {
        ImageFormat::Jpeg
    } else if bytes.starts_with(b"RIFF") && bytes.get(8..12) == Some(b"WEBP") {
        ImageFormat::Webp
    } else {
        return Err(Error::Input(InputError::ImageReferenceType));
    };
    Ok(ImageReference { format, bytes })
}

pub(crate) fn save(
    destination: &Path,
    png: CheckedPng,
    cancellation: ImageCancellation,
) -> Result<()> {
    cancellation.check()?;
    let Some(parent) = destination.parent() else {
        return Err(Error::Input(InputError::ImageOutput));
    };
    let Ok(mut file) = NamedTempFile::new_in(parent) else {
        return Err(Error::Input(InputError::ImageOutput));
    };
    if file.write_all(png.as_bytes()).is_err()
        || file
            .as_file()
            .set_permissions(fs::Permissions::from_mode(0o644))
            .is_err()
    {
        return Err(Error::Input(InputError::ImageOutput));
    }
    cancellation.begin_publish()?;
    match file.persist_noclobber(destination) {
        Ok(_) => Ok(()),
        Err(error) if error.error.kind() == ErrorKind::AlreadyExists => {
            Err(Error::Input(InputError::ImageOutputExists))
        }
        Err(_) => Err(Error::Input(InputError::ImageOutput)),
    }
}
