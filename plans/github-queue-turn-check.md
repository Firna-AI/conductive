# Check for GitHub requests that hold the chat queue

Status: Active. On branch `calummoore/retarget-check-github-calls-in-chat-6no0`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

A GitHub request that starts while its caller holds the chat queue of a
workspace stalls chat reads, chat events, and Stop requests for up to 30
seconds. No check reports it. The follow-up item
`plans/follow-ups/github-request-in-queue-turn-check.md` gives the facts.
On 2026-12-07 Cal chose its option **B** ("fix with recommended"): mark
each queue turn in an async context, and check the mark at each GitHub
request. Production logs a new warning and goes on. Tests fail. The
answer approves the new check that fails tests and the compatibility flag
`nodejs_als`. Option A (a warning for a long turn) and option C (the same
check for every outbound request) were not chosen. This change does not
move the D1 and Boat calls of
`plans/follow-ups/lifecycle-calls-hold-chat-queue.md`.

Design calls (my calls, 2026-12-07):

- **Mode switch.** A build constant `__CONDUCTIVE_QUEUE_CHECK_FAILS__`
  selects the test mode. Only `vitest.config.ts` and the test bundler
  `buildWorkerLibrary` define it. The production build does not, so
  production warns. Reason: one value covers the Node tests and every
  workerd test bundle, also the bundles of the production entries
  `worker/index.ts` and `worker/workspace.ts`. Rejected: a setter that
  each test entry calls, because the bundles of production entries have no
  test entry. Rejected: an env value threaded into `ChatStore`, because
  the GitHub transport gets no env, and every store caller would change.
  `src/app/version.ts` reads `__CONDUCTIVE_APP_VERSION__` in the same way.
- **The mark.** The mark of a turn records whether the turn holds the
  queue now. `outside` runs its call without the mark. So a request after
  the turn ended, or in work that an outside call started, does not count.
- **Test failure.** In the test mode the check logs the warning and then
  throws its own error. `githubJson`, `githubActionJson`, and the token
  refresh pass that error through their catch blocks, so the test shows
  the cause. Five other direct callers of `withGitHubResponse` turn it
  into a GitHub failure. Their tests still fail, and the warning line
  names the cause, so they stay as they are.
- **Types.** The generated runtime types declare no `node:async_hooks`.
  A small declaration file gives the production typecheck the part of
  `AsyncLocalStorage` that the Worker uses. The test typecheck uses
  `@types/node` and leaves that file out.
- **Test runtimes.** Each Miniflare setup whose bundle loads the mark gets
  the flag `nodejs_als`. The test bundler keeps `node:async_hooks`
  external, because Vite replaces it with an empty stub.

Contract owners:

- The [chat README](../worker/chat/README.md) and
  [GitHub README](../worker/github/README.md).
- [Deployment](../docs/deployment.md) for the compatibility flags.

## Milestone 1: The mark and the check

Depends on: none

- [x] Add `nodejs_als` to `wrangler.jsonc`, and the type declaration for
      the production typecheck.
- [x] Mark each queue turn in `ChatQueue.run`. Run each outside call
      without the mark.
- [x] Check the mark in `withGitHubResponse` and in
      `refreshGitHubTokens`. Add the warning kind
      `github_request_in_chat_queue`.
- [x] Define the test constant in `vitest.config.ts` and
      `buildWorkerLibrary`. Keep `node:async_hooks` external there. Add
      `nodejs_als` to each Miniflare setup that needs it.
- [x] Test: a GitHub request in a queue turn fails in the test mode, and
      a request in an outside call or after the turn does not.
- [x] Run the Worker suite. It reported one request: the GitHub token
      revocation of an image build cleanup. Evidence:
      `.context/queue-check/worker-suite.log`.
- [x] Check that the production build keeps `node:async_hooks` as a
      runtime import.
- [ ] Apply the answer to decision 1 below, so that
      `worker/lifecycle/image-job-time-limit.test.ts` passes, and so that
      production logs no warning for the GitHub requests of image steps.

### Decision 1. Image steps make GitHub requests in the queue

- **Severity:** High. **Effort:** Small.
- **Source:** Implementation.
- **Category:** Product bug. **Likelihood:** Common.
- **Location:** `worker/lifecycle/workspace-alarm.ts:74`, the call
  `input.images.alarm()`. `worker/lifecycle/image-build-steps.ts:97`, the
  call `prepareSources`. `worker/lifecycle/image-sources/cleanup.ts:36`,
  the call `revokeInstallationToken`.
- **Terms:**
  - **Image coordinator:** the workspace object named
    `org-image:<orgId>`. It builds and refreshes the cloud computer image
    of one org. It has no sessions and no chat.
  - **Source token:** a GitHub App installation token that an image build
    uses to copy repositories. The build mints it, and its cleanup
    revokes it.
