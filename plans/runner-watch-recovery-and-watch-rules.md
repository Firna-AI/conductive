# Runner watch recovery and watch rules

Status: Active. [PR #727](https://github.com/Firna-AI/conductive/pull/727) is open. The pull request that completes the work deletes this plan, as the `plans` skill says.

On 2 December 2026, folders that root owned with mode `700` under
`.context/` made the repository watcher of the agent runner fail at each
runner start. The runner exited, systemd restarted it in a loop, and four
production workspaces stayed in `starting`. PR #719 (squash commit
`2a11417a3`, 7 December 2026) made the watcher skip a folder that it
cannot read, with one warning. Every other watch error, such as `ENOSPC`
at the inotify watch limit, still stops the watcher, and at a runner start
it still stops the runner. A skipped folder never gets a watch again, and
the permission tests pass unchecked as root.

On 7 December 2026, Cal chose one option in each of four follow-up items.
This change builds all four in one pull request and closes the items:

- `plans/follow-ups/repository-watcher-stops-after-one-error.md`, option
  B: when the watch fails, also at runner start, the runner keeps running.
  It scans the files about every 30 seconds, and it tries the watch again
  later. A watch error never makes it exit and restart in a loop.
  Rejected: A, a retry with a limit on the tries, because a full watch
  limit fails again. C, watching fewer folders, because it needs another
  option for the errors that remain. D, keeping a partial watch with a
  warning, because a change in a folder with no watch then shows only when
  another change starts a scan.
- `plans/follow-ups/skipped-folder-watch-recovery.md`, option B: keep a
  list of skipped folders, and retry only those after a delay, with one
  warning for each folder, not one for each retry. A skipped repository
  folder recovers too. Rejected: A, a retry on the `ATTRIB` event of the
  parent, C, timed scans while a folder has no watch, D, no code, and E, a
  reopen of the whole watch while a folder stays skipped.
- `plans/follow-ups/unreadable-folder-watch-requirement.md`, option D:
  move the watch rules of "Files and changes" to a new protocol page, and
  add the skip, the timed scan, and the retry rules there. Each code change
  adds its own sentence, so the page never states behaviour that the code
  does not have. The page records the option that Cal rejected on
  2 December 2026: no report of skipped folders to the app, with no new
  runner message and no app text.
- `plans/follow-ups/watcher-tests-skip-as-root.md`, option D: the
  permission tests turn off `CAP_DAC_OVERRIDE` and `CAP_DAC_READ_SEARCH` on
  the test thread, so that they run in full also as root, with no skip.
  This replaces Cal's instruction of 2 December 2026 to skip them as root.

Not covered: `plans/follow-ups/scan-fails-below-unreadable-folder.md`. A
file scan still fails when a path that Git lists is below a folder that
the runner cannot read. Cal chose its option B, but how the lists mark
such paths is still open. The new page keeps the scan rule in its own
sentence, so that the later change can replace it. No change to the
runner messages, the Worker, or the app.

Design calls, each made by the orchestrator on 7 December 2026:

- One delay of 30 seconds drives every retry. While the runner has no
  watch, it tries the watch again every 30 seconds, and it scans the
  repository at each try. While some folders are skipped, it retries only
  those folders every 30 seconds. Reason: one interval to state and to
  test, and Cal's choice gives 30 seconds for the scans. A failed folder
  retry costs one `inotify_add_watch` call for each skipped folder. A
  failed watch retry costs one walk, which is small beside the scan that
  runs with it.
- The timed scans keep a fixed schedule. The file reporter shares one
  waiting scan between watch refreshes, so the work stays at one running
  and one waiting scan, as for a burst of watch events. A schedule that
  counts from the end of each scan was not chosen, because it adds state
  for a rare mode.
- A watch error closes the whole watch, so all its inotify watches go back
  to the shared limit. A watch that fails during a session also starts one
  scan at once, because the changes of the failed batch are not reported
  yet. At a runner start, the scan of each connect does that work.
- A failed retry of the skipped folders that meets another watch error,
  such as `ENOSPC` in the walk of a repaired folder, counts as a watch
  error.
- Logs: one warning when the watch fails, with its error, and with the
  current text "The repository watcher is unavailable.". No line for a
  failed retry. One info line when the watch works again. One warning for
  each skipped folder until it gets its watch, and one info line when it
  gets it. A new skip after that warns again.
- A walk that cannot add a watch again to a folder that keeps its old
  watch, such as the walk after an inotify queue overflow, logs no
  warning. It keeps the folder in the list of skipped folders, so that the
  walk below the folder runs when the folder becomes readable.
- The walk stays on the task that calls the watch, as today, because the
  permission tests turn off the capabilities only on the test thread, and
  their warning capture is thread-local.
- The new page is `docs/protocol/repository-watch.md`, with the sections
  "The watch", "After a restore", "Folders that the runner cannot read",
  and "A watch that fails". The sentence "Branch changes count uncommitted
  and untracked work too." stays in "Files and changes", because it is a
  rule of the Changes list.
- The new page gets no link from
  `docs/protocol/workspaces-and-sandboxes.md`. That doc has 267 lines, so
  a change to it must also split it, as the `documentation` skill says.
  "Files and changes" and the index of protocol pages link the page, as
  option D asked.
