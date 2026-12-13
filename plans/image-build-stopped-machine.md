# Org image builds whose save stops the machine

Status: Active. On branch `calummoore/instabox-sandbox-provider-v3-3gk9`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

An org image build reads its build machine before each step after the
allocation. It fails the build when the machine is stopped or broken. The
Instabox save stops the machine cold before it saves the disks, and the
machine stays stopped after the save. So the check rejects the machine that
the save needs. A slow stop fails the build in its snapshot step. A fast
stop fails it in its publish step, and the cleanup of the failed build then
deletes the ready image. So no org image build or refresh on Instabox can
succeed. On 13 December 2026, the production switch build
`f16ps0-JrZJp_jlgqp8p4wbV76M-49Yn-UIthVm8N4U` failed in its snapshot step.
A local reproduction with the real Instabox client and the fake Instabox
API showed the slow-stop path.

Cal chose option A on 13 December 2026, in the brainstorm session "Review
Instabox snapshot fix options": the build checks its machine only until the
save begins, and the publish step reads no machine. The options that lost:

- B: a fact for each provider kind, with which the build stops the machine
  itself before the save. It gives the same result, but the build and the
  adapter must then agree on the stop, and each kind needs its own tests.
- C: a live save of a running Instabox machine after a `sync`. It drops
  design call 13 of the Instabox change, which stops the machine because a
  live save can miss writes that are not yet on disk. A paused machine also
  still ends up stopped, so C needs the publish part of A too.

The change keeps these requirements: no saved image holds memory, a failed
build keeps the last good image, and the 60-minute limit covers the whole
build. It changes no protocol doc, no provider adapter, no stored data, and
no runner message. No requirement was missing: the
[org image doc](../docs/protocol/org-image.md#the-org-image) already says
that a good build replaces the image, and this defect stopped good builds.

Design calls, made by the orchestrator on 13 December 2026:

1. The snapshot name of the build marks the start of the save. The column
   exists, so the change needs no migration. It is null in each phase
   before the save, and the snapshot step writes it before its first save
   request.
2. After the save begins, a stopped machine is accepted, and a broken
   machine still fails the build. A save can stop a machine, but it never
   breaks one.
3. A machine that still starts or stops makes the build wait, as before,
   because a save can return while its stop still runs. The
   [retry guide](../worker/lifecycle/provider-retries.md#the-retry-policy)
   gives the timing of the retry window that the first 503 of the save
   opens.
4. The publish step reads no machine. Publish and cleanup only write D1 and
   delete the machine. A ready image then publishes also when its machine
   stopped or broke after the save.
5. Only a running machine gets the deadline update. A machine that does not
   run has no run limit to move.
6. The provider adapters do not change. The Instabox save already sends the
   same key for each save of one name. So a later call sends the first save
   request, or replays it when its reply was lost, and never makes a second
   snapshot.

Contract owners:

- [Org image](../docs/protocol/org-image.md#the-org-image).
- [Image builds](../worker/lifecycle/image-builds.md#build-jobs).
- The [Instabox sandbox client README](../worker/sandbox/instabox/README.md#snapshots).

## Milestone 1: Documentation

Depends on: none

The READMEs state the rule of the machine check and what a save can do to
its machine. No protocol doc changes, because the behaviour at the boundary
stays.

- [x] In the section "Build jobs" of `worker/lifecycle/image-builds.md`,
      state the machine check: before the save, a stopped or broken machine
      fails the build, and a machine that starts or stops makes it wait.
      From the snapshot name on, a stopped machine is accepted, and a
      broken one still fails it. The publish step reads no machine.
- [x] In the section "Snapshots" of `worker/sandbox/instabox/README.md`,
      state that the machine stays stopped after the save, and that a save
      that finds the stop still running gives 503, so the caller tries the
      save again.
- [x] In `worker/sandbox/README.md`, next to "Snapshot saves never keep
      memory", state that a save can stop its sandbox, and that the sandbox
      can stay stopped after the save.

## Milestone 2: The machine check and its tests

Depends on: 1

`advanceBuildStep` in `worker/lifecycle/image-build-steps.ts` gets the rule
of the design calls. Tests at the entry point `advanceImageBuild` prove it.

- [x] Add a test helper that runs an org image build on the app's Instabox
      account, with the fake Instabox API and the backend fixture.
- [x] Add the slow-stop case: the stop runs longer than the first save
      call. The build waits, then saves, publishes, and cleans up. See it
      fail on the unchanged code in the snapshot step.
- [x] Add the fast-stop case: the stop ends within the first save call.
      The build publishes and cleans up. See it fail on the unchanged code
      in the publish step.
- [x] Add the guard case on Boat: a machine that stops in the install step
      fails the build at once. It passes on the unchanged code too.
- [x] Change the machine check of `advanceBuildStep`.
- [x] Add a doc comment to `saveSnapshot` of `SandboxProvider` in
      `worker/sandbox/provider.ts`: a save can stop the sandbox, and the
      sandbox can stay stopped.
- [x] Break each condition of the new check in turn, and see a case fail.
- [x] Run each new test 10 times. Save the counts under
      `.context/image-build-stopped-machine/`.
- [x] Move two existing tests off the machine read of the publish step,
      which they used as a hook. Found during this milestone.
  - [x] The deadline test crosses the deadline at the last machine read
        before the save. It stays the test of the deadline check that
        follows the machine read.
  - [x] The publication race test pauses at the publish write, with every
        assertion kept.
- [x] Run the targeted tests, `npm run typecheck`, `npm run lint`, and
      `npm run format:check`.

Evidence: the red run, the break checks, the repeat counts, and the test
runs are under `.context/image-build-stopped-machine/`.

## Milestone 3: Verification, commit, review, and pull request

Depends on: 1, 2

- [x] Run the targeted tests and the complete gate named in `AGENTS.md`.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request as the `finish-work` skill says. Its
      description into `main` starts with the `Needs an answer before
      merge` section. It also gives the decisions and the design calls of
      this plan with their dates, a permalink to this plan, and the
      follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] After the deploy, an operator runs the switch build of the test org
      on `instabox` again. Check that the build succeeds, that its
      `phase:publish` step ends `done`, and that its Instabox snapshot
      record is `ready` with an ID. Merge this task into
      `plans/follow-ups/instabox-production-rollout.md` when the plan goes.
