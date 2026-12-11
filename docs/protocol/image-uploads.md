# Image calls: the upload to OpenAI

Status: the stored picture of an image that an agent shows in its answer is not built yet. [Milestone 5](../../plans/stored-chat-pictures.md#milestone-5-copies-of-agent-pictures) builds it.

This doc holds the requirements and the decisions in force for the way an
image call reaches OpenAI. It covers the upstream of each login, the body
of the call, the stream of the reference images to OpenAI, and the
renewal of a ChatGPT sign-in during a call. It belongs to
[Image calls](image-calls.md), which covers who gets the call, its inputs,
its model, its refusals, and the file. The terms are those of
[Image calls](image-calls.md#terms) and of the
[architecture doc](../architecture.md#terms). An image decision number,
such as image decision 4, names the dated record of one decision of the
change that adds the image call, as [Image calls](image-calls.md) says.

## The upstream

- For an OpenAI API key, the Worker calls
  `https://api.openai.com/v1/images/generations`, or
  `https://api.openai.com/v1/images/edits` for a call with reference
  images. It sends the reference files as multipart `image[]` parts.
- For a ChatGPT sign-in, the Worker calls
  `POST /backend-api/codex/images/generations`, or
  `POST /backend-api/codex/images/edits` for a call with reference images.
  The image tool of Codex uses these routes. A ChatGPT edit sends JSON
  with `images` entries. Each entry has an `image_url` data URL with
  the file's media type and base64 bytes.
- Such a call follows the rules of the model gateway for a ChatGPT
  sign-in: the egress container, the workspace backend that OpenAI
  selects, the account headers, and the renewal of the login, as
  [Requests and answers](model-gateway-requests.md#requests-and-answers)
  and [How the agents reach the gateway](model-gateway.md#how-the-agents-reach-the-gateway)
  say. The answer to a refused login is the one exception, as
  [Renewal during a call](#renewal-during-a-call) says.
- Each request to OpenAI names the model of the call, the prompt, the
  size, the quality, and an opaque background. An edit also carries the
  reference images.
- No login reaches the sandbox. The route replies with JSON that holds
  only the image, as base64 PNG data, and the revised prompt when OpenAI
  gives one.
- The Worker and the egress container keep no copy of the prompt, the
  reference images, or the image. They write no body to a log.
- This holds for the image call. When an agent shows the image in its
  answer, the chat keeps a stored picture of it, as
  [Stored pictures in answers](answer-stored-pictures.md)
  says.
- When the tool ends its call, such as at the end of its turn, the Worker
  cancels the request to OpenAI.
- The MCP server cancels a pending image call when it gets
  `notifications/cancelled` for it. The end of its standard input cancels
  each pending image call. Other calls still finish. A cancelled image
  call saves no file.
- The image call has an eight-minute deadline. It covers account routing,
  renewal, the upload, and the reply. On expiry the Worker cancels the
  request to OpenAI and returns HTTP 502 `image_upstream_unavailable`.
- A resend after `image_login_renewed` is a new call, with its own
  deadline.

## The body

- The tools send the inputs as a `multipart/form-data` body. Its first
  part is the `request` part, which holds the prompt, the model, the size,
  and the quality as JSON. Each reference image follows as a `reference`
  part with the raw bytes of its file.
- On its one resend after `image_login_renewed`, the tool also puts
  `resend: true` in the `request` part, as
  [Renewal during a call](#renewal-during-a-call) says.
- A body whose first part is not the `request` part gets HTTP 400 with
  `invalid_input`. Reason: the Worker checks the inputs before an image
  byte goes to OpenAI, as [The stream](#the-stream) says.
- The body holds at most 22 MB, or 22,000,000 bytes, as
  [Request bodies](access-and-security.md#request-bodies) says.
- Reason: base64 text is a third larger than the raw bytes, so a JSON
  body with 20 MiB of images needs about 28 MB. Raw parts pass on to
  OpenAI with no decode.
- A sandbox upload as JSON with base64 images was rejected, because it
  needs about 28 MB. A smaller limit for the reference images was
  rejected, because each call could then carry fewer or smaller photos.

## The stream

- The paid request is the request to OpenAI that makes the image. Before
  the Worker starts it, the Worker runs each check that needs no image
  byte (image decision 4). These are the checks of the `request` part,
  the workspace token, the calling turn, the sender, and the image login.
  For a ChatGPT sign-in, they also include the account check, a renewal
  that it needs, and the routing.
- So no byte of a reference image goes to OpenAI before these checks
  pass. The Worker then passes the bytes of each reference image on to
  OpenAI as they arrive, in the form that [The upstream](#the-upstream)
  gives for the login.
- While the parts pass, the Worker checks their order, their count, their
  total size, and the signature of each file.
- When a check fails after the paid request started, the Worker aborts
  that request before its end. The same holds for a body that passes its
  limit. OpenAI then gets no complete request, so it makes no image, and
  the login pays for nothing.
- A failed check gets HTTP 400 with `invalid_input`. A body above its
  limit gets HTTP 413 with `body_too_large`, as
  [Request bodies](access-and-security.md#request-bodies) says.
- The Worker does not wait for the whole body before it sends the images
  on. It keeps no copy of a reference image. So the Worker cannot send an
  upload to OpenAI a second time.
- Reason: an isolate has 128 MB for all of its requests. A call that
  streams holds only a small part of its images at a time, so calls at the
  same time do not fill that memory.
- A cap on the calls at the same time, and a byte budget for each
  isolate, were rejected. Each refuses a call when the isolate is busy, so
  a call could fail because of other calls.
- A stream with a copy in storage for a second attempt was rejected,
  because the Worker then keeps a copy of the images.

## Renewal during a call

These rules hold for an image login that is a ChatGPT sign-in. The
account check is the request `GET /backend-api/wham/accounts/check` on
`chatgpt.com`. With it, the Worker finds the workspace backend that
OpenAI selects for the sign-in.

- When the account check refuses the login with HTTP 401, the Worker
  renews the login and asks the account check once more.
- When the account check also refuses the renewed login, the Worker marks
  the sign-in as unusable, until the member signs in again (image
  decision 5). The call gets HTTP 403 with `image_login_refused`.
- The Worker marks the sign-in only while the refused login is still the
  stored login and no renewal runs. Otherwise, the call gets HTTP 502
  with `image_upstream_unavailable`, and a new call can succeed.
- The resend marker is `resend: true` in the `request` part. When the
  paid request of a call without the marker gets HTTP 401, the Worker
  ends that request, renews the login, and answers HTTP 409 with
  `image_login_renewed` (image decision 4). OpenAI made no image, so the
  login paid for nothing.
- The tool then sends the same call once more, with the same reference
  images and with the resend marker. The tool sends at most one resend
  for each call. It gives each error of the resend to the agent.
- Reason: the Worker keeps no copy of the upload, as
  [The stream](#the-stream) says. So only the tool can send it again.
- When the paid request of a call with the marker gets HTTP 401, the call
  gets HTTP 403 with `image_login_refused`. The Worker starts no new
  renewal, and it saves no sign-out.
- Reason: a second renewal does not help when the image route refuses a
  login that the Worker just renewed. A renewal and a 409 for each 401
  were rejected, because each new call would then renew the login twice
  and upload the images twice. One renewal for each turn, as the model
  gateway has, was rejected, because one call would then block the
  renewal of the next call.
- The Worker accepts the marker as it is. Reason: a false marker only
  skips a renewal, and it changes no login state.
- A refusal by an image route alone never marks the sign-in as unusable.
  When an image route refuses the login with another status, such as
  HTTP 403, the call gets HTTP 403 with `image_login_refused`, and the
  state of the login does not change.
- Reason: an image route can refuse a sign-in that chat still accepts. A
  sign-out after a second 401 from an image route was rejected, because
  an image-only refusal would then sign the member out of chat too.
- A refused renewal still marks the sign-in as unusable, as
  [Agent logins](tokens-and-secrets.md#agent-logins) says. The call then
  gets HTTP 403 with `image_login_refused`.
