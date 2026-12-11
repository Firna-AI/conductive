# Smoke-test stored chat pictures on production

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-11, from the post-merge section of the plan of branch `calummoore/store-chat-images-locally-muem`.
- **Location:** None.
- **Reason:** The check needs the deployed Worker and a real cloud computer on `conductive.build`.

- **Terms:**
  - **Stored picture:** a copy of a chat picture in the app's own storage, outside the cloud computer. The app keeps one for each attached picture file of at most 5 MiB, and for each picture that an agent message shows as a Markdown image of a picture file of at most 5 MiB.
  - **Cloud computer:** the sandbox of a workspace. It stops when idle, and a resume costs money.
  - **Idle stop:** the stop of a cloud computer after the stop time with no input in the tabs of its workspace and no running agent turn. The stop time is 30 minutes until an operator changes it on the Settings tab. An open tab alone is not input.
  - **Stopped state:** what an open tab of the workspace shows when its cloud computer stops while the tab stays open: a stopped bar with Resume.
  - **Expanded picture window:** the window over the app that shows one picture large, with a zoom bar. On desktop, a stored picture opens in it.
- **Background:**
  - Before this change, the chat showed an agent picture only while the cloud computer ran, and an attached image only as a chip. The change shows the stored picture of an agent picture in every state of the cloud computer, also in an archived workspace.
  - An attached image still shows only as its chip. The sent message shows no picture of it, and the chip keeps its look (`docs/protocol/file-mentions-attached.md:36-39`). The change only makes a press on that chip open its stored picture with no resume while the cloud computer does not run (`docs/protocol/file-mentions-attached.md:29-35`).
  - While the cloud computer does not run, a press on a stored picture opens it with no resume. On desktop, it opens in the expanded picture window, whose header names the file and holds only Close. On a phone, it opens on a page of its own over the whole screen, whose header names the file and holds Chat. While the cloud computer runs, the same press opens the file tab of the file.
  - The rules are in `docs/protocol/answer-stored-pictures.md` for agent pictures, in `docs/protocol/file-pictures.md:72-92`, the section "Stored pictures", for the press, and in `docs/protocol/file-mentions-attached.md:29-35` for the chip of an attached picture. `docs/protocol/attachment-transfers.md`, the section "Stored pictures of attached images", gives the copy of an attached picture.
  - The normal app has no Stop action. A cloud computer stops only at the idle stop or at Archive (`docs/protocol/stop-and-resume.md:21-31` and `docs/protocol/workspace-life.md:139-141`). Opening a stopped workspace, also with a reload or in a second tab, resumes it at once (`docs/protocol/stop-and-resume.md:117`). So the check keeps a tab open through the idle stop.
  - Opening an archived workspace starts no resume, because its chat stays read-only until Restore. So the phone check uses the archived state.
  - The tests ran against local fakes. The app fake of `npm run dev`, under `src/app/dev/`, has no route for stored pictures. So the workspace shell and the real read route were not checked in a browser before the merge. The chat development page answers the route (`src/chat/dev/dev-stored.ts:18-37`), but it runs only the chat, not the workspace shell.
- **Task:**
  1. In a workspace on `conductive.build`, attach a PNG screenshot of less than 5 MiB to a message. Ask the agent to save a screenshot in `.context/` and show it as a Markdown image. Wait for the end of the turn.
  2. While the cloud computer runs, check that a press on the agent picture opens its file tab.
  3. Keep one desktop tab of the workspace open. Make no input in any tab of the workspace, and start no agent turn, for the stop time: 30 minutes by default. Do not reload the tab, and do not open the workspace in another tab, because an open resumes the cloud computer. Check that the open tab then shows the stopped state with Resume.
  4. In that tab, check that the agent picture still shows. Press it. Check that the expanded picture window opens the picture, and that the tab still shows the stopped state after you close the window, with no resume.
  5. Press the chip of the attached screenshot. Check that the expanded picture window opens its stored picture, with no resume.
  6. Archive the workspace. In the archived chat on desktop, check that the tab shows the bar of an archived workspace with Restore, not the stopped state with Resume (`docs/protocol/workspace-life.md:158-160`). Check that the agent picture still shows, and that a press on it opens the expanded picture window. Press the chip of the attached screenshot, and check that the expanded picture window opens its stored picture. Check that no resume starts.
  7. On a phone, open the archived workspace. Check that the agent picture shows as a picture, and that the attached screenshot shows only as its chip. Check that a press on the agent picture and a press on the chip each open the stored picture on its own page over the whole screen, and that Chat goes back to the chat.
  8. Check the browser console for a content security policy error. A stored picture draws as a `data:` address (`src/files/page/picture-reads.ts:91`).
- **Impact if no action:** A fault in the shell wiring or the read route on production can stay unseen until a member reports a missing picture.
- **Needs:** The merged and deployed change, a member account that may archive the workspace (only the workspace owner and the org admins can archive, as `docs/protocol/orgs-and-members.md:202` says), and a workspace with a running cloud computer. The workspace ends archived, so use a test workspace.
- **Related:**
  - `plans/follow-ups/screenshots-in-answers-deployed-smoke-test.md` checks the live read of agent pictures on the deployment, and its stopped check now expects the stored picture. Both checks can run in one session.
  - `plans/follow-ups/svg-pictures-production-smoke-test.md` checks that the content security policy allows `img-src data:` (`worker/security/content-security.ts:11`). Stored pictures draw as `data:` addresses too, so step 8 checks the same policy.
  - `plans/follow-ups/archive-restore-deployed-smoke-test.md` checks the same archived bar with Restore in its step 8, and it needs the same owner or admin account. Both checks can share one archived test workspace.
  - `plans/follow-ups/stored-picture-press-opens-unusable-tab.md` asks what a press on a stored picture opens while the cloud computer runs, when the file tab cannot show its file. Step 2 stays true for a picture of the current repository folder. If the user changes the press rule there, add a step for the new case here.
- **Done when:** Each check passes on desktop and on a phone, or a new follow-up item records each failure with its screen and its steps.
