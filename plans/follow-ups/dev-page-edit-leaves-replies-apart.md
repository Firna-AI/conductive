# Development edit leaves file and diff apart

- **Severity:** Low. **Likelihood:** Common. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-30, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review finding 5.
- **Location:** `src/files/dev/dev-events.ts:38`, `src/files/dev/dev-samples.ts:57`, `src/files/dev/dev-html-preview.tsx:14`, `src/files/development.md:54`
- **Reason:** Only the Files development page meets it, not the product.

- **Terms:**
  - **Files development page:** the local page that runs the Files screens against sample data, as `src/files/development.md` says.
  - **Edit the open file:** a control of that page that adds a line to the open file, to show a live refresh.
- **Background:** The diff tab copies the new text of the diff reply, and its Markdown Preview reads the file. On the development page, the Edit control sets a new file reply and a new patch for the open file.
- **Problem:** The Edit control leaves the new text of the diff reply as it was, so Copy of the diff tab gives the old text while Diff shows the edit. Markdown Preview reads the file, so it shows the edit. Each press also starts the file from the fixed sample text but the patch from the diff that was already edited, so after a second press the file tab shows only the last line while Diff shows every line. The HTML Preview of the page loads a fixed stub page, so after an edit Preview shows no change, and the sentence "Source shows what the frame shows" of `src/files/development.md` is no longer true.
- **Impact if no action:** A developer sees the file and the diff disagree after an edit, which makes a working refresh look broken.
- **Root question:** How can the Edit control give a file reply and a diff reply that describe the same edited text after each press?
- **Options:**
  - **A.** Set the new text of the diff from the text of each edit. It fails after a second press. Effort: Small.
  - **B.** One fixture update sets the edited file and its matching diff together, from the current text. Effort: Small.
  - **D.** Describe each text sample once, as its lines marked kept, added, or removed, as `sideOf` in `dev-samples.ts` does for AddressForm.tsx. Derive the old text, the new text, the patch, and the file reply from it. Each press adds one added line. Effort: Medium.
- **Left out:** A Preview rendered from the patch, because the page would use a path that the app does not use. A diff route that reads its new text from the file at each read, because the patch still drifts. A note that Edit leaves the replies apart, because it fails the goal.
- **Wider fix:** D. It prevents the class and needs no diff library.
- **Previous examples:** `8c54a8a59` made the development content and download routes share one byte source.
- **Recommendation:** D. It removes the drift for every sample. Also make the HTML stub reload or correct the sentence in `src/files/development.md`.
- **Action:** fix after merge, apply D, because only the development page meets it.
