# Code guides list the cases of tests

- **Severity:** Low. **Effort:** Large. **Confidence:** High. **Harder later:** Yes.
- **Kind:** Outside the scope.
- **Added:** 2026-12-08, from branch `calummoore/attachment-sufficient-o7om`, review round 1, a problem that the check of finding 5 found.
- **Location:** At least 30 Markdown guides next to the code, for example `src/app/key-code-workspaces.md`, `src/app/key-code.md`, `src/app/key-code-drafts.md`, `src/app/tests.md`, `src/chat/tests.md`, `worker/chat/tests.md`, and `worker/app-api/tests.md`.
- **Reason:** The pattern is already on `main` in many guides, and the branch that found it changed one line only.

- **Terms:**
  - **Code guide:** a Markdown file next to the code that names the entry points of an area, such as `src/app/key-code-workspaces.md`, or what its test files check, such as `src/chat/tests.md`.
- **Background:** The `documentation` skill puts cases and examples in the tests, and the entry points of an area in its README. Many code guides describe each test file with a list of the cases that it checks, such as "`new-workspace-marks.test.ts` checks the IDs at once, the wait for uploads, ...". `src/chat/tests.md:3-4` says that its job is to say what each test file of the chat checks.
- **Problem:** Each change to a test case makes its guide line stale. In branch `calummoore/attachment-sufficient-o7om`, a review found the line of `new-workspace-marks.test.ts` in `src/app/key-code-workspaces.md` stale after one case changed.
- **Impact if no action:** Guide lines go on drifting from their tests, and each test change needs a guide edit.
- **Root question:** How do the guides point readers to the tests without a copy of their cases?
- **Options:**
  - **A.** Change each test line to name only the subject of the test file, such as "the marks of a New workspace draft". The test guides, such as `src/chat/tests.md`, then change their stated job. Count the guides first with a search for lines that say what a test file checks. Effort: Large.
  - **B.** Keep the lists, and accept an edit of the guide for each test change. Effort: Small.
- **Left out:** A check that compares guide lines with test names, because doc prose never gets a test. Removal of the test lines, because readers then lose the pointer to the tests of an area.
- **Wider fix:** A. It removes the copies of the cases.
- **Previous examples:** `plans/follow-ups/closed-temporary-mark-untested.md`, about a line of `src/chat/tests.md`. The stale line of `new-workspace-marks.test.ts`, fixed on 2026-12-08.
- **Related:** `plans/follow-ups/closed-temporary-mark-untested.md`, same file: it names a line of `src/chat/tests.md`. `plans/follow-ups/split-long-workspace-guides.md`, same file: it splits `src/chat/tests.md`, which has 621 lines.
- **Recommendation:** A. It follows the home that the `documentation` skill gives to cases.
- **Action:** fix after merge, apply A, because the pattern spans many guides on `main`.
