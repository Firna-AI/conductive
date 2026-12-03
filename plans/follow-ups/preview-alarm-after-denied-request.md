# A denied preview request still updates the workspace's preview alarm

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-11-30, from review finding 12 of branch `calummoore/markdown-links-issue-noha` (preview links). Its check removed it as outside the scope.
- **Location:** `worker/features/workspace.ts` (the `previews` branch of `fetch`), `worker/workspace.ts`.
- **Reason:** `origin/main` behaves the same for every preview route.

- **Source:** Review. **Category:** Security.
- **Background:** The outer Worker checks only the session, then forwards a feature request to the workspace object that the path names. The preview handler then checks org membership and workspace access, and answers 404 when they fail. After each preview response, also a 404, the workspace object reads its next preview expiry and sets its preview alarm.
- **Problem:** A signed-in user who is no member can make any workspace object read its preview expiry and rewrite its preview alarm key. An unknown workspace ID creates a new object that keeps one key. The caller controls no value, other alarms stay safe, and no data is exposed.
- **Impact if no action:** A small cost-abuse path, and a gap against the isolation rule that a request reaches a workspace only for a member.
- **Root question:** How does the Worker answer a refused preview request without work in that workspace's object?
- **Options:**
  - **A.** Skip the revocation and alarm steps when the preview response is a refusal, but keep the alarm update after an error that follows a write. Effort: Small.
  - **B.** Check org membership in the outer Worker before it forwards a feature request. Effort: Medium.
  - **C.** Share one route classifier between the outer Worker and the workspace object, with a lifecycle policy for each route. Effort: Medium.
- **Left out:** None.
- **Wider fix:** C. It also serves `plans/follow-ups/preview-state-route-full-test.md`.
- **Previous examples:** `b1d03858b` added the call after every preview response.
- **Recommendation:** A, then C.
- **Action:** fix after merge, apply A, because the problem is on `origin/main` and outside the preview links change.
