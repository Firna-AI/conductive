# Dictation: the route

This doc holds the requirements and the decisions in force for the route
that turns a recording into text, and for the limit of one transcription
at a time. It belongs to [Dictation](dictation.md), and uses its terms. A
decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A dictation
decision number names a decision of the change that adds dictation, as
[Dictation](dictation.md) says. The
[mockup catalogue](../mockups/catalogue-dictation.md) draws the notice of
a refused transcription at `app/composer/dictate/notices`, in its `busy`
variant.

## The route

- `POST /api/orgs/{orgId}/transcriptions` turns one recording into text.
- Any member of the org can use it.
- The gate refuses a person who is not a member of the org, and a write to
  a suspended org, as for each route of an org.
  [Orgs and workspaces](isolation.md#orgs-and-workspaces) and
  [What members of a suspended org keep](operator-org-suspension.md#what-members-of-a-suspended-org-keep)
  state these checks. Reason: the route of an org gets these checks with
  no new rule.
- The gate keeps all its other checks: the host, the sign-in, app access,
  and the `Origin` header, as
  [Hostnames and gates](access-and-security.md#hostnames-and-gates) says.
- The body is the raw audio of the recording, in place of a JSON body. Its
  content type names its audio format, such as `audio/webm` or
  `audio/mp4`.
- The route refuses a request with no content type, or with a type of
  another format, with HTTP 415 and the error code
  `recording_type_unsupported`.
- Reason: like a JSON body, an audio content type needs a preflight, so a
  page on another site cannot send such a request. A request with no
  content type needs no preflight.
- The body can contain at most 5 MB, or 5,000,000 bytes
  (dictation decision 3 A), as
  [Request bodies](access-and-security.md#request-bodies) says. A larger
  body gets HTTP 413 with the error code `recording_too_large`.
- Each answer to a request from the
  [desktop origin](desktop-sign-in.md#the-worker-and-the-desktop-origin),
  also a refusal of its body, carries the CORS headers of that origin.
  Reason: the Mac app then shows the notice of each error.

## The answer and the errors

- The route answers a transcription with HTTP 200 and
  `{ "text": string }`.
- The text is empty when the model writes none. The composer then shows
  "No speech was heard", as [Notices](dictation.md#notices) says.
- Without the Workers AI binding, or without a transcription model, the
  route answers HTTP 503 with the error code `transcription_unavailable`.
  [The transcription model](../deployment/models.md#the-transcription-model)
  says how the operator chooses the model.
- A model error, or no answer within 60 seconds, gives HTTP 502 with the
  error code `transcription_failed`.
- A request while another transcription of the same person runs gets
  HTTP 429 with the error code `transcription_in_progress`, as
  [One transcription at a time](#one-transcription-at-a-time) says.
- For HTTP 502 and 503, the composer shows the notice of a failed
  transcription, with Try again.
- For HTTP 413 and 415, the composer shows the same notice without Try
  again, and discards the recording. Reason: the same recording fails
  again. The page never sends such a recording: it stops at the body limit
  and sends a known type, and a recording that still passes the limit gets
  the same notice with no request, as
  [The cap](dictation.md#the-cap) says.

## The model call

- The Worker makes one model call for each request, with a time limit of
  60 seconds, and no retry. Reason: the member waits for the text, and has
  Try again.
- The model call uses no feature of Workers AI that stores its input or
  its output, such as the logs or the cache of AI Gateway, or a batch
  request.
- The model runs on the network of Cloudflare, and Cloudflare marks it
  with zero data retention.
- Reason: Workers AI then keeps neither the recording nor the text after
  it answers, and uses neither to train models, as its
  [data usage page](https://developers.cloudflare.com/workers-ai/platform/data-usage/)
  says. That page also names its legal exceptions.

## What the app keeps

- The app keeps no copy of a recording or of its text on a server. The
  text goes back to the page only.
- The Worker logs neither a recording nor its text. A failure logs a
  warning with the summary of the error only.
- The Privacy page states these facts, as
  [The Privacy page](dictation.md#the-privacy-page) says.

## One transcription at a time

- Each person runs at most about one transcription at a time, in all of
  their orgs (dictation decision 4 D). Reason: a person speaks one message
  at a time.
- A request while another transcription of the same person runs gets
  HTTP 429 with the error code `transcription_in_progress`. That request
  reaches no model.
- A transcription counts as running from the start of its request until
  its answer, also after a failure, and for at most 90 seconds.
- Reason: a request that ends with no answer, such as after a crash, then
  blocks the person for at most 90 seconds. So the limit is about one, not
  exactly one. A request that runs for more than 90 seconds stops counting.
- One tab never sends two recordings at once, because Dictate is off while
  its transcription runs. So only another tab or another device of the
  person meets the refusal.
- The composer keeps the refused recording, and shows its notice with Try
  again and ×, as [Notices](dictation.md#notices) says.
- Risk: a script can still send one recording after another. Each request
  takes a few seconds, so such a script costs the app about $3 an hour at
  most. An operator can suspend a person who misuses it, as
  [Suspend a user](operator-actions.md#suspend-a-user) says.
- These limits were rejected (dictation decision 4):
  - No limit, because one script could then cost the app about $110 an
    hour at the account limit of Workers AI, and make dictation fail for
    every member until an operator acts.
  - A few transcriptions a minute for each member, with the rate limit
    binding of Cloudflare Workers, because a person speaks one message at
    a time. The binding also counts apart in each location.
  - A cap on the audio minutes of each member in a day, because a day of
    audio costs the app little, and the cap needs a count, a notice, and a
    retry time.
  - A cap for the whole app, because one script then still blocks every
    member.

## The record of a running transcription

- For the limit, the Worker keeps a record of each running transcription.
  The record holds the user ID, a random token, and the end of its 90
  seconds. It holds no audio and no text.
- The Worker deletes the record when its transcription ends, also after a
  failure.
- A record past its 90 seconds counts as free, and the next transcription
  of the person replaces it. So the record of a request that ended with no
  answer stays until the next transcription of the person.
- The deletion of an account deletes its record.
