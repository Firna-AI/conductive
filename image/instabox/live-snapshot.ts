import type { SandboxProvider } from '../../worker/sandbox/provider'
import type { InstaboxControl } from '../../worker/sandbox/instabox/control'
import { CheckError } from '../live-input'
import { command, commandResult, HOME, probe, waitFor } from './live-command'
import { rawMachine } from './live-provider'
import { attempt, type Facts } from './live-report'
import type { LiveResources } from './live-resources'

/**
 * Saves the probe machine, starts a second machine from the saved snapshot
 * through the adapter's snapshot map, checks it, and deletes both.
 */
export async function checkSnapshot(
  provider: SandboxProvider,
  control: InstaboxControl,
  resources: LiveResources,
  id: string,
  facts: Facts,
): Promise<void> {
  await command(
    provider,
    id,
    `echo cnd-live-marker > ${HOME}/cnd-live-marker && sync`,
    'The marker write',
  )
  let started = Date.now()
  const name = await resources.snapshot(provider, id, 'img')
  facts.saveMs = Date.now() - started
  facts.sourceState = (await provider.get(id)).state
  started = Date.now()
  const copy = await resources.create(
    provider,
    'b',
    { CONDUCTIVE_LIVE_PROBE: 'copy' },
    name,
  )
  facts.createFromSnapshotMs = Date.now() - started
  const raw = (await rawMachine(control, copy)).facts
  facts.copyDeleteAtNull = raw.deleteAtNull
  facts.copyPersistentDiskGiB = raw.persistentDiskGiB
  facts.copyAutoSuspendAfterSeconds = raw.autoSuspendAfterSeconds
  facts.markerSurvives =
    (
      await commandResult(provider, copy, `cat ${HOME}/cnd-live-marker`)
    )?.stdout.trim() === 'cnd-live-marker'
  facts.copyNotesAbsent = await attempt(() =>
    waitFor(
      async () => {
        const notes = (await probe(provider, copy, 'notes')).notes
        return Array.isArray(notes) && notes.length === 0 ? true : null
      },
      'the removal of the provider notes',
      30_000,
    ),
  )
  const base = await probe(provider, copy, 'base')
  facts.copyHomeOnData =
    base.homeIsDataHome === true && base.homeMounted === true
  await resources.remove(provider, copy)
  await resources.removeSnapshot(provider, name)
  facts.cleaned = true
  if (
    facts.markerSurvives !== true ||
    facts.copyDeleteAtNull !== true ||
    facts.copyHomeOnData !== true
  )
    throw new CheckError('The machine from the saved snapshot failed a check.')
}
