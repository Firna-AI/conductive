# A preview link waits while the cloud computer is stopped

- **Severity:** Medium. **Likelihood:** Common. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-30, from review finding 13 of branch `calummoore/markdown-links-issue-noha` (preview links). Its finding check did not run.
- **Location:** `src/shell/workspace/previews/preview-lookup.ts`, `src/shell/workspace/tab-visits.ts`.
- **Reason:** The review after the user's answers came after the two fix rounds.

- **Source:** Review. **Category:** Product bug.
- **Background:** A desktop Preview tab resumes a stopped cloud computer when the member opens it. A link to a preview that the loaded list lacks reads that preview's state, but only while the computer runs. An ended preview then goes to the address of its port.
- **Problem:** When the open workspace has stopped, the state read waits for the computer. The preview-ID address does not count as a Preview tab visit, so no Resume starts.
- **Impact if no action:** After an idle stop, a member who follows an older preview link must press Resume first.
- **Root question:** How does one press on an ended preview link reach its port after the computer stops?
- **Options:**
  - **B.** Read the preview state also while the computer is stopped. Send an ended answer to the port address, whose Preview tab visit asks for Resume. Effort: Small.
  - **A.** Count a desktop preview-ID address as a visit under the resume rules. This can start the computer before the app knows the ID. Effort: Small.
- **Left out:** A local cache of ports cannot cover links that the app never saw.
- **Wider fix:** B.
- **Previous examples:** `1e01de21f` wired Resume into desktop Preview tab visits.
- **Recommendation:** B.
- **Action:** fix after merge, apply B, because the two fix rounds of the branch are used.
