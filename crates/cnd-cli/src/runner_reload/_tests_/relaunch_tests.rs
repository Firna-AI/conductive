//! A memory resume runs the launcher with only the service values. A signal runs no launcher.

#![allow(clippy::unwrap_used)]

use std::ffi::OsString;
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};

use unimock::{MockFn, Unimock, matching};

use crate::runner_reload::relaunch::{PROCESS_START_ID_OPTION, Relaunch};
use crate::runner_reload::stop::RunnerStop;
use crate::runner_update::ports::SwapProcessesMock;
use crate::update::error::Error;

const PROCESS_START_ID: &str = "3b241101-e2bb-4255-8caf-4136c566a962";

type Launch = (PathBuf, Vec<(OsString, OsString)>, Vec<OsString>);

/// One event of the runner process: a signal, or an accepted memory resume.
type Step = fn(&RunnerStop);

fn values(pairs: &[(&str, &str)]) -> Vec<(OsString, OsString)> {
    pairs
        .iter()
        .map(|(name, value)| (OsString::from(name), OsString::from(value)))
        .collect()
}

fn relaunch(effects: Unimock) -> Relaunch {
    Relaunch {
        processes: Arc::new(effects),
        start_script: PathBuf::from("/install/current/system/runner-start.sh"),
        process_start_id: PROCESS_START_ID.into(),
    }
}

#[test]
fn a_memory_resume_runs_the_launcher_with_the_service_values_and_the_kept_id() {
    let launches: Arc<Mutex<Vec<Launch>>> = Arc::default();
    let recorded = launches.clone();
    let effects = Unimock::new(
        SwapProcessesMock::relaunch
            .next_call(matching!(_, _, _))
            .answers_arc(Arc::new(move |_, script, environment, arguments| {
                recorded.lock().unwrap().push((
                    script.to_path_buf(),
                    environment.to_vec(),
                    arguments.to_vec(),
                ));
                Err(Error::StartFailed)
            })),
    );
    let (stop, _shutdown) = RunnerStop::channel();
    stop.reload();
    let current = values(&[
        ("PATH", "/usr/bin:/bin"),
        ("HOME", "/home/user"),
        ("WORKSPACE_TOKEN", "old-token"),
        ("CONDUCTIVE_WORKSPACE_TOKEN", "old-token"),
        ("LC_ALL", "C.UTF-8"),
        ("CONDUCTIVE_SKILLS_REPOSITORY", "org/old-skills"),
        ("INVOCATION_ID", "unit-run"),
        ("REMOVED_ORG_VALUE", "old"),
        ("TZ", "Europe/London"),
    ]);
    let result = relaunch(effects).after_shutdown(&stop, current);
    assert!(matches!(result, Err(Error::StartFailed)), "{result:?}");
    assert_eq!(
        *launches.lock().unwrap(),
        vec![(
            PathBuf::from("/install/current/system/runner-start.sh"),
            values(&[
                ("PATH", "/usr/bin:/bin"),
                ("HOME", "/home/user"),
                ("LC_ALL", "C.UTF-8"),
                ("INVOCATION_ID", "unit-run"),
            ]),
            vec![
                OsString::from(PROCESS_START_ID_OPTION),
                OsString::from(PROCESS_START_ID)
            ],
        )]
    );
}

#[test]
fn no_launcher_runs_without_a_memory_resume_or_after_a_signal() {
    let cases: [(&str, &[Step], bool); 4] = [
        ("no request", &[], false),
        ("signal", &[RunnerStop::signal], true),
        (
            "signal, then memory resume",
            &[RunnerStop::signal, RunnerStop::reload],
            true,
        ),
        (
            "memory resume, then signal",
            &[RunnerStop::reload, RunnerStop::signal],
            true,
        ),
    ];
    for (case, steps, stopped) in cases {
        let launches = Arc::new(AtomicUsize::new(0));
        let counted = launches.clone();
        let effects = Unimock::new(
            SwapProcessesMock::relaunch
                .each_call(matching!(_, _, _))
                .answers_arc(Arc::new(move |_, _, _, _| {
                    counted.fetch_add(1, Ordering::SeqCst);
                    Err(Error::StartFailed)
                })),
        )
        .no_verify_in_drop();
        let (stop, shutdown) = RunnerStop::channel();
        for step in steps {
            step(&stop);
        }
        let result = relaunch(effects).after_shutdown(&stop, values(&[("PATH", "/bin")]));
        assert!(matches!(result, Ok(())), "{case}: {result:?}");
        assert_eq!(launches.load(Ordering::SeqCst), 0, "{case}");
        assert_eq!(*shutdown.borrow(), stopped, "{case}");
    }
}
