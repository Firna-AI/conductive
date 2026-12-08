# Lint option grade covers only one path

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-01, from the finding checks of branch `calummoore/sandbox-concurrency-x8vk`.
- **Location:** option C of `plans/follow-ups/comment-decision-label-lint.md:23`, its effort at lines 3 and 9, its Wider fix at line 26, and its Recommendation at line 29.
- **Reason:** the branch that found the grade changed only the Related line of that item, not its options.

- **Source:** Review. **Category:** Process.
- **Background:** Option C of that item adds a lint for decision labels in code comments. It says to exempt the existing files with an allow list, or to do its option B, the cleanup, first. Option B has the grade Large.
- **Problem:** Option C has the grade Medium, but its "do B first" path also needs the Large cleanup of option B. So the grade covers only the allow-list path.
- **Impact if no action:** The reader can see the lint as cheaper than it is when it waits for the cleanup.
- **Root question:** How does the reader compare the whole work of each path of option C?
- **Options:**
  - **A.** Split option C. Keep C as the lint with an allow list, graded Medium. Add E, the lint after the cleanup of B, graded Large. Make the Wider fix and the Recommendation name one path. Effort: Small.
- **Left out:** One grade for both paths hides the work of one of them. Only one real approach exists, because the `decisions-and-findings` skill grades the whole job of each option.
- **Wider fix:** None. The `decisions-and-findings` skill already grades the whole job of an option.
- **Previous examples:** `plans/follow-ups/protocol-docs-hold-dated-decisions.md` had the same gap in its lint option, and branch `calummoore/sandbox-concurrency-x8vk` fixed it.
- **Related:**
  - `plans/follow-ups/comment-decision-label-lint.md`: the item that this fix edits. It waits for the user, so the fix should land before the user answers it.
  - `plans/follow-ups/protocol-docs-hold-dated-decisions.md`: its Related line says that the lint already offers an allow list. The split keeps that true for option C.
- **Recommendation:** A. It shows the reader the whole work of each path before the user answers that item.
- **Action:** fix after merge, apply A, because the options of that item are outside the diff.
