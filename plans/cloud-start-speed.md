# Cloud start speed

Status: Active. On branch `calummoore/cloud-startup-slow-mkap`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

On 14 December 2026, Cal asked why a new workspace takes so long to start. The step records of the last 7 days gave the answer. On Instabox, a create took about 95 s. The one create call took 37 s, and each command step paid about 10 s for one status read, because one Instabox file read takes about 2.3 s and a status read made them one after another. On Boat, a create took 61 s at the median, and nearly all of it ran inside the new sandbox: boot, `git fetch`, `git checkout`, and the runner start.

Cal answered four options on 14 December 2026:

- Item 1, option A: make the file reads of one status read at the same time. Rejected: one status read through a single guest command (more code for one provider), and a question to Instabox alone (unknown result).
- Item 2, option A: time one Instabox create by hand. This is a one-time measurement under `.context/startup/`, with no code.
- Item 2, option B: add the parts of a create request to the job step records. This changes the step list of `docs/protocol/step-timing.md`.
- Item 3, option A: measure cold git on a new Boat sandbox before any change. Rejected for now: read-ahead of git files, and a pool of booted sandboxes, until the measurement confirms the cause.

Design calls, 14 December 2026, my calls:

- The status read keeps its order of rounds: the command record and the exit record, then the sizes of both outputs, then the new bytes of both outputs. Reason: an output read that starts before the exit read ends can miss the last bytes of a finished command. A single round would need that risk.
- A provider reports the parts of a create through an optional second argument of `create`. Only the timed provider of a start passes it. Reason: the provider client knows its own parts, and other callers, such as builds, stay as they are.
- The parts are steps named `computer:request:<part>`. Instabox reports `snapshot`, `dispatch`, `boot`, `disk`, and `environment`. Boat and E2B report none. Reason: the step records of the last 7 days hold creates on Boat and Instabox only, and the Boat create is one call. The E2B create also makes separate calls: one control read, then three guest requests for the environment. Its parts stay out of this change.
- Review round 2, 14 December 2026, my calls: the parts test keeps a resume job, because the records do not branch on the job kind and a create job needs an admission value that nothing reads. Finding 5, a cleanup create that shifts the part numbers, waits as a follow-up item, because it needs a rare failure and "Try again" during the cleanup. Finding 6, which jobs record parts, waits for Cal.
- Review round 1, 14 December 2026, my calls: each later request of one job gets numbered part steps, such as `computer:request:boot:2`, so that the rows of two calls never merge. A part that throws ends as `failed`. The readiness check is inside `boot`. A status read takes `lost` from a missing command record without the wait for the exit read.

Contract owners:

- [Step timing](../docs/protocol/step-timing.md).
- The [machine layer README](../worker/sandbox/machine/README.md), the [Instabox README](../worker/sandbox/instabox/README.md), and [Workspace Durable Object](../worker/lifecycle/workspace-object.md).

## Milestone 1: Documentation and protocol

Depends on: none

- [x] Add the parts of a create request to the step list of `docs/protocol/step-timing.md`, with the decision.
- [x] Read both legal pages and each public guide for a sentence that restates the step list.

## Milestone 2: Status reads at the same time

Depends on: none

- [x] Read the command record and the exit record at the same time, then both output sizes, then both outputs.
- [x] Add a test that fails when the reads of a round run one after another.
- [x] Update the machine layer and Instabox READMEs.

## Milestone 3: Parts of a create in the step records

Depends on: 1

- [x] Add the optional create observer to the provider interface.
- [x] Mark each part in the run timer, and turn the marks into `computer:request:<part>` steps.
- [x] Report the parts in the Instabox create.
- [x] Tests: the marks give the part steps, and the Instabox create reports its parts in order.
- [x] Update `worker/lifecycle/workspace-object.md` and the Instabox README.

## Milestone 4: Measurements

Depends on: none

- [x] Time one Instabox create by hand. Evidence in `.context/startup/`.
- [x] Measure cold and warm git on a new Boat sandbox. Evidence in `.context/startup/`.
- [x] Record each further speed-up from the measurements as a follow-up item.

## Milestone 5: Finish

Depends on: 2, 3, 4

- [x] Run the complete gate and commit and push.
- [x] A reviewer uses the `implementation-review` skill against `origin/main` after the push. Fix the `fix now` findings, record follow-up items for the rest, re-review once, and report.
- [ ] Delete this plan.
- [ ] Open the pull request.
