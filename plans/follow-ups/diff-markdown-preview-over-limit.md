# Markdown diff Preview shows the size error

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-11-30, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), option G of the re-check of review finding 2.
- **Location:** `src/files/page/DiffPage.tsx:116`, `docs/protocol/diff-tab-preview.md:56`
- **Reason:** The option changes a rule of `docs/protocol/diff-tab-preview.md` that no user decision covers.

- **Terms:**
  - **Diff tab:** the tab that shows the diff of one changed file against the base branch, with a switch between Preview and Diff for a Markdown or HTML file.
  - **Read limit:** the limit of 5 MiB for one file read or one diff read.
- **Background:** Markdown Preview of a diff tab reads the file as the file tab does. `docs/protocol/diff-tab-preview.md` says that the error of the diff comes first, so a diff over the read limit shows the same error in both modes. That rule was a design call of the branch, from the time when Preview rendered the text of the diff. The page of an HTML file has no read limit in the diff tab.
- **Problem:** A Markdown diff over the read limit, for example a file whose old version is large, shows the size error in Preview, while its file tab renders the same file. That goes against the rule that Preview shows what the file tab shows.
- **Impact if no action:** A member cannot preview a changed Markdown file from Changes when its diff is large, but can from All files.
- **Root question:** What does Markdown Preview of a diff tab show when the diff is over the read limit?
- **Options:**
  - **A.** Change nothing. Preview shows the size error of the diff, as Diff does. Effort: Small.
  - **G.** Preview shows the result of its own file read, also after a size error of the diff: the rendered file when it fits the limit, else the error of the file read. Diff keeps the size error. Update `docs/protocol/diff-tab-preview.md`, `src/files/screens.md`, and plan design call 5. The test case "Markdown over the read limit" gets a file reply, and a case for a file that fits joins it. Effort: Small.
- **Left out:** Hiding the switch of a Markdown diff over the read limit, because it narrows the user decision that gives each Markdown diff tab the switch, and G serves the same case.
- **Wider fix:** None, because one condition in one page decides it.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/diff-preview-before-binary-reply.md` option F rests on the same reason: no Preview uses the text of the diff. `plans/follow-ups/diff-size-error-preview-facts.md` option E reads the same file after a size error.
- **Recommendation:** G. It makes Markdown work as HTML does over the limit and meets the rule that Preview shows what the file tab shows.
- **Action:** ask the user, because G changes a rule of a protocol doc that no user decision covers.
