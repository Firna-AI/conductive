# SVG pictures production smoke test

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-01, from branch `calummoore/svg-preview-in-chat-b8nb`, the post-merge task of its plan.
- **Location:** `worker/security/content-security.ts:11`, the content security policy, whose `img-src` allows `data:` today.
- **Reason:** The check needs the deployed change on `conductive.build`, which exists only after the merge.

- **Terms:**
  - **File tab:** the page of the app that shows one file of the workspace.
  - **Preview and Source:** the two views of an SVG file tab: the picture, and the text with line numbers.
- **Background:** Since the SVG change, the app shows an SVG file as a picture. Its file tab opens on Preview, with a switch to Source. A Markdown image of an SVG file in an agent answer, such as `![Flow](docs/flow.svg)`, shows as a small picture while the cloud computer runs. A line link, such as `docs/flow.svg:3`, opens Source at that line. `docs/protocol/file-pictures.md` and `docs/protocol/file-mentions-answers.md` state the rules. The tests ran in happy-dom, and the file tab ran in Chrome on the files development page, which serves the file screens with Vite and a fake server (`npm exec vite -- --config src/files/dev/vite.config.ts`). No check ran against the production Worker and its content security policy.
- **Task:** On `conductive.build`, in a workspace with a running cloud computer, ask an agent to write a small SVG file in UTF-8 and to name it in its answer as a Markdown image and as a path with a line target. Check that the answer shows the picture, that a press on it opens the file tab on Preview with the drawing, that Source shows the text, that Copy copies the text, and that the line link opens Source with the line marked. Check the browser console for a content security policy error.
- **Impact if no action:** A difference between the development page and production, such as a content security policy that blocks the `data:` address of an SVG, would stay unseen until a member meets it.
- **Needs:** The merged and deployed change, and a workspace on `conductive.build`.
- **Related:**
  - `plans/follow-ups/screenshots-in-answers-deployed-smoke-test.md` checks the same chat picture path on the deployment, so both checks can run in one session.
  - `plans/follow-ups/stored-pictures-smoke-test.md` checks stored chat pictures on the deployment. They also draw as `data:` addresses, so its console check meets the same `img-src` rule.
  - `plans/follow-ups/non-utf8-text-files-show-as-binary.md`: an SVG file that is not UTF-8 shows as binary under Source, so the task uses a UTF-8 file.
- **Done when:** Each check of the task passed on `conductive.build`, or a new follow-up item records the failure.
