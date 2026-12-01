# SVG files as pictures

Status: Active. On branch `calummoore/svg-preview-in-chat-b8nb`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

Today a file tab shows a PNG, JPEG, GIF, or WebP file as a picture, and an
agent answer shows a Markdown image of such a file as a small picture. An
SVG file is left out on purpose. Its file tab shows its source with line
numbers, and its Markdown image in an answer stays a link. On 1 December
2026 Cal asked that an SVG file show as a picture in the chat, and as a
preview when a member opens the file.

This change draws an SVG file in an `<img>` element from a `data:`
address, as the other pictures are drawn. In an `<img>` element, the
browser runs no script of the SVG and loads no outside file, so an
untrusted SVG stays safe. The file tab of an SVG file gets the Preview and
Source switch of Markdown and HTML files. It opens on Preview. The chat
shows a Markdown image of an SVG file as a small picture. The change needs
no new route, no new event field, no storage, and no change to the content
security policy. It does not cover the feedback dialog. That dialog keeps
its rule of decision 274, which rejects SVG files.

## Decisions

### 1. How SVG files show as pictures

Decided on 1 December 2026 by Cal: **A**.

- Root question: how does a member see the drawing of an SVG file in chat
  and in its file tab?
- **A (chosen).** Draw the SVG in an `<img>` element from a `data:`
  address, in chat and in the file tab. The file tab gets the Preview and
  Source switch and opens on Preview. Zoom and Expand work as for other
  pictures. Risk: an SVG that links to outside images or fonts shows
  without them, and its scripts do not run.
- **B.** Same as A, but the file tab shows only the picture, with no
  source. Not chosen, because a member then loses the source view that the
  earlier rule kept on purpose.
- **C.** Chat as in A, and the file tab shows the SVG in the files preview
  in a frame, as for HTML files. Not chosen, because it needs more code and
  a frame per tab, and it brings the script risk of HTML pages.
- Left out: SVG markup put straight into the app page, because a script of
  the SVG could then run in the app. A PNG made from each SVG on the cloud
  computer, because it needs a new tool and A gives the same picture. A
  chat picture loaded from the files preview, because it needs a sign-in on
  the preview domain and a looser content security policy.
- Reason: A shows the drawing safely, with the smallest change, and keeps
  the source that members edit.
- The options check of the `implementation-review` skill did not run over
  this decision, because Cal had already chosen its option. This is my
  call of 1 December 2026.

## Design calls

These are my calls of 1 December 2026.

1. A line target, such as `@docs/flow.svg:12`, opens the Source view, as it
   does for a Markdown file. Reason: a line exists only in the source.
2. An SVG never uses the sharp pixel mode of the zoom. Reason: a vector
   drawing stays smooth at each scale, and the sharp mode makes it blocky.
3. An SVG for which the browser gives no size, or a size of zero, shows
   at 300 by 150 CSS pixels, the default size of a replaced element in
   CSS. An SVG with only a `viewBox` keeps the proportions of its
   `viewBox`, as the browser gives them. Reason: such a file must still
   show, not fall back to "Download this file to open it".
4. The picture of an SVG uses the media type `image/svg+xml`. Reason: the
   browser draws SVG in an `<img>` element only with that type.
5. The feedback dialog keeps rejecting SVG files. Reason: decision 274
   protects the team from scripts in files that reach the team, and this
   change does not touch that path.
6. The active plan [Pictures in Markdown](markdown-pictures.md) reads its
   picture files through the same list of picture types. When it starts,
   SVG files join it with no extra work. This plan does not change it.
7. Copy gives the text of an SVG file in Preview and in Source. Reason: the
   file is text, and the picture is only a view of it.
8. When the browser cannot draw an SVG file, Preview shows "This drawing
   cannot show" and "Select Source to see its text." Reason: the text is
   there, so the tab points to it in place of the download of a binary
   file. The mockups found this state missing.
9. The mockup pages are `app/files/image/svg` with the variants `source`
   and `cannot-draw`, and `app/file-mentions/answers/svg`. Reason: the page
   `app/files/image` already had four screens, and a page has at most five.
   The review then found that a page with child pages shows only its
   canonical screen, so the states `cannot-draw`, `from-answer`, and
   `expanded` of `app/files/image` became child pages at the same paths.
10. The files development page gets the sample `public/logo.svg`, so that
    a browser check can open an SVG file tab.
