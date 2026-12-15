# The create route accepts a blank first message

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-08, from branch `calummoore/attachment-sufficient-o7om`, review round 1, a problem that the checks of findings 1 and 6 found.
- **Location:** `worker/lifecycle/request-parser.ts:5` (`createWorkspaceInput`) and line 71 (its error), `worker/chat/inputs.ts:10` and line 86.
- **Reason:** A refusal of a blank first message is a new validation, and the always-on agent rules in the user's `~/.claude/CLAUDE.md`, section Safety, reserve each new validation for the user.

- **Terms:**
  - **Create route:** the Worker route `POST /api/orgs/<orgId>/workspaces` that creates a workspace with its first message. `src/shared/workspaces.ts:32` builds its path, and `worker/lifecycle/browser.ts:53` serves it.
- **Background:** The app keeps Send and Create off for a draft with no words and no file, through `draftReady` in `src/app/new-workspace-draft.ts`, which `src/app/new-workspace-model.ts:229` and `src/shell/new-workspace/useNewWorkspaceForm.ts:177` read. The Worker checks only the types of the first message in `createWorkspaceInput` of `worker/lifecycle/request-parser.ts`: `text` must be a string and `attachmentIds` an array. It answers 400 `invalid_input` "Complete the required fields." for a wrong type. The chat send route refuses blank text with no files at `worker/chat/inputs.ts:86`, with 400 `invalid_input` "Check the message and try again." The agent tool routes refuse blank text too, at `worker/tools/session-input.ts:34`, and through the `text` helper at `worker/tools/input.ts:20`, which the tool create route calls for its first message at line 84. A second function, also named `createWorkspaceInput`, lives at `worker/tools/input.ts:56` and is not this route.
- **Problem:** A client other than the app, or a client with a bug, can create a workspace whose first message has blank text and no files. The chat send route refuses the same message.
- **Impact if no action:** Such a workspace starts an agent turn with an empty message. The app never sends one, because `draftReady` blocks it.
- **Root question:** Should the create route refuse a first message with no words and no files, as the chat send route does?
- **Options:**
  - **A.** Change nothing. The app checks the draft before it sends, and no other client uses this route. Effort: Small.
  - **B.** In `createWorkspaceInput` of `worker/lifecycle/request-parser.ts`, refuse a first message with blank text and no attachment IDs, with 400 `invalid_input` "Check the message and try again.", as `worker/chat/inputs.ts` does. Older Mac app copies never send such a message, so no client breaks. Effort: Small.
- **Left out:** A refusal in the runner, because the Worker is the boundary that refuses other blank messages.
- **Wider fix:** None found. A shared reader of message input for every route would remove the difference, but the routes take different fields.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/draft-send-rule-one-helper.md`, same rule on the app side. `plans/follow-ups/unoffered-model-choice.md`, same code: it proposes another refusal in the same parser, which also needs the user.
- **Recommendation:** B. It makes the create route agree with the chat send route.
- **Action:** ask the user, because B adds a new validation to a Worker route.
