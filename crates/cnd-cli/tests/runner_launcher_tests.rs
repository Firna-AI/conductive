//! A memory resume runs the runner launcher in the same process, with only the service values and
//! the kept process-start ID. The launcher passes its arguments on to the runner.
//!
//! `worker/chat/integration/runner-launcher.test.ts` checks the mapping of the env file.

use std::error::Error;
use std::fs;
use std::os::unix::fs::PermissionsExt;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::Arc;

use cnd_cli::runner_reload::relaunch::{PROCESS_START_ID_OPTION, Relaunch};
use cnd_cli::runner_reload::stop::RunnerStop;
use cnd_cli::runner_update::process::SystemSwap;

type TestResult = Result<(), Box<dyn Error>>;

/// The relaunch test below. Its child process runs it alone, through this name.
const RELAUNCH_TEST: &str =
    "a_memory_resume_runs_the_launcher_in_place_with_only_the_service_values";

/// Set only in the child process of the relaunch test: the launcher that the relaunch executes.
const CHILD_LAUNCHER: &str = "CND_TEST_RELAUNCH_LAUNCHER";

const PROCESS_START_ID: &str = "3b241101-e2bb-4255-8caf-4136c566a962";

/// The values of the runner process before a memory resume: three service values, then two others.
const RUNNER_VALUES: [(&str, &str); 5] = [
    ("PATH", "/usr/bin:/bin"),
    ("HOME", "/home/user"),
    ("LC_ALL", "C.UTF-8"),
    ("WORKSPACE_TOKEN", "old-token"),
    ("REMOVED_ORG_VALUE", "old"),
];

/// Records its process ID, its arguments, and its values in its own folder. `/proc` holds the
/// values that its exec received, without the values that the shell adds, such as `PWD`.
const RECORDING_LAUNCHER: &str = r#"#!/bin/sh
folder=${0%/*}
printf '%s\n' "$$" > "$folder/pid"
printf '%s\n' "$@" > "$folder/arguments"
/bin/cat "/proc/$$/environ" > "$folder/environment"
"#;

/// The child process: a runner that accepted a memory resume relaunches through the real exec.
fn relaunch_in_place(launcher: PathBuf) -> TestResult {
    let (stop, _shutdown) = RunnerStop::channel();
    stop.reload();
    let relaunch = Relaunch {
        processes: Arc::new(SystemSwap),
        start_script: launcher,
        process_start_id: PROCESS_START_ID.into(),
    };
    relaunch.after_shutdown(&stop, std::env::vars_os().collect())?;
    Err("the relaunch returned, so no launcher ran".into())
}

#[test]
fn a_memory_resume_runs_the_launcher_in_place_with_only_the_service_values() -> TestResult {
    if let Some(launcher) = std::env::var_os(CHILD_LAUNCHER) {
        return relaunch_in_place(launcher.into());
    }
    let folder = tempfile::tempdir()?;
    let launcher = folder.path().join("runner-start.sh");
    fs::write(&launcher, RECORDING_LAUNCHER)?;
    fs::set_permissions(&launcher, fs::Permissions::from_mode(0o755))?;
    let runner = Command::new(std::env::current_exe()?)
        .args([RELAUNCH_TEST, "--exact"])
        .env_clear()
        .envs(RUNNER_VALUES)
        .env(CHILD_LAUNCHER, &launcher)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()?;
    let runner_process = runner.id();
    let output = runner.wait_with_output()?;
    assert_eq!(output.status.code(), Some(0), "{output:?}");
    let record = |name: &str| {
        fs::read_to_string(folder.path().join(name))
            .map_err(|error| format!("the launcher wrote no {name}: {error}, {output:?}"))
    };
    assert_eq!(record("pid")?, format!("{runner_process}\n"));
    assert_eq!(
        record("arguments")?,
        format!("{PROCESS_START_ID_OPTION}\n{PROCESS_START_ID}\n")
    );
    let environment = record("environment")?;
    let mut values: Vec<&str> = environment.split_terminator('\0').collect();
    values.sort_unstable();
    assert_eq!(
        values,
        ["HOME=/home/user", "LC_ALL=C.UTF-8", "PATH=/usr/bin:/bin"]
    );
    Ok(())
}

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
fn the_launcher_passes_its_arguments_to_the_runner() -> TestResult {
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
