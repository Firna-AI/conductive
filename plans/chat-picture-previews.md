# Previews of answer pictures

Status: Active. On branch `calummoore/mobile-scrolling-slow-images-5agi`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

Scrolling the chat on a phone became slow. The pictures of agent answers
are the first suspect. Each one shows from the whole picture file, up to
5 MiB, as a `data:` address, in a box of at most 240 CSS px high. A phone
keeps each drawn picture decoded, and a whole phone screenshot of
1170 × 2532 px takes about 12 MB of that memory. A probe in headless
Chrome, with a phone screen and a CPU 4 times slower, found no main-thread
cost of the pictures or of the scroll handler of the chat. That probe
cannot see the decode and the memory of Safari on a phone, so it does not
rule the pictures out. The probe and its results are in
`.context/perf/`.

Decision of 2026-12-13, by Cal: option C. Fix both likely causes without
a trace of a phone. The alternatives were A, which asked for the phone,
the browser, and whether chats with no pictures are slow too, and B, which
asked for a Safari Web Inspector trace. The reason: a fix now, without a
wait for a reproduction.

- Design call (mine, 2026-12-13): the second half of option C, a scroll
  handler that runs at most once per frame, needs no change. Chrome and
  Safari already fire scroll events once per frame, so a frame limit
  would run the handler as often as now.
- Design call (mine, 2026-12-13): the browser makes the preview after the
  decode, with a canvas, as a `data:` address. Reason: the content
  security policy allows `data:` pictures and no `blob:` pictures, and
  the Worker stores pictures as they are, with no resize. A stored
  preview from the Worker would save the download too, but it needs an
  image library in the Worker and a new stored object.
- Design call (mine, 2026-12-13): only PNG and JPEG pictures get a
  preview. A GIF file can move and an SVG drawing stays sharp at each
  size, so both keep their bytes. A WebP file can move too, so it keeps
  its bytes. An animated PNG file shows its first frame in the answer,
  and a press opens it whole. Such files are rare in answers.
- Design call (mine, 2026-12-13): the preview has the pixels of the
  largest box, 240 CSS px high and the width of the chat, at the density
  of the screen, up to 3. So the picture looks the same as before. The
  protocol doc needs no change, because the behaviour stays.
- Design call (mine, 2026-12-13, after review findings 1 to 5; replaces
  the calls above where they differ): the browser waits for
  `image.decode()` and encodes with `toBlob`, then empties the canvas,
  because the encode of `toDataURL` blocked the main thread for 112 to
  174 ms. The preview has the pixels of the measured box of the picture,
  not of the width of the chat, because a phone shows a narrower box. A
  PNG file with an `acTL` chunk before its pixels keeps its bytes, as a
  GIF or a WebP file does, so an animated picture keeps moving, as on
  `main`. With these, the behaviour stays, so the protocol doc needs no
  change. Redrawing a copy when its box grows waits for a follow-up item,
  `plans/follow-ups/answer-picture-preview-box-growth.md`, and a worker
  for the whole preview waits for
  `plans/follow-ups/answer-picture-preview-worker.md`.
- Design call (mine, 2026-12-13, after review findings 6 to 8): a PNG
  file gets a preview only when the check reads the head of each chunk
  to the first `IDAT` chunk with no `acTL` chunk, because an animation can
  put its `acTL` chunk after more than 64 KiB of text. A file that the
  check cannot read to its pixels keeps its bytes.

Contract owners:

- [Pictures in answers](../docs/protocol/file-mentions-answers.md#pictures-in-answers).
- [Pictures in answers](../src/chat/answer-pictures.md), the code guide.

## Milestone 1: Previews of answer pictures

Depends on: none

The chat shows each large PNG or JPEG picture of an answer from a preview
at the size of its box. A press still opens the whole picture.

- [x] `decodePicture` hands over the loaded image.
- [x] `picturePreview` draws the preview, and `usePictureRead` gives it as
      `shown`. `FilePicture` draws `shown`.
- [x] Test the preview, its size on the screen, the press, and the cases
      that keep the bytes. Evidence:
      `.context/chat-picture-previews/repeat-runs.txt`.
- [x] Smoke-test the chat dev page in Chrome at 3 device pixels. Evidence:
      `.context/picture-preview-after.png`.
- [x] Update `src/chat/answer-pictures.md` and `src/files/key-code.md`.

## Milestone 2: Verification, commit, review, and pull request

Depends on: 1

- [x] Run the targeted tests and the complete gate named in `AGENTS.md`.
      Evidence: `.context/chat-picture-previews/gate.log`.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report. Two rounds: findings 1 to 8, all fixed.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request as the `finish-work` skill says.

## Post-merge follow-up (non-blocking)

- [ ] On a phone, scroll a long chat with many screenshots in its answers,
      and check that the scroll is smooth. If it is still slow, record a
      Safari Web Inspector trace while it scrolls.
