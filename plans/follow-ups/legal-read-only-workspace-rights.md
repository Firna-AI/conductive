# Terms omit limits on workspace changes

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-01, from `calummoore/agent-scheduling-wake-future-nlp0`, the check of review finding 17.
- **Location:** `src/marketing/terms-org.ts:20`, `docs/protocol/continue.md:61`, and `docs/protocol/repository-change.md:107`.
- **Reason:** The Continue and repository change promises already appear on `main`. The wake-up change corrects its own legal paragraphs.

- **Terms:**
  - **Continue:** The action that starts another task in the same workspace after its pull request merges.
  - **Repository change:** The action that moves a workspace to another repository in its org.
- **Background:** The Terms section **Working in an org** describes the actions available to each member. Continue and repository change require a workspace that accepts writes. An archived workspace or a workspace in a suspended org is read-only.
- **Problem:** The section says every member can use Continue and change the repository. Those sentences omit the active-org and archive limits that the two protocol pages state.
- **Impact if no action:** A member can expect a change in a workspace that permits only reads.
- **Root question:** How should the Terms state what members can change in a read-only workspace?
- **Options:**
  - **A.** State the active-org and archive limits in the Continue and repository change sentences. Check both legal pages for the same promises. Effort: Small.
  - **B.** State one read-only rule at the top of **Working in an org**. Apply it to the workspace changes that follow. Keep the limits on each action clear when reading its paragraph on its own. Check both legal pages for sentences that restate the rule. Effort: Small.
- **Left out:** Enabling the actions on read-only workspaces changes their access rules. A link alone would leave the Terms' promises in place.
- **Wider fix:** B. The section gives the common rule once for member actions that depend on it.
- **Previous examples:** The wake-up paragraphs in `terms-org.ts` and `privacy-recipients.ts` state that Cancel needs an active org and an unarchived workspace.
- **Recommendation:** B. It explains the common limit across both actions.
- **Action:** fix after merge, apply B, because this text is outside the scheduled wake-up change. Set the Terms effective date to the date of the correction and align the Privacy notice if it restates the fact.
