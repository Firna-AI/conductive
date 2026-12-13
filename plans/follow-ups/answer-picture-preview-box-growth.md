# Redraw answer picture previews when boxes grow

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-13, from `calummoore/mobile-scrolling-slow-images-5agi`, review finding 3.
- **Location:** `src/chat/links/picture-read.ts`, `src/chat/links/FilePicture.tsx`
- **Reason:** Only a phone that rotates or a window that gets wider meets it, and the fix needs a size watcher and a second decode of its own.

- **Terms:**
  - **Preview:** the smaller copy of a picture of an agent answer, which the chat shows in place of the whole picture file.
  - **Box of the picture:** the room of the picture in the answer: the width of the answer, and at most 240 CSS px high.
- **Background:** `usePictureRead` in `src/chat/links/picture-read.ts` measures the box of the picture when the decode of the picture ends. That box is the loading box of `AnswerPicture`, which is as wide as the answer and 240 CSS px high. `picturePreview` in `src/chat/links/picture-preview.ts` then draws a copy with the pixels of that box at the density of the screen, up to 3 device pixels for each CSS px. A box with no size, as in a closed fold, takes the width of the chat, 780 CSS px.
- **Problem:** The copy keeps the size of the first measure. When the box grows later, the browser draws the copy larger than its pixels. Example: a 1920 × 720 PNG in a chat on a phone in portrait, with a box of 358 CSS px, gets a copy of 1074 × 403 pixels. In landscape the same picture shows at 640 × 240 CSS px, which is 1920 × 720 device pixels, so the copy shows 1.8 times too large. A phone screenshot in portrait is limited by the height, so it does not change.
- **Impact if no action:** A wide picture looks a little soft after a rotation or a wider window, until the chat mounts the answer again, as after a switch of session tabs.
- **Root question:** How can a preview stay sharp when the box of its picture grows?
- **Options:**
  - **A.** Watch the picture with a `ResizeObserver`. When the box needs more device pixels than the copy has, draw a new copy from the whole `data:` address, which the outcome keeps for a press. Never draw again when the box shrinks. Effort: Medium.
  - **B.** Show the whole picture when the box grows past the copy. Effort: Small. It gives up the memory gain for that picture.
  - **C.** Make a small set of copies and let the browser choose one with `srcset` and `sizes`. Effort: Large.
- **Left out:** A larger fixed width for every copy. It keeps more pixels on each phone in portrait, which the previews exist to avoid.
- **Wider fix:** None. The class is this one sizing rule.
- **Previous examples:** `src/files/page/use-picture-zoom.ts` measures the room of the picture of the file tab when the window resizes.
- **Recommendation:** A. It keeps the picture sharp and the memory gain.
- **Action:** fix after merge, apply A, because the defect is mild, rare, and needs work of its own.
