# A Codex file change shows as `fileChange`

- **Severity:** Low. **Likelihood:** Common. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-08, from branch `calummoore/sub-agent-no-activity-8j1p` (sub-agent progress, Codex milestone).
- **Location:** `runner/sdk-helper/src/providers/codex-events.ts` (`codexTool`), `runner/sdk-helper/src/providers/tool.ts` (`mapTool`).
- **Reason:** The bug was on `main` before the sub-agent progress change, and that change does not touch the naming of tool lines.

- **Background:** The Codex adapter turns each Codex tool item into a chat tool line with `codexTool`, which calls `mapTool` with the item type as the tool name and the item as the input. `mapTool` takes the target of an edit line from a path field of the input. The current step of a Codex subagent line uses the same words.
- **Problem:** A Codex `fileChange` item keeps its paths in a `changes` list, not in a path field. So `mapTool` falls back to the item type, and the chat shows "Edited fileChange". The current step of a Codex subagent shows "Editing fileChange" for the same reason.
- **Impact if no action:** Members cannot see which file a Codex agent or a Codex subagent edits.
- **Root question:** How does a Codex file change line name its file?
- **Options:**
  - **A.** In `codexTool`, give `mapTool` the path of the first entry of `changes` as the subject, and the count of the other files in the detail, such as "+2 files". Effort: Small.
  - **B.** Show one line for each changed file. This adds lines and needs a new line ID for each file. Effort: Medium.
- **Left out:** Name the files in the detail only, because the target of an edit line is its path everywhere else in the chat.
- **Wider fix:** None, because only the Codex `fileChange` item keeps its paths in a list.
- **Previous examples:** None found.
- **Recommendation:** A. It names the file in the place that every other edit line uses, with a small change.
- **Action:** fix after merge, apply A, because the bug is outside the scope of the sub-agent progress change.
