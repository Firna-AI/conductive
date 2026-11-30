# Diff size error hides Preview facts

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-30, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review finding 2.
- **Location:** `src/files/page/DiffPage.tsx:87`, `src/files/page/DiffPage.tsx:92`, `src/files/page/DiffPage.tsx:108`, `crates/cnd-runner/src/repository/diff.rs:134`, `worker/files/runner.ts:104`
- **Reason:** It needs a path that no list names, which takes more than 1,000 changed files, and a diff over the read limit of 5 MiB.

- **Terms:**
  - **Diff tab:** the tab that shows the diff of one changed file against the base branch. It has a switch between Preview and Diff for a Markdown or HTML file.
  - **Changes:** the list of the files that the branch changes. Its report lists at most 1,000 files.
  - **Label:** the shown form of a path. A label can hide a secret value, and an HTML file whose label hides one, or whose label is unknown, has no Preview.
- **Background:** The diff tab chooses its switch from the diff reply and the lists. Changes tells a deletion, and the lists or an earlier read give the label. A path that no list names gets both facts only from a diff reply that succeeds, or from the file read that Markdown Preview makes, whose "not found" answer nothing uses yet. The page of an HTML file has no read limit, so its Preview must work also when the diff is over 5 MiB (`docs/protocol/html-file-preview.md`).
- **Problem:** The runner reads the old version before it checks the current path, and its size error (`RunnerFileError::TooLarge`) carries only the size and the limit. So for a path that no list names, a deleted Markdown file keeps a switch that only repeats the size error. An HTML file with a large old version loses its Preview, because its label stays unknown. A deleted HTML file with a large old version and a label from an earlier read keeps a switch whose page answers 404.
- **Impact if no action:** A member can lose the way to preview a valid HTML page from its diff, or see a switch that shows only an error.
- **Root question:** How does a diff tab learn whether its file exists, and the label of its path, when no list names the path and the diff read returns a size error?
- **Options:**
  - **A.** Use the current file reports where they give enough evidence. Paths that the reports leave out still get no answer. Effort: Small.
  - **E.** After a size error for a path that no list names, the diff tab reads the file through the existing file route. Widen the condition of the existing `useShownFile` call of `DiffPage.tsx` to "Markdown Preview, or a size error for a path that no list names". Compute that condition from the diff state and the lists, not from the switch, or the read turns itself off. `useFollowed` records the label of a reply. "Not found" adds a deletion. No backend or protocol change. An HTML file whose current version is over 5 MiB still gets no Preview, as its file tab today. Add test cases with `file_not_found` and with a file reply that gives the label. Update `src/files/screens.md` and `src/files/html-page.md`. Effort: Small.
  - **B.** The runner and the Worker add whether the current path exists and a filtered label to the size error of the diff route. Older replies without the fields keep today's behaviour. Effort: Medium.
  - **F.** The Worker adds the label of the request path to every size error of the file route and the diff route, and the diff route also says whether the file exists, from the runner as in B. This also gives Preview to the file tab of an HTML file over 5 MiB that both lists leave out. Effort: Medium.
- **Left out:** Hiding Preview on every size error, because the page of an HTML file has no read limit. A success reply with facts but no text, because an older app reads it as a complete diff. Showing the HTML switch with an unknown label, because it breaks the secret label rule. Higher report limits, because they protect the memory of the Durable Object.
- **Wider fix:** F. It is blocked, because it adds fields to the error replies of the Worker API. The item `plans/follow-ups/size-error-label-wider-fix.md` asks the user.
- **Previous examples:** `d0801ded8` kept direct diff reads for paths that the reports leave out. The file tab of an HTML file over 5 MiB that both lists leave out has the same label gap on `main`.
- **Related:** `plans/follow-ups/size-error-label-wider-fix.md` holds the wider fix F. `plans/follow-ups/diff-preview-before-binary-reply.md` option F uses one eligibility state, whose deletion fact for a path that no list names E feeds. `plans/follow-ups/diff-markdown-preview-over-limit.md` asks whether Markdown Preview shows the file after a size error.
- **Recommendation:** E. It is Small, stays in the app, and gives the diff tab Preview whenever the file tab has it.
- **Action:** fix after merge, apply E, because the case is rare and the fix stays in the app.