11. Each picture format has one rule in `src/files/page/file-view.ts`: its
    media type, and whether it is a drawing, a picture whose file is text.
    The chat keeps the line target of a drawing, and the file tab gives a
    drawing its switch. Reason: the review found that a line link to an
    SVG file lost its line, because the chat dropped lines for each
    picture.
12. The text views of an SVG file need UTF-8 text, as for each other file.
    When the source cannot show, a drawing that does not draw offers
    Download in place of "Select Source to see its text." Reason: the tab
    must not point to a view that has no text. Reading other encodings is
    the follow-up item `plans/follow-ups/non-utf8-text-files-show-as-binary.md`.
13. The mockup drawing is 340 by 120 px, so that it fits the phone and the
    desktop frames at 100%, as its zoom bar says. A measured fit for each
    picture mockup is the follow-up item
    `plans/follow-ups/mockup-picture-zoom-label-is-fixed.md`.

Contract owners:

- [Pictures in file tabs](../docs/protocol/file-pictures.md).
- [File mentions in answers](../docs/protocol/file-mentions-answers.md#pictures-in-answers).
- The public guides
  [Files and changes](../src/marketing/docs/files-and-changes.md) and
  [Sessions and chat](../src/marketing/docs/sessions-and-chat.md).

## Milestone 1: Mockups

Tags: mockup

Depends on: none

The picture of an image file at `app/files/image` gets SVG variants. The
chat answer with a picture gets an SVG case.

- [x] Add the child page `app/files/image/svg` with an SVG drawing on
      Preview, the Preview and Source switch in the header, and the zoom
      bar.
- [x] Add its variant `source` with the source of the same SVG, with line
      numbers and the switch on Source.
- [x] Add its variant `cannot-draw` for an SVG that the browser cannot
      draw.
- [x] Show an SVG picture in an answer, on the new child page
      `app/file-mentions/answers/svg`.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages. The
      typecheck passed, and the smoke test of the four changed pages ran
      on `mokly serve`. Screenshots: `.context/svg-pictures/`.
- [x] Update the design and the TODOs of this plan for each problem that
      the mockups show.

## Milestone 2: Documentation and protocol

Depends on: 1

- [x] Update `docs/protocol/file-pictures.md`: an SVG file shows as a
      picture with a Preview and Source switch, it opens on Preview, a line
      target opens Source, and it has no sharp pixel mode. Give the safety
      reason of the `<img>` element. Remove "An SVG file stays text".
- [x] Update "Pictures in answers" of
      `docs/protocol/file-mentions-answers.md`: a picture file includes
      SVG. Remove the sentence that keeps an SVG image as a link.
- [x] Read `docs/architecture.md` and each other protocol doc that names
      picture files, and update each sentence that restates the list.
- [x] Read the Terms in `src/marketing/terms.ts` and the Privacy page in
      `src/marketing/privacy.ts` in full. Update each sentence that
      restates the list of picture files, if any.
- [x] Read each public guide in `src/marketing/docs/` in full. Update
      `files-and-changes.md`, `sessions-and-chat.md`, and each other
      sentence that restates the list of picture files.
- [x] Update the README of the files area, if it lists the picture files.

## Milestone 3: SVG pictures in the file tab and the chat

Tags: ui

Depends on: 2

- [x] Add `svg` with `image/svg+xml` to the picture types in
      `src/files/page/file-view.ts`. Update the comments that exclude SVG,
      also in `src/chat/markdown/answer-parts.ts`.
- [x] Add `isSvg` to `src/files/code/file-kind.ts`.
- [x] In `src/files/page/FilePage.tsx`, show the view switch for an SVG
      file. On Source, show the text view of the read. On Preview, show
      the picture.
- [x] Keep the sharp pixel mode off for an SVG picture in
      `src/ui/components/files/ImageView.tsx` and the expanded window.
- [x] In `src/files/page/decode-picture.ts`, give an SVG with no size the
      default size of design call 3.
- [x] Check that the chat picture reads of
      `src/files/page/picture-reads.ts` draw an SVG, and that a line
      mention of an SVG opens Source.
- [x] Update the tests: the file view, the file page with its switch, the
      answer parts, the picture reads, and the decode.
- [x] Check the file tab in a browser, on the files development page.
      Screenshots: `.context/svg-pictures/`.

## Milestone 4: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests and the complete gate named in `AGENTS.md`.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
      Two rounds found ten findings, and both fix rounds fixed all ten.
      Findings file: `.context/reviews/calummoore/svg-preview-in-chat-b8nb/findings.md`.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] On `conductive.build`, open an SVG file that an agent wrote, and an
      answer that shows it as a Markdown image. Check both pictures.
