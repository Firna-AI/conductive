# Check the missed mutants of stored chat pictures

- **Severity:** Medium. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-11, from pull request #741 of branch `calummoore/store-chat-images-locally-muem`, the mutation report of its head commit `ebd5fb55ea9e`.
- **Location:** the files below, under `src/` and `worker/`. The test kits `src/chat/components/stored-chip-test-kit.tsx`, `src/chat/links/stored-picture-test-kit.tsx`, and `src/shell/workspace/archived-test-kit.ts` are test code.
- **Reason:** The report came after the second review fix round of that branch, and each mutant needs a check by hand, because the run used only the 40 nearest of 1,412 related test files.

- **Terms:**
  - **Mutation report:** the workflow `Mutation report` (`.github/workflows/mutation.yml`). StrykerJS makes small changes, mutants, in the changed lines, and runs up to 40 nearest test files against each one. [tools/mutation-report/README.md](../../tools/mutation-report/README.md) gives its local commands.
  - **Missed mutant:** a mutant that the selected tests ran and did not catch.
  - **No-coverage mutant:** a mutant in code that no selected test ran.
  - **Stored picture:** a copy of a chat picture in the app's own storage, which the chat shows while the cloud computer does not run. `docs/protocol/answer-stored-pictures.md` gives the rules.
- **Background:** The stored chat pictures change added the picture store, its read route, the copies of attached images and agent pictures, and the chat code that reads and opens them. Its TypeScript mutation run on 11 December 2026 had 1,170 mutants: 689 caught, 3 timed out, 141 missed, 95 with no coverage, 207 not seen because they are in Worker bundles that Miniflare runs, and 35 ignored. The score was 75%, and the covered-code score 83%. The branch has dedicated DOM and Worker tests, such as `src/chat/components/StoredChips.dom.test.tsx`, `src/chat/links/StoredPictures.dom.test.tsx`, `src/chat/links/UnlistedPictures.dom.test.tsx`, `src/chat/links/PictureNames.dom.test.tsx`, `src/files/page/picture-reads-stored.test.ts`, and `worker/chat/picture-route.test.ts`. The run may not have chosen them for each file.
- **Problem:** These changed lines have missed mutants:

  These have no-coverage mutants:

  Each one is code that no selected test protects, unless the mutant changes no behaviour, or a test that the run did not choose catches it. Mutants in `src/marketing/privacy-retention.ts` and `src/marketing/privacy.ts` change page text, which the `testing` skill gives no test.
- **Impact if no action:** A later change can break the press rules, the read order, the label rule, or the route access of stored pictures with no failing test.
- **Root question:** Which of these mutants show behaviour of stored pictures that no test protects?
- **Options:**
  - **A.** Run StrykerJS locally on each file with its dedicated tests, as `tools/mutation-report/README.md` says. For each mutant that survives, add a test through the real component or route, or record that it changes no behaviour. Effort: Medium.
  - **B.** Check only the production files of the press rules and the read order (`FileChips.tsx`, `FilePicture.tsx`, `picture-read.ts`, `stored-chip.ts`, `picture-reads.ts`, `file-link-view.ts`, `answer-images.ts`) in the same way, and leave the rest. Effort: Small.
- **Left out:** A test for the class, such as a rule that each changed line has a caught mutant, because it is a new gate, which needs the user.
- **Wider fix:** None, because the mutation report is already in force for each pull request, and the review focus of `CLAUDE.md` already asks to read it.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/stored-picture-missed-read-stays-hidden.md` and `plans/follow-ups/stored-picture-cached-after-removal.md` change `picture-reads.ts` and `picture-read.ts`. Do this check after them, or rerun it for the lines that they change.
- **Recommendation:** A. It covers every changed line, and the dedicated tests make most of the work a local run.
- **Action:** fix after merge, apply A, because each mutant needs a check by hand, and the two fix rounds of the branch are used.
