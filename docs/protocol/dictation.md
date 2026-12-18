# Dictation

This doc holds the requirements and the decisions in force for dictation.
A member records a message in a composer. The Worker turns the voice into
text with a speech model of Workers AI, and the text goes into the message
field. The member reads and edits the text, then sends it as a typed
message. The terms are those of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. A dictation decision number, such as dictation decision 1, names a
decision of the change that adds dictation. Its plan keeps the dated
record while the change is open. Its pull request keeps it after the
merge. The [mockup catalogue](../mockups/catalogue-dictation.md) draws
Dictate at `app/composer/dictate`, `app/new-workspace/dictate`,
`app/new-workspace/dialog/dictate`, and `mac-app/dictate`, on desktop and
on a phone, and the flow `user-flows/dictate-a-message`.

[Dictation: the route](dictation-route.md) holds the route that turns a
recording into text, its errors, what the app keeps, and the limit of one
transcription at a time.

## Terms

- **Recording:** the audio of one dictation, from the press of Dictate to
  Stop.
- **Transcription:** the work of the model on one recording, and the text
  that it writes.
- **Workers AI:** the model service of Cloudflare, on the account that
  hosts the app. It also writes the
  [title of a new workspace](workspace-and-session-names.md#the-title-of-a-new-workspace).
- **System dictation:** the speech-to-text of the operating system, such
  as the Dictation key of a Mac or the microphone key of a phone keyboard.

## The approach

- A member speaks a message with Dictate (dictation decision 1 C). The
  page records the voice. The Worker turns the recording into text with a
  speech model of Workers AI. The text goes into the message field.
- The member reads and edits the text, then sends it as a typed message.
  The app never sends a message by itself. Reason: the member can fix a
  wrong word before it reaches an agent that changes code.
- Reason for the approach: one path serves the web app, the Mac app, and
  phones, at a very small cost. It uses the model service that already
  reads the first message of a workspace for its title (decision 184).
- The app pays for each transcription, on its Cloudflare account. A member
  needs no login or key for dictation.
- Dictation shows no text while the member speaks. The text goes into the
  field when its transcription ends.
- System dictation keeps working in each field, beside Dictate.
- These approaches were rejected (dictation decision 1):
  - No button, with system dictation and a guide alone, because members can
    miss a feature without a button, and Linux has no system dictation.
  - The speech recognition of the browser, because it does not work in the
    Mac app or in Firefox, Safari needs Siri on, and the voice goes to
    Google or Apple.
  - That recognition where the browser has it, and this approach
    elsewhere, because it needs two code paths and two privacy flows.
  - A transcription on the OpenAI login of the member, because members
    without such a login get no button, and OpenAI can block its ChatGPT
    route, which is not public.
  - A speech model in the page, because the first use downloads 60 to
    200 MB, the model is slow on phones, and the content security policy
    must then allow WebAssembly compilation.
  - macOS Dictation that the Mac app starts, because browsers and phones
    get no button, and an older Mac app ends its device connection at the
    new message.
  - Live text from a streaming model, because it costs about 18 times as
    much.
  - The recording sent to the agent as a file, because the member cannot
    read the text first, and Claude and Codex take no audio.
  - A live voice conversation with the agent, because it costs far more,
    and dictation meets the goal with text.
  - A model in the cloud computer, because New workspace has none yet, and
    its untrusted code could hear the audio.

## Where Dictate shows

- Dictate shows in the composer of the chat of a workspace, of the New
  workspace page, and of the New workspace dialog, on a computer and on a
  phone.
- Dictate shows only where the browser can record audio, with
  `MediaRecorder` and `getUserMedia`.
- An older copy of the Mac app shows no Dictate, because it bundles the
  web app of its own release.
- The follow-up field of the Explain popover has no Dictate. Reason: it
  holds a short question in a small popover.
- Other fields have no Dictate, such as the message box of the Feedback
  dialog. System dictation works in each field.
- On a computer, Dictate stands just before Send. In the New workspace
  dialog, it stands just before Create.
- On a phone, Dictate takes the place of Send while the draft has no text
  and no file. A recording and its transcription keep that place until the
  text goes in. Then Send shows.
- Reason: with Dictate before Send, a phone bar of 320 px kept only 53 to
  83 px for the model picker beside a login label, so the model did not
  show. The keyboard of a phone can still dictate into a draft with text.
- The tooltip and the spoken name of Dictate are "Dictate a message".
- No word of dictation in the app names the speech model or the company
  that runs it. [The Privacy page](#the-privacy-page) names them.

## A recording

- A press of Dictate starts a recording. A second press at the same place
  stops it.
- The page holds the microphone only while a recording runs.
- The page keeps the recording in the memory of the tab only.
- While a recording runs, Stop takes the place of Dictate. Stop shows a
  filled square and the time of the recording, such as "0:12", in rose.
  Its tooltip is "Stop recording". Reason: it then does not look like Stop
  of a turn.
- × stands just before Stop, so Stop keeps the place of Dictate. Its
  tooltip is "Discard recording".
- × and Escape in the field discard the recording.
- In the New workspace dialog, Escape anywhere in the dialog discards a
  recording that runs, and a second Escape closes the dialog. Reason: the
  dialog is modal, and Escape ends its newest part first. Escape in the
  field alone was rejected, because an Escape elsewhere in the dialog
  would close the dialog and send the recording.
- Dictate has no push-to-talk and no keyboard shortcut.
- Send waits from the press of Dictate until the text goes in: while the
  browser asks for the microphone, while the recording runs, and while it
  turns into text, as Send waits for an upload. Create of the New workspace
  dialog waits in the same way. The field stays editable. Reason: the
  press starts the dictation of the draft, and a send before its text
  would split the message.
- Each view of the draft waits in the same way, also the follow-up field
  of an Explain popover, which shows no Dictate: its Send and Enter wait.
- A recording, its transcription, and its notices belong to the draft
  that started it. Another composer, also of another workspace, shows
  Dictate off while it runs, and never takes its text.
- Dictate is off while the field takes no input, such as while a new
  workspace is created, as a drop of files is.
- When the member leaves the composer while a recording runs, such as for
  another session tab, the page stops the recording and sends it. The text
  then goes into the draft that started it, at its end, as the attached
  files of a draft stay with the draft. A space goes before it when the
  draft ends in a word, a punctuation mark, or a chip, as
  [The text](#the-text) says. Each send of the draft waits while its
  dictation runs, so the text never arrives after a send of its draft. A
  text for a draft that the chat no longer holds, such as after a sign-out,
  is dropped. Reason: no speech is lost, and the text never goes into
  another draft.
- The page records WebM with Opus where the browser can, and MP4 with AAC
  otherwise. Reason: Chrome, Edge, and Firefox record WebM, and Safari
  records MP4, so the route needs only two types.

### The cap

- A recording lasts at most five minutes (dictation decision 3 A). At five
  minutes, the page stops the recording and sends it. Reason: a long
  recording can pass the body limit of the route, and it is slow to turn
  into text.
- From 20 seconds before the cap, the time on Stop shows the time that is
  left, such as "0:15 left".
- The page asks the browser for audio at 64 kbit/s. It also stops and
  sends the recording when the recording reaches the body limit of the
  route, 5 MB. Reason: a browser can ignore the requested bit rate.
- A recording that still passes the body limit, such as after a large late
  part from the browser, goes nowhere, and the composer shows the notice
  of a failed transcription without Try again and ×. The page never sends
  a part of a recording. Reason: a recording plays only as a whole. The
  part that fits, with a notice of its own, was rejected, because a cut
  recording may not play, and the case is rare.
- These limits were rejected (dictation decision 3):
  - No cap, with long audio split into parts, because it adds code and
    failure cases.
  - A cap in the Worker alone, with no stop in the page, because the member
    then loses the recording.
  - A shorter cap that fits the default body limit of 1 MB, because it
    breaks the cap of five minutes.
  - An upload of the recording to storage in parts, because the audio then
    stays in storage until the route deletes it.
- [Request bodies](access-and-security.md#request-bodies) gives the body
  limit of the route, and the lower bit rate that was rejected.

## The text

- At Stop, the page sends the recording. A spinner takes the place of
  Dictate while the transcription runs. Its tooltip and its spoken name are
  "Turning your speech into text", and a press does nothing.
- The text goes in at the caret, or at the end when the field has no
  caret, as a paste of plain text does. So a workspace link in the text
  becomes a chip, and the text is one step of undo.
- One space goes before the text where it would join a word, a punctuation
  mark, or a chip before it. One space goes after the text where a word or
  a chip follows the caret. No space goes at the start of the field, after
  a space, or after a new line. Reason: spoken words never join the words
  beside them. The text exactly as a paste was rejected, because it joined
  the first spoken word to the text before the caret.
- Dictated text never becomes an attached file, also past the 2,000
  characters or 40 lines at which a
  [large paste](message-field-files.md#large-pastes) does. Reason: about
  two minutes of speech pass 2,000 characters, and the member reads and
  edits the text before the send.
- On a computer, the field then takes the focus, with the caret after the
  text, as after [Add to chat](file-mentions.md#add-to-chat). A phone
  keeps its keyboard closed.
- The model detects the language. Dictation has no language setting.

## Notices

- A notice over the composer shows each problem of dictation, as the
  notices of attached files do. It stays until the next press of Dictate,
  Try again, its ×, or a send.
- When the browser or macOS blocks the microphone, the notice says "The
  microphone is blocked". A new press of Dictate asks for the microphone
  again.
  - In a browser, it then says "Allow it in the site settings of your
    browser, then dictate again."
  - In the Mac app, it then says "Allow Conductive in System Settings ›
    Privacy & Security › Microphone. The change takes effect after
    Conductive restarts." Reason: macOS gives the Mac app a change of that
    setting only when the app starts again.
- When the microphone cannot start for another cause, such as no
  microphone or a microphone in use, the notice says "The microphone could
  not start", then "Check that a microphone is connected and not in use,
  then dictate again." A new press of Dictate asks for the microphone
  again.
- A transcription with no text shows "No speech was heard", then "Check
  the microphone, then dictate again."
- A failed transcription shows "The recording wasn't turned into text",
  with Try again and ×.
- A transcription that the route refuses while another dictation of the
  member runs shows "Another dictation is still being turned into text",
  with Try again and ×, as
  [One transcription at a time](dictation-route.md#one-transcription-at-a-time)
  says.
- After those two notices, the tab keeps the recording in memory. Try again
  sends it again, and × discards it.
- The tab keeps it until a try gives text or no speech, a discard, a new
  recording, a send from a composer that shows the notice, or the close of
  the tab. A send from the follow-up field of an Explain popover keeps it,
  because the popover shows no notice.

## The Mac app

- In the Mac app, only the page of the app can record (dictation decision
  2 B). No port preview and no other frame can hear the member.
  [Permissions](desktop-commands.md#permissions) states the rule.
- The first recording in the Mac app starts after the member answers the
  question of macOS.

## The Privacy page

- The Privacy page says that the AI model service of Cloudflare turns each
  recording into text, and that the app keeps no copy of the audio.
- It says no more about what Cloudflare keeps than the terms and the
  [data usage page](https://developers.cloudflare.com/workers-ai/platform/data-usage/)
  of Workers AI state.
- It names the
  [record of a running transcription](dictation-route.md#the-record-of-a-running-transcription),
  what it holds, and how long the Worker keeps it.
