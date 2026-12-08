# A shadowed calling-turn lookup is dead code

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-02, from branch `calummoore/agent-waiting-indicator-7hve`, review round 2, check of item 6.
- **Location:** `worker/workspace-lifecycle.ts:94`
- **Reason:** The dead method is already on `main`, and the branch that found it does not touch it.

- **Terms:**
  - **Workspace object:** the one Durable Object class, `Workspace`, that serves each workspace; its class chain includes `AgentSessionWorkspace` in `worker/tools/workspace.ts`.
- **Background:** The tool routes ask the workspace object for the active calling turn with `callingToolTurn`. `AgentSessionWorkspace.callingToolTurn` returns the workspace, turn, sender, and session.
- **Problem:** `worker/workspace-lifecycle.ts` defines a second `callingToolTurn` that returns no `sessionId`. `AgentSessionWorkspace` overrides it in the class chain of `Workspace`, so no call reaches it.
- **Impact if no action:** A reader can change the dead method and expect an effect, or copy its reply shape, which lacks the session.
- **Root question:** Should the shadowed lookup stay in the code?
- **Options:**
  - **A.** Delete the method in `worker/workspace-lifecycle.ts` and run the Worker tests. Effort: Small.
- **Left out:** Keeping it with a comment leaves dead code. Merging the two methods is the same as A, because only one runs.
- **Wider fix:** None, because the `git-commit` skill already says to remove dead code.
- **Previous examples:** None found.
- **Recommendation:** A. No call reaches the method.
- **Action:** fix after merge, apply A, because the dead code is on `main` and outside the scope of the branch that found it.
