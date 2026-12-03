# View switch comment names Markdown only

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-01, from branch `calummoore/svg-preview-in-chat-b8nb`, a finding check of review finding 3.
- **Location:** `src/files/page/ViewSwitch.tsx:6`, `src/files/page/FilePage.tsx:171`, `src/files/page/SkillPage.tsx:192`
- **Reason:** The comment was already stale on `main` after the HTML file preview, and the SVG change did not touch this file.

- **Terms:**
  - **File tab:** the page of the app that shows one file of the workspace, in `src/files/page/FilePage.tsx`.
  - **Skill tab:** the page that shows the text of one agent skill, in `src/files/page/SkillPage.tsx`.
  - **Preview and Source:** the two views of a file that has a rendered view: the rendered file, and its text with line numbers.
- **Background:** `ViewSwitch` is the Preview and Source control in a header. `src/files/page/FilePage.tsx:171` shows it for Markdown files, for HTML files whose page can show, and for SVG files. `src/files/page/SkillPage.tsx:192` shows it in the skill tab. The mockup copy of the part, `docs/mockups/src/components/files/FilePage.tsx:17`, already says "The switch between the rendered file and its source".
- **Problem:** The doc comment of `ViewSwitch` says "The switch between the rendered Markdown and its source." It does not name HTML pages or SVG drawings.
- **Impact if no action:** A reader of the component learns a narrower rule than the code has.
- **Root question:** How does the comment of the switch describe every file that uses it?
- **Options:**
  - **A.** Say "The switch between the rendered view of a file, such as Markdown, an HTML page, or an SVG drawing, and its source." Effort: Small.
  - **B.** Say "The switch between the rendered view of a file and its source", as the mockup copy says, and let each caller decide where it shows. Effort: Small.
- **Left out:** Fewer than three approaches are real, because the comment either lists the files or leaves the list to its caller.
- **Wider fix:** None. The `documentation` skill already says that a comment states the behaviour of its code.
- **Previous examples:** None found.
- **Recommendation:** B. Each caller, `FilePage.tsx` and `SkillPage.tsx`, already holds its own rule, so the comment need not repeat a list.
- **Action:** fix after merge, apply B, because the problem is outside the scope of the SVG change.
