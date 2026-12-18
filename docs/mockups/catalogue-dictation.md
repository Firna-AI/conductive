# The catalogue: dictation

This page belongs to [the catalogue](catalogue.md), which lists each path
of the catalogue, the rules of its folder pages, and the entries that
moved. This page gives Dictate in the composers, from the voice dictation
plan: dictation decisions 1 C, 2 B, and 3 A, which Cal chose on
11 December 2026, and 4 D, which he chose on 18 December 2026. A member
records a message, the app turns the voice into text, and the text goes
into the message field. The member reads and edits the text, then sends
it as a typed message.

## Dictate

- Dictate is a microphone icon in the bar of a composer: the chat of a
  workspace, the New workspace page, and the New workspace dialog. Its
  tooltip and its spoken name are "Dictate a message". On a computer it
  sits just before Send, and in the New workspace dialog just before
  Create. The follow-up field of the Explain popover and the other fields,
  such as the message box of the Feedback dialog, have no Dictate.
- On a phone, Dictate takes the place of Send while the draft has no text
  and no file. A recording and its transcription keep that place until
  the text goes in, and then Send shows. The mockups of 18 December 2026
  chose this: with Dictate just before Send, a bar of 320 px kept only
  53 to 83 px for the model picker beside a login label, so the model did
  not show. The keyboard of the phone can still dictate into a draft with
  text.
- Dictate is off while the field takes no input, such as while a new
  workspace is created, as a drop of files is. It is off too in each other
  composer of the tab while a recording or its transcription runs. The
  `off` variant of `components/chat/dictate-button` draws it. No page
  draws a whole composer in that state.
- A press starts a recording. Stop takes the place of Dictate, with a
  filled square and the time, such as "0:12", in rose, so it does not look
  like Stop of a turn. × stands just before it. A second press at the same
  place stops the recording. × and Escape in the field drop it. In the New
  workspace dialog, Escape anywhere in the dialog drops it, and a second
  Escape closes the dialog. From 20 seconds before the cap of five
  minutes, the time shows the time that is left, such as "0:15 left".
- After Stop, a spinner takes the place of the microphone while the
  recording turns into text, and a press does nothing. Send, or Create,
  waits from the press of Dictate, also while the browser asks for the
  microphone, until the text goes in. The field stays editable.
- The text goes in at the caret, or at the end, as a paste of plain text
  does, with one space where it would join a word, a punctuation mark, or
  a chip before it, or a word after it. A text for a draft that no
  composer shows goes to the end of that draft, with the same space. On a
  computer the field then takes the focus, with the caret after the text.
  A phone keeps its keyboard closed.
- A notice over the composer shows each problem, until the next press of
  Dictate, Try again, its ×, or a send: a microphone that the browser or
  macOS blocks, a microphone that could not start for another cause, a
  recording that did not turn into text, a recording that the route
  refused for its size or its type, a recording with no speech, and
  another dictation of the member that still runs. After a failed
  transcription and beside another dictation, the tab keeps the
  recording, so these two notices offer Try again and ×. The notice of a
  blocked microphone says where to allow it, and a press of Dictate asks
  again.
- No word names the speech model or the company that runs it.

`DictateButton`, `StopRecordingButton`, and `DiscardRecordingButton` in
[`src/ui/components/chat/Dictate.tsx`](../../src/ui/components/chat/Dictate.tsx)
draw the buttons, with
[`Dictate.module.css`](../../src/ui/components/chat/Dictate.module.css).
[`dictationCopy.ts`](../../src/ui/components/chat/dictationCopy.ts) holds
the words of the buttons and of the notices, and the time on Stop. The app
draws the same parts, so they live in the shared UI. Their registrations
are `components/chat/dictate-button`, `components/chat/stop-recording-button`,
and `components/chat/discard-recording-button`. `ComposerEnd` in
`src/components/chat/ComposerDictation.tsx` places Dictate and Send, and
`src/screens/dictationNotice.tsx` draws the notices.

## The pages

`app/composer/dictate` has the empty composer of Checkout address
autocomplete with Dictate. Its states are child pages, so the page shows
only its canonical screen:

- `app/composer/dictate/draft` has a draft with text: Dictate before Send
  on a computer, and Send alone on a phone.
- `app/composer/dictate/recording` has a recording at 0:12, with × and
  Stop. Its `ending` variant has the recording 15 seconds before the cap,
  with "0:15 left".
- `app/composer/dictate/transcribing` has the spinner of Dictate after
  Stop, with Send off.
- `app/composer/dictate/inserted` has the text of the recording in the
  field.
- `app/composer/dictate/notices` has the notice of a microphone that the
  browser blocks, which names the site settings of the browser. Its
  `unavailable` variant has a microphone that could not start for a cause
  other than a block, such as no microphone or one in use. Its `failed`
  variant has a recording that did not turn into text, its `no-speech`
  variant "No speech was heard", and its `busy` variant "Another dictation
  is still being turned into text", from dictation decision 4 D.
- `app/composer/dictate/refused` has the notice of a recording that the
  route refused for its size or its type: the notice of a failed
  transcription, without Try again and ×, because the tab drops the
  recording. It has its own page, because the notices page holds five
  screens.

`mac-app/dictate` has the notice of a microphone that macOS blocks, in the
Mac app. It names the Microphone list of Privacy & Security in System
Settings, and says that the change takes effect after the app restarts.

`app/new-workspace/dictate` has Dictate in the composer of an empty New
workspace page, and its `recording` variant a recording at 0:12.
`app/new-workspace/dialog/dictate` has Dictate before Create in the
dialog, and its `recording` variant a recording at 0:12. A phone always
opens the page, so each phone view of the dialog shows the page.

`user-flows/dictate-a-message` goes from Dictate, through the recording
and its transcription, to the text in the field.

The `dictation` control of the workspace screen, of the New workspace page
and dialog, and of the Mac app screen draws these states. Its default is
Dictate at rest, so the composer of every other page shows Dictate too:
just before Send or Create on a computer, and on a phone in the place of
Send while the draft is empty. A press of it leads to the recording of the
matching page above. The part pages of the composer, the chat pane, and
the dialog show Dictate at rest too.
