# Four protocol docs miss the protocol index

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-08, from branch `calummoore/attachment-sufficient-o7om`, review round 1, a problem that the check of finding 4 found.
- **Location:** `docs/architecture/protocol-docs.md:169` (Operator actions), `docs/architecture/protocol-docs.md:223` (Agent instructions), `docs/architecture/protocol-docs.md:245-247` (Website docs), `docs/architecture/protocol-docs-workspaces.md:71` (Repository change), and the four pages `docs/protocol/link-previews.md`, `docs/protocol/repository-change-after.md`, `docs/protocol/skill-input.md`, and `docs/protocol/suspension-workspaces.md`.
- **Reason:** The four pages were already missing on `main`, and the branch that found them changed none of them.

- **Terms:**
  - **Protocol doc index:** `docs/architecture/protocol-docs.md` and its parts `docs/architecture/protocol-docs-chat.md`, `docs/architecture/protocol-docs-workspaces.md`, and `docs/architecture/protocol-docs-app.md`. They list each protocol doc and what it covers.
- **Background:** The intro of the index says that it lists each protocol doc. Each entry gives the link and one sentence on what the page covers. Most protocol docs say which page they belong to, which gives their place in the index.
- **Problem:** Four protocol docs are on no index page:
  - `suspension-workspaces.md`, from pull request 182. It belongs under Operator actions, `docs/architecture/protocol-docs.md:169`.
  - `link-previews.md`, from pull request 228. It names no parent page, and no page links to it. The nearest entry is Website docs, `docs/architecture/protocol-docs.md:245-247`.
  - `skill-input.md`, from pull request 358. It belongs under Agent instructions, `docs/architecture/protocol-docs.md:223`.
  - `repository-change-after.md`, from pull request 644. It belongs under Repository change, `docs/architecture/protocol-docs-workspaces.md:65`.
- **Impact if no action:** Readers who start at the index do not find these four pages.
- **Root question:** How do readers of the index find these four pages?
- **Options:**
  - **A.** Add an entry for each page at the place that the Problem gives, with one sentence on what it covers. For `link-previews.md`, also add a "belongs to" sentence to the page. Effort: Small.
- **Left out:** Only one approach is real for these four pages. A generated index or an index check is the wider fix, and it needs the user, as `plans/follow-ups/protocol-docs-index-generated.md` says.
- **Wider fix:** None here. `plans/follow-ups/protocol-docs-index-generated.md` holds it.
- **Previous examples:** Pull requests 182, 228, 358, and 644.
- **Related:** `plans/follow-ups/protocol-docs-index-generated.md`, same cause: its generated index would also add these entries. `plans/follow-ups/protocol-docs-index-svg-pictures.md`, same file: it also changes `docs/architecture/protocol-docs-workspaces.md`. `plans/follow-ups/image-tool-docs-over-length.md`, same file: it splits `docs/architecture/protocol-docs.md` only if that doc passes the target again, so the branch that runs second adds each entry at its new place.
- **Recommendation:** A. It fixes the index now, with no new gate.
- **Action:** fix after merge, apply A, because the pages were already missing on `main`.
