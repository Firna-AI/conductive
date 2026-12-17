# A workspace from only files stays Untitled

- **Severity:** Low. **Effort:** Large. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-08, from branch `calummoore/attachment-sufficient-o7om`, review round 1, a problem outside the scope.
- **Location:** `worker/chat/workspace-titles.ts:44` (the `hasOwnWords` gate) and lines 60 to 80 (the title request and `titleSourceText`), `src/shared/attachment-mentions.ts:55` (`hasOwnWords`), `docs/protocol/workspace-and-session-names.md:94-98`, `docs/protocol/agents-and-sessions.md:140-142`, `src/marketing/privacy-recipients.ts:13-17` and lines 29 to 32.
- **Reason:** A title from the files changes a requirement and the data that the title request sends to a model, so it needs the user.

- **Terms:**
  - **Automatic name:** the title that a small model writes for a new workspace, and for its first session, from the words of its first message with text.
- **Background:** On 2026-12-08 the user chose that the first message of a new workspace can hold only files, such as the "Pasted text.txt" chip of a long paste. The title request starts only when `hasOwnWords` gives true. `hasOwnWords` gives false for a text that holds only the mentions of its own attached files. `docs/protocol/workspace-and-session-names.md:94-98` states this rule for workspaces, and `docs/protocol/agents-and-sessions.md:140-142` for sessions. The Workspaces guide, `src/marketing/docs/workspaces.md`, now says that such a workspace stays Untitled until a message with text. The Privacy page, `src/marketing/privacy-recipients.ts`, says that Cloudflare's model service names a workspace from the text of its first message, or of a later message when the first message has no text, and that the branch name can come from that name.
- **Problem:** A workspace created from one long paste, or from a screenshot alone, shows Untitled, and its branch keeps the city name until the name comes. This follows the rule in force, so it is a product choice, not a defect.
- **Impact if no action:** Members who start work from a pasted spec see Untitled workspaces in the list until they send a message with text, or rename them by hand.
- **Root question:** Should a workspace whose first message holds only files get an automatic name?
- **Options:**
  - **A.** Change nothing. The workspace takes its name from the first later message with text. Effort: Small.
  - **B.** Send the start of each text file of the first message to the title request, when the message has no words. Decide whether session titles follow too. This changes both protocol rules above, `worker/chat/workspace-titles.ts`, the data that goes to the model, and the two Privacy sentences on the name and the branch name. Effort: Large.
- **Left out:** A title from the file names only, because a long paste then gets a name such as "Pasted text", and an automatic name fills only an empty name, so the poor name blocks a better title later.
- **Wider fix:** None. This is a product choice, not a class of defect.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/agent-named-workspace-first-session.md`, same area: it also concerns when a workspace or its first session stays Untitled. `plans/follow-ups/workspace-title-smoke-test.md`, same rule: its check now expects a name only for a first message with text. `plans/follow-ups/stale-mockup-texts.md`: it corrects the `name` comment of `docs/mockups/src/screens/workspaceState.ts`, whose rule this item can change.
- **Recommendation:** B. A member who pastes a whole task expects the same automatic name as a member who types it. A keeps the current rule at no cost.
- **Action:** ask the user, because B changes two protocol requirements and the data that the title request sends to a model.
