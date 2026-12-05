# Move refusal code after an access race

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-11-17, from branch `calummoore/conductive-mcp-nested-agents-iet3`, the check of review finding 3. Widened on 2026-12-04, from the branch `calummoore/change-base-branch-e2ho`, review round 2, the wider fix of finding 14.
- **Location:** `worker/app-api/workspace-metadata.ts:62`, the recheck. `worker/features/workspace-retarget.ts:141`, the conversion of the target change call. `worker/tools/calling-turn.ts:5`, `requireCallingToolTurn`, and `worker/tools/workspace-routes.ts:84`, where a tool write runs.
- **Reason:** The same recheck already serves section-only tool moves on `main`, so the fix belongs in its own branch.

- **Terms:**
  - **Recheck:** the reads in `changeWorkspaceMetadata` that run after a move batch changed nothing, to choose the error of the reply.
  - **Target change call:** the agent tool `retarget_workspace`, which `retargetWorkspace` in `worker/features/workspace-retarget.ts` runs for the sender of the calling turn.
- **Background:** A workspace move through the tools checks the sender's access, then writes in one D1 batch that repeats the check. When the batch changes nothing, `changeWorkspaceMetadata` runs `requireShellWriter` and `requireWritableWorkspace` again to pick the error. `docs/protocol/agent-tool-access.md` says that a tool sender who lost membership gets 403 `membership_required`. The target change call converts its refusal itself. When a step throws 404 `workspace_not_found` and `memberSender` finds no active member, it throws 403 `membership_required`. The branch `calummoore/change-base-branch-e2ho` widens that conversion to the whole call.
- **Problem:** When the sender loses membership or is suspended between the early check and the batch, the recheck gives 404 `org_not_found` or 403 `user_suspended`, not 403 `membership_required`. The target change call keeps its own conversion for the same race, and its first version missed its final GitHub read. A local Worker probe removed the sender during that read and got 404 `workspace_not_found`.
- **Impact if no action:** In a rare race, an agent gets an error code that the protocol does not name for this case. Nothing changes in the data.
- **Root question:** Which error does a tool move or a target change give when the sender lost access during the call?
- **Options:**
  - **A.** Map the recheck errors of a tool call to `membership_required`, as the early tool check does. Add a race test. Effort: Small.
  - **B.** Use the same access reader for the tool call before and after the batch. Effort: Small.
  - **C.** Change the protocol to accept the recheck codes. Effort: Small.
  - **D.** Check the sender again at the tool write boundary. A helper in `worker/tools/calling-turn.ts` runs each tool write after `requireCallingToolTurn`. When the write throws an HTTP 4xx refusal and `memberSender` finds no active member, the helper throws 403 `membership_required`. It covers the move, the target change call, and each later tool write, so the call no longer needs its own conversion. Effort: Medium.
- **Left out:** None.
- **Wider fix:** D. One check at the tool write boundary gives each tool write the refusal of `docs/protocol/agent-tool-access.md`, so a new tool write cannot miss it.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/shared-member-write-guard.md`, the guard side of the same writes. When a guarded write changes nothing, the caller reads again to choose the error. A refusal check beside the shared guard can serve both items.
- **Recommendation:** B. One reader gives one error rule. D best protects the codebase, because it also covers the target change call and each later tool write.
- **Action:** fix after merge, apply B, because the problem is on `main` already and outside this change.
