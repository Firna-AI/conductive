# Measure Claude 2.1.339 in real turns

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** Yes.
- **Kind:** Post-merge task.
- **Added:** 2026-12-12, from branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, the post-merge task of its plan.
- **Location:** None.
- **Reason:** The measurement needs real Claude turns on cloud computers that run the new release.

- **Terms:**
  - **Pinned program:** the `claude` program of the Claude Agent SDK that `runner/sdk-helper/package.json` pins. The runner starts it for each Claude turn.
  - **First start:** the time from the start of the agent process to its first text, after a resume of a cloud computer.
- **Background:**
  - The branch above moved the pin from SDK 0.3.318, which runs Claude Code 2.1.318, to SDK 0.3.339, which runs Claude Code 2.1.339. 2.1.339 is the first build that is compiled ahead of time with Bun. Its announcement gives about 40% less memory, 40% less CPU, and 20% faster startup.
  - On 12 December 2026, a local check on a Boat cloud computer ran `claude -p hi` eight times for each version. Each run had a temporary home folder and a closed model port, so each run ended at its first model request. 2.1.318 took 0.34 s, 196 MB of peak memory, and 0.38 s of CPU on average. 2.1.339 took 0.11 s, 132 MB, and 0.11 s.
  - That check measured only the start up to the first model request. It did not measure a real turn, the SDK helper, or the model gateway.
  - The [first-start measurement guide](../../runner/sdk-helper/scripts/README.md) describes the tools that measure the first start after a real resume.
- **Task:**
  - Before the new release reaches most cloud computers, take first-start samples with `measure.mjs` in agent mode on 2.1.318. After the update, take the same samples on 2.1.339. The guide says how many resumes each placement needs.
  - During a long Claude turn on each version, read the peak memory and the CPU time of the `claude` process, for example from `/proc/<pid>/status` and `/proc/<pid>/stat`.
  - Record the medians, and say whether the gain of the announcement holds in real turns.
- **Impact if no action:** Nobody knows whether real turns gained the memory and speed that motivated the update.
- **Needs:** The merged change released, a cloud computer on each version, and a real Claude login.
- **Done when:** the medians of both versions are recorded, in a runner doc or in a new follow-up item when they show a problem.
