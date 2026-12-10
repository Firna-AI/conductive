import type { SandboxProvider } from '../../worker/sandbox/provider'
import type { InstaboxControl } from '../../worker/sandbox/instabox/control'
import { CheckError } from '../live-input'
import {
  HOME,
  type LiveSandbox,
  probe,
  retrying,
  sleep,
  TTL_SECONDS,
  waitState,
} from './live-command'
import {
  backstopPause,
  PAUSE_GAP_MS,
  resumeAtOnce,
  startTicker,
} from './live-lifecycle'
import { attempt, type Facts } from './live-report'

/**
 * A cold boot of a machine that holds memory: a memory resume, then a cold
 * stop and a start. The old programs can run from the start of the resume to
 * the end of the stop, which bounds the window from the host. When the guest
 * clock moves over the pause, the tick file also shows how long they ran.
 */
export async function coldFromMemory(
  provider: LiveSandbox & Pick<SandboxProvider, 'stop'>,
  control: InstaboxControl,
  id: string,
  facts: Facts,
): Promise<void> {
  const ticks = `${HOME}/cnd-live-ticks-cold`
  const ticker = await startTicker(provider, id, ticks)
  await backstopPause(provider, control, id, facts)
  // A pause longer than the gap that the tick reader looks for.
  await sleep(PAUSE_GAP_MS + 10_000)
  const env = { CONDUCTIVE_LIVE_PROBE: 'cold-from-memory' }
  let started = Date.now()
  await resumeAtOnce(provider, id, env, facts)
  const resumeMs = Date.now() - started
  started = Date.now()
  await retrying(() => provider.stop(id, 'cold'))
  await waitState(provider, id, 'archived')
  const stopMs = Date.now() - started
  facts.memoryResumeMs = resumeMs
  facts.coldStopMs = stopMs
  facts.oldProgramsBoundMs = resumeMs + stopMs
  started = Date.now()
  await retrying(() => provider.resume(id, env, TTL_SECONDS, 'cold'))
  await waitState(provider, id, 'ready')
  facts.coldResumeMs = Date.now() - started
  const read = await probe(provider, id, 'ticks', [ticks, String(PAUSE_GAP_MS)])
  facts.ticks = read
  facts.guestClockGap = read.pauses !== 0
  facts.oldProgramsRanMs =
    typeof read.runAfterGapMs === 'number' ? read.runAfterGapMs : null
  facts.ticker = await attempt(
    async () =>
      (
        await provider.getCommandStatus(id, ticker, {
          stdoutOffset: 0,
          stderrOffset: 0,
        })
      ).state,
  )
  if (facts.ticker !== 'lost')
    throw new CheckError('The cold boot from memory checks failed.')
}
