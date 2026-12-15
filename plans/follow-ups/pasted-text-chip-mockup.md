# No mockup shows the large paste chip

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-08, from branch `calummoore/attachment-sufficient-o7om`, review round 1, a problem that the check of finding 3 found.
- **Location:** `docs/mockups/src/fixtures/attachments.ts:214` (`firstMessageAttachments`) and line 244 (`firstMessageDrafts`), `docs/mockups/src/screens/newWorkspaceState.ts` (the `files` values), `docs/mockups/src/entries/app/new-workspace/files/index.mockup.tsx:31` (the `only-files` variant), `docs/mockups/catalogue-attachments-and-files.md`, `docs/protocol/message-field-files.md`, section Large pastes.
- **Reason:** The large paste came with pull request 385 and commit `6b82e7e6a`, with no mockup change, before the branch that found it.

- **Terms:**
  - **Large paste:** a paste of 2,000 characters or 40 lines, which the composer attaches as a text file named "Pasted text.txt", with a chip in place of the pasted text.
- **Background:** The mockups are the visual spec of the product. `docs/protocol/message-field-files.md`, section Large pastes, states the rule. The mockup fixtures in `docs/mockups/src/fixtures/attachments.ts` hold six files. The first message of New workspace uses two of them, a sketch and some notes, through `firstMessageAttachments`. None is a "Pasted text.txt" file. The `only-files` variant of `app/new-workspace/files`, and of `app/new-workspace/dialog/files`, draws a first message of only the sketch and the notes, with Send or Create on.
- **Problem:** No mockup draws the chip of a large paste. A member reported the bug of 2026-12-08 with exactly this chip as the only content of a first message.
- **Impact if no action:** The visual spec does not show a common way that a chip enters the composer.
- **Root question:** How does the visual spec show the result of a large paste?
- **Options:**
  - **A.** Add a "Pasted text.txt" fixture, and put its chip in place of the notes in the existing `only-files` variants. Name it in `docs/mockups/catalogue-attachments-and-files.md`. Effort: Small.
  - **B.** Add a new variant of `app/new-workspace/files` whose first message holds only the "Pasted text.txt" chip, with a new `files` value in `docs/mockups/src/screens/newWorkspaceState.ts` and a new entry of `firstMessageDrafts`. Effort: Small.
  - **C.** Add the variant to the Attachments page of a session chat, `docs/mockups/src/entries/app/attachments/index.mockup.tsx`, instead. Effort: Small.
- **Left out:** Change nothing, because the mockups must show each state of the composer that the product has.
- **Wider fix:** None. The `mockups` skill already says that mockups stay aligned with the product.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/draft-send-rule-one-helper.md`, same mockups: its option E changes how they decide Send. `plans/follow-ups/empty-bubble-for-file-only-message.md`, same case: a sent message that holds only files.
- **Recommendation:** A. It reuses the variant that already draws a first message of only files, and it shows the chip that the member reported.
- **Action:** fix after merge, apply A, because the gap was already on `main`.
