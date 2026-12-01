# Wake-up key code

These files belong to the [chat backend](README.md#wake-ups).

- [session-wake-ups.ts](session-wake-ups.ts) owns the queue work for
  schedule, tool cancel, delivery, and the alarm.
- [session-wake-up-records.ts](session-wake-up-records.ts) keeps the
  pending, repeat, message, and resume indexes. It saves the setter's turn
  with the pending record. The fired record keeps the message ID, setter,
  and answer state after the resume receipt goes.
- [session-wake-up-delivery.ts](session-wake-up-delivery.ts) checks the
  org and records the fired message or the cause that ended the wake-up.
  A wake-up reopens a closed session through
  [session-management.ts](session-management.ts). The reopen, message,
  and resume receipt commit together.
- [wake-admission.ts](wake-admission.ts),
  [wake-message.ts](wake-message.ts), and [wake-resume.ts](wake-resume.ts)
  share the access check, hidden message write, and computer resume with
  session watches. Scheduled wake-ups use the setter as the message sender.
- [runner-command-preparation.ts](runner-command-preparation.ts) checks
  the setter before dispatch. [session-wake-up-resume.ts](session-wake-up-resume.ts)
  ends the wake-up if access fails. If the refused command starts a turn,
  the Worker stops that turn and waits for the runner's end if it sent the
  command. [turn-completion.ts](turn-completion.ts) checks which wake-ups
  still need an answer and can move. At a confirmed computer stop it
  restores the moved wake-ups' resume records. [continuation.ts](continuation.ts)
  keeps each moved wake-up in a turn with the setter's rights.
- [turn-events.ts](turn-events.ts) records answers before ending a turn or
  releasing a replacement. [replayed-wake-up-answer.ts](replayed-wake-up-answer.ts)
  removes a wake-up from its replacement when the old runner answer arrives.
- [stop-request.ts](stop-request.ts) removes the pending wake-ups of the
  stopped turn. It adds their IDs to the Stop event in the same transaction.
- [session-wake-up-route.ts](session-wake-up-route.ts) reads the browser
  snapshot and authorizes a member cancel through the chat gate.
  [session-wake-up-cancel.ts](session-wake-up-cancel.ts) commits the end
  line for either cancel source.
- [session-wake-up-repair.ts](session-wake-up-repair.ts) repairs sources
  of restored orgs in batches. It keeps a cursor in the repair receiver.
  The workspace object keeps the wake-ups and their due times.
- [read-wake-up.ts](../../src/chat/api/read-wake-up.ts) reads the browser
  replies and events. [wake-up-markdown.ts](../../src/shared/transcript/wake-up-markdown.ts)
  uses the shared [wake-up text](../../src/ui/components/chat/wakeUpCopy.ts)
  for the copy and the tool transcript.
