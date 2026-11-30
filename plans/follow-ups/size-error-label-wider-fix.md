# Size errors carry no label or file state

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-11-30, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), the wider fix of review finding 2.
- **Location:** `worker/files/runner.ts:104`, `worker/files/handlers.ts:93`, `crates/cnd-runner/src/repository/diff.rs:134`, `src/files/page/FilePage.tsx:88`
- **Reason:** It adds fields to the error replies of the Worker API, and the user reviews each change of that boundary.

- **Terms:**
  - **Size error:** the reply of the file route or the diff route when the content is over the read limit of 5 MiB. Today it holds only the size and the limit.
  - **Label:** the shown form of a path. An HTML file whose label hides a secret value, or whose label is unknown, has no Preview.
- **Background:** The file tab and the diff tab of a path that no list names learn its label only from a read that succeeds. The diff tab also learns from that read whether the file still exists. The page of an HTML file has no read limit, so Preview must work also over 5 MiB. The item `plans/follow-ups/diff-size-error-preview-facts.md` fixes the diff tab with a second read in the app.
- **Problem:** A size error gives no label and no file state. So an HTML file over 5 MiB that both lists leave out has no Preview in its file tab today, and the diff tab needs a second read to fill the gap.
- **Impact if no action:** Large HTML files that the lists leave out keep no Preview in the file tab. Each new reader of a size error must repeat the second read.
- **Root question:** Should a size error carry the label of its path and, for a diff, whether the current file exists?
- **Options:**
  - **A.** Change nothing. The second read of the diff tab covers the diff tab, and the file tab keeps its gap. Effort: Small.
  - **B.** Add whether the current path exists and a filtered label to the size error of the diff route only. Older replies without the fields keep today's behaviour. Effort: Medium.
  - **D.** The Worker adds the label of the request path, as F does, and learns whether the file exists from a second runner file read with a limit of 0: the runner answers "too large" for a file with bytes and "not found" for a missing file. It works with every runner in the sandboxes now. The two reads can disagree until the next file event, as the direct fix E can. Effort: Medium.
  - **F.** Add the label of the request path to every size error of the file route and the diff route, with the filter of `filterDiffResponse`. The diff route also says whether the current file exists, from the runner. A missing field keeps the label unknown, so an older Worker still works. Effort: Medium.
- **Left out:** A success reply without text, because an older app reads it as a complete diff.
- **Wider fix:** F. It gives each fact from its owner, for both routes.
- **Previous examples:** Review finding 2 of the branch `calummoore/html-preview-issue-0s6p`, and the same gap in the file tab on `main`.
- **Related:** `plans/follow-ups/diff-size-error-preview-facts.md`, the direct fix for the diff tab, which this item can replace.
- **Recommendation:** F. It closes the gap for both tabs, mainly the file tab gap on `main`, because Markdown Preview of the diff tab already reads the file. D is the choice if a new runner release must not be needed.
- **Action:** ask the user, because F adds fields to the error replies of the Worker API, which no requirement covers.
