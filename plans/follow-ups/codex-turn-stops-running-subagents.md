# A Codex turn stops its running subagents

- **Severity:** Medium. **Likelihood:** Common. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-08, from branch `calummoore/sub-agent-no-activity-8j1p` (sub-agent progress, Codex milestone).
- **Location:** `runner/sdk-helper/src/providers/codex.ts`, `runner/sdk-helper/src/providers/codex-agents.ts`, `crates/cnd-runner/src/engine/finish.rs`.
- **Reason:** It changes how long a Codex turn runs, and no requirement covers that, so the user must choose.

- **Terms:**
  - **Subagent:** an agent that the main agent of a turn starts for a part of the task. Codex runs each one in its own thread of the Codex App Server.
  - **Background wait:** a Claude turn stays open after the agent's reply while its background work runs, up to 30 days, as `docs/protocol/background-work.md` says.
- **Background:** Since 2026-12-08, the chat shows a Codex subagent as an `Agent` line with its steps and a clock, as `docs/protocol/subagents-and-background-commands.md` says. A Codex spawn returns at once. Codex tells its models to call `wait_agent` "very sparingly" and to work in parallel with subagents. Only `wait_agent` holds the turn. The runner closes the agent process at each turn end.
- **Problem:** When the Codex agent ends its turn before a subagent finishes, the runner closes the process, so the subagent stops. Its work and its answer are lost. The line then ends as Stopped. A check against the pinned Codex 0.170.0 with a fake model showed the line go from running to stopped just before the result when the agent did not wait.
- **Impact if no action:** Members lose the results of Codex subagents that outlive the turn. The line shows Stopped, so the loss is visible but not prevented.
- **Root question:** Should a Codex turn keep running until its subagents finish?
- **Options:**
  - **A.** Change nothing. The protocol already says such a call ends as Stopped. Effort: Small.
  - **B.** Tell the Codex agent in its instructions to wait for its subagents before it ends a turn. This depends on the model following it. Effort: Medium.
  - **C.** Keep the Codex turn open while a subagent runs, like the Claude background wait, with the same time limit. This changes the engine, `docs/protocol/background-work.md`, and the public guide `src/marketing/docs/sessions-and-chat.md`. Effort: Large.
- **Left out:** Keep the agent process alive across turns, because the runner starts one agent process for each turn and closes it at the end.
- **Wider fix:** C. It removes the class for every Codex background work, not only subagents.
- **Previous examples:** Commit d12f7a25d kept Codex subagent turns from steering or ending the session's turn. The Claude background wait (`docs/protocol/background-work.md`) solves the same problem for Claude.
- **Recommendation:** B. It keeps the turn model as it is and costs one instruction, and C can follow if models ignore it.
- **Action:** ask the user, because B and C add behaviour that no requirement covers.
