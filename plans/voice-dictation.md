# Speak a message in the composer

Status: Active. On branch `calummoore/voice-recording-chat-input-fovk`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

A member types each chat message to the agent. On 18 November 2026 Cal
asked for a voice recording option in the chat input, "so we can record
rather than type". A brainstorm on the same day found eight approaches and
kept four. On 11 December 2026 Cal chose option C of dictation decision 1:
the page records the voice, the Worker turns it into text with Workers AI,
and the text goes into the message field. The member reads and edits the
text, then sends it as a typed message. Cal also chose to allow the
microphone in the Mac app for its own page only (dictation decision 2 B),
and a cap of five minutes on each recording (dictation decision 3 A). On
18 December 2026 Cal kept 3 A after the options check, and chose a rate
limit for each member (dictation decision 4 B). In the same message thread
he changed it to about one transcription at a time for each member,
because a person speaks one message at a time (dictation decision 4 D).

The change adds a Dictate button to the chat composer and to both New
workspace composers, on computers and phones. It adds one Worker route that
turns a recording into text, and the microphone permission of the Mac app.
It does not cover live text while the member speaks, push-to-talk, a
keyboard shortcut, a language setting, an audio file sent to the agent, or
a voice conversation with the agent. The system dictation of the operating
system keeps working in the field beside the button.

Contract owners:

- A new protocol doc, `docs/protocol/dictation.md`, with its linked page
  `docs/protocol/dictation-route.md`, which Milestone 2 adds.
- [Desktop commands](../docs/protocol/desktop-commands.md), for the
  permissions of the Mac app.
- [Access and security](../docs/protocol/access-and-security.md), for the
  byte limit of the new route.
- [Models](../docs/deployment/models.md), for the transcription model.
- The [chat README](../src/chat/README.md),
  [The message field](../src/chat/message-field.md), and the
  [Mac app README](../desktop/README.md).
- The [mockup catalogue](../docs/mockups/catalogue.md).
- The Privacy page in `src/marketing/privacy.ts` and its parts, and the
  guides `src/marketing/docs/sessions-and-chat.md` and
  `src/marketing/docs/mac-app.md`.

## Terms

- **Dictation:** the flow of this change. A member records a message, the
  app turns the voice into text, and the text goes into the message field.
- **Recording:** the audio of one dictation, from the press of Dictate to
  Stop. The page holds it in memory only.
- **Transcription:** the text that the model writes from a recording.
- **Workers AI:** the AI model service of Cloudflare. The Worker reaches it
  through the `AI` binding of `wrangler.jsonc`. It already writes the
  titles of new workspaces, by decision 184.
- **Whisper:** an open speech-to-text model. Workers AI runs a copy as
  `@cf/openai/whisper-large-v3-turbo`, on Cloudflare's network.
- **System dictation:** the speech-to-text of the operating system, such
  as the Dictation key of a Mac or the microphone key of a phone keyboard.

## Decisions

