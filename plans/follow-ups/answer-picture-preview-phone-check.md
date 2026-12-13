# Check chat scrolling on a phone with previews

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-13, from `calummoore/mobile-scrolling-slow-images-5agi`, the post-merge check of its plan.
- **Location:** `src/chat/links/picture-preview.ts`, `src/chat/components/place-keeper.ts`
- **Reason:** The check needs the deployed change and a real phone, which the branch did not have.

- **Terms:**
  - **Preview:** the smaller copy of a picture of an agent answer, at the size of its box, which the chat shows in place of the whole picture file.
- **Background:** Members reported that the chat scrolls slowly on phones. The chat now shows each large PNG or JPEG picture of an agent answer from a preview, so a phone keeps a small copy of each picture, not a whole screenshot of about 12 MB. A probe in headless Chrome with a phone screen found no main-thread cost of the pictures or of the scroll handler, `ReadingPlace.note` in `src/chat/components/place-keeper.ts`, which runs at each scroll event, once per frame. That probe could not see the decode and the memory of Safari on a phone.
- **Task:** On an iPhone in Safari, open a long chat whose answers hold many screenshots, and scroll it up and down. When it still stutters, record a trace with Safari Web Inspector on a Mac while it scrolls, and find the long tasks: the decode or the draw of pictures, the encode of a preview, or the scroll handler of the chat.
- **Impact if no action:** Nobody knows whether the previews fixed the slow scroll, or whether the cause is elsewhere.
- **Needs:** The deployed change at `conductive.build`, an iPhone, and a Mac with Safari for a trace.
- **Done when:** The scroll is smooth on the phone, or a trace names the cause and a new item records its fix. The item `plans/follow-ups/answer-picture-preview-worker.md` takes the trace too.
