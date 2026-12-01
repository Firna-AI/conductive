# Size error label loses to an old list label

- **Severity:** High. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** Yes.
- **Kind:** Needs decision.
- **Added:** 2026-12-01, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review finding 9.
- **Location:** `src/files/model/file-labels.ts:59`, `src/files/model/file-labels.ts:75`, `src/files/page/use-followed.ts:63`, `src/files/page/DiffPage.tsx:84`, `src/files/page/FilePage.tsx:79`
- **Reason:** It is a security problem found after the two fix rounds of the branch, so a third fix round needs the user.

- **Terms:**
  - **Label:** the shown form of a path, in which the Worker hides each known secret value. An HTML file whose label hides one has no Preview, because the page address holds the real path.
  - **Kept lists:** the All files and Changes lists that the app keeps, also while the cloud computer restarts.
- **Background:** Since this branch, a size error names the filtered label of its path, and the app records it as the label of the last read. `pageLabel` and `tabLabel` put the label of the kept lists first, before the label of a read. A new start of the cloud computer can change which values the Worker hides.
- **Problem:** After a new start that hides a new value, the kept lists still hold an old plain label. A size error then gives the masked label, but the old plain list label wins. So both HTML tabs offer Preview and Open with the real path, and the header shows the value. A successful read that gives the same masked label wins on the page and turns Preview off. On `main`, a size error gives no label, so this case is new in the branch.
- **Impact if no action:** In a rare case, the app shows a value that the Worker hid, and offers a page address that holds it.
- **Root question:** When two labels of one path disagree about a secret value, which label decides what each screen shows, and whether Preview is offered?
- **Options:**
  - **A.** Give the size-error label the same priority as a successful read on both pages. It can show a value that a list label hides. Effort: Small.
  - **D.** On both pages, a size-error label that hides a value replaces a plain list label. Every other case keeps today's order. One mounted regression test for each direction. Effort: Small.
  - **B.** One label resolver for the page, the tab, and the Preview controls, in which explicit masking from the latest read wins over a plain list label. Effort: Medium.
  - **F.** When a read gives a label that hides a value and a kept list gives a plain label, put the masked label on that list record until a newer list update. Then the rows, the row menu, the `@` list, the tab, the page, and Preview all hide it. Effort: Medium.
  - **E.** Read both lists again when the workspace leaves Starting, so the kept lists get the labels of the new start. Effort: Medium.
- **Left out:** A wait for the diff reply at each open, because Cal rejected it for review item 1 F. A page address without the real path, because the header and the rows would still show the value.
- **Wider fix:** F, with E for the paths that no read touches. Both reach the rows and the tabs, which have the same gap on `main`.
- **Previous examples:** `3a26a72f3` kept safe labels after failed reads. `7552f6e33` kept frames from starting for masked and unknown paths.
- **Related:** `plans/follow-ups/list-labels-after-new-start.md`, the same cause on `main` for the rows and tabs.
- **Recommendation:** D now in this branch, and F after the merge. D closes the case that this branch adds with a small one-way rule. F reaches the other screens, which have the gap on `main` too.
- **Action:** ask the user, because the two fix rounds of the branch are used and this is a security finding.
