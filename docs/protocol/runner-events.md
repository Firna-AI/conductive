# Agent runner: events and refusals

Status: the rules of the route `/v1/agent-runner` on this page are not built yet. [Milestone 8](../../plans/shared-agent-runner.md#milestone-8-worker-receiver-on-the-new-route) builds them.

This doc holds the requirements and the decisions in force for the
numbered events of the [agent runner](agent-runner.md): their limits, the
data of a turn end, and the refusal of an event. The rules hold on both
runner routes, unless a rule names one route, as
[Runner versions](version-pins.md#runner-versions) says. The terms are
those of the [architecture doc](../architecture.md#terms). A decision
number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says.

## Event limits

- A complete numbered runner event envelope holds at most 1 MiB, or
  1,048,576 bytes, of compact UTF-8 JSON (decision 76).
- The limit measures `JSON.stringify` of the complete runner event envelope.
  It includes the stream ID, event number, timestamp, payload, escapes, and delimiters.
- The limit excludes WebSocket framing and the workspace storage wrapper.
  Reason: the remaining storage value budget holds that wrapper.
- Each tool detail holds at most 64 KiB, or 65,536 bytes, of serialized UTF-8 JSON.
  The count includes its surrounding quotes and JSON escapes.
- The longest detail prefix that fits that limit stays.
  Lone UTF-16 surrogates become U+FFFD before the count and the cut.
- On `/v1/runner`, a runner that supports complete tool details says so in
  its `hello`. When the `welcome` of the workspace accepts them, the runner
  sends the complete source of each detail, with no cut.
- Otherwise the runner keeps the prefix before it sends the event, as an
  older runner does.
  [Tool detail secrets](tool-detail-secrets.md#older-runners-and-fallback-connections)
  gives the risk of that cut.
- On `/v1/agent-runner`, the runner always sends the complete source of
  each detail, up to the detail limit of the shared protocol, as
  [Limits](https://github.com/Firna-AI/agent-runner/blob/28ad3d809769ef96014f0bc1c6177854af1fd808/docs/protocol.md#limits)
  of `Firna-AI/agent-runner` says. The workspace joins its parts, hides
  each exact copy of a secret value, and then keeps the prefix above, as
  for complete tool details.
- Reason: the filter of the workspace then runs before the cut of the
  workspace, and the chat keeps the same limit on both routes. The cut of
  the shared runner lies far past the prefix that the workspace keeps.
- With complete tool details, the Durable Object hides each exact copy of a
  secret value in the complete source before it keeps the prefix, as
  [Secrets that users enter](tokens-and-secrets.md#secrets-that-users-enter)
  and [The exact-copy filter](secret-requests.md#the-exact-copy-filter) say.
  So its cut never splits such a copy.
- Reason: a cut before that filter can leave the start of a secret value,
  and the filter cannot match a part of a value.
- When the runner sends a complete source in private parts, each part fits
  the envelope limit above.
- A dropped connection, or a restart of the runner or of the Durable Object,
  loses no part. A resent part changes nothing.
- A failed save in the runner never loses only some parts of a source.
- No part reaches a browser or the stored chat. The tool update shows once,
  after its last part.
- A refused part follows the refusal rules below, but its marker names
  `tool.updated` as its event type. No text of its source shows.
- Reason: an older copy of the app cannot read a marker with an unknown type.
- A prefix never splits a Unicode code point.
  The omitted detail count measures source UTF-8 bytes before JSON escaping.
- The count applies to the complete source detail of that tool update.
  It does not add the counts of previous updates.
- A null detail stays null and has an omitted count of zero.
  A complete detail also has an omitted count of zero.
- A detail has no inserted omission notice. Its count carries that information.
- An end-of-turn file list keeps a prefix of at most 200 unique-path entries.
  Its serialized UTF-8 JSON array also holds at most 256 KiB, or 262,144 bytes.
- That byte count includes brackets, commas, and escapes.
  Each entry stays whole. The omitted file count equals the full count minus the kept count.
- Both omission counts are non-negative safe integers.
  Reason: bounded excerpts keep tool output and turn summaries within the event budget.

## Turn ends

- A `turn.completed` event carries `filesUnavailable: true` when the runner
  cannot tell which files the turn changed (decision 109). Examples are a
  failed read of the repository, and a restart that ends a started turn.
- With the mark, `files` is empty and `omittedFileCount` is 0. These values
  then mean an unknown list. Without the mark, the same values mean that
  the turn changed no files.
- The mark never changes the state of the end, `finished` or `stopped`.
- A `turn.completed` event of a turn with fast mode on carries its speed
  when known, with the cause of a standard speed, as
  [The speed of a turn](fast-mode.md#the-speed-of-a-turn) says. The speed
  never changes the state of the end either.

## Refusals

- A permanent refusal has one of three reasons: too large, invalid, or turn not active.
  The workspace stores one small refusal marker before it confirms that runner event.
- The marker names the runner stream, runner event number, event type, and reason.
  An invalid discriminator uses `unknown` as its type.
- A marker includes verified session and turn IDs, or null when no verified context exists.
  It never copies the refused payload.
- The marker belongs only to workspace chat events. The runner cannot send it.
- A confirmed marker advances the runner cursor and removes that event from its outbox.
  A duplicate produces no second marker and no second chat line.
- Reason: one bad event must not stop all later events (decision 76).
- A refused end-of-turn event still ends its active turn.
  The marker shows that the terminal data was lost.
- Turn not active means that the event names a turn that never started (decision 104).
  The workspace stores each valid late event of a turn that started and has ended, in that turn.
- A late event never reopens its turn or changes its end.
  The active turn of its session stays the same.
- The chat shows that turn as ended. A tool that was running in it shows as stopped.
- Reason: after a resume, the runner sends the unconfirmed events of an ended turn again.
  A refusal of these events was rejected, because it lost real agent text.
- A storage or network failure closes the connection without a confirmation.
  It remains retryable. It never becomes a permanent refusal.
  Saved data that the workspace can read but that is damaged is not a
  storage failure, as [Changes deltas](changes-deltas.md#checks-and-repairs) says.
