# Faster Continue

Status: Active. On branch `calummoore/branch-continue-time-xna3`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

Continue moves a workspace to a new branch after its pull request merged.
It is slow. On a running cloud computer with this repository, it takes
about 15 to 20 seconds. Two causes give most of that time:

- The fetch phase downloads the full history of the base branch into a new,
  empty bare staging repository. On this repository that is 53 MB and about
  6 seconds. A normal fetch into the working repository takes 0.9 seconds.
  The cost grows with the size of the repository.
- The job runs one step for each alarm of the workspace object, with 1
  second between alarms. About seven steps pay that second, also when a
  step has nothing to wait for.

On 1 December 2026, Cal chose option C of the first question: do all three
of these parts. Measurements are in `.context/faster-continue/`.

- Reuse the objects of the working repository in the staging fetch.
- Run the steps of the job without the 1-second gaps.
- Add job step records for Continue, so that real runs show the effect.

The alternatives were: only the fetch change, only the gap change, and no
change. Reason: the fetch and the gaps are separate costs, and only records
from real runs show the result.

This change does not cover these parts:

- The start of a stopped cloud computer before Continue. The start has its
  own records and its own perf work.
- The 1-second poll of the app for the result of the job, in
  `src/github/barRuns.ts`. Merge shares that poll. Design call, 1 December
  2026: keep it. Reason: it adds at most 1 second, and a faster poll doubles
  the requests of each open bar.
- The same 1-second gaps in the repository change job of
  `worker/lifecycle/repository-change.ts`. A follow-up item records it.

Contract owners:

