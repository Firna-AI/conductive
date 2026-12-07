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
- [ ] Run the Worker suite. Move each reported request outside with
      `turn.outside`.
- [x] Check that the production build keeps `node:async_hooks` as a
      runtime import.

## Milestone 2: Docs

Depends on: 1

- [x] Update `docs/deployment.md`, the chat and GitHub READMEs, and the
      test-support README.

## Milestone 3: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests, the static checks, and the typecheck.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review with the `implementation-review` skill after the push, and
      apply the fix rule.
- [ ] Delete this plan and the follow-up item, and remove links to them.
- [ ] Merge `origin/calummoore/change-base-branch-e2ho`, then open the
      pull request into it.
