import { randomUUID } from 'node:crypto'

import type { SandboxProvider } from '../../worker/sandbox/provider'
import type { InstaboxControl } from '../../worker/sandbox/instabox/control'
import { CheckError } from '../live-input'
import {
  bootId,
  HOME,
  type LiveSandbox,
  probe,
  retrying,
  TTL_SECONDS,
  waitFor,
  waitState,
} from './live-command'
import { backstopPause, PAUSE_GAP_MS, startTicker } from './live-lifecycle'
import { rawMachine } from './live-provider'
import { attempt, type Facts } from './live-report'

/**
 * A cold stop of a paused machine with no memory resume: the stop route with
 * `discardMemory`. A fresh tick file shows whether the old programs ran.
 */
export async function discardMemory(
  provider: LiveSandbox & Pick<SandboxProvider, 'stop'>,
  control: InstaboxControl,
  id: string,
  facts: Facts,
): Promise<void> {
  const ticks = `${HOME}/cnd-live-ticks-discard`
  const ticker = await startTicker(provider, id, ticks)
  const before = await bootId(provider, id)
  await backstopPause(provider, control, id, facts)
  let started = Date.now()
  await waitFor(
    async () =>
      (await rawMachine(control, id)).facts.storageSynced === true
        ? true
        : null,
    'the upload of the saved memory',
    10 * 60_000,
  )
  facts.syncedAfterMs = Date.now() - started
  started = Date.now()
  await retrying(() =>
    control.json(
      { operation: 'stopMachine', machineId: id },
      { body: { discardMemory: true }, idempotencyKey: randomUUID() },
    ),
  )
  await waitFor(
    async () =>
      (await rawMachine(control, id)).facts.state === 'stopped' ? true : null,
    'the stop that discards memory',
    10 * 60_000,
  )
  facts.discardStopMs = Date.now() - started
  started = Date.now()
  await retrying(() =>
    provider.resume(
      id,
      { CONDUCTIVE_LIVE_PROBE: 'discard' },
      TTL_SECONDS,
      'cold',
    ),
  )
  await waitState(provider, id, 'ready')
  facts.coldResumeMs = Date.now() - started
  facts.processesPreserved = (
    await rawMachine(control, id)
  ).facts.processesPreserved
  facts.coldBoot = (await bootId(provider, id)) !== before
  const read = await probe(provider, id, 'ticks', [ticks, String(PAUSE_GAP_MS)])
  facts.ticks = read
  facts.ticksAfterPause = read.pauses === 0 ? 0 : read.ticksAfterGap
  facts.ticker = await attempt(
    async () =>
      (
        await provider.getCommandStatus(id, ticker, {
          stdoutOffset: 0,
          stderrOffset: 0,
        })
      ).state,
  )
  if (
    facts.coldBoot !== true ||
    facts.ticker !== 'lost' ||
    facts.ticksAfterPause !== 0
  )
    throw new CheckError('The stop that discards memory checks failed.')
}
