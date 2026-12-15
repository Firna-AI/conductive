# One Instabox call writes the env file

Status: Active. On branch `calummoore/start-speed-one-instabox-environment-alo4`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

The Worker writes the env file of a cloud computer, `/run/ascii-secrets/env.sh`,
after each create and each resume. The shared `writeEnvironment` in
`worker/sandbox/machine/environment.ts` writes it in three guest calls: a
root `prepare`, an upload as the user, and a root `commit`. On Instabox each
guest call costs 1.8 to 2.2 s, even for `true`. On 14 December 2026 the
three calls took 2.68 s, 2.41 s, and 2.69 s, while the helpers worked for
only 0.19 s.

Decision, 15 December 2026: Cal chose option B of the follow-up item "The
environment write makes three slow calls", in the parent workspace "cloud
startup slow", pull request #748. On Instabox, one root helper call does
`prepare`, reads the values from its standard input, and does `commit`. The
values stay out of arguments, logs, and output. E2B keeps its three calls,
because it starts each helper with `stdin: false`. Rejected: A, change
nothing until Instabox runs real orgs, because each Instabox create and
resume then keeps losing about 5 s. Rejected: C, send the values with the
first command of the next start phase, because it ties the write to the
first command of each phase on each provider, with a large effort.

The change keeps the file modes, the owner, the atomic commit, and the
ingress metadata of the three calls. It does not cover the length limit of
org env vars, which `plans/follow-ups/long-org-env-vars-stop-sandbox-starts.md`
records.

Design calls, all mine, 15 December 2026:

- The shared machine layer keeps the one env file writer, as
  `docs/architecture/components.md` says. Its transport is a union of two
  kinds. An upload transport, E2B, uploads the bytes between two root
  helper calls. An input transport, Instabox, gives the bytes to one root
  helper on its standard input. Reason: each transport then has exactly one
  way, and Instabox keeps no unused upload. An optional method was
  rejected, because Instabox then keeps a dead upload. Two exported writers
  were rejected, because the cleanup and the config then exist twice.
- The new helper kind `environment_write` reads the whole input and checks
  its size before it changes the disk. Reason: a wrong input then leaves no
  temporary file and no changed folder.
- The helper writes through the descriptor that created the temporary file
  with `O_EXCL` and `O_NOFOLLOW`, then syncs it, then runs the same commit
  as `environment_commit`. Reason: root opens no path a second time, and
  the modes, the owner, and the atomic replace stay those of the three
  calls.
- The helper removes its temporary file when a later step fails. The
  shared writer keeps its cleanup call after each failure, for both
  transports. Reason: a killed helper or a lost stream can still leave the
  file, and the call costs time only on a failure.
- The 1 MiB limit of the command input moves from the Instabox upload to
  the Instabox input method, before the call.
- `worker/sandbox/instabox/file-input.py`, `writeInput`, the runtime test of
  `file-input.py`, and the `file_input`, `environment_prepare`, and
  `environment_commit` cases of the fake Instabox guest go. Reason: after
  the change, no Instabox code sends them, so they are dead code.
- No protocol doc changes. Reason: no protocol doc, legal page, or public
  guide states the number of guest calls or the way of the write. The
  requirements that each sandbox gets the env vars at create and at each
  resume, that no saved snapshot holds the secrets of a start, and that each
  Instabox command asks for no record of its output stay true.
- The new `create_temporary`, which `prepare` and `environment_write`
  share, removes the file that it created when the owner change fails.
  Reason: a create then leaves no partial file. For E2B the end state stays
  the same, because its cleanup call then finds no file. A flag that kept
  the old `prepare` path was rejected as more code for no gain.

Assumption: `sudo` on the Instabox template passes the standard input to
the command, and it does not log the command input. Evidence: the image's
sudoers file only grants passwordless sudo, in
`image/linux/install-base.sh:33`. A local run with sudo 1.9.15p5 and
`use_pty` gave the exact input bytes to a root helper through the real
launcher. A live Instabox check proves it on the template. That check needs
the `instabox` key, the base snapshot ID, and a real machine.

Design call, 15 December 2026, mine, after review finding 1. It replaces
the calls above about a root `environment_write` that reads the input,
writes through its own descriptor, and removes its own temporary file, the
call about `create_temporary`, and the assumption above:

- The one guest call runs the shared helper as the machine's user, not as
  root. The helper reads the values from its command input and checks
  their size. It runs the existing root `environment_prepare` step through
  `sudo -n` with no input. It writes the protected temporary file as the
  user, as `file-input.py` did. It runs the root `environment_commit` step
  in the same way. After a failed write or commit step, it runs the root
  `environment_cleanup` step. After each failed guest call, the Worker
  also runs that step in one more call. `prepare` keeps its code from
  `main`.
- `InstaboxGuest` gives command input only to a helper of the machine's
  user, so no caller can give input to a root helper.
- Reason: a sudo policy with input logging records the input of a root
  command. The template or an org install script can turn it on. So a
  root reader could put the values in a log. Now root never gets the
  values, and the steps are those of the three calls. Cal's decision chose
  one guest call with the values on its input, and this keeps it.
- The root steps need the helper source, so the config of the call holds
  it. The call then sends the source twice, about 5 KB more. A launcher
  global was rejected, because it ties the shared helper to the Instabox
  launcher.

Design call, 15 December 2026, mine, after review findings 5 and 6. It
replaces the call above that put the 1 MiB check in the Instabox input
method:

- The input transport declares the byte limit of its command input. The
  shared writer refuses a larger env file with `invalid_request` before
  any guest call. Reason: no guest work started, so the refusal needs no
  cleanup call, which costs about 2 seconds on Instabox.
