# The Delete org protocol doc keeps a history sentence

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-17, from the review of the branch `calummoore/move-skills-settings-4z4v`.
- **Location:** `docs/protocol/delete-org.md:33`.
- **Reason:** The review of the Skills tab branch found it in a protocol doc that the branch does not change.

- **Source:** Review. **Category:** Docs or spec.
- **Terms:**
  - **Protocol doc:** a file under `docs/protocol/` that holds the requirements and the decisions in force for one area, not their history.
- **Background:** The doc says "A faded tile in the rail was the earlier rule." That sentence records what the app did before a change.
- **Problem:** The protocol doc mixes history with the decisions in force.
- **Impact if no action:** Readers learn to expect history in protocol docs, and the next change copies it.
- **Root question:** How does `delete-org.md` state the decision without history?
- **Options:**
  - **A.** Delete the sentence. Name the rejected faded tile as a rejected option instead, if the reason needs it. Effort: Small.
- **Left out:** There are fewer than three real approaches. Only an edit of the sentence meets the goal.
- **Wider fix:** None. The `documentation` skill already forbids history in a protocol doc.
- **Previous examples:** The first review of the branch `calummoore/move-skills-settings-4z4v` removed the same kind of sentence from `docs/protocol/org-skills.md`.
- **Recommendation:** A.
- **Action:** fix after merge, apply A, because the doc is outside the Skills tab change and the fix costs the same later.
