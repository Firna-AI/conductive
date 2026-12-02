import type { Session } from '../shared/generated/Session'
import type { SessionWatchEndState } from '../shared/generated/SessionWatchEndState'
import type { SessionWatchNotice } from '../shared/generated/SessionWatchNotice'
import type { ToolCall } from '../shared/generated/ToolCall'
import type { UserMessage } from '../shared/generated/UserMessage'
import type { ChatEvent } from '../shared/chat-events'
import { FAKE_IDS, FAKE_TIME } from './fixtures/core'
import {
  debounce,
  linkOf,
  otherSession,
  recordedWaits,
  wakeMessageId,
  wakeNotice,
  type RecordedWaitScenario,
} from './recorded-watches'

/**
 * The recorded chats of the session that a watched turn wakes, and of the
 * session while its watches wait.
 */
export type RecordedWakeScenario =
  | 'wake-finished'
  | 'wake-failed'
  | 'wake-stopped'
  | 'wake-other-workspace'
  | 'wake-during-turn'
  | RecordedWaitScenario

const at = (turnId: string) => ({ sessionId: FAKE_IDS.session, turnId })

/** A tool call of a turn, done unless `state` says otherwise. */
function call(
  turnId: string,
  kind: ToolCall['kind'],
  id: string,
  target: string,
  state: ToolCall['state'] = 'done',
): ChatEvent {
  const tool = { id, kind, target, detail: null, omittedDetailBytes: 0, state }
  return { ...at(turnId), type: 'tool.updated', tool }
}

function answered(
  turnId: string,
  messageId: string,
  text: string,
  userMessageIds: readonly string[],
): ChatEvent {
  return {
    ...at(turnId),
    type: 'assistant.completed',
    messageId,
    text,
    userMessageIds,
  }
}

function finished(
  turnId: string,
  durationMs: number,
  userMessageIds: readonly string[],
): ChatEvent {
  return {
    ...at(turnId),
    type: 'turn.completed',
    state: 'finished',
    durationMs,
    files: [],
    omittedFileCount: 0,
    userMessageIds,
  }
}

/**
 * The recorded chats of a session that gave work to another session with a
 * workspace tool, watched the turn of that session, and ended its reply.
 * The end of the watched turn wakes the session with a line of the app,
 * whose hidden message starts a new turn or joins the turn that runs. Each
 * chat follows the finished turn of `history`, as the mockups draw them at
 * `app/chat/wakes`. The chats of a wait end before the wake, and the record
 * of the session lists their watches, as `recordedWaits` gives them.
 * `message` is the first message of the session, and `session` its record.
 */
