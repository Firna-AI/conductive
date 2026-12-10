import { spawn } from 'node:child_process'

/** The pinned Instabox CLI. Update it together with the template pin. */
export const INSTABOX_CLI = 'instabox@0.8.584'

export class SnapshotBuildError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SnapshotBuildError'
  }
}

export function snapshotEnvironment(
  environment: NodeJS.ProcessEnv,
): NodeJS.ProcessEnv {
  const apiKey = environment.INSTABOX_API_KEY
  if (!apiKey)
    throw new SnapshotBuildError(
      "Set INSTABOX_API_KEY to the key of the app's Instabox account.",
    )
  const configured: NodeJS.ProcessEnv = {
    ...environment,
    INSTABOX_API_KEY: apiKey,
    INSTABOX_NO_AUTO_JSON: '1',
    INSTABOX_NO_UPDATE_CHECK: '1',
    NO_UPDATE_NOTIFIER: '1',
  }
  for (const name of [
    'INSTABOX_API_URL',
    'INSTABOX_SERVER',
    'INSTABOX_REGISTRY_PASSWORD',
  ])
    delete configured[name]
  return configured
}

export function record(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new SnapshotBuildError(`The ${what} has an invalid shape.`)
  return Object.fromEntries(Object.entries(value))
}

export function text(value: unknown, what: string): string {
  if (typeof value !== 'string' || !value)
    throw new SnapshotBuildError(`The ${what} is missing.`)
  return value
}

export interface InstaboxCli {
  /** Runs one command and returns its stdout. */
  run(step: string, arguments_: readonly string[]): Promise<string>
  /** Runs one command whose stdout is one JSON object. */
  json(
    step: string,
    arguments_: readonly string[],
  ): Promise<Record<string, unknown>>
  /** Runs one command and returns its exit code and stdout. */
  raw(
    step: string,
    arguments_: readonly string[],
  ): Promise<{ code: number | null; stdout: string }>
}

interface CliResult {
  code: number | null
  stdout: string
  stderr: string
}

function spawnCli(
  arguments_: readonly string[],
  environment: NodeJS.ProcessEnv,
): Promise<CliResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      'npm',
      [
        'exec',
        '--yes',
        `--package=${INSTABOX_CLI}`,
        '--',
        'instabox',
        ...arguments_,
      ],
      { env: environment, stdio: ['ignore', 'pipe', 'pipe'] },
    )
    let stdout = ''
    let stderr = ''
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (chunk: string) => (stdout += chunk))
    child.stderr.on('data', (chunk: string) => (stderr += chunk))
    child.once('error', () =>
      reject(new SnapshotBuildError('The Instabox CLI could not start.')),
    )
    child.once('close', (code) => resolve({ code, stdout, stderr }))
  })
}

/**
 * Runs the pinned CLI through `npm exec`. Only the last stderr line of a
 * failed command reaches the private log. The CLI prints no key.
 */
export function instaboxCli(
  environment: NodeJS.ProcessEnv,
  log: (line: string) => void,
): InstaboxCli {
  const run = async (step: string, arguments_: readonly string[]) => {
    const started = Date.now()
    const result = await spawnCli(arguments_, environment)
    log(`${step}: exit ${result.code} after ${Date.now() - started} ms`)
    if (result.code === 0) return result.stdout
    const reason = result.stderr.trim().split('\n').at(-1) ?? ''
    log(`${step}: ${reason.slice(0, 500)}`)
    throw new SnapshotBuildError(
      `The Instabox step ${step} failed. Read the private build log.`,
    )
  }
  return {
    run,
    async json(step, arguments_) {
      const stdout = await run(step, arguments_)
      try {
        return record(JSON.parse(stdout), `${step} reply`)
      } catch (error) {
        if (error instanceof SnapshotBuildError) throw error
        throw new SnapshotBuildError(`The ${step} reply was not JSON.`)
      }
    },
    async raw(step, arguments_) {
      const result = await spawnCli(arguments_, environment)
      log(`${step}: exit ${result.code}`)
      return { code: result.code, stdout: result.stdout }
    },
  }
}
