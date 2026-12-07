//! Local input refusals and propagation of a Worker refusal.

use std::fs::{self, File};
use std::io::Write;
use std::os::unix::fs::{PermissionsExt, symlink};
use std::path::Path;
use std::process::Output;

use serde_json::{Value, json};
use tokio::net::TcpListener;
use tokio::process::Command;

use cnd_tools::error::{ErrorResultExt, Result};

use super::{call, connected, mcp, result, worker};

async fn refuse_without_http(
    mut command: Command,
    listener: &TcpListener,
    message: &str,
) -> Result<()> {
    let output: Output = tokio::select! {
        output = command.output() => output.internal()?,
        incoming = listener.accept() => panic!("Unexpected Worker request from {}", incoming.internal()?.1),
    };
    assert_eq!(output.status.code(), Some(1));
    assert_eq!(output.stdout, b"");
    assert_eq!(output.stderr, format!("{message}\n").as_bytes());
    Ok(())
}

#[tokio::test]
async fn image_cli_refuses_existing_output_paths_before_calling_the_worker() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    fs::write(directory.path().join("cube.png"), b"keep this file").internal()?;
    symlink("missing.png", directory.path().join("link.png")).internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    for name in ["cube.png", "link.png"] {
        let mut command = connected(&listener, directory.path())?;
        command.args([
            "images",
            "generate",
            "--prompt",
            "A red cube",
            "--out",
            name,
        ]);
        refuse_without_http(
            command,
            &listener,
            "The image output path already exists. Choose another path.",
        )
        .await?;
    }
    assert_eq!(
        fs::read(directory.path().join("cube.png")).internal()?,
        b"keep this file"
    );
    assert_eq!(
        fs::read_link(directory.path().join("link.png")).internal()?,
        Path::new("missing.png")
    );
    Ok(())
}

#[tokio::test]
async fn image_cli_refuses_a_call_without_an_active_turn() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let mut command = connected(&listener, directory.path())?;
    command
        .env("CONDUCTIVE_TURN_ID", "")
        .args(["images", "generate", "--prompt", "A red cube"]);
    refuse_without_http(
        command,
        &listener,
        "Start this request from an active agent turn.",
    )
    .await
}

#[tokio::test]
async fn image_cli_refuses_an_unknown_model_before_calling_the_worker() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let mut command = connected(&listener, directory.path())?;
    command.args([
        "images",
        "generate",
        "--prompt",
        "A red cube",
        "--model",
        "unknown-model",
    ]);
    refuse_without_http(
        command,
        &listener,
        "invalid_input: Check the image request fields. Use --help for options.",
    )
    .await
}

#[tokio::test]
async fn image_cli_refuses_an_unwritable_folder_before_calling_the_worker() -> Result<()> {
    if rustix::process::geteuid().is_root() {
        eprintln!("Skipping the unwritable image folder check because root can write to it.");
        return Ok(());
    }
    let directory = tempfile::tempdir().internal()?;
    let output = directory.path().join("output");
    fs::create_dir(&output).internal()?;
    fs::set_permissions(&output, fs::Permissions::from_mode(0o555)).internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let mut command = connected(&listener, directory.path())?;
    command.args([
        "images",
        "generate",
        "--prompt",
        "A red cube",
        "--out",
        "output/cube.png",
    ]);
    refuse_without_http(
        command,
        &listener,
        "The image could not be saved. Check the output path and available disk space.",
    )
    .await?;
    assert_eq!(fs::read_dir(output).internal()?.count(), 0);
    Ok(())
}

#[tokio::test]
async fn image_cli_refuses_invalid_reference_count_type_and_total_size_before_http() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    fs::write(directory.path().join("wrong.png"), b"not a PNG").internal()?;
    for name in ["large.1", "large.2"] {
        let mut file = File::create(directory.path().join(name)).internal()?;
        file.write_all(b"\x89PNG\r\n\x1a\n").internal()?;
        file.set_len(11 * 1024 * 1024).internal()?;
    }
    for (references, message) in [
        (
            &["large.1"; 5][..],
            "invalid_input: Use up to four reference images.",
        ),
        (
            &["wrong.png"][..],
            "invalid_input: Use PNG, JPEG, or WebP reference images.",
        ),
        (
            &["large.1", "large.2"][..],
            "invalid_input: Use up to 20 MiB of reference images in total.",
        ),
    ] {
        let mut command = connected(&listener, directory.path())?;
        command.args(["images", "generate", "--prompt", "A red cube"]);
        for path in references {
            command.args(["--reference", path]);
        }
        refuse_without_http(command, &listener, message).await?;
    }
    Ok(())
}

#[tokio::test]
async fn image_mcp_keeps_a_worker_refusal_code_and_message() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let command = connected(&listener, directory.path())?;
    let server = tokio::spawn(async move {
        let (mut stream, _) = listener.accept().await.internal()?;
        worker::request(&mut stream).await?;
        worker::respond(
            &mut stream,
            "400 Bad Request",
            json!({"error":{"code":"image_refused","message":"OpenAI refused the image under its content rules."}}),
        )
        .await
    });
    let output = mcp(
        command,
        [call(json!({"prompt":"A red cube","out":"cube.png"}))],
    )
    .await?;
    let reply = result(&output, "image")?;
    assert_eq!(
        reply,
        json!({"isError":true,"content":[{"type":"text","text":"image_refused: OpenAI refused the image under its content rules."}]})
    );
    server.await.internal()??;
    assert_eq!(fs::read_dir(directory.path()).internal()?.count(), 0);
    Ok(())
}

#[tokio::test]
async fn image_mcp_refuses_explicit_null_options_before_calling_the_worker() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    for field in ["model", "size", "quality", "out"] {
        let command = connected(&listener, directory.path())?;
        let mut fields = json!({"prompt":"A red cube"});
        fields[field] = Value::Null;
        let output = tokio::select! {
            output = mcp(command, [call(fields)]) => output?,
            incoming = listener.accept() => panic!("Unexpected Worker request from {}", incoming.internal()?.1),
        };
        assert_eq!(
            result(&output, "image")?,
            json!({"isError":true,"content":[{"type":"text","text":"invalid_input: Check the image request fields. Use --help for options."}]}),
            "field {field}"
        );
    }
    assert_eq!(fs::read_dir(directory.path()).internal()?.count(), 0);
    Ok(())
}

#[tokio::test]
async fn image_mcp_rejects_an_incomplete_png_without_saving_it() -> Result<()> {
    for (missing, image) in [
        ("image data", "iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnW"),
        (
            "end chunk",
            "iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEElEQVR4nGP4z8AARAwoFABE0AX7pM/egA==",
        ),
        (
            "pixel rows",
            "iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAD0lEQVR4nGP4z8DA8J8BAAf/Af8Bf4mnAAAAAElFTkSuQmCC",
        ),
    ] {
        let directory = tempfile::tempdir().internal()?;
        let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
        let command = connected(&listener, directory.path())?;
        let server = tokio::spawn(async move {
            let (mut stream, _) = listener.accept().await.internal()?;
            worker::request(&mut stream).await?;
            worker::respond(&mut stream, "200 OK", json!({"imageBase64":image})).await
        });
        let output = mcp(
            command,
            [call(json!({"prompt":"A red cube","out":"cube.png"}))],
        )
        .await?;
        server.await.internal()??;
        assert_eq!(
            result(&output, "image")?,
            json!({"isError":true,"content":[{"type":"text","text":"The workspace reply is not valid. Try again."}]}),
            "the PNG is missing its {missing}"
        );
        assert_eq!(fs::read_dir(directory.path()).internal()?.count(), 0);
    }
    Ok(())
}