- [Step timing](../docs/protocol/step-timing.md#job-step-records).
- [GitHub tokens in the Worker](../docs/protocol/github-tokens-worker.md#continue),
  for the rule that no Git setting of the repository folder runs with the
  member token.
- The [Continue guide](../worker/lifecycle/continue.md) and the
  [lifecycle README](../worker/lifecycle/README.md#job-step-records).
- The [migrations README](../migrations/README.md).

## Design

### The fetch reuses local objects

Design call, 1 December 2026. Four flows build their fetch with
`baseChangeFetchCommand` in `worker/lifecycle/base-change-commands.ts`:
Continue, a moved base, the head sync of the merge queue, and a repository
change. Only Continue reuses local objects in this change. The other flows
pass no local commits and keep the full fetch. Reason: a repository change
fetches a new repository, and the other two flows need their own reads and
tests. A follow-up item records them.

1. In the `check` phase, before the credential scope of the fetch opens,
   Continue reads two commits of the working repository: `HEAD` and
   `refs/remotes/origin/<base>`. A token-free command reads them with the
   isolated Git of `BASE_CHANGE_GIT`, as the local-work check runs Git in
   that repository already. The job stores the commits.
2. The read gives no commits when the working repository has no plain
   `.git/objects` folder, has a `.git/shallow` file, or has its own
   `objects/info/alternates` file. Then the fetch downloads the full
   history, as now.
3. With stored commits, the fetch command writes the objects folder of the
   working repository into `objects/info/alternates` of the stage. It
   stores each commit under `refs/conductive/have/` of the stage.
4. The fetch runs with the turn ID only in its own environment. It sets
   `core.alternateRefsCommand=/bin/true`, `core.commitGraph=false`, and
   `core.multiPackIndex=false`. So Git starts no process in the working
   repository, and reads no Git setting, commit graph, or multi-pack index
   of it. The stored commits tell GitHub what the stage has, and GitHub
   sends only the new objects.
5. A time limit of 120 seconds holds this fetch. When it fails or times
   out, the command removes the alternates file and the stored commits, and
   runs the full fetch, as now.
6. The move phase stays as it is. It imports the new objects from the stage
   into the working repository. The stage depends on the working
   repository, never the other way. So the removal of the stage loses
   nothing.

Reason: this keeps the token rule of
[GitHub tokens in the Worker](../docs/protocol/github-tokens-worker.md#continue).
No Git setting of the working repository runs while the scope is open. A
changed or broken object in the working repository harms only that
repository, which the move writes into anyway. A broken reuse falls back
to the full fetch. A check with Git 2.43.0 confirmed the settings of step 4,
and cut a sample download from 615 objects to 15.

These ways were left out:

- A shallow fetch into the stage. The import into the working repository
  then fails or makes that repository shallow.
- A fetch in the working repository. Its Git settings and hooks would run
  with the token.
- A staging repository that stays between jobs. The first Continue of each
  workspace stays slow, and the stage needs its own cleanup.

### No gaps between steps

Design call, 1 December 2026. It follows the start loop of
`worker/lifecycle/start-loop.md`.

- `advanceContinue` returns the wait before the next step:
  - none, after a step that changed the phase, started a command, or saw a
    command end
  - 250 milliseconds while a fetch or move command runs, for the first 5
    seconds of that command, then 1 second
  - 1 second while the cloud computer starts, as now
- `WorkspaceContinue.advanceOwned` runs the next step in the same alarm run
  while the wait is none, up to 6 steps and 5 seconds. Then it schedules the
  alarm at the wait.
- Reason: a step that waits for nothing then costs no alarm. A short command
  is noticed sooner, and a long full fetch does not poll 4 times a second.

### Continue step records

Design call, 1 December 2026. The rules of
[Job step records](../docs/protocol/step-timing.md#job-step-records) apply.

- A new migration rebuilds `job_steps`, so that its `job_kind` accepts
  `continue`. It keeps every column, default, index, row, and the primary
  key `(job_id, step)` that the upserts of the previous Worker name. So the
  previous Worker keeps working. Count the rows of production first, because
  the copy holds the other D1 queries during the deploy. `job_runs` stays as
  it is.
- The steps are the phases of the job: `verify`, `resume`, `check`,
  `fetch`, `move`, and `publish`. The `verify` step begins at the admission
  of the job, so it holds the wait for the first alarm.
- Each phase change ends the old step and begins the new step. The end of
  the job ends the open step: `done` when the job continued or asked about
  local work, and `failed` otherwise.
- The job keeps the times of its steps in its stored record, which each
  phase change saves already. The end of the job sends all its steps to D1
  in one batch. So the records add no D1 call while the job runs.
- The job ID of the Continue job is the job ID of its records. A job from
  before this change gets no records.
- A failed send logs a warning and drops the records. It never fails the
  job.
- Continue gets no run records. Reason: the run records hold start-specific
  fields. With the gaps gone, the phase lengths show where Continue waits.

## Decisions

### 1. How do we get a baseline of real runs?

- **Severity:** Medium. **Effort:** Small, for the recommended option.
- **Source:** Design.
- **Category:** Process.
- **Location:** None.
- **Background:** Cal chose to make Continue faster and to add step records
  for Continue. The records let operators compare the length of real runs
  before and after the speed changes. Each pull request deploys to
  production when it merges.
- **Problem:** When one pull request holds both parts, the records start at
  the same time as the speed changes. Then no record shows a real run from
  before the change.
- **Impact if no action:** The only number from before the change is the
  measurement on one cloud computer with one repository.
- **Root question:** How do we show how much the speed changes shorten real
  Continue runs?
- **Options:**
  - **A.** One pull request with all three parts. The baseline is the
    measurement in `.context/faster-continue/`. Users get the speed changes
    soonest. Effort: Small.
  - **B.** Two pull requests. The first holds the records. The second holds
    the speed changes, from a sub-workspace. It merges after the records
    show 10 real runs or after 3 days, whichever comes first. Users wait up
    to 3 days for the speed changes. Effort: Small.
  - **C.** One pull request, as in A. Before the merge, an operator reads
    the Worker logs of recent real runs: the time from the Continue request
    to the last poll of its result. It needs access to the Cloudflare logs,
    and it gives only the whole length of each run. Effort: Small.
  - **D.** One pull request. The speed changes run only for half of the
    Continue jobs, by a fixed rule on the job ID. A later pull request
    removes the old path. Both paths need tests, and half of the users
    wait. Effort: Medium.
  - **E.** As B, and the repository change job also gets step records now.
    It has the same gaps. One recorder and the same rebuild of `job_steps`
    serve both jobs. It adds a requirement for a second job. Effort: Medium.
- **Left out:** Timed test runs on prepared repositories. They measure test
  runs, not real runs.
- **Wider fix:** E. The repository change job has the same gaps and no
  records.
- **Previous examples:** Pull request #488 added the start records on 20
  November 2026. Pull request #620 made starts faster about 8 hours later.
- **Recommendation:** B. It gives the step lengths before and after the
  change from real runs, and the limit keeps the delay short. When the
  limit ends with few runs, add C. E best protects the codebase.
- **Action:** ask the user, because the options trade a correct baseline
  against a delay of the speed changes, and none is clearly best.

## Milestone 1: Documentation and protocol

Depends on: none

The docs state the requirements and the design for the work below.

- [x] Update `docs/protocol/step-timing.md`: Continue gets step records,
      and its steps are its phases. Remove the sentence that Continue gets
      no records.
- [x] Read `src/marketing/terms.ts`, `src/marketing/privacy.ts`, and each
      guide in `src/marketing/docs/` in full. Update each sentence that
      restates a changed fact.
- [x] Update the Continue guide `worker/lifecycle/continue.md`: the fetch
      that reuses local objects, the waits between steps, and the records.
- [x] Update `worker/lifecycle/README.md` and the doc of the moved-base
      fetch for the shared fetch change.

## Milestone 2: Continue step records

Depends on: 1

- [x] Add the migration that rebuilds `job_steps` with the job kind
      `continue`, and its line and reserved range in `migrations/README.md`.
- [x] Add `continue` to the job kinds of `worker/lifecycle/job-steps.ts`.
- [x] Keep the step times in the stored job, and send them in one D1 batch
      at the end of the job.
- [x] Test: a Continue job writes one step row for each phase, with the
      right outcome on success, on a local-work question, and on a failure.
- [x] Test: a failed record write does not stop the job.

## Milestone 3: The fetch reuses local objects

Depends on: 1

- [x] Read the local commits in the `check` phase with a token-free
      command, and store them in the job.
- [x] Change `baseChangeFetchCommand` as the design says. Only Continue
      passes local commits.
- [x] Native test: a Continue fetch with a local base commit downloads only
      the new objects, and the move gives the right branch.
- [x] Native test: a shallow working repository and a missing base commit
      fall back to the full fetch.
- [x] Native test: while the fetch runs, Git reads nothing of the working
      settings. A config include of a FIFO in the working repository must
      not stall the fetch.
- [x] Native test: a fetch with reuse that fails falls back to the full
      fetch.

## Milestone 4: No gaps between steps

Depends on: 2

- [x] Return the wait from `advanceContinue`, and run the steps without a
      wait in one alarm run, as the design says.
- [x] Test: a Continue on a running computer reaches `publish` with no
      alarm between steps that wait for nothing.
- [x] Test: a running command is polled again after 250 milliseconds.

## Milestone 5: Verification, commit, review, and pull request

Depends on: every other milestone

- [x] Run the targeted tests and the complete gate named in `AGENTS.md`.
- [x] Time a Continue fetch on this cloud computer again, and save the
      result in `.context/faster-continue/`.
- [x] Add follow-up items: the gaps of the repository change job, the
      reuse for the other three fetch flows, and the fetch ID that any
      process of the cloud computer can read during a fetch.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
  Review summary, 2 December 2026: round 1 found six findings. Its checks
  removed one as outside the scope, and five were fixed in `4679898b5`.
  Round 2 found three more. One was removed as speculative, one was fixed
  in `58d075acb`, and one was deferred to a follow-up item. The findings
  file is in `.context/reviews/calummoore/branch-continue-time-xna3/`.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] After some days of records, compare the Continue step lengths with
      the baseline, and report the result to Cal.