export function recordedWakes(
  history: readonly ChatEvent[],
  message: UserMessage,
  session: Session,
): Readonly<Record<RecordedWakeScenario, readonly ChatEvent[]>> {
  const asked = (id: string, text: string): ChatEvent => ({
    type: 'message.accepted',
    message: { ...message, id, text },
  })
  const started = (
    turnId: string,
    messageIds: readonly string[],
  ): ChatEvent => ({
    ...at(turnId),
    type: 'turn.started',
    senderId: message.sender.id,
    choice: message.choice,
    startedAt: FAKE_TIME,
    messageIds,
  })
  /** A turn that gives out work, watches it, and ends. `more` adds calls. */
  const handOff = (
    ask: string,
    tool: string,
    answer: string,
    more: readonly ChatEvent[] = [],
  ) => [
    asked('hand-off', ask),
    started('turn-2', ['hand-off']),
    call('turn-2', 'run', 'hand-out', tool),
    call('turn-2', 'run', 'watch-turn', 'conductive sessions watch'),
    ...more,
    answered('turn-2', 'handed-off', answer, ['hand-off']),
    finished('turn-2', 18_000, ['hand-off']),
  ]
  const toDebounce = handOff(
    'Give the debounce of the address lookups to a new session. When its turn ends, check its work.',
    'conductive sessions create',
    `I started ${linkOf(debounce)} with the debounce. This session goes on when its turn ends.`,
  )
  /** The hand-off to the debounce and to the session of another workspace. */
  const toBoth = handOff(
    'Give the debounce of the address lookups to a new session, and ask the session of Fix flaky cart test to fill a restored address with `setAddress`. When their turns end, check their work.',
    'conductive sessions create',
    `I started ${linkOf(debounce)} with the debounce, and I asked ${linkOf(otherSession)} to fill a restored address with \`setAddress\`. This session goes on when each turn ends.`,
    [
      call('turn-2', 'run', 'send-cart', 'conductive sessions send'),
      call('turn-2', 'run', 'watch-cart', 'conductive sessions watch'),
    ],
  )
  /** A turn that Cal starts after the hand-off, which still runs. */
  const postcode = [
    asked('postcode-ask', 'Add a test for an address without a postcode.'),
    started('turn-3', ['postcode-ask']),
    call('turn-3', 'edit', 'edit-test', 'tests/checkout/address.test.ts'),
    call('turn-3', 'run', 'postcode-test', 'npm test -- checkout'),
  ]
  /**
   * The record that the Worker sends when the turn of Cal starts while the
   * watch waits: it names that turn and the watch. The record of a session
   * list holds event number 0, before the turns of the chat, so only a
   * record at its place in the chat can name a turn after the first.
   */
  const runningRecord: ChatEvent = {
    type: 'session.updated',
    session: {
      ...session,
      activeTurnId: 'turn-3',
      activeTurnStartedAt: FAKE_TIME,
      waitingWatches: recordedWaits['wake-waiting-during-turn'].watches,
    },
  }
  const read = (state: ToolCall['state']) =>
    call('turn-3', 'run', 'read-session', 'conductive sessions read', state)
  /** A wake whose hidden message starts a new turn, which reads the session. */
  const wakes = (notice: SessionWatchNotice): ChatEvent[] => [
    notice,
    started('turn-3', [notice.messageId]),
  ]
  const debounceWake = (state: SessionWatchEndState) =>
    wakeNotice('debounce-watch', 'turn-3', state)
  return {
    'wake-finished': [
      ...history,
      ...toDebounce,
      ...wakes(debounceWake('finished')),
      read('running'),
    ],
    'wake-failed': [
      ...history,
      ...toDebounce,
      ...wakes(debounceWake('failed')),
      read('done'),
      answered(
        'turn-3',
        'failed-answer',
        `The turn of ${linkOf(debounce)} failed before it changed a file, because Claude was overloaded. Should I send it the task again?`,
        [wakeMessageId('debounce-watch')],
      ),
      finished('turn-3', 11_000, [wakeMessageId('debounce-watch')]),
    ],
    'wake-stopped': [
      ...history,
      ...toDebounce,
      ...wakes(debounceWake('stopped')),
      read('running'),
    ],
    'wake-other-workspace': [
      ...history,
      ...handOff(
        'Ask the session of Fix flaky cart test to fill a restored address with `setAddress`, and to wait for the checks of its branch. When its turn ends, check its work.',
        'conductive sessions send',
        `I asked ${linkOf(otherSession)} to fill a restored address with \`setAddress\` and to wait for the checks of its branch. This session goes on when its turn ends.`,
      ),
      ...wakes(
        wakeNotice(
          'cart-watch',
          'turn-3',
          'finished',
          otherSession,
          'background_work_limit',
        ),
      ),
      read('running'),
    ],
    'wake-during-turn': [
      ...history,
      ...toDebounce,
      ...postcode,
      debounceWake('finished'),
      {
        ...at('turn-3'),
        type: 'message.sent',
        messageId: wakeMessageId('debounce-watch'),
      },
      read('running'),
    ],
    'wake-waiting': [...history, ...toDebounce],
    'wake-waiting-two': [...history, ...toBoth],
    'wake-waiting-during-turn': [
      ...history,
      ...toDebounce,
      ...postcode,
      runningRecord,
    ],
  }
}
