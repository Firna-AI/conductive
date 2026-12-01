import { requireFeatureResult } from '../features/result'
import { WORKSPACE_ID } from './harness.test-support'
import type { WatchFixture } from './session-watch.test-support'

export async function scheduleCallerWakeUp(
  f: WatchFixture,
  at = f.clock.now(),
) {
  const { wakeUp } = requireFeatureResult(
    await f.actor.rpc.scheduleAgentWakeUp(
      f.org.id,
      WORKSPACE_ID,
      f.calling.turnId,
      { at, text: 'Check the result' },
      f.clock.now(),
    ),
  )
  return wakeUp
}

export async function firedWakeUp(f: WatchFixture, id: string) {
  for (const { event } of (await f.history(f.source.id)).events)
    if (event.type === 'session.wake-up-fired' && event.wakeUpId === id)
      return event
  throw new Error('The wake-up did not fire.')
}
