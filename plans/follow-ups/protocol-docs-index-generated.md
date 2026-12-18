# The protocol index drifts from its pages

- **Severity:** Low. **Effort:** Large. **Confidence:** High. **Harder later:** Yes.
- **Kind:** Needs decision.
- **Added:** 2026-12-08, from branch `calummoore/attachment-sufficient-o7om`, review round 1, the blocked wider fix of finding 4.
- **Location:** `docs/architecture/protocol-docs.md`, `docs/architecture/protocol-docs-chat.md`, `docs/architecture/protocol-docs-workspaces.md`, `docs/architecture/protocol-docs-app.md`, and each page under `docs/protocol/` except `docs/protocol/README.md`.
- **Reason:** Each option that removes the manual step adds a CI failure, and the always-on agent rules in the user's `~/.claude/CLAUDE.md`, section Safety, reserve each new gate for the user.

- **Terms:**
  - **Protocol doc:** a page under `docs/protocol/` that holds the requirements and the decisions in force for one area.
  - **Protocol doc index:** `docs/architecture/protocol-docs.md` and its parts `docs/architecture/protocol-docs-chat.md`, `docs/architecture/protocol-docs-workspaces.md`, and `docs/architecture/protocol-docs-app.md`. They list each protocol doc and what it covers.
  - **Drift check:** a CI step that runs a generator and fails when its output differs from the committed files. The `Rust gate` job already does this for `src/shared/generated/`.
- **Background:** Authors write the index by hand. The intro of the index says that it lists each protocol doc. A new page or a split page must get its entry by hand in the same change. Most protocol docs start with a sentence that says which page they belong to, such as `It belongs to [Message attachments](message-attachments.md)`. 28 of the 188 protocol docs, not counting `docs/protocol/README.md`, have no such sentence. On 2026-11-10 the user chose to add a reference check to `npm run check` after a later merge, as `plans/follow-ups/doc-references-unchecked.md` records. That check fails on a relative link that names a missing page or heading.
- **Problem:** The index drifts. Four protocol docs on `main` are on no index page: `link-previews.md` from pull request 228, `repository-change-after.md` from 644, `skill-input.md` from 358, and `suspension-workspaces.md` from 182. In branch `calummoore/attachment-sufficient-o7om`, the split of `docs/protocol/message-attachments.md` into a second page, `docs/protocol/message-field-files.md`, missed the index at first too.
- **Impact if no action:** Readers who start at the index do not find some pages, and each new page can be missed again.
- **Root question:** How does the index stay complete without a manual step for each new or split page?
- **Options:**
  - **A.** Add one rule under `## Repository rules` in `AGENTS.md`: a change that adds or splits a protocol doc updates its index page in the same change. An agent can still miss a prose rule. Effort: Small.
  - **B.** Add one more failure to the reference check that the user approved on 2026-11-10: a protocol doc that no index page links to. It detects a missed entry, but an author still writes each entry by hand. It is a new failure in a check that does not exist yet. Effort: Small, after that check exists.
  - **C.** Generate the index pages from the protocol docs and commit the output. The "belongs to" sentence of each page gives its place, and a summary line in a fixed shape gives its scope. Add a drift check to CI. The 28 pages without a "belongs to" sentence each need one, and each page needs the summary line. Effort: Large.
- **Left out:** Change nothing, because the drift is already four pages. A test that fails when a page is on no index page, because the testing rules say that protocol docs never get a test. A CI step that only warns, because nobody reads a warning that blocks nothing, as the four missing pages show. Folders that copy the index tree, because on their own they lose the scope text that the index exists for.
- **Wider fix:** C. It is a structural fix that removes the manual step. B is a detection fix.
- **Previous examples:** Pull requests 182, 228, 358, and 644, which each added a protocol doc without an index entry. `plans/follow-ups/protocol-docs-index-svg-pictures.md`, another gap of the same index.
- **Related:** `plans/follow-ups/protocol-docs-missing-from-index.md`, same cause: C would also add the four missing entries, and that item adds them by hand now. `plans/follow-ups/doc-references-unchecked.md`, shared fix: option B extends the check of that item. `plans/follow-ups/protocol-docs-index-svg-pictures.md`, same files. `plans/follow-ups/protocol-state-doc-length.md` and `plans/follow-ups/github-banner-doc-length.md`, same manual step: each adds an index entry by hand, which C would generate. `plans/follow-ups/image-tool-docs-over-length.md`, same manual step: its split adds index entries by hand, and it moves the "Access and security" entries to a child page.
- **Recommendation:** B. It is cheap once the approved reference check exists, and it stops the drift. C removes the manual step and best protects the codebase, but it needs a new summary line on every page.
- **Action:** ask the user, because B and C each add a new CI failure, which is a new gate.
