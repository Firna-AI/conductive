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
    deprecation. Releases come out each working day.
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
      service.
- [x] Check again the version facts of `runner/agent-logins.md`,
      `runner/background-work.md`, and
      `runner/sdk-helper/src/providers/skill-yaml.ts`. Update each one to
      2.1.339. Evidence: `.context/claude-2-1-339/runner-facts.md`.
- [x] Check again the 2.1.318 facts of the nine Claude follow-up items.
      Update the version of each fact that holds. Fix each item whose
      fact changed. Evidence: `.context/claude-2-1-339/follow-up-facts.md`.
- [ ] Run the fresh check of the changed follow-up items, as the `plans`
      skill says.
- [x] Update the pin in each other doc that names it.
- [x] Check that the workspace tools reach Claude with the new MCP server
      delivery of the SDK. Evidence: `.context/claude-2-1-339/mcp-probe/`.

## Milestone 2: Verification, commit, review, and pull request

Depends on: 1

- [ ] Run the complete gate and the Rust checks named in `AGENTS.md`.
- [ ] Commit with Conventional Commits and push the branch.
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
