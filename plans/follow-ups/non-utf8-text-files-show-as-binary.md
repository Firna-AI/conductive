# Non-UTF-8 text files show as binary

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-01, from branch `calummoore/svg-preview-in-chat-b8nb`, review finding 2.
- **Location:** `src/files/model/file-text.ts:21`, `src/files/page/file-view.ts:12`, `src/files/page/FilePage.tsx:98`, `src/files/page/FileBody.tsx:97`, `docs/protocol/file-pictures.md:90`
- **Reason:** Each option changes the requirement that the text views of a file tab need UTF-8 text, so the user decides, and such files are rare, with Download as a workaround.

- **Terms:**
  - **File tab:** the page of the app that shows one file of the workspace, in `src/files/page/FilePage.tsx`.
  - **Source:** the view of a file tab that shows the text of a file with line numbers. Markdown, HTML, and SVG files also have a Preview view.
  - **`fileText`:** the function in `src/files/model/file-text.ts` that turns a file read into text, or marks the file as binary.
  - **File route:** the Worker route that reads one file of the workspace from its cloud computer, as `client.readFile` of `src/files/api/files-client.ts` calls it.
  - **`FileView`:** the type in `src/files/page/file-view.ts` that says what a file tab shows of a read: a picture, text, or a binary file.
- **Background:** The file tab reads a file through the file route, which returns its bytes as UTF-8 text or as base64. `fileText` decodes base64 bytes only as strict UTF-8, and it marks a file with a NUL character as binary, as git does. A binary file shows "Download this file to open it", and Copy is off. Since the SVG change, an SVG file shows as a picture on Preview, and its text shows under Source. `docs/protocol/file-pictures.md:90` states the requirement in force: these text views need UTF-8 text, and an SVG in another encoding acts as a binary file.
- **Problem:** A valid text file in another encoding shows as binary. A UTF-16 file with a byte order mark, such as the bytes `FF FE 3C 00 73 00 76 00 67 00 2F 00 3E 00` for `<svg/>`, fails the UTF-8 decode, and it holds NUL bytes. An SVG file that declares `encoding="ISO-8859-1"` also fails when it holds a byte above 127. The browser still draws such an SVG as a picture, but Source offers only Download and Copy is off. Every other UTF-16 text file has the same gap; that part was already on `main` before the SVG change.
- **Impact if no action:** A member who opens such a file must download it or read it in the terminal. The member cannot copy its text from the app.
- **Root question:** How does a file tab show and copy the text of a file that is valid text in an encoding other than UTF-8?
- **Options:**
  - **A.** Decode text with a UTF-16 byte order mark in `fileText`, for every file. Keep the byte order mark in the original text, so that Copy keeps it. Update the comment of `fileText` that cites the rule of git, because a UTF-16 file then shows as text in its tab but stays binary in a git diff. Effort: Small.
  - **B.** Decode the text of an SVG file the way XML does: a byte order mark first, then the `encoding=` value of the XML declaration, with a strict `TextDecoder` for that label. Fall back to binary when the decode fails. Effort: Small.
  - **C.** Do A for every file and B for SVG files. Put the decoded text and the picture in one `FileView`, so that Source, Copy, and the "Select Source to see its text." state all read the same text. Effort: Medium.
  - Each option also changes `docs/protocol/file-pictures.md:90`, which then names the encodings that the text views read.
- **Left out:** Decode any bytes with replacement characters. Copy would then give text that differs from the file. Load the SVG as an XML document and serialize it back: the text is normalised and differs from the file.
- **Wider fix:** C. One text result then drives the view, the clipboard, and the state that points to Source.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/duplicate-browser-base64-helpers.md` changes the base64 helper in `src/files/page/file-view.ts`. Option C changes `FileView` in the same file, so do the two in one branch or rebase one on the other.
- **Recommendation:** C. It covers UTF-16 for each file and declared encodings for SVG files, and it keeps every text view in step.
- **Action:** ask the user, because each option changes the requirement in force that the text views of a file tab need UTF-8 text.
