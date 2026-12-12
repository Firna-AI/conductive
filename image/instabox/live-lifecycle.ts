import { ProviderError } from '../../worker/sandbox/errors'
import type { SandboxProvider } from '../../worker/sandbox/provider'
import type { InstaboxControl } from '../../worker/sandbox/instabox/control'
import { CheckError } from '../live-input'
import { hostLabel } from './live-basics'
import {
  bootId,
  type LiveSandbox,
  probe,
  retrying,
  sleep,
  TTL_SECONDS,
  upload,
  waitFor,
  waitState,
} from './live-command'
import { rawMachine } from './live-provider'
import { relayListening } from './live-preview'
import { attempt, type Facts } from './live-report'

/** A pause gap in the tick file. Ticks come every 200 ms otherwise. */
export const PAUSE_GAP_MS = 20_000
type CycleSandbox = LiveSandbox & Pick<SandboxProvider, 'stop'>

const tickerSource = (path: string) => `import os, time
with open(${JSON.stringify(path)}, 'a') as ticks:
    while True:
        ticks.write('%d\\n' % time.time_ns())
        ticks.flush()
        os.fsync(ticks.fileno())
        time.sleep(0.2)
`

/** A program that keeps writing the guest time, to see when it runs. */
export async function startTicker(
  provider: LiveSandbox,
  id: string,
  ticks: string,
): Promise<number> {
  const name = `ticker-${ticks.split('/').at(-1) ?? 'ticks'}.py`
  const path = await upload(provider, id, name, tickerSource(ticks))
  return (await provider.startCommand(id, `exec /usr/bin/python3 ${path}`))
    .processId
}

async function notesGone(provider: LiveSandbox, id: string, facts: Facts) {
  const started = Date.now()
  facts.notesAtFirstRead = (await probe(provider, id, 'notes')).notes
  facts.notesAbsent = await attempt(() =>
    waitFor(
      async () => {
        const notes = (await probe(provider, id, 'notes')).notes
        return Array.isArray(notes) && notes.length === 0 ? true : null
      },
      'the removal of the provider notes',
      30_000,
    ),
  )
  facts.notesGoneAfterMs = Date.now() - started
}

export async function coldCycle(
  provider: CycleSandbox,
  control: InstaboxControl,
  id: string,
  facts: Facts,
): Promise<void> {
  const before = await bootId(provider, id)
  const job = await provider.startCommand(
    id,
    "exec /usr/bin/python3 -c 'import signal; signal.pause()'",
  )
  let started = Date.now()
  await retrying(() => provider.stop(id, 'cold'))
  await waitState(provider, id, 'archived')
  facts.stopMs = Date.now() - started
  started = Date.now()
  await retrying(() =>
    provider.resume(
      id,
      { CONDUCTIVE_LIVE_PROBE: 'resumed' },
      TTL_SECONDS,
      'cold',
    ),
  )
  await waitState(provider, id, 'ready')
  facts.resumeMs = Date.now() - started
  facts.processesPreserved = (
    await rawMachine(control, id)
  ).facts.processesPreserved
  facts.coldBoot = (await bootId(provider, id)) !== before
  facts.oldJob = await attempt(
    async () =>
      (
        await provider.getCommandStatus(id, job.processId, {
          stdoutOffset: 0,
          stderrOffset: 0,
        })
      ).state,
  )
  const env = await probe(provider, id, 'environment', [
    'resumed',
    hostLabel(id),
  ])
  facts.envCurrent = env.envCurrent
  facts.relayListening = await relayListening(provider, id)
  await notesGone(provider, id, facts)
  if (
    facts.coldBoot !== true ||
    facts.oldJob !== 'lost' ||
    facts.envCurrent !== true ||
    facts.relayListening !== true ||
    facts.notesAbsent !== true
  )
    throw new CheckError('The cold stop and resume checks failed.')
}

/** Sets the backstop to one minute and waits for its pause. */
export async function backstopPause(
  provider: LiveSandbox,
  control: InstaboxControl,
  id: string,
  facts: Facts,
): Promise<number> {
  const asked = Date.now()
  await retrying(() => provider.setAutoStop(id, 60))
  const limit = await rawMachine(control, id)
  facts.maxRunMinutes = limit.facts.maxRunMinutes
  facts.runStartedAt = limit.facts.runStartedAt
  await waitState(provider, id, 'archived', 15 * 60_000)
  const paused = Date.now()
  facts.secondsToPause = Math.round((paused - asked) / 1000)
  const raw = (await rawMachine(control, id)).facts
  facts.pausedState = raw.state
  facts.cooldownUntil = raw.cooldownUntil
  facts.cooldownReason = raw.cooldownReason
  facts.autoSuspendedAt = raw.autoSuspendedAt
  const start = limit.facts.runStartedAt
  if (start !== null && limit.facts.maxRunMinutes !== null)
    facts.pauseLateBySeconds = Math.round(
      (paused - Date.parse(start) - limit.facts.maxRunMinutes * 60_000) / 1000,
    )
  return paused
}

/** A resume right after a pause, which notes a cooldown if Instabox has one. */
export async function resumeAtOnce(
  provider: LiveSandbox,
  id: string,
  env: Record<string, string>,
  facts: Facts,
): Promise<void> {
  try {
    await provider.resume(id, env, TTL_SECONDS, 'memory')
    facts.cooldown = false
  } catch (error) {
    if (!(
      error instanceof ProviderError &&
      error.providerCode === 'machine_cooldown'
    ))
      throw error
    facts.cooldown = true
    facts.cooldownRetryAfterSeconds = error.retryAfterSeconds
    await sleep(Math.min(1_800, error.retryAfterSeconds ?? 60) * 1000)
    await retrying(() => provider.resume(id, env, TTL_SECONDS, 'memory'))
  }
  await waitState(provider, id, 'ready')
}
