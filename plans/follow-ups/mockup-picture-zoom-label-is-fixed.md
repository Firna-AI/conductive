# Mockup picture zoom label is fixed

- **Severity:** Low. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, from branch `calummoore/svg-preview-in-chat-b8nb`, review finding 5 (the split-off wider fix).
- **Location:** `docs/mockups/src/components/files/fileSpecs.tsx:56`, `docs/mockups/src/components/files/svgSpecs.tsx:67`, `docs/mockups/src/entries/components/files/ImageView.mockup.tsx:78`, `docs/mockups/src/entries/components/files/ImageView.mockup.tsx:97`, `docs/mockups/src/screens/workspaceExpanded.tsx:30`, `docs/mockups/src/components/files/PictureZoomBar.tsx`, `src/ui/components/files/ImageView.tsx:54`, `src/ui/components/files/ImageView.module.css:46`, `src/files/page/picture-zoom.ts:37`, `src/files/page/use-picture-zoom.ts:109`
- **Reason:** The fix reaches the shared `ImageView` part and every picture mockup, which is more than the SVG change needed.

- **Terms:**
  - **Mockup catalogue:** the visual spec of the app in `docs/mockups/`, built with Mokly. `npm run mockups:serve` serves it.
  - **Zoom bar:** the bar under a picture in a file tab. It shows the zoom as a percentage of the own size of the picture.
  - **`fitScale`:** the function in `src/files/page/picture-zoom.ts` that gives the scale at which a picture fits the measured stage of the tab.
  - **Stage:** the box of a picture tab that holds the picture, inside `ImageView`. The app measures it with a `ResizeObserver` in `src/files/page/use-picture-zoom.ts:109`.
  - **Frame:** one size at which Mokly draws a mockup screen: a phone frame 390 px wide and a desktop frame.
- **Background:** The app measures the stage of a picture tab and computes the fitted scale with `fitScale`. The zoom bar shows that scale. The mockups draw the same `ImageView` part, with their own zoom bar, `docs/mockups/src/components/files/PictureZoomBar.tsx`; the app's bar is in `src/files/page/ZoomablePicture.tsx`. The mockups give their bar a fixed scale: `fittedScale = 0.38` at `fileSpecs.tsx:56` for the screenshots, `scale={1}` at `svgSpecs.tsx:67` for the SVG drawing, `scale={0.26}` and `scale={1}` in `ImageView.mockup.tsx`, and `windowScale` in `workspaceExpanded.tsx`. The fitted picture itself takes its size from CSS, `min(100cqw, --picture-width, …)` in `src/ui/components/files/ImageView.module.css`.
- **Problem:** The label and the drawn size are two values that nothing keeps in step. The SVG mockup at `app/files/image/svg`, from `docs/mockups/src/entries/app/files/image/svg/index.mockup.tsx`, once showed "100%" while the phone frame fitted a 640 px drawing at about 56%, and the desktop frame at about 83%. The SVG change made the drawing 340 px wide, so that it fits both frames at 100%. The screenshot mockups still use one fixed value for every frame.
- **Impact if no action:** A change of a column width, the padding, or a picture size can make the mockup show a zoom label that disagrees with the picture, and the visual spec is then wrong.
- **Root question:** How does a fitted picture in a mockup show a zoom label that matches the size at which it is drawn, in every frame?
- **Options:**
  - **A.** Pass the fitted scale for each frame from the viewport of the screen, in the picture mockups. Effort: Small. It still breaks when a frame or a column changes.
  - **B.** Compute the scale in the mockups from the picture size and the layout constants of the columns. Effort: Medium. It still must know each column width and the padding.
  - **C.** Let the mockup measure its real stage and use `fitScale`, as the app does. Move the stage measurement of `use-picture-zoom.ts` and `fitScale` into `ImageView` or a small shared hook, let the mockup `PictureZoomBar` read the result, and drop each fixed scale. Effort: Medium. Risk: some mockup parts run `useEffect`, such as `src/ui/components/chat/TurnFileList.tsx`, but nobody checked that the static Mokly export runs a measured effect before it saves each screen.
- **Left out:** Hide the percentage in the mockups. The app shows it, so the spec must show it too.
- **Wider fix:** C. Only a measured fit stays right when the layout changes.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/picture-keyboard-move.md` changes `src/files/page/use-picture-zoom.ts` and the stage in `ImageView.tsx`. Option C moves the stage measurement out of the same code, so do the two in one branch or rebase one on the other.
- **Recommendation:** C. It removes the second value that can drift.
- **Action:** fix after merge, apply C, because it changes a shared part and every picture mockup.
