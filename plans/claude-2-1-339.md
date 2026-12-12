# Claude Code 2.1.339 in the sandboxes

Status: Active. On branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

The runner starts Claude with the `claude` program of
`@anthropic-ai/claude-agent-sdk`. The pin was 0.3.318, which bundles
Claude Code 2.1.318. Claude Code 2.1.339 is the first release whose
programs are compiled ahead of time with Bun. Its announcement gives about
40% less memory, 40% less CPU, and 20% faster startup. This change moves
the pin to 0.3.339, which bundles 2.1.339. It checks again each fact of the
runner docs and the follow-up items that names 2.1.318.

The change does not touch the Codex pin, the model gateway, or the Worker.
The gateway accepts each `claude-cli/` version, as
[the gateway README](../worker/model-gateway/README.md) says.

## Decisions

- Decision 1, 9 December 2026: which Claude Code version to pin. The user
  chose B: move to 0.3.339 now, with checks. The alternatives were A, wait
  for the `latest` npm tag, and C, move to 0.3.340, the newest release on
  that day. The reason: 0.3.339 is the release that the announcement
  names, and the checks find a problem before users get it. On that day
  0.3.339 had only the `next` tag. By 12 December, `latest` pointed to
  0.3.346.
- Decision 2, 12 December 2026: keep 0.3.339 or move to 0.3.346. On
  12 December, npm `latest` points to 0.3.346, which bundles Claude Code
  2.1.346. An options check found that 2.1.341 can stop a resumed session
  after a login change, behind a remote flag, and that 0.3.346 deprecates
  an unset `settingsDelivery`. This branch keeps 0.3.339, as decision 1
  chose, because all its probes cover 0.3.339. The move is the follow-up
  item `plans/follow-ups/claude-sdk-move-past-0-3-339.md`, with the
  outcome decide after merge. This needs no answer now, so it is my call.
- Decision 3, open since 12 December 2026: how we know that 2.1.339 starts
  on each provider. The full item is
  `plans/follow-ups/claude-start-needs-on-each-provider.md`.
  Recommendation: a person with E2B access runs the start check on E2B
  before the merge, with its options I and K.

## Design calls

- My call, 12 December 2026: the measurement uses a local headless start
  that ends at a closed model port, and the existing first-start tools.
  No new measurement tool. Reason: the gain shows at startup, and the
  agent mode of the first-start tools needs a real login.
- My call, 12 December 2026: the gateway tests keep their
  `claude-cli/2.1.318` sample headers. Reason: they test that the gateway
  accepts any version, and the value is only a sample.
- My call, 12 December 2026: keep the new SDK default
  `mcpServersDelivery: 'initialize'`. The SDK now sends the MCP servers
  over stdin, not in `--mcp-config` on the command line. Reason: a probe
  showed that the `conductive` workspace tools and a server with an `env`
  connect with it, and the server `env` no longer shows on the command
  line. The other option, `'argv'`, keeps the old way.
- My call, 12 December 2026: `runner/agent-logins.md` now says that the
  program takes the `credentials.lock` lock only for an expired or
  refused credentials file. Reason: a probe of 2.1.339 took no lock at a
  normal start, and the runner writes no expiry time.
- Dependency record:
  - **Dependency:** `@anthropic-ai/claude-agent-sdk` 0.3.318 → 0.3.339,
    exact pin, npm package of the SDK helper.
  - **Need:** it runs the Claude agent. No other package does this.
  - **Candidates:** 0.3.337, which has no Bun build. 0.3.340 and later,
    which decision 1 did not choose.
  - **Signals:** published by Anthropic on 7 December 2026. No
    deprecation. Releases come out each working day. The SDK has no open
    advisory of its own. `npm audit` reports three advisories for
    `cross-spawn` 7.0.6: GHSA-ghv9-86vm-4v8m, which is critical, and
    GHSA-m6qr-m48x-3xhh and GHSA-w3gc-668g-rf8f, which are high. All
    three concern Windows only. `cross-spawn` comes only through the
    peer package `@modelcontextprotocol/sdk` 1.32.2, as on `origin/main`.
    The helper archive ships it, but no helper code loads it, and the
    sandboxes run Linux.
  - **Brings:** the same eight platform packages at the new version. The
    same peer dependencies and the same Node engine range. The Linux x64
    program goes from 338 MB to 295 MB.
  - **Artifact needs:** on Linux, the program needs a stack limit of at
    least 540 KB. It can fail to start with `vm.overcommit_memory=2` or
    a data size limit under about 7 GB.
  - **Licence:** unchanged. The packages point to their own licence files.
  - **Consumers inherit:** none.

