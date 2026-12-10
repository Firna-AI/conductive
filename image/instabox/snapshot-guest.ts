import { record, SnapshotBuildError } from './snapshot-cli'
import type { InstaboxCli } from './snapshot-cli'

export interface BuildPlan {
  /** The name prefix of every machine and snapshot that the build makes. */
  readonly prefix: string
  /** The base snapshot, `cnd-base-<run>`. Only this run can make that name. */
  readonly finalName: string
  readonly template: { id: string; version: string; digest: string }
  readonly nodeVersion: string
}

export function pinnedTemplate(plan: BuildPlan): string {
  return `${plan.template.id}@${plan.template.version}`
}

export function createArguments(
  name: string,
  source: readonly string[],
): string[] {
  return [
    'create',
    '--name',
    name,
    ...source,
    '--auto-suspend',
    '0',
    '--delete-after',
    '3h',
    '--no-vault',
    '--secrets',
    'none',
    '--meta',
    'purpose=cnd-base-build',
    '--json',
  ]
}

export function checkTemplate(
  value: unknown,
  plan: BuildPlan,
  what: string,
): void {
  const template = record(value, `${what} template`)
  if (
    template.id !== plan.template.id ||
    template.version !== plan.template.version ||
    template.digest !== plan.template.digest
  )
    throw new SnapshotBuildError(
      `The ${what} does not use the pinned template.`,
    )
}

/** One guest command through exec. A failure keeps the step of our scripts. */
export async function guest(
  cli: InstaboxCli,
  step: string,
  machine: string,
  command: readonly string[],
): Promise<string> {
  const reply = await cli.raw(step, [
    'exec',
    machine,
    '--timeout',
    '600',
    '--json',
    '--',
    ...command,
  ])
  let result: Record<string, unknown>
  try {
    result = record(JSON.parse(reply.stdout), `${step} reply`)
  } catch {
    throw new SnapshotBuildError(`The ${step} command gave no result.`)
  }
  const stdout = typeof result.stdout === 'string' ? result.stdout : ''
  if (result.exitCode === 0) return stdout
  let failure = `exit code ${String(result.exitCode)}`
  try {
    const script = record(JSON.parse(stdout), `${step} failure`)
    failure = `${String(script.step)} ${JSON.stringify(script.details)}`
  } catch {
    // The command printed no failure object of our scripts.
  }
  throw new SnapshotBuildError(`The ${step} command failed: ${failure}.`)
}

export function parsed(stdout: string, what: string): Record<string, unknown> {
  try {
    return record(JSON.parse(stdout), what)
  } catch (error) {
    if (error instanceof SnapshotBuildError) throw error
    throw new SnapshotBuildError(`The ${what} was not JSON.`)
  }
}
