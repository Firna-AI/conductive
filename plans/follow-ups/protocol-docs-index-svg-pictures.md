# The protocol index omits SVG pictures

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-02, from branch `calummoore/runner-watcher-skips-unreadable-folders-oihr`, the check of review finding 2.
- **Location:** `docs/architecture/protocol-docs-workspaces.md` (the entry for "Pictures in file tabs", lines 108 to 110), `docs/protocol/file-pictures.md` (line 17, and the section "SVG files" at line 65).
- **Reason:** The entry belongs to the SVG pictures change, and on 7 December 2026 Cal chose B and asked to build it in a new workspace after branch `calummoore/runner-watcher-skips-unreadable-folders-oihr` merges.

- **Source:** Review. **Category:** Docs or spec.
- **Terms:**
  - **Index entry:** one line of `docs/architecture/protocol-docs-workspaces.md` that names a protocol page and says what it covers. That index lists the protocol docs of "Workspaces and sandboxes". `docs/architecture/protocol-docs.md` lists the others.
  - **File tab:** a tab of the centre column of a workspace that shows one file of the repository.
- **Background:**
  - The entry for "Pictures in file tabs", the page `docs/protocol/file-pictures.md`, says: "the PNG, JPEG, GIF, and WebP files that a file tab shows as a picture, the zoom bar, the expanded view, and the cases that show no picture".
  - Since commit `9c2f1198a` (pull request #710, 1 December 2026), `docs/protocol/file-pictures.md` says at line 17: "A PNG, JPEG, GIF, WebP, or SVG file up to the read limit shows as a picture". Its section "SVG files", at line 65, adds the switch between Preview and Source in the tab of an SVG file.
  - The entry beside it, for "HTML file preview", names its switch between Preview and Source.
  - Branch `calummoore/runner-watch-recovery-and-watch-rules-vd5e` added an entry for "Repository watch", the page `docs/protocol/repository-watch.md`, to the same list, after the entry for "File reports" and its child entry. The entry for "Pictures in file tabs" stays at lines 108 to 110.
- **Problem:** The index entry leaves out SVG and the Preview and Source switch of an SVG file, so it contradicts the page that it describes.
- **Impact if no action:** A reader of the index can think that a file tab shows no SVG file as a picture.
- **Root question:** How does the index entry stay true when the list of picture types changes?
- **Options:**
  - **A.** Add SVG to the list of the entry, and the Preview and Source switch of an SVG file. Effort: Small.
  - **B.** Describe the entry without the list of types, for example "the files that a file tab shows as a picture, the switch between Preview and Source of an SVG file, the zoom bar, the expanded view, and the cases that show no picture". The page keeps the one list of types. Effort: Small.
- **Left out:** A check of the index against the pages, because no command checks doc prose, and the `testing` skill gives doc prose no test. Only two real choices exist: copy the list or point to it.
- **Wider fix:** None, because the `documentation` skill already holds the rule for this class: "Each fact lives in one place. Other docs link to it."
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/protocol-docs-index-generated.md`, same files: a generated index would also cover this gap. `plans/follow-ups/protocol-docs-missing-from-index.md`, same file: it adds entries to `docs/architecture/protocol-docs-workspaces.md`.
- **Recommendation:** B. It keeps the list of types in one place, as the `documentation` skill asks, so the entry cannot drift again.
- **Action:** fix after merge, apply B, because Cal chose it on 7 December 2026.
- **Answer:** On 7 December 2026, Cal chose the recommended option, B. A new workspace builds it after branch `calummoore/runner-watcher-skips-unreadable-folders-oihr` merges.
