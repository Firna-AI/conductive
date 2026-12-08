# Background work guide names the SDK as program

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-08, from review round 1 of branch `calummoore/sub-agent-no-activity-8j1p`, outside the scope.
- **Location:** `runner/background-work.md:109`.
- **Reason:** The sentence is on `origin/main`, and the branch that found it does not change that line.

- **Terms:**
  - **Pinned program:** the `claude` program that the runner starts for Claude turns. It comes from the platform package of the Claude Agent SDK that `runner/sdk-helper/package.json` pins.
- **Background:** `runner/sdk-helper/package.json:15` pins `@anthropic-ai/claude-agent-sdk` 0.3.318. That SDK installs the `claude` program 2.1.318, as `runner/agent-logins.md:160-161` says. `claude --version` of `runner/sdk-helper/node_modules/@anthropic-ai/claude-agent-sdk-linux-x64/claude` gives 2.1.318. `runner/behavior.md:78` names both: "The pinned `claude` program 2.1.318, from Claude Agent SDK 0.3.318".
- **Problem:** `runner/background-work.md:109` says "A probe with the pinned program, 0.3.318, showed this order". 0.3.318 is the version of the SDK, not of the program.
- **Impact if no action:** A small confusion when someone checks the order again after an SDK update and compares the version of the program.
- **Root question:** How does the guide name the program whose behaviour the probe recorded?
- **Options:**
  - **A.** Write "A probe with the pinned `claude` program 2.1.318, from Claude Agent SDK 0.3.318, showed this order", as `runner/behavior.md:78` does. Effort: Small.
  - **B.** Name only the SDK: "A probe with Claude Agent SDK 0.3.318 showed this order". Effort: Small.
- **Left out:** Only two approaches are real, because the fix is one phrase.
- **Wider fix:** None. The `documentation` skill already asks that docs agree with each other, and `runner/behavior.md:78` names both versions.
- **Previous examples:** `runner/behavior.md:78` named the program "0.3.318" too, until review round 1 of branch `calummoore/sub-agent-no-activity-8j1p` corrected it.
- **Recommendation:** A. It names the program and the SDK in the words of the other runner guides.
- **Action:** fix after merge, apply A, because the sentence is on `origin/main`, outside the change that found it.
