# Make the Mokly film key frames with the image tool

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-08, from the post-merge follow-up of the plan of branch `calummoore/openai-image-generation-limitation-3c36`, which that branch deleted.
- **Location:** None.
- **Reason:** The task uses the image tool in production, so it needs the merged and deployed change.

- **Terms:**
  - **Image tool:** the workspace tool `generate_image`, or the CLI command `conductive images generate`. It makes one PNG with OpenAI's `gpt-image-2.6-sunburst` or `gpt-image-2.6-flare` and the sender's Codex login, and saves it in the sandbox. It takes up to four reference images.
  - **Match cut:** two frames with the same composition, so that one can dissolve into the other in the edit.
- **Background:**
  - The image tool was built because a Codex agent could not make the concept key frames of a 46-second launch film for Mokly. Mokly lets teams design in code; the film's concept is "Material", and its brand line is "Design in code."
  - The brief asked for 12 frames, at about 1920x1080, saved under `/home/user/code/mokly/.context/video-brainstorm/astra/` of the Mokly repository: six match-cut pairs (a chair sketch and the real oak chair, a house blueprint and the real house, a car on a 1990s CAD monitor and the real car, a design tool canvas and the real app on a phone), a grid of about 100 drifting copies of one app screen, UI parts as toy blocks, a code editor beside the screen it renders, and the title "Design in code." as a selected text layer. It also asked for a second photographic version of the chair pair, and a contact sheet of 4 columns as `contact-sheet.png`.
  - The style: calm and minimal, cream `#f7f5f0` backgrounds, one accent green `#4f7864`, no captions, no real faces, no trademarks.
  - The storyboard is `/home/user/code/mokly/.context/video-brainstorm/boards/montage.png`, with its source `montage.mjs` beside it.
- **Task:** In a Mokly workspace whose sender has an image login, have an agent make the frames with the image tool. Use `gpt-image-2.6-sunburst` for detail. Use the sketch of each match-cut pair as a reference image for its real frame, so that both keep the same composition. Build the contact sheet with ffmpeg or Pillow. Report which pairs match-cut well.
- **Impact if no action:** The film keeps no key frames, and the first real use of the image tool waits.
- **Needs:** The merged and deployed image tool, and a member with a Codex login that is an OpenAI API key or a ChatGPT sign-in.
- **Done when:** The frames and the contact sheet are in the Mokly folder, and the report names the pairs that match-cut well.
- **Related:** `plans/follow-ups/image-tool-real-login-smoke-test.md`: run it first, so that a failure of the tool shows in that test and not in this task.
