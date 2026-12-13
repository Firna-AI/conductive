# Make answer picture previews in a worker

- **Severity:** Medium. **Effort:** Large. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-13, from `calummoore/mobile-scrolling-slow-images-5agi`, review finding 1, the wider fix.
- **Location:** `src/chat/links/picture-preview.ts`, `src/chat/links/picture-read.ts`
- **Reason:** Whether the preview still costs the main thread on a phone needs a trace from Safari on a phone, which the branch did not have.

- **Terms:**
  - **Preview:** the smaller copy of a picture of an agent answer, at the size of its box, which the chat shows in place of the whole picture file.
  - **Main thread:** the browser thread that runs the page script, its layout, and its input. Long work there makes scrolling stutter.
- **Background:** The chat shows each Markdown image of a picture file in an agent answer as a picture, at most 240 CSS px high. `picturePreview` in `src/chat/links/picture-preview.ts` draws each large PNG or JPEG picture into a canvas at the size of its box, and encodes the copy as a `data:` address. It waits for `image.decode()` before the draw, and encodes with `canvas.toBlob`. In Chrome both run apart from the main thread. The draw itself, `drawImage`, runs on the main thread.
- **Problem:** A review measured 112 to 174 ms for a synchronous `toDataURL` encode of a 2560 × 1440 PNG in headless Chrome at phone density. The branch moved the encode to `toBlob`. WebKit may still encode `toBlob` on the main thread before it queues the callback. Nobody has checked this on an iPhone.
- **Impact if no action:** On iOS Safari, each new picture that comes near the view can still interrupt a few frames of scrolling.
- **Root question:** How can new answer pictures appear on a phone while the chat keeps scrolling smoothly?
- **Options:**
  - **A.** Record a Safari Web Inspector trace on an iPhone while a long chat with many screenshots scrolls. Act only when the trace shows the encode or the draw on the main thread. Effort: Small.
  - **B.** Move the decode, the resize, and the encode to a browser worker with `createImageBitmap` and `OffscreenCanvas`, with a bounded queue, and keep the current path for browsers without them. Effort: Large.
  - **C.** Make the preview once where the picture is stored: the Worker with an image service, or the `conductive` program in the sandbox with an image crate. Keep the browser path for live reads and older stored pictures. This also saves the download of the whole picture. Effort: Large.
- **Left out:** Waiting for an idle frame. A synchronous encode in an idle frame still delays the next scroll input.
- **Wider fix:** B. It keeps every stage of the preview off the main thread.
- **Previous examples:** Commit `0dd60af97` cut repeated transcript work that made long chats stutter.
- **Recommendation:** A. A trace shows whether B or C is worth its cost.
- **Action:** fix after merge, apply A, because the branch has no phone trace, and B or C without one can be work that changes nothing.