A dictation decision number names a decision of this change. The protocol
docs cite it so, as [Decision numbers](../docs/architecture.md#decision-numbers)
says. The brainstorm notes are in `.context/voice-input/brainstorm.md`.
The options check of 11 December 2026 added options to decisions 1 and 3,
gave new root questions to decisions 2 and 3, changed the recommendation
of decision 3 from A to C, and split decision 4 from decision 3. Its
report is in `.context/voice-dictation/options-check-report.md`.

### 1. How to speak a message instead of typing it

- **Answer:** C, on 11 December 2026.
- **Severity:** Medium. **Effort:** Large.
- **Source:** Design.
- **Category:** UX wording.
- **Location:** `src/chat/components/Composer.tsx:203`, the bar of the
  composer.
- **Background:** The composer has no voice control. The message field is
  a Lexical editor, and its handle `FieldHandle` in
  `src/chat/components/chip-field/focus-plugins.tsx` cannot insert plain
  text from code. System dictation can already type into the field.
- **Problem:** Members must type every message.
- **Impact if no action:** Members who want to speak use system dictation
  without help. Linux has no system dictation.
- **Root question:** How does a member speak a chat message to the agent
  instead of typing it?
- **Options:**
  - **A.** Change nothing in the app. Add a "Speak a message" section to
    the public guide, and test system dictation in the field by hand. No
    privacy change. Members can miss a feature that has no button. Effort:
    Small.
  - **B.** A Dictate button that uses the speech recognition of the
    browser, with live text. Free. It does not work in the Mac app or in
    Firefox, and Safari needs Siri on. The voice goes to Google or Apple,
    so the Privacy page must name them. Chrome 139 and later can keep it on
    the device after a language-pack download. Effort: Medium.
  - **C.** A Dictate button. The page records the audio and sends it to a
    new Worker route. Workers AI turns it into text, and the text goes into
    the field at Stop, with no live text. It works on the web, on phones,
    and in a new Mac app release. It costs about $0.03 for each hour of
    speech, on the Cloudflare account of the app. Effort: Large.
  - **E.** A Dictate button that runs a speech model in the page. No audio
    leaves the device, and no cost for each minute. The first use downloads
    60 to 200 MB, and the model is slow on phones. The content security
    policy must allow WebAssembly compilation. Effort: Large.
  - **D.** Brought back by the options check, for OpenAI logins only. The
    page records as in C. The Worker sends the audio to OpenAI on the
    member's image login, as [Image calls](../docs/protocol/image-calls.md)
    defines it. The app pays nothing, and members without such a login get
    no button. The ChatGPT route is not public, and OpenAI can block it. It
    adds a third exception to the rule that a login serves only turns.
    Effort: Large.
  - **F.** Brought back by the options check. In the Mac app only, Dictate
    sends a start through the Worker relay, as the approval choices of the
    page do. The Mac app then starts macOS Dictation in the field. Free.
    Browsers and phones keep system dictation only. It adds a device
    message, which an older Mac app does not know. No one shows the trigger
    working in Electron. Effort: Large.
  - **I.** Added by the options check. The page streams the audio to the
    Worker over a WebSocket, and the Worker relays it to a streaming model
    of Workers AI, such as `@cf/deepgram/nova-3`. Live text on every
    platform, with one privacy flow. It costs about $0.55 for each hour of
    speech, 18 times C. Effort: Large.
  - **J.** Brought back by the options check. Use B where the browser has
    it, for live text, and C elsewhere. Chrome and Safari cost nothing. Two
    code paths and two privacy flows, and live text on some platforms only.
    Effort: Large.
- **Left out:**
  - G, the recording sent to the agent as a file: the member cannot read
    the text first, and Claude and Codex take no audio. A member can
    already attach an audio file.
  - H, a live voice conversation with the agent: C is better on every point
    of the goal, and H costs far more.
  - The cloud computer as the place of the model: New workspace has none
    yet, and its untrusted code could hear the audio.
- **Wider fix:** None. This is a new feature, not a class of problem.
- **Previous examples:** None found in `plans/`, `docs/`, `.context/`, or
  the Git history.
- **Recommendation:** C. It gives one path for the web app, the Mac app,
  and phones, at a very small cost. It uses the Cloudflare service that
  already reads message text for workspace titles. The options check kept
  C, and I can add live text later.
- **Action:** ask the user, because the choice decides who hears the
  voice, who pays, and which platforms work.

### 2. Allow the microphone in the Mac app

- **Answer:** B, on 11 December 2026.
- **Severity:** Medium. **Effort:** Small.
- **Source:** Design.
- **Category:** Security.
- **Location:** `desktop/src/permissions.ts:10`,
  `docs/protocol/desktop-commands.md:50`.
- **Background:** The Mac app denies every permission to the page and its
  frames, except a sanitized clipboard write for the main frame on the
  desktop origin. The protocol doc names the microphone in that rule. A
  signed Mac app with the hardened runtime also needs the
  `com.apple.security.device.audio-input` entitlement and an
  `NSMicrophoneUsageDescription` text before macOS lets it ask.
- **Problem:** Option C of decision 1 needs the microphone, and the rule
  in force denies it in the Mac app.
- **Impact if no action:** The Dictate button works only in browsers. Mac
  app members keep only macOS Dictation.
- **Root question:** How does a member dictate in the Mac app, while no
  port preview or other frame can hear the member? The options check gave
  this question on 11 December 2026. The first question, "May the Mac
  app's own page use the microphone?", named one mechanism.
- **Options:**
  - **A.** Keep the rule, and hide Dictate in the Mac app. No work. Mac
    app members get no button. Effort: Small.
  - **B.** Allow audio capture only for the main frame on the desktop
    origin. Port previews and every other frame stay denied. Add the
    entitlement and the usage text, and change the protocol rule. It needs
    a new Mac app release. Older copies bundle an older web app with no
    button, so nothing breaks for them. Effort: Small.
- **Left out:**
  - The microphone for every frame: sandbox code in a port preview could
    then hear the member.
  - A recorder in the main process: B is better on every point. It gives
    the same result with no new path to the main process, and both need
    the same entitlement and usage text.
- **Wider fix:** None. `permissionAllowed` in `desktop/src/permissions.ts`
  already holds the one check of the main frame and the desktop origin.
- **Previous examples:** The clipboard rule in `desktop/src/permissions.ts`
  uses the same check of the main frame and the desktop origin.
- **Related:** Decision 1. This decision applies to options C and E.
- **Recommendation:** B. Mac app members get the button, and the check of
  the main frame keeps sandbox code away from the microphone.
- **Action:** ask the user, because it changes a security rule of a
  protocol doc.

### 3. Limits on a recording

- **Answer:** A, on 11 December 2026. The options check of the same day
  then recommended the new option C. Cal kept A on 18 December 2026.
- **Severity:** Low. **Likelihood:** Common. **Effort:** Small.
- **Source:** Design.
- **Category:** Product bug.
- **Location:** `docs/protocol/access-and-security.md:167`,
  `worker/http/request-body.ts`, `worker/http/raw-upload-routes.ts`.
- **Background:** A Worker route reads a body of at most 1 MB by default.
  A route can declare a higher limit at the Worker entry. One minute of
  plain 16 kHz audio is about 1.9 MB. Compressed speech at 64 kbit/s is
  about 0.5 MB a minute, and at 20 kbit/s about 0.15 MB a minute.
- **Problem:** A long recording can pass the byte limit of the route, and
  a long recording is slow to turn into text.
- **Impact if no action:** At 64 kbit/s, a recording longer than about two
  minutes fails.
- **Root question:** What limits keep a long dictation from failing or
  making the member wait? The options check gave this question on
  11 December 2026. The first question, "How long may one recording be?",
  named one mechanism. The total use of each member is now decision 4.
- **Options:**
  - **A.** Cap each recording at five minutes. At the cap, the page stops
    the recording and still sends it. The route reads at most 5 MB of
    compressed audio at 64 kbit/s, so it needs its own byte limit, its own
    content types, and its own errors in the raw upload registry. Effort:
    Small.
  - **B.** No recording cap. The page splits long audio into parts. More
    code and more failure cases. Effort: Medium.
  - **C.** Added by the options check. Keep the five-minute cap of A, and
    keep the default limit of 1 MB. The page asks `MediaRecorder` for
    about 20 kbit/s, so five minutes take about 0.75 MB. The rule of
    `docs/protocol/access-and-security.md` needs no change. Risk: Safari
    may not keep the requested bit rate, and the text may be worse. The
    model check of Milestone 3 must show that the text stays good. Effort:
    Small.
  - **E.** Added by the options check. Upload the recording with the
    existing attachment upload, in parts, to R2. The route turns the
    stored file into text and deletes it. No new byte limit, and Try again
    needs no new upload. The audio stays in R2 until the route deletes it,
    or for 7 days after a failure, so the Privacy text changes. Effort:
    Medium.
- **Left out:**
  - A cap in the Worker alone, with no stop in the page: A is better on
    every point, because the member keeps the recording.
  - A shorter cap that fits the default limit at 64 kbit/s, such as two
    minutes: it breaks the five-minute cap that the user chose.
- **Wider fix:** None. The entry budget and the raw upload registry already
  hold each byte limit in one place, by decision 93.
- **Previous examples:** The upload limits of attachments in
  [Message attachments](../docs/protocol/message-attachments.md).
- **Related:** Decision 1. This decision applies to option C. Decision 4
  asks a cap on the total use of each member, which joins any option here.
- **Recommendation:** C, from the options check. The first recommendation
  was A. C keeps the five-minute cap with no new limit and no rule change.
  Keep A if the model check shows worse text at the lower bit rate.
- **Action:** ask the user, because the user answered A before the options
  check recommended C.

### 4. A script can run up the speech model

- **Answer:** D, on 18 December 2026. Cal first answered B, then gave D
  in a later message of the same day: "just allow roughly one in parallel
  because use can only talk one at a time anyway".
- **Severity:** Medium. **Effort:** Medium.
- **Source:** Design. The options check split it from decision 3 on
  11 December 2026.
- **Category:** Security.
- **Location:** None. The route does not exist yet.
- **Background:**
  - Any member of an org can call the transcription route.
  - Each call costs the app about $0.0025 for five minutes of audio.
  - Workers AI limits speech requests to about 720 a minute for the whole
    Cloudflare account. This fact comes from search results.
  - The feedback route already counts the sends of each person in D1, by
    decision 276. It rejected the rate limit binding of Cloudflare Workers
    for that count, because the binding counts only over 10 or 60 seconds,
    apart in each location.
- **Problem:** No limit stops one member's script from sending recordings
  without pause.
- **Impact if no action:** A script at the account limit costs about $110
  an hour. It also makes dictation fail for every member. An operator can
  suspend the person afterwards.
- **Root question:** How does the app keep one member from using up the
  speech model for everyone?
- **Options:**
  - **A.** No cap. An operator suspends a person who misuses it, as
    [Suspend a user](../docs/protocol/operator-actions.md#suspend-a-user)
    says. No work. The cost and the outage last until someone notices.
    Effort: Small.
  - **B.** Limit each member to a few transcriptions a minute, such as six,
    with the rate limit binding. The route refuses more with HTTP 429. The
    count is rough, because each location counts apart. It needs the
    binding, a notice, and a protocol rule. Effort: Medium.
  - **C.** Cap the audio minutes of each member in a day, counted in D1 as
    the feedback send limit counts sends. The route refuses more with
    HTTP 429 and a retry time. It needs a migration, a notice with its
    mockup, and a protocol section. Effort: Large.
  - **D.** Given by Cal. Allow about one transcription at a time for each
    member. A second request while one runs gets HTTP 429. A script can
    still send one recording after another. Each call takes a few seconds,
    so it costs about $3 an hour at most. It needs a small table and a
    migration. Effort: Medium.
- **Left out:** A cap for the whole app: one script then still blocks every
  member.
- **Wider fix:** None.
- **Previous examples:** The feedback send limit in
  [Feedback: the send limit](../docs/protocol/feedback-send-limit.md).
- **Related:** Decision 3. A cap here joins any option there.
- **Recommendation:** B. It bounds a script to about $1 an hour, and
  it keeps one member from blocking the others, at a modest cost. C counts
  more exactly, but a day of audio minutes costs little at this price.
- **Action:** ask the user, because a new limit needs the user's approval.

## Design calls

These calls are mine, made on 11 December 2026 under the decision test.
Each one follows from the answers above, or costs little to change later.
The options check of the same day corrected some of them. Its report is in
`.context/voice-dictation/options-check-report.md`. The mockups of
Milestone 1 decided the place of Dictate on a phone on 18 December 2026,
and the calls marked "Mockups, 18 December 2026" are mine from that work.

- The button is named Dictate. Its tooltip and spoken name are "Dictate a
  message". The UI names no provider, as the
  [chat README](../src/chat/README.md) says for model text.
- On a computer, Dictate sits just before Send, and in the New workspace
  dialog just before Create. On a phone, Dictate takes the place of Send
  while the draft has no text and no file. The mockups decided this on
  18 December 2026: with Dictate just before Send, the bar of 320 px kept
  only 53 to 83 px for the model picker beside a login label, so the model
  did not show. A recording and its transcription keep that place until
  the text goes in, and then Send shows. The keyboard of the phone can
  still dictate into a draft with text.
- A press starts a recording, and a second press stops it. While it
  records, the button shows Stop and the time, such as "0:12". A ×
  beside it, and Escape in the field, discard the recording. There is no
  push-to-talk and no keyboard shortcut in this change.
- Mockups, 18 December 2026: Stop shows a filled square and the time in
  rose, so it does not look like Stop of a turn. × stands just before
  Stop, so Stop keeps the place of Dictate, and a second press at the same
  place stops the recording. While a recording runs on a narrow phone, the
  model picker gives way first, as the rule of the bar says. With a
  running turn and a login label, it shows no name until the recording
  ends.
- Twenty seconds before the cap, the time shows the time that is left. At
  five minutes the page stops the recording and sends it. The page also
  stops and sends when the recording reaches the byte limit of the route,
  because a browser can ignore the requested bit rate.
- At Stop, the page sends the recording, and the button shows a spinner.
  The text goes in at the caret, or at the end when the field has no
  caret, as a paste of plain text does. So a pasted workspace link becomes
  a chip, and the text is one step of undo. Dictated text never becomes an
  attached file, also past the 2,000 characters or 40 lines at which a
  paste does. The app never sends the message by itself.
- Mockups, 18 December 2026: the tooltip and the spoken name of the
  spinner say "Turning your speech into text", and a press does nothing.
  When the text goes in, the field takes the focus on a computer, with the
  caret after the text, as after Add to chat. A phone keeps its keyboard
  closed.
- Send waits while a recording runs or a transcription runs, as it waits
  for uploads. Create of the New workspace dialog waits in the same way.
  The field stays editable.
- A transcription with no text shows the notice "No speech was heard".
- A failed transcription shows a notice with Try again. The tab keeps the
  recording in memory until Try again, a discard, a new recording, or the
  close of the tab. The app keeps no copy of the audio on the server.
- Mockups, 18 December 2026: each notice of dictation stands over the
  composer, as the notices of attached files do, until the next press of
  Dictate, Try again, its ×, or a send. The notices of a failed
  transcription and of another dictation that still runs offer Try again
  and ×, which discards the kept recording. A send discards it too. The
  titles are "The microphone is blocked", "The recording wasn't turned
  into text", "No speech was heard", and "Another dictation is still being
  turned into text". The body of no speech asks the member to check the
  microphone.
- A denied microphone shows a notice that says where to allow it: the site
  settings of the browser, or the Microphone list of Privacy & Security in
  System Settings on a Mac. In the Mac app, the notice also says that a
  change there takes effect after the app restarts.
- The model detects the language. There is no language setting.
- Dictate shows only where the browser has `MediaRecorder` and
  `getUserMedia`. Older copies of the Mac app show no button.
- The follow-up field of the Explain popover gets no Dictate in this
  change, because it is a short question in a small popover. System
  dictation works there.
- The route is `POST /api/orgs/{orgId}/transcriptions`. The org scope lets
  the gate refuse a person outside the org and a write to a suspended org,
  as it does for each org route. Any member of the org can use it.
- The page sends the raw audio as the body, with its audio content type,
  such as `audio/webm` or `audio/mp4`. It asks `MediaRecorder` for
  64 kbit/s, and the route reads at most 5 MB, by dictation decision 3 A.
- The route joins the raw upload registry of
  `worker/http/raw-upload-routes.ts`, so the gate, the body limit, and the
  dispatch read the same entry. That registry accepts only
  `application/octet-stream` and answers `attachment_too_large`, so the
  entry gets its own content types and its own errors. The Worker entry
  adds the CORS headers of the Mac app to the new errors too.
- By dictation decision 4 D, each member runs one transcription at a
  time. A D1 table `transcription_leases` holds one row for each member
  with a running transcription: the user ID, a random token, and an
  expiry 90 seconds after the start. The route claims the row before it
  reads the body, and deletes its own row at the end, also after a
  failure. A row past its expiry counts as free, so a crashed request
  blocks the member for 90 seconds at most. That makes the limit "about
  one", as Cal asked. Reason: the rate limit binding counts apart in each
  location, and a new Durable Object class costs more than one table.
- A request while another runs gets HTTP 429 with
  `transcription_in_progress`, and no model call. The page keeps the
  recording and shows "Another dictation is still being turned into
  text", with Try again. One tab never sends two at once, because Dictate
  is off while its transcription runs.
- The table holds at most one row for each member, and the route deletes
  each row when it ends. So it needs no cleanup job. The new table does
  not change what the previous Worker reads, as
  [Keep the previous Worker working](../migrations/README.md#keep-the-previous-worker-working)
  says.
- The answer is `{ "text": string }`. The errors are
  `recording_too_large` (413), `recording_type_unsupported` (415),
  `transcription_unavailable` (503) when the binding or the model variable
  is missing, and `transcription_failed` (502).
- The Worker makes one model call with a timeout of 60 seconds, and no
  retry. The member has Try again.
- `CONDUCTIVE_TRANSCRIPTION_MODEL` names the model, as
  `CONDUCTIVE_TITLE_MODEL` does for titles. Its production value is
  `@cf/openai/whisper-large-v3-turbo`.
- The Worker logs neither the audio nor the text. A failure logs a warning
  with the error summary only.
- The development backend of `src/app/dev/` answers a fixed sentence, with
  an option that fails the first try. Workers AI does not run in
  `npm run dev`.
- The Mac app allows the `media` permission only when every requested
  media type is audio, the frame is the main frame, and the address is
  the desktop origin. Before it answers, it waits for
  `systemPreferences.askForMediaAccess('microphone')`, so the first
  recording does not fail while macOS asks.

- My calls, on 18 December 2026, from the questions of the docs agent:
  - When the member leaves the composer during a dictation, the page stops
    the recording and sends it. The text goes to the end of the draft that
    started it. A text for a draft that is gone is dropped. Reason: no
    speech is lost, as attached files stay with their draft. Discard was
    rejected because the member loses the speech. A recording that keeps
    running while the member reads another session was rejected because
    the microphone stays on out of sight.
  - Dictate is off while the field takes no input, as a drop of files is.
  - The page asks for WebM with Opus, then MP4 with AAC. Firefox records
    WebM, so the model check of Milestone 3 covers each browser.
  - A 413 or 415 shows the failed notice without Try again, and drops the
    recording, because the same recording fails again.

- My calls, on 18 December 2026, from the questions of the ui implementor
  after Milestone 5:
  - The dictated text gets one space before it where it would join a word
    or a punctuation mark before it, and one space after it where a word
    follows the caret. It gets none at the start of the field, after a
    space, or after a new line. The same rule holds at the end of a draft
    that no composer shows. This changes the call of 11 December that the
    text goes in "as a paste of plain text does" for its spaces only.
    Reason: spoken words never join the words beside them. The text exactly
    as a paste was rejected, because it joined the first word to the text
    before the caret.
  - A microphone that cannot start for a cause other than a block, such as
    no device or a device in use, gets its own notice: "The microphone could
    not start", then "Check that a microphone is connected and not in use,
    then dictate again." The notice of no speech and the notice of a
    blocked microphone were rejected, because the first has a wrong title
    and the second names the wrong fix.
  - In the New workspace dialog, Escape anywhere in the dialog drops a
    running recording first, and a second Escape closes the dialog. Escape
    in the field alone was rejected, because an Escape elsewhere in the
    dialog would close it and send the recording.
  - Send waits also while the browser asks for the microphone, from the
    press of Dictate. A wait only from the start of the recording was
    rejected, because a send before the text would split the message.

- Calls of the ui implementor, on 18 December 2026, for the calls above:
  - A chip beside the caret counts as a word for the space rule, on either
    side. Reason: a chip shows as a word, and the draft text already gets a
    space beside a chip whose link the text would join.
  - The failed notice of a 413 or 415 gets its own page,
    `app/composer/dictate/refused`, with one screen. Reason: a sixth screen
    on `app/composer/dictate/notices` breaks the limit of five screens of a
    page.
  - Dictate off is a variant of the Dictate button. Reason: a screen of a
    running create needs a busy Send or Create, which no mockup part draws
    yet, so it needs more than one new screen state.

- Review fix, 18 December 2026, findings 1 to 3 of review round 1:
  - A dictation belongs to a typed owner of its draft, not to the ID of
    the draft. Each chat controller makes one owner for each draft ID, and
    keeps it. A New workspace form makes one for its model. Dictation
    takes only that type for the recording, the composers that show a
    draft, the text, Try again, and the send wait. Reason: two chats can
    give drafts equal local IDs, so an ID alone put the speech of one
    workspace into another. IDs scoped to the workspace were rejected,
    because the next scope gap would bring the bug back. A dictation state
    for each chat was rejected, because it changes more lifecycle code.
  - The wait for a dictation belongs to the draft, as the wait for an
    upload does. The owner marks the chat draft while its dictation runs,
    the send of the controller waits on that mark, and each view reads it,
    also the follow-up field of an Explain popover. A send from the popover
    keeps a recording that a failed try kept, because the popover shows no
    notice. Only a send from a composer that shows the notice drops it.
    Each send now waits, so a text never arrives after a send of its
    draft, and a text for a draft that the chat no longer holds is
    dropped. Reason: a view that missed the wait sent a message without
    its spoken text. A wait only in the popover was rejected, because the
    next view could miss it again.
  - The recorder gives a whole recording or an overflow, and drops no part.
    An overflow shows the notice of a refused recording, the failed notice
    without Try again and ×, and makes no request. The early stop near the
    limit stays. Reason: a cut recording lost speech with no notice, or
    showed "No speech was heard". Sending the part that fits, with a new
    notice, was rejected, because a cut recording may not play, and the
    case is rare.

## Components

- `src/shared/transcriptions.ts`: the route path, the byte limit, the
  length cap, the accepted content types, and the answer type.
- `worker/chat/transcription-model.ts` and
  `worker/app-api/transcriptions.ts`: the model call and the route.
- `src/chat/dictation/`: the recorder hook and the client call.
- `src/ui/components/chat/Dictate.tsx` and `dictationCopy.ts`: the shared
  buttons of dictation, which are Dictate, Stop with the time, and ×, and
  the words of the buttons and the notices. Milestone 1 added them, and
  the mockups draw them too.
- `src/chat/components/DictateButton.tsx`: Dictate in a composer, with its
  states and notices, from the recorder hook and the shared buttons.
- `FieldHandle.insertText` in
  `src/chat/components/chip-field/focus-plugins.tsx`.
- `desktop/src/permissions.ts`, `desktop/entitlements.mac.plist`, and
  `desktop/electron-builder.yml`.

## Milestone 1: Mockups

Tags: mockup

Depends on: none

Draw Dictate in the chat composer and in the New workspace composer, on a
computer and on a phone, with each state of the design calls.

- [x] Add a Dictate button part beside the shared composer parts in
      `src/ui/components/chat/`, after a check of `@firna/ui` and
      `src/ui/`, as the [UI README](../src/ui/README.md) says. The app
      uses it too, so it lives in `src/ui/`.
- [x] Add the page `app/composer/dictate`, with these screens on both
      sizes:
  - [x] The bar with Dictate before Send, with an empty draft and with
        text.
  - [x] A recording at 0:12, with Stop and ×.
  - [x] A recording 15 seconds before the cap.
  - [x] A transcription that runs, with Send off.
  - [x] The text in the field after Stop.
  - [x] The notices: a denied microphone in a browser and in the Mac app,
        a failed transcription with Try again, and no speech heard.
- [x] Draw Dictate in the New workspace composer and in the New workspace
      dialog.
- [x] Draw the notice of a member whose other dictation still runs, by
      dictation decision 4 D, with Try again.
- [x] Add the user flow `user-flows/dictate-a-message`: Dictate, the
      recording, the transcription, then the text in the field.
- [x] Update `docs/mockups/catalogue.md` for the new page and the flow.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages on both
      sizes with `npm run mockups:serve`.
- [x] Update the design and the TODOs of this plan for each problem that
      the mockups show.

Result: on a phone, Dictate takes the place of Send while the draft is
empty, as the design calls say. The phone measurements, the smoke-test
screenshots, and the check logs are in `.context/voice-dictation/mockups/`.

## Milestone 1a: Dictate in every composer mockup

Tags: mockup

Depends on: 1

Milestone 1 drew Dictate only on the new dictation pages, so that no
existing screen changed. The app shows Dictate in every composer where the
browser can record. So every composer screen of the catalogue shows it
too. My call, on 18 December 2026: the mockups are the visual spec, and a
spec that differs from the product on about 250 screens misleads each
later change.

- [x] Make Dictate the default of the composer state helpers in
      `docs/mockups/src/screens/`, so that each composer screen shows it,
      with the phone placement of Milestone 1.
- [x] Update the catalogue text that says the other pages leave Dictate
      out.
- [x] Recapture each marketing picture that shows a composer, as the
      mockups skill says.
- [x] Run `npm run mockups:check`. Smoke-test a sample of the changed
      pages on both sizes.
- Evidence: `.context/voice-dictation/mockups-1a/`. 448 of 1014 screens
  now draw Dictate.

## Milestone 2: Documentation and protocol

Depends on: 1

State the requirements and the decisions of dictation, the new permission
of the Mac app, and the new byte limit.

- [x] Add `docs/protocol/dictation.md`: the requirements of decisions 1, 2,
      and 3, the design calls that a reader can observe, and the route.
      Define the dictation decision number. Link it from
      `docs/protocol/README.md`.
  - The route is on its linked page `docs/protocol/dictation-route.md`.
    `docs/protocol/README.md` lists no doc. It points to the index in
    `docs/architecture/protocol-docs.md`, so
    `docs/architecture/protocol-docs-chat.md` lists both pages.
- [x] `docs/protocol/desktop-commands.md`: allow audio capture for the main
      frame on the desktop origin, by dictation decision 2 B. Keep every
      other permission denied.
- [x] `docs/protocol/access-and-security.md`: name the 5 MB limit of the
      transcription route, by dictation decision 3 A.
- [x] `docs/protocol/dictation.md`: state the limit of one transcription
      at a time for each member, by dictation decision 4 D, with the
      reason and the rejected options.
  - It is on the linked page `docs/protocol/dictation-route.md`.
- [x] `docs/deployment/models.md`: add a section on
      `CONDUCTIVE_TRANSCRIPTION_MODEL`, as for the title model.
- [x] Check the Workers AI terms of Cloudflare on the retention of model
      inputs. Write no claim about it in the Privacy page that the terms
      do not state. Save the source under `.context/voice-dictation/`.
  - Result: the Workers AI data usage page and the Developer Platform
    terms of Cloudflare say that Workers AI keeps no input or output of a
    standard request after it answers, apart from legal exceptions, and
    trains no model on them. Automated tools can scan them for abuse. The
    quotes and links are in `.context/voice-dictation/workers-ai-retention.md`.
- [x] Update the other internal docs that restate a changed fact: the
      raw-body rules of `access-and-security.md`, `attachment-uploads.md`,
      and `desktop-sign-in.md`, links from `chat-and-events.md`,
      `explain-popover.md`, and `message-field-files.md`, the Workers AI
      entry of `docs/architecture/components.md`, the data table of
      `docs/architecture/data-and-trust.md`, and the `AI` binding, the
      new variable, and its section in `docs/deployment.md`.
- [x] Read both legal pages in full, `src/marketing/terms.ts` and
      `src/marketing/privacy.ts` with its parts. Add that Cloudflare's AI
      model service turns a recording into text, and that the app keeps
      no copy of the audio. Update each other sentence that restates a
      changed fact.
- [x] Read each public guide in `src/marketing/docs/` in full. Add a
      "Speak a message" section to `sessions-and-chat.md`, with system
      dictation. Add the microphone prompt to `mac-app.md`. Update each
      other sentence that restates a changed fact, as
      [Website docs](../docs/protocol/website-docs.md) says.
- [x] Read `docs/protocol/pricing.md`. Update it if it lists the model use
      that the app pays for.
  - It lists no model use, so it needs no change.
- [x] Update `src/chat/README.md`, `src/chat/message-field.md`, and
      `desktop/README.md`.
- [x] Check each relative link of each changed Markdown file.
  - [x] The internal docs and the READMEs.
  - [x] The public guides, after their change.

## Milestone 3: The transcription route

Depends on: 2

Add the Worker route that turns a recording into text, and its fake in the
development backend.

- [ ] Check the model with the Workers AI REST API and a Cloudflare token
      that a member approves. Send a WebM Opus clip from Chrome and an MP4
      AAC clip from Safari, each of about five minutes. Save the results
      under `.context/voice-dictation/`.
  - When the model refuses a format, stop and add a decision to this plan.
    16 kHz WAV needs about 10 MB for five minutes, which breaks both
    limits of dictation decision 3.
  - When the model refuses a clip for its size, stop and add a decision.
    A lower bit rate or option B of dictation decision 3 can fix it.
- [x] Add `src/shared/transcriptions.ts`.
- [x] Add the transcription kind to the raw upload registry, with its
      5 MB limit, its audio content types, and its errors. Make the gate,
      the entry budget, the dispatch, and the CORS headers of the Worker
      entry accept it.
- [x] Add the migration of `transcription_leases` under `migrations/`, as
      [the migrations README](../migrations/README.md) says. Claim the row
      before the body read, and delete it at the end, by dictation
      decision 4 D.
  - The deletion of an account deletes its row, as for the feedback send
    records, by
    [The record of a running transcription](../docs/protocol/dictation-route.md#the-record-of-a-running-transcription).
- [x] Add `worker/chat/transcription-model.ts`, with the model call behind
      a dependency, as `titleModelBinding` does.
- [x] Add the route in `worker/app-api/transcriptions.ts`, and register it
      in `worker/routes.ts`.
- [x] Add `CONDUCTIVE_TRANSCRIPTION_MODEL` to `wrangler.jsonc` and to the
      environment type in `worker/env.ts`.
- [x] Add Worker tests: a recording gives text, a member of another org
      gets 404, a suspended org refuses, an oversize body gets 413, a
      wrong content type gets 415, a missing model gets 503, a failed or
      late model call gets 502, a second request while one runs gets 429,
      an expired row counts as free, the row goes after a failure, and no
      log line holds the text.
- [x] Add the route to the development backend in `src/app/dev/`, with a
      fixed sentence and an option that fails the first try. Add its test.
- [x] Update the docs of the code that this milestone changes:
      `worker/http/README.md` and `worker/security/README.md` for the new
      raw kind, [The development fake](../src/app/dev-fake.md) for the
      fake route and its option, and Production values of
      `docs/local-development.md` for `CONDUCTIVE_TRANSCRIPTION_MODEL`.

## Milestone 4: The microphone in the Mac app

Depends on: 2

Let the Mac app's own page record audio, by dictation decision 2 B.

- [x] `desktop/src/permissions.ts`: allow `media` when every media type is
      audio, the frame is the main frame, and the address is the desktop
      origin. Answer the permission check in the same way. Wait for
      `systemPreferences.askForMediaAccess('microphone')` before the
      answer.
- [x] Add `com.apple.security.device.audio-input` to
      `desktop/entitlements.mac.plist`.
- [x] Add `NSMicrophoneUsageDescription` through `mac.extendInfo` in
      `desktop/electron-builder.yml`. The text names "Conductive" from the
      brand, and says that the microphone records a message only after a
      press of Dictate.
- [x] Add unit tests: audio in the main frame on the desktop origin is
      allowed. Video, audio with video, a subframe, and another origin are
      denied.
- [x] Update `desktop/README.md` for the audio permission, the
      entitlement, and the usage text. Remove its sentence that the
      permission handlers do not allow audio yet.
- [x] Run the Mac app checks of `desktop/README.md`.
- [x] Check in a packaged Mac app that the first recording waits for the
      macOS prompt and then records.
  - Moved to the post-merge section on 18 December 2026, with the Mac app
    release, because it needs a Mac and a release build.
  - Blocked on 18 December 2026: it needs a Mac. The unit tests cover the
    wait for the prompt. The report is in
    `.context/voice-dictation/desktop/report.md`.

## Milestone 5: Dictate in the composers

Tags: ui

Depends on: 1, 1a, 3, 4

Build Dictate in the chat composer and in both New workspace composers.

- [x] Add `insertText` to `FieldHandle`. It inserts plain text at the
      caret, or at the end, as a paste of plain text does, in one step of
      undo. Long text never becomes an attached file. Add its DOM test.
- [x] Add the recorder hook in `src/chat/dictation/`: microphone access,
      `MediaRecorder` at 64 kbit/s, the time,
      the cap, the stop at the byte limit, discard, and the release of the
      microphone at each end and at unmount.
- [x] Add the client call, with the errors of the route.
- [x] Add `DictateButton` with its states and notices, from the mockups.
      It draws the shared buttons of `src/ui/components/chat/Dictate.tsx`
      and the words of `dictationCopy.ts`, which Milestone 1 added.
  - The parts are `DictationControl`, `ComposerEnd`, and
    `DictationNotice` in `src/chat/components/ComposerDictation.tsx`, as
    the mockups name them, because the shared button is `DictateButton`.
- [x] Use it in `src/chat/components/Composer.tsx`,
      `src/shell/new-workspace/Composer.tsx`, and
      `src/shell/new-workspace/NewWorkspaceDialog.tsx`. Make Send wait
      while a recording or a transcription runs. On a phone, put Dictate in
      the place of Send while the draft has no text and no file. In the
      dialog, put Dictate just before Create.
- [x] Add DOM tests with a fake `MediaRecorder`: record and insert, Escape
      and × discard, the cap stops and sends, Send waits, Try again, a
      denied microphone, no speech, another dictation that still runs,
      a switch of session tab that sends the recording into its own draft,
      no Try again after 413 or 415, Dictate off while the field takes no
      input,
      and no button without `MediaRecorder`. On a phone, Dictate takes the
      place of Send only while the draft is empty. Run each new
      asynchronous test 10 times.
  - 21 tests, each 10 of 10 runs: `.context/voice-dictation/app/repeat/`.
- [x] Update `src/chat/README.md`, `src/chat/key-code.md`, and
      `src/chat/message-field.md` for Dictate, the recorder hook, the
      client call, and `FieldHandle.insertText`. Remove their sentences
      that say the composers do not show Dictate yet and that
      `FieldHandle` has no such call yet.
- [x] Smoke-test with `npm run dev` in Chrome with a fake microphone, on a
      computer and at phone size. Test system dictation in the field by
      hand where the desktop allows it. Save screenshots under
      `.context/voice-dictation/`.
  - [x] Chrome with a fake microphone, on a computer and at phone size:
        the chat, the New workspace page, and the dialog, with a failed try
        and a blocked microphone. Evidence: `.context/voice-dictation/app/`.
  - [x] System dictation in the field, by hand. Moved to the post-merge
        section on 18 December 2026, because it needs a Mac or a phone.
    - Blocked on 18 December 2026: this Linux cloud computer has no system
      dictation. It needs a Mac or a phone.

## Milestone 6: Verification, commit, review, and pull request

Depends on: 1, 1a, 2, 3, 4, 5

- [x] Run the targeted tests, the Rust checks if a Rust file changed, and
      the complete gate `npm run check`.
- [x] Commit with Conventional Commits and push the branch.
  - The complete gate passed on 18 December 2026 at `712a2d78d`: 1,915
    test files and 6,765 tests. No Rust file changed. The log is
    `.context/voice-dictation/gate.log`.
  - After the review fixes, the complete gate passed again at `a4e20ff1d`:
    1,919 test files and 6,771 tests. The log is
    `.context/voice-dictation/gate-2.log`.
- [x] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
  - Round 1 found three High findings in the dictation code. Each check
    confirmed its finding, and `a4e20ff1d` fixed all three. Round 2 found
    one Low docs finding, fixed in the next commit. The findings file is
    in `.context/reviews/calummoore/voice-recording-chat-input-fovk/`.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] Set `CONDUCTIVE_TRANSCRIPTION_MODEL` in production, if the deploy
      does not take it from `wrangler.jsonc`.
- [ ] Smoke-test dictation on `conductive.build` in Chrome, Safari, Firefox,
      and Safari on an iPhone.
- [ ] Release a new Mac app version, as `desktop/RELEASES.md` says. Then
      smoke-test the microphone prompt and dictation in it: the first
      recording waits for the macOS prompt and then records.
- [ ] Test system dictation by hand in the message field, on a Mac and on
      a phone, beside Dictate.