- The order of the steps and the cleanup after a failure live in the code
  comments of the helper and of the shared writer. The Instabox README
  keeps only the rules of the area. Reason: the `documentation` skill puts
  call order in the code.

Contract owners:

- [Startup script and env vars](../docs/protocol/startup-script-and-env-vars.md#env-vars).
- [What a sandbox holds](../docs/protocol/what-a-sandbox-holds.md#the-secrets-of-a-start).
- The [Instabox README](../worker/sandbox/instabox/README.md) and the
  [shared machine layer README](../worker/sandbox/machine/README.md).

Replaced ways:

- The Instabox upload of the env bytes through `file-input.py` as the user,
  between a root `prepare` and a root `commit` → one `environment_write`
  call as the machine's user, with the bytes as its command input. It runs
  the root `environment_prepare` and `environment_commit` steps through
  `sudo -n` with no input. Consumers:
  the Instabox environment transport, the fake Instabox guest, the runtime
  test of `file-input.py`, the Instabox lifecycle test, and the Instabox
  README. Moved and deleted in Milestone 2.

## Milestone 1: Documentation and protocol

Depends on: none

No requirement changes, so no protocol doc changes.

- [x] Check `docs/protocol/`, `docs/architecture/`, both legal pages, and
      each public guide for a statement about the number of guest calls or
      the way of the env write. None states one.

## Milestone 2: One root helper call on Instabox

Depends on: 1

The shared env writer sends one `environment_write` call through an input
transport. Instabox becomes an input transport. E2B stays an upload
transport.

- [x] Add the `environment_write` kind to `worker/sandbox/machine/environment.py`.
- [x] Make `MachineEnvironmentTransport` a union of the upload and the input
      transport, and send one call through an input transport.
- [x] Make the Instabox environment transport an input transport, with the
      1 MiB limit before the call. Delete `writeInput` and `file-input.py`.
- [x] Replace the `file_input`, `environment_prepare`, and
      `environment_commit` cases of the fake Instabox guest with
      `environment_write`. It checks the byte size of the input, as the real
      helper does.
- [x] Change the Instabox lifecycle test to one root helper call with the
      values only on its input. Add a runtime test of `environment_write`.
      Remove the runtime test of `file-input.py`. See each new test fail
      first. Evidence: `.context/instabox-env-one-call/code-checks/` and
      `.context/instabox-env-one-call/break-checks/`.
- [x] Update the Instabox and the shared machine layer READMEs. Update the
      locations of `plans/follow-ups/long-org-env-vars-stop-sandbox-starts.md`.
- [x] Run a local root smoke test of the shipped launcher and helper in a
      test folder, through `sudo -n` with the bytes on the standard input.
      The stdin proof is in
      `.context/instabox-env-one-call/sudo-stdin-proof.txt`. The smoke test
      is in `.context/instabox-env-one-call/code-checks/root-smoke.log`.

## Milestone 3: Verification, commit, review, and pull request

Depends on: every other milestone

- [x] Run the targeted tests and the complete gate named in `CLAUDE.md`.
      Evidence: `.context/instabox-env-one-call/gate-1.log`.
- [x] Commit with Conventional Commits and push the branch. Commit
      `70a487a44`.
- [x] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
  - [x] Finding 1, option E: one guest call as the user, with the root
        steps through `sudo -n` and no input. Split `InstaboxGuest.execute`.
  - [x] Finding 2, option A: a runtime test of the real `main` entry
        point, with the root steps redirected to the test folder.
  - [x] Update the READMEs for the new flow. Run the root smoke test again.
        Evidence: `.context/instabox-env-one-call/root-smoke-final.log`.
  - [x] Record the follow-up items: the wider fix of finding 2, the helper
        that exits 0 for an unknown kind, and the 400 of a guest setup
        that marks an allocated machine as rejected. Run the fresh check
        of new items. Report:
        `.context/instabox-env-one-call/follow-up-items-check.md`.
  - [x] Round 2, finding 3, option E: a table test of a failed env write,
        with a non-zero exit and a timed-out exit.
  - [x] Round 2, finding 4, option A: an extra-byte case, a missing-file
        case, and the owner calls of `prepare` in the runtime test.
  - [x] Round 2, finding 5, option B: the input transport declares its
        byte limit, and the writer refuses before any guest call.
  - [x] Round 2, finding 6, option D: the README and plan part.
  - [x] Round 2, finding 6, option D: the code comments. Evidence:
        `.context/instabox-env-one-call/code-checks/fix-2/`.
  - [x] Record the follow-up items: one exit rule for both providers, and
        the mutation report that skips the Python helpers. Update the
        Location of `plans/follow-ups/refused-setup-step-rejects-made-machine.md`.
        Run the fresh check of new items. Report:
        `.context/instabox-env-one-call/follow-up-items-check-2.md`. Gate:
        `.context/instabox-env-one-call/gate-3.log`.
- [x] Merge `main` into the branch before the pull request. Merge commit
      `deba1226c`, with no conflict.
- [x] When #748 merged into `main` before this pull request, merge `main`
      and delete `plans/follow-ups/instabox-env-write-three-calls.md`. #748
      was still open, so this step did not apply. The pull request
      description says what to do if #748 merges first.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request as the `finish-work` skill says. Its
      description into `main` starts with the `Needs an answer before
      merge` section. It also gives the decisions and the design calls of
      this plan with their dates, a permalink to this plan, and the
      follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] Run the Instabox live check of `image/instabox/live-check.md` with
      the merged code. Its `environment` and `coldCycle` steps must pass.
      This proves that the user's call runs the root steps through
      `sudo -n` on the template, and that the env file keeps mode 0600 and
      the owner of UID 1000. Follow-up item:
      `plans/follow-ups/instabox-env-one-call-live-check.md`.
