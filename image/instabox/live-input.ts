import { randomBytes } from 'node:crypto'
import { isAbsolute, join, resolve, sep } from 'node:path'

import { CheckError } from '../live-input'

type LiveEnvironment = Readonly<Record<string, string | undefined>>

export const instaboxRequiredInputs = [
  'LIVE_INSTABOX_KEY',
  'LIVE_INSTABOX_SNAPSHOT_ID',
] as const

/** Every resource of a run has a name that starts with this prefix. */
export const LIVE_PREFIX = 'cnd-live-'

function required(environment: LiveEnvironment, key: string): string {
  const value = environment[key]
  if (!value) throw new CheckError(`Set ${key}.`)
  return value
}

function contextPath(root: string, value: string): string {
  const path = resolve(root, value)
  if (!path.startsWith(`${resolve(root, '.context')}${sep}`))
    throw new CheckError('Save Instabox live-check output under .context/.')
  return path
}

/** A unique run name, such as `cnd-live-202612081130-a1b2c3`. */
function runName(now: Date): string {
  const stamp = now.toISOString().replace(/[-:T]/g, '').slice(0, 12)
  return `${LIVE_PREFIX}${stamp}-${randomBytes(3).toString('hex')}`
}

export function instaboxConfiguration(
  environment: LiveEnvironment,
  root: string,
  now = new Date(),
) {
  const runId = runName(now)
  const baseSnapshotId = required(environment, 'LIVE_INSTABOX_SNAPSHOT_ID')
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(baseSnapshotId))
    throw new CheckError(
      'LIVE_INSTABOX_SNAPSHOT_ID must be the ID of an Instabox snapshot.',
    )
  const pauseMinutes = Number(environment.LIVE_INSTABOX_PAUSE_MINUTES ?? '15')
  if (
    !Number.isSafeInteger(pauseMinutes) ||
    pauseMinutes < 1 ||
    pauseMinutes > 240
  )
    throw new CheckError(
      'LIVE_INSTABOX_PAUSE_MINUTES must be a whole number from 1 to 240.',
    )
  const relayBinary = environment.LIVE_INSTABOX_RELAY_BINARY ?? null
  if (relayBinary !== null && !isAbsolute(relayBinary))
    throw new CheckError(
      'LIVE_INSTABOX_RELAY_BINARY must be the absolute path of a conductive binary.',
    )
  const output = contextPath(
    root,
    environment.LIVE_OUTPUT ??
      `.context/instabox-sandbox-provider/live/run-${runId}`,
  )
  return {
    runId,
    accountId: 'instabox-live-check',
    apiKey: required(environment, 'LIVE_INSTABOX_KEY'),
    baseSnapshotId,
    // A new key for each run. The local state of a run needs no reopen.
    encryptionKey: randomBytes(32).toString('base64'),
    pauseMinutes,
    output,
    stateDirectory: join(output, 'state'),
    releaseServer: environment.LIVE_CONDUCTIVE_RELEASE_SERVER,
    /** A local build of `conductive` that replaces the release's, or null. */
    relayBinary,
  }
}

export type InstaboxLiveConfiguration = ReturnType<typeof instaboxConfiguration>