- **Background:**
  - The image coordinator uses the same object class as a workspace, so
    it has a chat queue too. Its alarm and `scheduleImage` run in that
    queue, one at a time.
  - The code keeps the two roles apart: `ImageCoordinator.schedule`
    refuses an object with lifecycle state, and
    `initializeWorkspaceLifecycle` refuses an object with coordinator
    state.
  - The Worker calls `scheduleImage` for member builds, push refreshes,
    the repair Cron Trigger, operator actions, and Members restores.
    Members suspension, restore, and purge also wait for this queue. None
    of these is chat, and each already waits for the Boat calls of a step.
  - The alarm runs one image step in a queue turn, with its Boat calls.
    The `sources` step mints source tokens, reads repository metadata,
    and revokes tokens through GitHub requests. The cleanup step revokes
    source tokens. All of these run in the turn.
  - With the check on, the whole Worker suite passes, except
    `image-job-time-limit.test.ts`. That test reaches a cleanup
    revocation in the coordinator alarm. No test drives the `sources`
    step through the alarm, because the backend fixture stubs
    `prepareSources`.
- **Problem:** Each GitHub request of an image step holds the
  coordinator's chat queue, so the check fails one test. In production,
  each image build or refresh with repositories logs the warning
  `github_request_in_chat_queue` several times. No chat waits for these
  requests, so each such warning is false.
- **Impact if no action:** The test fails, so the gate is red and the
  pull request cannot merge. After a merge, false warnings would hide
  the real chat stalls that the warning is for.
- **Root question:** How does the queue check handle the GitHub requests
  in the image coordinator's queue turns, where no chat waits, without
  false test failures or false warnings?
- **Options:**
  - **A.** Leave the image coordinator out of the check. Its alarm runs
    the image step without the mark, through `runUnmarked`, with a comment
    that says the queue holds no chat. It covers every GitHub request of
    the image steps, also later ones. `scheduleImage` and the Members calls
    still wait for each request, as they do today. Effort: Small.
  - **B.** Send only the cleanup revocation through `turn.outside`. Pass
    the outside call from the alarm through the image runtime to the
    cleanup callers. The writes after the revocation are safe: they need
    the same stored token. The `sources` requests stay in the queue, so
    production still warns for each build. Effort: Medium.
  - **C.** Send the whole image step through `turn.outside`. A
    `scheduleImage` call can then run during any part of the step, also
    its Boat calls and its state writes. The coordinator's own `schedule`
    calls race with it too. It needs a guard on the coordinator state,
    like the start guard of a workspace start. Effort: Large.
  - **D.** Send each group of GitHub requests of the image steps through
    `turn.outside`: the `prepareSources` call and the five cleanup calls
    of the alarm. Add an outside call to the image runtime, and an alarm
    test of the `sources` step. One turn must never make two outside
    calls at once, or the queue deadlocks. A `scheduleImage` turn can run
    in each gap. A step with no schedule deletes the alarm afterwards.
    Effort: Medium.
- **Left out:**
  - Change nothing: the test stays red, so the gate fails.
  - A separate object class for the image coordinator, without a chat
    queue: A gives the same result for the check. A split needs a new
    class, a migration, a move of each coordinator's live state, and new
    targets for the Members calls.
  - `runUnmarked` at each group of GitHub calls, a flag on the request
    that skips the check, or a serial lane apart from the chat queue: A
    is better on every point.
- **Wider fix:** A. It covers every GitHub request of the coordinator
  alarm, also requests that a later change adds. B and D must know each
  call site.
- **Previous examples:** None found. The options check of 2026-12-07 found
  the `sources` requests, which the suite run did not report. Report:
  `.context/github-queue-turn-check/options-check-decision-1.md`.
- **Recommendation:** A. The coordinator's queue holds no chat, and A
  covers every GitHub request of the image steps in one change, with no
  new race. If the user wants outside calls instead, D replaces B.
- **Action:** ask the user, because option A narrows the approved check,
  which option B of the follow-up item does not name, and B, C, and D
  trade a race risk and more work for no chat gain.

## Milestone 2: Docs

Depends on: 1

- [x] Update `docs/deployment.md`, the chat and GitHub READMEs, and the
      test-support README.

## Milestone 3: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests, the static checks, and the typecheck.
      Done once for commit `8ce8f0719`. Run again after decision 1.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review with the `implementation-review` skill after the push, and
      apply the fix rule. Round 1 found no finding in the scope. One
      problem outside the scope became
      `plans/follow-ups/queue-turn-outside-reentry-deadlock.md`.
- [ ] Review the change of decision 1 once it is built.
- [ ] Delete this plan and the follow-up item, and remove links to them.
- [ ] Merge `origin/calummoore/change-base-branch-e2ho`, then open the
      pull request into it.
