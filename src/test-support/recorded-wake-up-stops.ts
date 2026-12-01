import type { ChatEvent } from '../shared/chat-events'
import type { TurnStopRequester } from '../shared/generated/TurnStopRequester'
import type { UserMessage } from '../shared/generated/UserMessage'
import { wakeUpTexts } from '../../docs/mockups/src/fixtures/wakeUps'
import { FAKE_IDS } from './fixtures/core'
import { answered, call } from './recorded-wakes'
import {
  run,
  settingCalls,
  wakeUpSteps,
  wakeUpTimes,
} from './recorded-wake-ups'

/** The recorded chats of a Stop that cancelled the wake-ups of its turn. */
export type RecordedWakeUpStopScenario =
  | 'wake-up-stop'
  | 'wake-up-stop-one'
  | 'wake-up-stop-from'
  | 'wake-up-stop-left'

/** The turn that the Stop ends, in the first session. */
const turn = { sessionId: FAKE_IDS.session, turnId: 'turn-3' }

/** The wake-ups that the stopped turn sets to run the suite again. */
const again = [
  ['staging-reset', wakeUpTimes.afterMidnight, wakeUpTexts.staging],
  ['staging-early', wakeUpTimes.tomorrowEarly, wakeUpTexts.staging],
] as const

/** The answer of the stopped turn after it set `count` wake-ups. */
function plan(count: number): string {
  const set =
    count === 1
      ? 'I set a wake-up to run the suite again at 00:30 UTC.'
      : 'I set two wake-ups to run the suite again, at 00:30 and at 06:00 UTC.'
  return `The staging provider limits our requests until it resets at midnight UTC, so 12 tests failed. ${set} Meanwhile I record the answers of the provider into the test fixtures.`
}

/**
 * The recorded chats of a Stop in the first session, as the mockups draw
 * them at `app/chat/wake-ups/stop`. After `history`, an earlier turn set
 * the wake-up of the checks, which stays pending. Then a turn ran the
 * end-to-end suite against the staging provider, set wake-ups to run it
 * again, and went on until a Stop cancelled them. Its Stop comes from the
 * sender of `message`, the first message of the session, from the agent
 * of the second session, or from a member who left the org.
 */
export function recordedWakeUpStops(
  history: readonly ChatEvent[],
  message: UserMessage,
): Readonly<Record<RecordedWakeUpStopScenario, readonly ChatEvent[]>> {
  const { asked, started, setting } = wakeUpSteps(history, message)
  const checks = setting(
    'The checks of #482 take a while. Check them tomorrow at 9 London time, and fix any failure.',
    [['checks', wakeUpTimes.tomorrow, wakeUpTexts.checks]],
    'I set a wake-up for tomorrow at 09:00 London time. Then I read the checks of #482 and fix any failure.',
  )
  const stopped = (
    requester: TurnStopRequester,
    wakeUps: readonly (typeof again)[number][] = again,
  ): ChatEvent[] => [
    ...checks,
    asked(
      'staging-ask',
      'Run the end-to-end suite of checkout against the staging address provider.',
    ),
    started(turn.turnId, ['staging-ask']),
    run(
      turn.turnId,
      'staging-e2e',
      'npm run e2e -- checkout --provider=staging',
    ),
    ...settingCalls(turn.turnId, wakeUps),
    answered(turn.turnId, 'staging-plan', plan(wakeUps.length), [
      'staging-ask',
    ]),
    call(
      turn.turnId,
      'edit',
      'staging-record',
      'tests/fixtures/provider-recording.json',
      'stopped',
    ),
    {
      ...turn,
      type: 'turn.stop-requested',
      ...requester,
      cancelledWakeUpIds: wakeUps.map(([id]) => id),
    },
    {
      ...turn,
      type: 'turn.completed',
      state: 'stopped',
      durationMs: 161_000,
      files: [],
      omittedFileCount: 0,
      userMessageIds: ['staging-ask'],
    },
  ]
  const member = { requestedById: message.sender.id }
  return {
    'wake-up-stop': stopped(member),
    'wake-up-stop-one': stopped(member, again.slice(0, 1)),
    'wake-up-stop-from': stopped({
      requestedBySession: {
        workspaceId: FAKE_IDS.workspace,
        sessionId: 'debounce',
      },
    }),
    'wake-up-stop-left': stopped({ requestedById: 'former-member' }),
  }
}