## Milestone 1: Pin and docs

Depends on: none

- [x] Move the pin in `runner/sdk-helper/package.json` and its lock file.
- [x] Run the helper typecheck and tests, the helper build, and the
      release archive build.
- [x] Measure the start of both programs on this cloud computer. Evidence:
      `.context/claude-2-1-339/local-headless.txt`.
- [x] Check the start limits of a Boat cloud computer and the runner
      service. Evidence: `.context/claude-2-1-339/start-limits-boat.txt`.
- [x] Check again the version facts of `runner/agent-logins.md`,
      `runner/background-work.md`, and
      `runner/sdk-helper/src/providers/skill-yaml.ts`. Update each one to
      2.1.339. Evidence: `.context/claude-2-1-339/runner-facts.md`.
- [x] Check again the 2.1.318 facts of the nine Claude follow-up items.
      Update the version of each fact that holds. Fix each item whose
      fact changed. Evidence: `.context/claude-2-1-339/follow-up-facts.md`.
- [x] Run the fresh check of the changed follow-up items, as the `plans`
      skill says. Evidence: `.context/claude-2-1-339/follow-up-check.md`
      and, after the merge and the review fixes,
      `.context/claude-2-1-339/follow-up-check-2.md`.
- [x] Update the pin in each other doc that names it.
- [x] Check that the workspace tools reach Claude with the new MCP server
      delivery of the SDK. Evidence: `.context/claude-2-1-339/mcp-probe/`.

## Milestone 2: Review fixes of round 1

Depends on: 1

- [x] Finding 2: check the remaining program facts through the SDK, and
      add the update list to `runner/sdk-helper/README.md`. Evidence:
      `.context/claude-2-1-339/probes2/results.md`. The fast mode facts,
      the MCP timeout, the home folders, and the `/word` rule were left
      out. Finding 6 of round 2 found the gap.
- [x] Finding 3: name the program version in `runner/background-work.md`,
      and delete `plans/follow-ups/background-work-doc-names-sdk-version.md`.
- [x] Finding 4: fix the line references of the changed follow-up items.
- [x] Finding 5: name the advisories in the dependency record.
- [x] Record follow-up items for finding 1, the wider fixes of findings 4
      and 5, and the problems outside the review scope.

## Milestone 3: Review fixes of round 2

Depends on: 2

- [x] Finding 6: probe fast mode, the MCP timeout, the home folders, and
      the `/word` rule through the SDK. Add `claude-speed.ts` to the code
      list of the update list. Evidence:
      `.context/claude-2-1-339/probes2/results.md`.
- [x] Finding 7: give each fact of `runner/behavior.md` its own source.
- [x] Add the remote-flag step and the SDK-default step to the update list,
      now in `runner/sdk-helper/sdk-update.md`.
- [x] Split `runner/behavior.md`, which passed 300 lines, into
      `runner/subagents.md` and `runner/fast-mode.md`.
- [x] Record the follow-up items `claude-fast-mode-live-check.md`,
      `claude-sdk-move-past-0-3-339.md`, and
      `fable-5-2-fast-mode-offer.md`.

## Milestone 4: Verification, commit, review, and pull request

Depends on: 1, 2, and 3

- [x] Run the complete gate and the Rust checks named in `AGENTS.md`.
      The gate passed on the merged commit. The branch changes no Rust
      code, so CI runs the Rust checks. Evidence:
      `.context/claude-2-1-339/gate-2.log`.
- [x] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the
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

- [ ] Compare the memory and the first start of real Claude turns before
      and after the runner update reaches the sandboxes.
