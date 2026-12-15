# Move the Claude SDK past 0.3.339

- **Severity:** Medium. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-12, from branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, plan decision 2.
- **Location:** `runner/sdk-helper/package.json:15`, `runner/sdk-helper/package-lock.json`, `runner/sdk-helper/src/providers/claude.ts`, `runner/sdk-helper/src/providers/claude-effort.ts`, the guide "Update the Claude Agent SDK" in `runner/sdk-helper/sdk-update.md`.
- **Reason:** All probes of that branch checked SDK 0.3.339, and two changes after it need their own checks and design calls.

- **Terms:**
  - **Pinned program:** the `claude` program of `@anthropic-ai/claude-agent-sdk`. The runner starts it for each Claude turn. Its version comes from the SDK pin.
  - **Remote flag:** a feature flag that the program reads from Anthropic at run time. A probe with no network gets only the built-in default.
- **Background:** On 9 December 2026 the user chose SDK 0.3.339, which bundles Claude Code 2.1.339, the first ahead-of-time Bun build. The branch above moved the pin and checked each fact of the pinned program with probes on 2.1.339. On 12 December, npm `latest` and `next` both pointed to SDK 0.3.346, which bundles Claude Code 2.1.346. Its platform packages, peer dependencies, and Node range are the same as those of 0.3.339.
- **Problem:** The pin stays at 0.3.339, so the sandboxes miss the fixes of 2.1.340 to 2.1.346. Two of those changes touch the path of the runner:
  - 2.1.341 changed `claude -p` to stop before it continues "another account's or API key's session". The changelog marks it "rolling out", so a remote flag controls it. `--allow-account-switch` or `CLAUDE_CODE_DISABLE_ACCOUNT_DIALOG=1` lets it continue. The runner resumes each session with a new turn token, and the login of a session can change. Nothing in the repository sets either switch.
  - SDK 0.3.346 adds the option `settingsDelivery?: 'argv' | 'initialize'`. The runner passes inline `settings` from `claude-effort.ts`. The option needs a design call, as the branch above made one for `mcpServersDelivery`.
- **Impact if no action:** The sandboxes keep 2.1.339 and miss later fixes. A later move without these checks can stop resumed Claude turns after a login change.
- **Root question:** When and how does the runner move to a Claude release after 2.1.339?
- **Options:**
  - **A.** Move to the newest SDK in its own branch. Follow the update list of the helper README. Also set `CLAUDE_CODE_DISABLE_ACCOUNT_DIALOG=1` in the agent environment, or probe the resume check with the remote flag on. Make the `settingsDelivery` call. Effort: Medium.
  - **B.** Wait until a later release is needed for a fix, then do A. Cost: the sandboxes miss fixes until then. Effort: Small now.
- **Left out:** Choose the program version at run time: it skips the probes that the update list asks for. Only two approaches are real, because the question is only when the move happens.
- **Wider fix:** None. The update list of `runner/sdk-helper/sdk-update.md` already asks for a check of each change behind a remote flag and of each changed SDK default.
- **Previous examples:** The pin 0.3.318 stayed from 3 November to 12 December 2026.
- **Recommendation:** A. It brings the fixes, and the update list of the helper README names both changes above.
- **Action:** decide after merge, because the move is a separate pin change with its own probes, and no current fault holds this branch.
