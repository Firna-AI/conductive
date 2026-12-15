# Pictures in answers

This guide belongs to [Text links](text-links.md). It gives the rules of
the code that reads and draws the pictures of answers.
[Pictures in answers](../../docs/protocol/file-mentions-answers.md#pictures-in-answers)
states the requirements. These parts read and draw the pictures:

- `answerParts` sets `picture` on the `file-link` part of an image of a
  PNG, JPEG, GIF, WebP, or SVG file, which `pictureType` of
  `src/files/page/file-view.ts` knows by the name. `picture` is an
  `ImagePicture` of `markdown/answer-images.ts`: the image as the agent
  wrote it, from `imageSource` of the parser, its address,
  `InlineImage.href`, which names its stored picture, its `label`, and
  `shown`. `label` is the label of the part as plain text, from
  `plainLabel`, so the picture, its box, and its link show one name. A
  link, a folder, and each other file, such as a PDF file, keep `picture`
  null. The part does not know where it shows, so one reading serves each
  place. `isPictureFile` holds the rule of a picture file.
- `listedPicture` gives the picture of a file of the tree. Its label is
  the label of the link, which `fileLink` gives the name of the entry
  when the alt text shows nothing, also alt text of spaces. Its `shown` is
  the path and the name of the entry, whatever form its address has. The
  tree lookup refuses each entry whose label hides a secret value.
- `unlistedPicture` gives the picture of a file that the tree does not
  list. Its `shown` holds the path and the name of the file only when the
  source of the image, its alt text, its address, or its title, holds the
  decoded path of its address as is. The exact-copy filter of the message
  saw that text. A `%` escape or a character reference can hide a secret
  value from that filter, so such an image gets `shown` null. Its label is
  the alt text, else the name of `shown`, else `pictureCopy.unnamed`,
  "Picture". No text of such a picture comes from a lookup of its
  address.
- Where the chat shows stored pictures, `useAnswerReading` sets `stored`
  on the reading, with the repository folder. Then the image of a picture
  file that the tree does not list, also in a chat without a tree, keeps a
  `file-link` part with `listed` false: `unlistedPicture` reads its
  address with `everyFile` of `links/file-targets.ts`, as the copy of
  agent pictures does. An absolute address that the folder does not hold,
  as after a change of the repository or while the chat has no folder,
  reads with `absoluteTarget` of the same file. Its entry keeps the
  absolute path, so the stored picture still shows. Without a picture,
  such a part shows its label as text, with no link.
- `useAnswerReading` also gives `files.refuses`, from `refusesFile` of
  `mentions/MentionsContext.tsx`: the tree lists a file that
  `findMentioned` refuses, because its label hides a secret value.
  `unlistedPicture` gives no part for such a file, so its image shows its
  alt text.
- `answerPictureFiles`, in `markdown/answer-picture-files.ts`, gives the
  picture files that the images of an agent message name, for the copies
  of agent pictures in the Worker, as
  [Stored chat pictures](../../worker/chat/pictures.md#agent-pictures)
  says. It reads the blocks with `agentBlocks` and each address with
  `fileLinkTarget` and `isPictureFile`, with a tree that lists each file.
  It takes the images of paragraphs and list items, also inside a quote,
  and of their marks, as `AgentBlocks` and `LineBlocks` draw pictures.
  When the places of pictures or the reading of an image change, change
  `answerPictureFiles` too.
- `AnswerText` takes `pictures`, an `AnswerPictures` with the ID of the
  item of the agent message in the transcript, `message`: its turn and its
  message ID, as `agentKey` gives it. That ID names the live reads of its
  pictures and its stored pictures, as the copy of the Worker keys them,
  because the runner can use a message ID again in a later turn. It draws
  each `file-link` part by `fileLinkView` of
  `markdown/file-link-view.ts`: a part with `picture` as `FilePicture`
  only with `pictures`, else as `FileTextLink`, or as its label for a
  part that is not `listed`. The view also gives the title of the link
  and of the picture, and the name of the window of the picture. The
  `AnswerText` of the mockups draws by the same view, as it presses by
  `picturePress`, so the mockups show the same view, label, and title.
  `AgentText` and `MessageLine` make their drawing with `answerDrawing` of
  `components/answer-drawing.tsx`, with the ID of the item. The drawing
  gives `pictures` where the `TextPlace` of a block allows pictures. The
  shared `AgentBlocks` allows them in paragraphs and list items, also
  inside a quote. A heading and a table cell allow none, so the image
  keeps its link there.
- The shared `LineBlocks` allows pictures only while the line is open,
  from the `LineState` that `MessageLine` gives it. The blocks that open
  under the line draw through `AgentBlocks`, so they show pictures as an
  answer does. So the closed line shows the link and stays one line. The
  hidden copy of a line that starts with a table gets the state of a
  closed line, so it shows no picture.
- `FilePicture`, in `links/FilePicture.tsx`, draws the shared
  `AnswerPicture` with an opener that `picturePress` of
  `links/picture-press.ts` chooses. While the cloud computer runs, it is
  the link of `fileOpener`, so a plain press opens the file tab, and a
  press with a modifier key stays with the browser. While it does not run,
  or in a chat without files, a picture from its stored picture is a
  button that shows it with `StoredPictureView.show`, with no resume. The
  box and the link of a file of the tree keep the link of the file tab.
  The title is the path of `shown`, with the lines of the part. The
  alternative text and the label of the box are the `label` of the
  picture. The window of a stored picture takes the name of `shown`, else
  that label. Without `shown`, the picture has no title. The link shows
  the label as `AnswerText` draws it, with its code and its marks, so it
  looks as the link of each other file.
- The stored pictures come from `StoredPicturesProvider` of
  `links/stored-pictures.tsx`, which `WorkspaceChat` puts around the chat
  with its `pictures` prop: the stored reads and whether the cloud
  computer runs, `picturesRun` of the shell. It also draws the stored
  picture that a press opens: `ExpandedPicture` on desktop, and
  `StoredPicturePage` on a phone, both of `src/files/page/`.
- Without stored pictures and without `ChatMentions.pictures`, the picture
  shows the link and watches nothing. With a reader, the box of the label
  shows until the read and the decode end. `useNearView`, in `ui/near-view.ts`, watches the box
  with an `IntersectionObserver`. The read starts when the box comes
  within 400 CSS px of the part of the chat that shows.
- `ChatPane` gives its scroll box to the observer as its root, through
  `NearViewRoot`. Reason: a scroll box clips each element at its own
  edges, so a margin around the window does not reach into the chat.
  Outside a chat, the margin applies to the window. Without
  `IntersectionObserver`, the read starts at once.
- `usePictureRead`, in `links/picture-read.ts`, first reads the stored
  picture with `StoredPictures.readStored`, by the ID of the item and the
  address. Only when the stored read gives `missing`, the 404 of the
  route, it reads the path with `ChatPictures.read`, with the ID of the
  item as `message`, and only for a file of the tree while the shell gives
  that reader. A failed stored read makes no live read. Then
  `decodePicture` of `src/files/page/decode-picture.ts` gives the size. A
  failed read and bytes that the browser cannot draw show the link. An
  unmount, or a change of a reader, the path, or the message, aborts the
  read and stops the decode.
- After the decode, `usePictureRead` measures the loading box of the
  picture, which is as wide as the answer and 240 CSS px high, and
  `picturePreview` of `links/picture-preview.ts` draws a PNG or JPEG
  picture that is larger than that box into a canvas. The copy has the
  pixels of the box at the density of the screen, up to 3 device pixels
  for each CSS px. A box with no size, as in a closed fold, takes the width
  of the chat. The browser decodes the picture with `image.decode()` and
  encodes the copy with `toBlob`, apart from the page where it can, and the
  canvas then gets the size 0 × 0, so iOS Safari frees its memory at once.
  The outcome gives the copy as `shown`, which the `<img>` of the answer
  draws, and keeps the bytes of the whole picture as `address`. What a
  press opens stays as `FilePicture` above says. The box keeps the size of the whole picture, so the answer looks the
  same. Reason: a phone keeps each drawn picture decoded in its memory, and
  a whole screenshot of a phone takes about 12 MB of it.
- A picture that can move keeps its bytes: a GIF or a WebP file, and each
  PNG file that `isStillPng` of `links/png-frames.ts` does not find to be
  still. That check reads the head of each chunk in turn, and only a file
  whose first `IDAT` chunk, its pixels, comes with no `acTL` chunk before
  it is still. A file that it cannot read to its pixels keeps its bytes. An SVG drawing keeps them too, because it
  stays sharp at each size. When the browser cannot draw or encode the
  copy, the whole picture shows. The copy keeps the size of its first
  measure, so a box that grows later draws it larger.
- The reply of a stored picture is the one source of its format. The
  stored read checks its media type against the formats of `file-view.ts`
  with `pictureFormatOfType`, draws the `data:` address with that type,
  and gives `drawing` for an SVG file. A reply of another type fails. A
  live file is a drawing by the extension of its path, as its file tab
  reads it. A drawing with no size takes `drawingSize`, and its window
  keeps it smooth.
- From the removal of the workspace on, `useStoredPictureReads` of the
  shell gives the chat no stored pictures, in each render, and drops the
  reads of the workspace with `PictureReads.close`, which ends each read
  and forgets each kept picture. `StoredPicturesProvider` shows no window
  without stored pictures, so an open window closes.
- When the shell takes the live reader away, as when the sandbox stops,
  each picture reads again: a stored picture shows at once from the kept
  result, and a picture without one shows its link. When the reader comes
  back, the read gives the result that the reader kept.
- The chip of an attached image reads its stored picture only at a press,
  with `useStoredChip` of `links/stored-chip.ts`, and `chipPress` of
  `links/picture-press.ts` chooses what the press opens. So the sent
  message shows no picture. `hasStoredPicture` of the same file holds the
  rule of a file with a stored picture, from 1 byte up to the read limit,
  which the copy of attached images in the Worker imports. When the app
  keeps no stored picture of the file, or the browser cannot draw it, the
  press opens the file tab, and the chip keeps that press. A failed read
  opens nothing, and the next press reads again.
- A picture is a link or a button, so a press on a picture in an open
  message line opens the file or the stored picture, and `useFold` leaves
  the line open.
- The keeper of the reader's place reads a span with `data-mention` as
  one part, and reads no text in it. So the label of the box of a picture
  never holds the reader's place, and a picture that comes does not move
  the text that the reader reads. A picture holds the place only when it
  starts under the top of the chat. When the top of the chat cuts a
  picture and nothing under it in its row shows, such as at the end of an
  answer, the next row in view holds the place, so the picture that comes
  moves nothing under it.
  [The scroll of the chat](../../docs/protocol/chat-scroll.md) gives the
  rules of the reader's place.
- In the box and the picture states, `FilePicture` puts its link in a
  span with `data-mention`, beside a `ChipCopyText` with the Markdown
  image as the agent wrote it. So a copy gives that Markdown, as a copy of
  a chip gives its mention, and the copy holds no picture bytes. The link
  state has no such span, so a copy gives the label, as for each other
  link.
