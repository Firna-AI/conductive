import type { InstaboxControl } from '../../worker/sandbox/instabox/control'
import { CheckError, integer } from '../live-input'
import {
  bootId,
  command,
  commandResult,
  HOME,
  type LiveSandbox,
  probe,
  sleep,
} from './live-command'
import {
  backstopPause,
  PAUSE_GAP_MS,
  resumeAtOnce,
  startTicker,
} from './live-lifecycle'
import { rawMachine } from './live-provider'
import { type Facts, progress } from './live-report'

const TICKS = `${HOME}/cnd-live-ticks`

/** The guest clock minus the local clock, and minus the clock of the API. */
async function clockSample(
  provider: LiveSandbox,
  control: InstaboxControl,
  id: string,
  atSeconds: number,
) {
  const before = Date.now()
  const output = await command(
    provider,
    id,
    "/usr/bin/python3 -c 'import time; print(time.time_ns() // 1000000)'",
  )
  const after = Date.now()
  const guest = integer(Number(output.trim().split('\n').at(-1)))
  const api = await rawMachine(control, id)
  return {
    atSeconds,
    skewMs: Math.round(guest - (before + after) / 2),
    halfRoundTripMs: Math.round((after - before) / 2),
    apiSkewMs: api.apiTime === null ? null : guest - api.apiTime,
  }
}

export async function memoryPause(
  provider: LiveSandbox,
  control: InstaboxControl,
  id: string,
  facts: Facts,
  pauseMinutes: number,
): Promise<void> {
  facts.skewBefore = await clockSample(provider, control, id, 0)
  const ticker = await startTicker(provider, id, TICKS)
  const before = await bootId(provider, id)
  const paused = await backstopPause(provider, control, id, facts)
  progress(`waiting ${pauseMinutes} min in the memory pause`)
  await sleep(pauseMinutes * 60_000)
  const asked = Date.now()
  facts.localPauseMs = asked - paused
  await resumeAtOnce(provider, id, { CONDUCTIVE_LIVE_PROBE: 'memory' }, facts)
  facts.resumeMs = Date.now() - asked
  const resumedAt = Date.now()
  facts.processesPreserved = (
    await rawMachine(control, id)
  ).facts.processesPreserved
  facts.memoryKept = (await bootId(provider, id)) === before
  facts.tickerRunning = (
    await provider.getCommandStatus(id, ticker, {
      stdoutOffset: 0,
      stderrOffset: 0,
    })
  ).running
  const samples = []
  for (const at of [0, 30, 60, 120]) {
    await sleep(Math.max(0, resumedAt + at * 1000 - Date.now()))
    samples.push(await clockSample(provider, control, id, at))
  }
  facts.skewAfterResume = samples
  const ntp = await commandResult(
    provider,
    id,
    'timedatectl show -p NTPSynchronized --value',
  )
  facts.ntpSynchronized = ntp?.stdout.trim() === 'yes'
  const ticks = await probe(provider, id, 'ticks', [
    TICKS,
    String(PAUSE_GAP_MS),
  ])
  facts.ticks = ticks
  if (typeof ticks.lastGapMs === 'number')
    facts.guestGapMinusLocalPauseMs = ticks.lastGapMs - (asked - paused)
  if (
    facts.processesPreserved !== true ||
    facts.memoryKept !== true ||
    facts.tickerRunning !== true
  )
    throw new CheckError('The memory pause did not keep the programs.')
}
