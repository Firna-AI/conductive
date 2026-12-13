# Cover missed mutants of answer picture previews

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-13, from pull request #745, `calummoore/mobile-scrolling-slow-images-5agi`, its mutation report.
- **Location:** `src/chat/links/picture-preview.ts`, `src/chat/links/picture-read.ts`, `src/chat/links/png-frames.ts`, `src/files/page/decode-picture.ts`
- **Reason:** The mutation report came after the two fix rounds of the review, and the gaps cover error and stop paths, not the main path.

- **Terms:**
  - **Preview:** the smaller copy of a picture of an agent answer, at the size of its box, which the chat shows in place of the whole picture file.
  - **Missed mutant:** a small change to a line, such as a flipped condition, that the tests run and do not catch.
- **Background:** `picturePreview` in `src/chat/links/picture-preview.ts` draws a large PNG or JPEG picture of an answer into a canvas, encodes it with `toBlob`, and reads it as a `data:` address. `usePictureRead` in `src/chat/links/picture-read.ts` measures the box of the picture and gives the copy as `shown`. `isStillPng` in `src/chat/links/png-frames.ts` reads the head of each PNG chunk from the base64 address. `decodePicture` in `src/files/page/decode-picture.ts` drops its reference to the image when it ends. The tests are in `src/chat/links/PicturePreviews.dom.test.tsx`, with the fake canvas of `src/chat/links/picture-preview-test-kit.tsx`.
- **Problem:** StrykerJS left 37 missed mutants in these four files at commit `46223cf42`. They group in four gaps:
  - A stop while the copy is made: the `signal.aborted` checks in `picturePreview` and `if (controller.signal.aborted) return` in the `shows` callback of `usePictureRead`. No test unmounts the answer, or changes the picture, while the encode waits.
  - The checks of the result: `blob?.type.startsWith('image/')`, `preview?.startsWith('data:image/')`, and `reader.onerror` of `addressOf`. No test gives a blob of another type or a failed read.
  - The bounds of `bytesAt` and the chunk limit in `isStillPng`: no test gives a PNG address that ends inside a chunk head, or one with no `IDAT` chunk. Its `catch` branch has no coverage.
  - The box with one side of size 0 in `previewSize`, and the `image === null` guards of `decodePicture`, which change nothing that a test can see except the memory.
- **Impact if no action:** A later edit can show a copy of an older picture after a stop, show a broken picture after a bad encode, or misread a cut PNG file, and no test fails.
- **Root question:** Which stop and error paths of the preview need a test, so that the tests protect what the member sees?
- **Options:**
  - **A.** Add three cases to the existing tests: an unmount while the fake canvas holds its encode, which shows no copy and no error; a fake encode that gives a blob of type `text/plain`, which shows the whole picture; and PNG addresses that end inside a chunk head or have no `IDAT` chunk, which keep their bytes. Leave the memory guards of `decodePicture` untested, because they change no output. Effort: Small.
  - **B.** A, plus a test of each guard of `previewSize` and `decodePicture` through a spy on the image. Effort: Small. Such tests check how the code works, not what the member sees.
- **Left out:** A browser spec. The gaps are logic in the app, and happy-dom with the fake canvas reaches them.
- **Wider fix:** None. The `testing` skill already asks for a test of each error path that a caller handles.
- **Previous examples:** `plans/follow-ups/stored-picture-missed-mutants.md`.
- **Recommendation:** A. It covers each gap that changes what the chat shows.
- **Action:** fix after merge, apply A, because the review used its two fix rounds and the gaps hold only error and stop paths.
