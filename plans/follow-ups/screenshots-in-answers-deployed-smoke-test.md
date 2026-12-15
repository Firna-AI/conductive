# Check deployed screenshots in agent answers

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-11-18, from the post-merge follow-up of the plan `plans/screenshots-in-answers.md`, branch `calummoore/screenshots-prompts-imnj`.
- **Location:** the screenshot line in `crates/cnd-runner/src/engine/instructions.rs`, the picture in `src/chat/links/FilePicture.tsx`, the reader in `src/files/page/picture-reads.ts`, and the rules in `docs/protocol/agent-instructions.md`, `docs/protocol/file-mentions-answers.md`, and `docs/protocol/answer-stored-pictures.md`.
- **Reason:** This check needs a new runner in a real cloud computer, so that a new session gets the new instructions, and the deployed app.

- **Terms:**
  - **Context folder:** `.context/` at the top of the workspace repository. Git ignores it, and agents keep notes and screenshots there.
  - **Picture in an answer:** a Markdown image `![label](path)` of a PNG, JPEG, GIF, WebP, or SVG file of the workspace, which the chat shows as a small picture (`docs/protocol/file-mentions-answers.md:87`, `src/files/page/file-view.ts:27-31`). The app also keeps a stored picture of an SVG file (`worker/chat/picture-store.ts:37`). This check uses a PNG screenshot. `plans/follow-ups/svg-pictures-production-smoke-test.md` checks an SVG picture.
- **Background:**
  - The agent instructions of each new session say: "When you design or check an interface in a browser, save a screenshot of the result as a PNG file in the context folder. Show it in your reply as a Markdown image." The chat shows such an image as a picture, up to the width of the answer and 240 CSS px high. Until the read ends, a box with the label shows.
  - Since the change that keeps stored pictures, branch `calummoore/store-chat-images-locally-muem`, the app keeps a stored picture of each such image of at most 5 MiB when the agent message ends. A stored picture is a copy outside the cloud computer. The chat shows it when one exists, in every state of the cloud computer. `docs/protocol/answer-stored-pictures.md` gives the rules.
  - An image without a stored picture uses the live read: the chat reads the file through the file read route of the file tab, only while the cloud computer runs. The chat never starts or resumes the cloud computer for a picture.
  - The image shows as a link when it has no stored picture and the cloud computer does not run, after a failed read, or for bytes that the browser cannot draw (`docs/protocol/file-mentions-answers.md:151-154`). An image without a stored picture is, for example, a file larger than 5 MiB, or an image of an answer from before stored pictures.
  - While the cloud computer runs, a press on the picture opens the file tab. While it does not run, a press on a stored picture opens that stored picture, with no resume. Headings, table cells, and closed message lines in the work of a turn keep the link.
  - The normal app has no Stop action. A cloud computer stops at the idle stop: after the stop time, 30 minutes by default, with no input in the tabs of its workspace and no running agent turn. An open tab alone is not input. A tab that stays open through the stop shows the stopped state. A reload or a new open resumes the cloud computer at once (`docs/protocol/stop-and-resume.md:21-31`, `:117`, and `:135-136`).
  - Existing sessions keep their saved instructions. The tests use a fake reader and the development page, so no check before the merge ran a real agent.
- **Task:**
  1. In the deployed app, open a workspace whose cloud computer runs the new runner. Start a new session.
  2. Ask the agent to start the app of the repository and check one page in the browser.
  3. Confirm that the answer shows a screenshot from `.context/` as a picture, after a short loading box.
  4. Press the picture. Confirm that the file tab opens the picture.
  5. Keep the tab open, and make no input in any tab of the workspace for the stop time, 30 minutes by default. Do not reload the tab. When the tab shows the stopped state, confirm that the screenshot still shows as a picture, from its stored picture, and that no resume starts. Press it, and confirm that its stored picture opens with no resume. If the answer also shows an image without a stored picture, such as a picture file larger than 5 MiB, confirm that it shows as a link.
  6. Repeat steps 3 and 4 at a phone width.
  7. Save the results and screenshots under the git-ignored `.context/` folder of the workspace that runs this check. Record each needed fix in its own follow-up item.
- **Impact if no action:** A fault in the real agent or the deployed reader stays hidden until a member reports it.
- **Needs:** Two changes on the deployment at `app.conductive.build`: the screenshots change, which merged in November 2026 (commit `653574b29` of 2026-11-18 deleted its plan), and the stored chat pictures change of branch `calummoore/store-chat-images-locally-muem`, which step 5 and **Done when** need. Also a cloud computer with the new runner.
- **Related:**
  - `plans/follow-ups/stored-pictures-smoke-test.md` checks the stored pictures on the deployment, also of attached images and in an archived workspace. Both checks can run in one session.
  - `plans/follow-ups/svg-pictures-production-smoke-test.md` checks an SVG picture in an answer on the deployment, on the same chat picture path. Both checks can run in one session.
- **Done when:** A new session's answer shows its screenshot as a picture, a press opens the file tab, and a stopped cloud computer still shows the screenshot from its stored picture with no resume. An image without a stored picture shows the link while the cloud computer is stopped.
