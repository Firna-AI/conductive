import { access, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { latestSoftwareRelease } from '../../worker/lifecycle/software-release'
import { CheckError } from '../live-input'
import {
  checkBase,
  checkCommands,
  checkEnvironment,
  checkFiles,
} from './live-basics'
import { ensureRunning } from './live-command'
import { discardMemory } from './live-discard'
import { instaboxConfiguration, instaboxRequiredInputs } from './live-input'
import { memoryPause } from './live-clock'
import { coldCycle } from './live-lifecycle'
import { fullData, fullRoot, heavyBuild } from './live-load'
import { coldFromMemory } from './live-memory'
import { checkPreview, installRelease } from './live-preview'
import { openLiveProvider, rawMachine } from './live-provider'
import { failureWord, LiveReport, progress } from './live-report'
import { LiveResources } from './live-resources'
import { checkSnapshot } from './live-snapshot'
import { installLocalRelay } from './live-upload'
import { instaboxMigration } from './live-state'
import { sweep } from './live-sweep'

const usage = `Usage: node image/live-check.mjs --provider=instabox [--prepare]
Required: ${instaboxRequiredInputs.join(', ')}
Optional: LIVE_OUTPUT (under .context/), LIVE_INSTABOX_PAUSE_MINUTES (default 15), LIVE_CONDUCTIVE_RELEASE_SERVER,
LIVE_INSTABOX_RELAY_BINARY (a local conductive build for the preview relay).
The check drives the real Instabox adapter against the account of the key. It
creates machines and snapshots named cnd-live-<run>, and deletes each of them
at the end, also after a failure. It runs no agent or app workspace.
--prepare uses no credential or provider. image/instabox/live-check.md gives the steps.
`

export async function instaboxLiveMain(
  root: string,
  arguments_: readonly string[],
): Promise<void> {
  if (arguments_.includes('--help')) {
    process.stdout.write(usage)
    return
  }
  await Promise.all(
    ['live-probe.py', 'live-preview-probe.mjs'].map((name) =>
      access(join(root, 'image/instabox', name)),
    ),
  )
  if (arguments_.includes('--prepare')) {
    await access(join(root, 'migrations', instaboxMigration))
    process.stdout.write(
      'Instabox preparation passed. The probes and the provider migration are available.\nNo real machine, snapshot, provider, or agent was used.\n',
    )
    return
  }
  const config = instaboxConfiguration(process.env, root)
  await mkdir(config.output, { recursive: true, mode: 0o700 })
  progress(`run ${config.runId}, output ${config.output}`)
  const report = new LiveReport()
  const summary: Record<string, unknown> = {
    scope: 'instabox-live',
    runId: config.runId,
    baseSnapshotId: config.baseSnapshotId,
    pauseMinutes: config.pauseMinutes,
    startedAt: new Date().toISOString(),
    completed: false,
    steps: report.steps,
  }
  const session = await openLiveProvider(root, config)
  const resources = new LiveResources(config)
  const { provider, control } = session
  const env = { CONDUCTIVE_LIVE_PROBE: 'create' }
  let cleanupComplete: boolean
  try {
    const id = await report.step('create', async (facts) => {
      const started = Date.now()
      const machine = await resources.create(provider, 'a', env)
      facts.createMs = Date.now() - started
      return machine
    })
    if (id === null) throw new CheckError('The first machine was not created.')
    await report.step('machine', async (facts) => {
      const raw = (await rawMachine(control, id)).facts
      Object.assign(facts, raw)
      const idleOff =
        raw.autoSuspendAfterSeconds === 0 ||
        raw.autoSuspendAfterSeconds === null
      const grown = raw.persistentDiskGiB === 55 || raw.storageSizeGiB === 55
      if (!raw.deleteAtNull || !idleOff || !grown)
        throw new CheckError('The machine facts differ from the design.')
    })
    const running = () => ensureRunning(provider, id, env)
    await report.step('base', (facts) => checkBase(provider, id, facts))
    await report.step('commands', (facts) => checkCommands(provider, id, facts))
    await report.step('files', (facts) => checkFiles(provider, id, facts))
    await report.step('environment', (facts) =>
      checkEnvironment(provider, id, facts, 'create'),
    )
    await report.step('release', async (facts) => {
      const software = await latestSoftwareRelease(
        { CONDUCTIVE_RELEASE_SERVER: config.releaseServer },
        (request) => fetch(request),
      )
      await installRelease(provider, id, software, facts)
      if (config.relayBinary)
        await installLocalRelay(
          provider,
          config.apiKey,
          id,
          config.relayBinary,
          facts,
        )
    })
    await report.step('preview', (facts) => checkPreview(provider, id, facts))
    await report.step('coldCycle', async (facts) => {
      await running()
      await coldCycle(provider, control, id, facts)
    })
    await report.step('memoryPause', async (facts) => {
      await running()
      await memoryPause(provider, control, id, facts, config.pauseMinutes)
    })
    await report.step('coldFromMemory', async (facts) => {
      await running()
      await coldFromMemory(provider, control, id, facts)
    })
    await report.step('discardMemory', async (facts) => {
      await running()
      await discardMemory(provider, control, id, facts)
    })
    await report.step('heavyBuild', async (facts) => {
      await running()
      await heavyBuild(provider, control, id, facts)
    })
    await report.step('fullRoot', async (facts) => {
      await running()
      await fullRoot(provider, id, facts)
    })
    await report.step('fullData', async (facts) => {
      await running()
      await fullData(provider, id, facts)
    })
    await report.step('snapshot', async (facts) => {
      await running()
      await checkSnapshot(provider, control, resources, id, facts)
    })
  } catch (error) {
    summary.error = failureWord(error)
  } finally {
    progress('cleanup started')
    let pending: unknown[] | null = null
    let swept: Awaited<ReturnType<typeof sweep>> | null = null
    try {
      pending = await resources.cleanup(session.cleanupProvider)
      summary.cleanupNeeded = pending
    } catch (error) {
      summary.cleanupError = failureWord(error)
    }
    try {
      swept = await sweep(config.apiKey, config.runId)
      summary.sweep = swept
    } catch (error) {
      summary.sweepError = failureWord(error)
    }
    cleanupComplete =
      pending !== null && pending.length === 0 && swept?.runLeft === false
    await session.close().catch(() => undefined)
    summary.failedSteps = report.failed
    summary.completed =
      cleanupComplete && report.failed.length === 0 && !summary.error
    summary.endedAt = new Date().toISOString()
    await writeFile(
      join(config.output, 'summary.json'),
      `${JSON.stringify(summary, null, 2)}\n`,
      { mode: 0o600 },
    )
    process.stdout.write(
      `Saved Instabox live-check results under ${config.output}.\n`,
    )
  }
  if (!cleanupComplete)
    throw new CheckError(
      'Instabox cleanup is incomplete. Read cleanupNeeded and sweep in summary.json.',
    )
  if (summary.completed !== true)
    throw new CheckError(
      `Instabox live checks failed: ${report.failed.join(', ') || 'see summary.json'}.`,
    )
}
