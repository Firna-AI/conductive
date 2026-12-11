# Pictures in file tabs

Status: stored pictures are not built yet, so no press opens one. [Milestone 6](../../plans/stored-chat-pictures.md#milestone-6-chat-shows-stored-pictures) builds the press.

This page belongs to [Files and changes](workspace-tools.md#files-and-changes).
It states which files a file tab shows as a picture. It also states the
size, the zoom, and the expanded view of the picture, the cases with no
picture, and the view of a stored picture of the chat. Files and changes
states the read limit and the header of a file tab.

The terms are those of the [architecture doc](../architecture.md#terms),
such as the stored picture. A decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. An SVG decision number names a decision of the change that shows
SVG files as pictures. A stored-picture decision number names a decision
of the change that keeps a stored picture of each chat picture. The
[mockup catalogue](../mockups/catalogue-attachments-and-files.md) draws the
picture at `app/files/image` and its variants, and an SVG file at
`app/files/image/svg`. It draws a stored picture at
`app/attachments/stored-copy` and `app/file-mentions/answers/stored-copy`.

- A PNG, JPEG, GIF, WebP, or SVG file up to the read limit shows as a
  picture (decision 265 B, SVG decision 1 A). This holds for each image of
  the workspace, also one that All files or the chip of a sent message
  opens. [SVG files](#svg-files) gives the rules that only an SVG file
  has.
- The tab knows such a file by the extension of its name. Reason: the file
  reads do not give the correct media type for each of these images.
- The picture keeps its proportions, in the middle of the tab. It shows at
  its own size, or smaller, so that it fits the width and the height of the
  tab.
- A zoom bar under the picture holds Zoom out, the zoom as a percentage of
  the own size of the picture, Zoom in, Fit, and Expand. Zoom in and Zoom
  out step through fixed scales. Fit shows the whole picture again. The
  zoom goes from the fit up to eight times the own size of the picture.
- The wheel and a pinch zoom the picture about the pointer. A drag moves a
  zoomed picture, which always covers the tab on each side where it is
  larger. A double press on a fitted picture zooms it to its own size
  about the pointer, or to two times its size when it already fits at its
  own size. A double press on a zoomed picture fits it again.
- From two times its own size, the pixels of the picture show sharp, so the
  detail of a screenshot stays clear.
- On desktop, Expand shows the picture in a large window over the whole
  app, on the dim layer of a dialog, as the window of
  [an expanded Preview tab](port-previews.md). The header of the window
  names the file and holds Close. The picture fits the window as it opens,
  and it zooms as in the tab. Close, Escape, and a press on the dim layer
  close the window. A phone has no Expand, because its file page fills the
  screen already.
- Reason: Cal asked on 22 November 2026 for a zoom with the wheel and with
  a control, and for a way to expand the picture, because the detail of a
  wide screenshot was too small to read. The wheel zooms without a
  modifier key, because the tab has nothing else to scroll. These are
  design calls of 22 November 2026.
- When the browser cannot draw the bytes of a PNG, JPEG, GIF, or WebP
  file, the tab shows "Download this file to open it", with Download, as
  for each other binary file.
- An image over the read limit shows "Open this file in the terminal", as
  each other file over the limit does.
- The header keeps Copy and Download. Copy is off for a PNG, JPEG, GIF,
  or WebP picture, as for each other binary file.
- Reason: a press on a screenshot then shows its picture in the file tab,
  for each image of the workspace, with no new route. A tab with only
  Download was rejected, because a member then downloads each screenshot
  to see it.
- The file tab always reads the file in the cloud computer, also for a
  picture with a stored picture. A stored picture opens only in its own
  view, as [Stored pictures](#stored-pictures) says.
- A stored picture of a file above the read limit was not chosen, because
  one limit holds for each picture of the chat. A picture of each attached
  image in its message was not chosen either (stored-picture decision 3 C),
  as [Chips of attached files](file-mentions.md#chips-of-attached-files)
  says.

## Stored pictures

- While the cloud computer does not run, a press on a stored picture of
  the chat opens that stored picture, with no resume. The press can be on
  a picture of an answer, or on the chip of an attached image, as
  [Stored pictures in answers](answer-stored-pictures.md)
  and [Chips of attached files](file-mentions.md#chips-of-attached-files)
  say. This holds also in an archived workspace and in a suspended org.
- On desktop, the stored picture opens in the window of an expanded
  picture, as Expand above gives it. The header names the file and holds
  only Close. The zoom bar has no Expand.
- On a phone, the stored picture opens on a page of its own over the whole
  screen. Its header names the file and holds Chat, which goes back to the
  chat. The picture zooms and moves as on the file page.
- Reason: a resume that the member did not ask for costs money, and both
  kinds of chat pictures then act the same. The window of an expanded
  picture already shows one picture large over the app, so no new window
  was needed.
- While the cloud computer runs, the same press opens the file tab of the
  file.

## SVG files

- The tab of an SVG file has the switch between Preview and Source of a
  Markdown file (SVG decision 1 A). It opens on Preview, which shows the
  picture. Source shows the text with line numbers and syntax colours.
- Reason: Cal asked on 1 December 2026 to see the drawing of an SVG file.
  The switch keeps the source, because the source is what a member edits.
- The browser draws the SVG in an image element from the bytes of the
  read, as each other picture. In an image element, the browser runs no
  script of the file and loads no other file, such as an outside image or
  font.
- Reason: an SVG file that an agent or a dependency wrote is untrusted. A
  frame of the files preview, as for an HTML file, was not chosen, because
  it needs more code and brings the script risk of a page.
- Risk: an SVG that loads an outside image or font shows without it, and
  an SVG that needs its script shows without it.
- A path with a line target, such as `@docs/flow.svg:12`, opens Source.
  Reason: a line exists only in the source.
- The picture of an SVG never shows sharp pixels at a large zoom. Reason:
  a drawing of shapes stays smooth at each scale.
- An SVG for which the browser gives no size shows at 300 by 150 CSS
  pixels, the default size of an image in CSS.
- When the browser cannot draw the SVG, Preview shows "This drawing cannot
  show" and "Select Source to see its text." Source still shows the text.
  Copy gives the text in both views, because an SVG file is text.
- These text views need UTF-8 text, as each other text file does. For an
  SVG file in another encoding, such as UTF-16, Source and Copy act as for
  a binary file, and a picture that the browser cannot draw shows "Download
  this file to open it".
- These options of SVG decision 1 were not chosen:
  - Only the picture, with no Source. A member then loses the source.
  - The SVG markup put straight into the app. A script of the file could
    then run in the app.
  - A PNG copy that the cloud computer makes of each SVG. It needs a new
    tool and shows the same picture.
