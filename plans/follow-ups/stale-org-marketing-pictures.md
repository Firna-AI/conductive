# The org marketing pictures are out of date

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-18, from the branch `calummoore/voice-recording-chat-input-fovk`.
- **Location:** `src/marketing/pictures/org-desktop-dark.webp`, `org-desktop-light.webp`, `org-mobile-dark.webp`, `org-mobile-light.webp`
- **Reason:** The dictation change recaptured only the pictures that show a composer, and these pictures show none.

- **Terms:**
  - **Marketing pictures:** screenshots of mockup screens on the marketing site. `npm run marketing:pictures` makes them again from the mockup catalogue.
- **Background:** On 18 December 2026, a new run of `npm run marketing:pictures` gave different org pictures. They now show the disk space of a cloud computer in the build history, such as "31.2 GB free of 50.1 GB". The pictures on `main` do not show it. The same run changed other pictures only by font and anti-aliasing noise of the machine.
- **Problem:** The org pictures on the marketing site do not show the current screen.
- **Impact if no action:** Visitors see an older build history than the product shows.
- **Root question:** How do the marketing pictures stay in step with the screens they show?
- **Options:**
  - **A.** Run `npm run marketing:pictures`, and keep only the four org pictures. Effort: Small.
  - **B.** Do A, and add a step to the checklist of the mockups skill: a change to a screen recaptures each picture that shows the screen. Effort: Small.
  - **C.** Change nothing. Effort: Small.
- **Left out:** A check in the gate that compares the pictures: font noise between machines makes it fail without a real change.
- **Wider fix:** B, because the checklist step catches the class at each change.
- **Previous examples:** The agents pictures were also stale before the dictation change. They missed the Effort submenu of the model menu.
- **Recommendation:** A. It fixes the visible problem at once.
- **Action:** fix after merge, apply A, because it is outside the dictation change.
