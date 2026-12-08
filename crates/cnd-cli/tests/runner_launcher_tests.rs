//! The runner launcher passes its arguments on, so a memory resume keeps the process-start ID.
//!
//! `worker/chat/integration/runner-launcher.test.ts` checks the mapping of the env file.

use std::error::Error;
use std::fs;
use std::os::unix::fs::PermissionsExt;
use std::path::Path;
use std::process::Command;

/// The launcher with its fixed sandbox paths moved into one test folder.
fn local_launcher(root: &Path) -> Result<String, Box<dyn Error>> {
    let source = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../image/runner-start.sh");
    let mut launcher = fs::read_to_string(source)?;
    let moves = [
        ("/run/ascii-secrets/env.sh", root.join("env.sh")),
        ("/run/conductive/workspace-ready", root.join("ready")),
        (
            "/opt/conductive/current/conductive",
            root.join("conductive"),
        ),
        ("@RUNNER_PATH@", "/runner-route".into()),
    ];
    for (fixed, local) in moves {
        assert!(launcher.contains(fixed), "the launcher names {fixed}");
        launcher = launcher.replace(fixed, &local.to_string_lossy());
    }
    Ok(launcher)
}

#[test]
fn the_launcher_passes_its_arguments_to_the_runner() -> Result<(), Box<dyn Error>> {
    let folder = tempfile::tempdir()?;
    let root = folder.path();
    let repository = root.join("repository");
    fs::create_dir(&repository)?;
    fs::write(root.join("ready"), "")?;
    fs::write(
        root.join("env.sh"),
        format!(
            "export WORKSPACE_TOKEN='token'\n\
             export CONDUCTIVE_WORKSPACE_ID='workspace'\n\
             export CONDUCTIVE_REPOSITORY_DIR='{}'\n\
             export CONDUCTIVE_MACHINE_ORIGIN='https://machines.test'\n",
            repository.display()
        ),
    )?;
    let program = root.join("conductive");
    fs::write(&program, "#!/bin/sh\nprintf '%s\\n' \"$@\"\n")?;
    fs::set_permissions(&program, fs::Permissions::from_mode(0o755))?;
    let launcher = root.join("runner-start.sh");
    fs::write(&launcher, local_launcher(root)?)?;
    let output = Command::new("/bin/sh")
        .arg(&launcher)
        .args(["--process-start-id", "kept-id"])
        .env_clear()
        .env("PATH", "/usr/bin:/bin")
        .output()?;
    assert_eq!(output.status.code(), Some(0), "{output:?}");
    assert_eq!(
        String::from_utf8(output.stdout)?,
        "runner\n--process-start-id\nkept-id\n"
    );
    Ok(())
}