- The driver of the watch keeps one set of warned folders for all the
  watches that it opens. Reason: each try of a failed watch and each
  restore opens a new watch, and a set for each watch then warns again at
  each try.
- A watch error never ends the wait for the restore marker, and a failed
  open at start does not skip it. Reason: a watch that opens again before
  the restore ends watches the old view of the disk, so the marker must
  still open it again (orchestrator, 8 December 2026).
- A batch of events arms the retry of the skipped folders only when no
  retry is armed. Reason: a busy repository sends batches more often than
  every 30 seconds, and a timer that each batch moves then never fires
  (orchestrator, 8 December 2026).
- A folder that gets its watch and lists without error leaves the warned
  set, also in a later watch, and its info line pairs with its warning. A
  complete open walk drops each warned folder that it did not skip.
  Reason: a later skip of the same folder must warn again (orchestrator,
  8 December 2026).
- A walk checks whether a denied folder already had a watch only when it
  needs the answer. Reason: a check of every folder against every watched
  path made each walk quadratic, 3.7 seconds for 17,300 folders in a
  one-time measurement (orchestrator, 8 December 2026).
- On 8 December 2026, the `models` table moved the `non-ui implementor`
  action from Codex to Claude Opus, and the `first-pass review agent` to
  Claude Sonnet. Cal asked to move the rest of the code work after three
  usage-limit stops of the Codex session.

Contract owners:

- [Repository watch](../docs/protocol/repository-watch.md), new.
- [Files and changes](../docs/protocol/workspace-tools.md#files-and-changes).
- The [cnd-runner README](../crates/cnd-runner/README.md).

## Milestone 1: Documentation and protocol

Depends on: none

Write the new watch page with all three rules, move the watch rules out of
"Files and changes", and update the follow-up items that link the four
closed items. The page and the code land in one commit, so the page needs
no status line.

- [x] Create `docs/protocol/repository-watch.md` from the moved watch
      sentence and restore rule, the skip rule with its decision, the
      recovery rule, and the timed-scan rule with its decision.
- [x] Link the page from "Files and changes" and from
      `docs/architecture/protocol-docs-workspaces.md`. Check each relative
      link by hand.
- [x] Read both legal pages and every public guide in full. Update each
      sentence that restates a changed fact.
- [x] Update each follow-up item that links one of the four closed items,
      or names a moved line of `workspace-tools.md`.

Evidence: `.context/runner-watch-recovery/reports/` and
`.context/runner-watch-recovery/guide-reads/`.

## Milestone 2: Root-safe permission tests

Depends on: none

- [x] Make `UnreadableFolder::create` turn off the two capabilities on the
      test thread and restore them on drop. Remove the two early returns.
      Fail when the folder stays readable.
- [x] Add `rustix` with the `thread` feature under `[dev-dependencies]`.
- [x] Run the permission tests as root once, and save the output under
      `.context/runner-watch-recovery/`.

## Milestone 3: Skipped-folder recovery

Depends on: 2

- [x] Keep the skipped folders of each watch, warn once for each folder,
      and add `RepositoryWatch` methods that report and retry them.
- [x] Let the `monitor` loop retry them every 30 seconds through
      `WatchDriver::delay`, and scan once when a watch comes back.
- [x] Add virtual-clock tests for the schedule, and native recovery tests
      for the start, a new folder, and a skipped repository folder, each
      with one warning across all retries. Cover the restore at the
      virtual-clock level.

## Milestone 4: Watch failure fallback

Depends on: 3

- [x] Make `ReportWatchService::start` keep running when the watch does
      not open.
- [x] Replace each exit of the `monitor` loop on a watch error with the
      fallback: close the watch, scan, and try the watch again with a scan
      every 30 seconds until the watch opens.
- [x] Add virtual-clock tests for a failed start, a failed watch, a failed
      restore reopen, and a failed retry.

Evidence: `.context/runner-watch-recovery/failure-evidence.md`,
`root-run.log`, `old-fixture-root.log`, `repeat-runs.log`, and
`orchestrator-checks.log` in the same folder.

## Milestone 5: README

Depends on: 1, 4

- [x] Update the cnd-runner README: responsibilities, the watch paragraph,
      the tests, Key Code, and Related Docs.

## Milestone 6: Verification, commit, pull request, review, and merge

Depends on: every other milestone

Cal asked for the pull request before the review, so the plan stays until
the last commit of the work.

- [x] Run `cargo fmt --all -- --check`,
      `cargo clippy --workspace --all-targets -- -D warnings`,
      `cargo test -p cnd-runner`, and `cargo test --workspace`. Run each
      new asynchronous test 10 times.
- [x] Commit with Conventional Commits and push the branch.
- [x] Open the pull request into `main`.
- [x] Review the complete diff against `origin/main` with the
      `implementation-review` skill. Report the findings, then apply the
      fix rule: fix the `fix now` findings, record follow-up items under
      `plans/follow-ups/` for the rest, re-review once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
Evidence of the checks: `.context/runner-watch-recovery/orchestrator-checks-round-1.log`,
`repeat-runs-round-1.log`, and `root-run-round-1.log`.

- [ ] Merge with `gh pr merge --squash --match-head-commit <sha>` when
      `Complete gate` and `Rust gate` pass, as Cal allowed for this work.
