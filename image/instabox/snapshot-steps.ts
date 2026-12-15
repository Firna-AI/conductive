import { record, SnapshotBuildError, text } from './snapshot-cli'
import type { InstaboxCli } from './snapshot-cli'
import type { SnapshotContext } from './snapshot-context'
import {
  checkTemplate,
  createArguments,
  guest,
  parsed,
  pinnedTemplate,
  type BuildPlan,
} from './snapshot-guest'

const BUILD_HOME = '/data/home/cnd-base-build'
const INPUTS = '/data/tmp/cnd-base-inputs'

/**
 * Builds the image on a throwaway `ci` machine and serves it from a
 * read-only registry on a public port. The import pulls it by digest.
 */
export async function buildImage(
  cli: InstaboxCli,
  plan: BuildPlan,
  context: SnapshotContext,
): Promise<string> {
  const machine = await cli.json(
    'createBuildMachine',
    createArguments(plan.prefix, ['--template', pinnedTemplate(plan)]),
  )
  checkTemplate(machine.template, plan, 'build machine')
  await cli.run('pushBuildInputs', [
    'push',
    plan.prefix,
    context.buildArchive,
    `${BUILD_HOME}.tar.gz`,
    '--json',
  ])
  await guest(cli, 'unpackBuildInputs', plan.prefix, [
    'bash',
    '-c',
    `set -e; rm -rf ${BUILD_HOME}; mkdir -p ${BUILD_HOME}/inputs; tar -xzf ${BUILD_HOME}.tar.gz -C ${BUILD_HOME}/inputs`,
  ])
  const job = await cli.json('startImageBuild', [
    'exec',
    plan.prefix,
    '--background',
    '--json',
    '--',
    'bash',
    `${BUILD_HOME}/inputs/image/instabox/remote-build.sh`,
    `${BUILD_HOME}/inputs`,
    `${BUILD_HOME}/work`,
  ])
  const waited = await cli.raw('waitImageBuild', [
    'jobs',
    'wait',
    plan.prefix,
    text(job.jobId, 'build job ID'),
    '--timeout',
    '40m',
    '--json',
  ])
  if (waited.code !== 0)
    throw new SnapshotBuildError('The image build on the build machine failed.')
  const result = parsed(
    await guest(cli, 'readBuildResult', plan.prefix, [
      'cat',
      `${BUILD_HOME}/work/result.json`,
    ]),
    'build result',
  )
  const digest = text(result.digest, 'image digest')
  if (!/^sha256:[0-9a-f]{64}$/.test(digest))
    throw new SnapshotBuildError('The image digest is invalid.')
  for (const [step, file, target] of [
    ['pullRestoreArchive', 'restore.tar', context.restoreArchive],
    ['pullImageFiles', 'image-files.txt.gz', context.imageFiles],
  ] as const)
    await cli.run(step, [
      'pull',
      plan.prefix,
      `${BUILD_HOME}/work/${file}`,
      target,
    ])
  const port = await cli.json('publishRegistry', [
    'port',
    'publish',
    plan.prefix,
    '5000',
    '--public',
    '--json',
  ])
  const host = new URL(text(port.url, 'registry URL')).host
  if (!/^5000-[a-z0-9-]+\.instabox\.tech$/.test(host))
    throw new SnapshotBuildError('The registry port has an unexpected address.')
  return `${host}/conductive-instabox-base@${digest}`
}

/** Imports the image over a pinned `ci` machine. It returns the snapshot ID. */
export async function importImage(
  cli: InstaboxCli,
  plan: BuildPlan,
  image: string,
): Promise<string> {
  const reply = await cli.json('importImage', [
    'snapshot',
    'import',
    image,
    '--name',
    `${plan.prefix}-import`,
    '--template',
    pinnedTemplate(plan),
    '--no-entrypoint',
    '--builder-name',
    `${plan.prefix}-importer`,
    '--timeout',
    '40m',
    '--json',
  ])
  if (reply.verified !== true)
    throw new SnapshotBuildError(
      'The import did not prove that the root boots.',
    )
  const snapshot = record(reply.snapshot, 'import snapshot')
  checkTemplate(snapshot.template, plan, 'import snapshot')
  return text(snapshot.id, 'import snapshot ID')
}

export interface StrippedBase {
  readonly snapshotId: string
  readonly strip: Record<string, unknown>
  readonly check: Record<string, unknown>
}

/**
 * Strips the template's extra software on a machine from the import, checks
 * the result after a cold restart, stops the machine cold, and saves it.
 */
export async function stripAndSave(
  cli: InstaboxCli,
  plan: BuildPlan,
  context: SnapshotContext,
  importId: string,
): Promise<StrippedBase> {
  const name = `${plan.prefix}-strip`
  const machine = await cli.json(
    'createStripMachine',
    createArguments(name, ['--snapshot', importId]),
  )
  checkTemplate(machine.template, plan, 'strip machine')
  await guest(cli, 'makeInputFolder', name, [
    'install',
    '-d',
    '-m',
    '700',
    INPUTS,
  ])
  for (const [step, file, target] of [
    ['pushStripInputs', context.stripArchive, 'strip.tar'],
    ['pushRestoreArchive', context.restoreArchive, 'restore.tar'],
    ['pushImageFiles', context.imageFiles, 'image-files.txt.gz'],
  ] as const)
    await cli.run(step, ['push', name, file, `${INPUTS}/${target}`, '--json'])
  const strip = parsed(
    await guest(cli, 'strip', name, [
      'sudo',
      '-n',
      'bash',
      '-c',
      `set -e; cd ${INPUTS}; tar -xf strip.tar; /usr/bin/python3 base-strip.py ${INPUTS}`,
    ]),
    'strip result',
  )
  await cli.run('stopForCheck', ['stop', name, '--json'])
  await cli.run('startForCheck', ['start', name, '--json'])
  const check = parsed(
    await guest(cli, 'check', name, [
      'sudo',
      '-n',
      '/usr/bin/python3',
      `${INPUTS}/base-check.py`,
      INPUTS,
      plan.nodeVersion,
    ]),
    'check result',
  )
  if (check.ok !== true)
    throw new SnapshotBuildError(
      `The base check failed: ${JSON.stringify(check.failures)}, broken tools ${JSON.stringify(check.brokenTools)}.`,
    )
  await guest(cli, 'removeInputs', name, [
    'sudo',
    '-n',
    'bash',
    '-c',
    `rm -rf ${INPUTS} ${BUILD_HOME}; journalctl --rotate; journalctl --vacuum-time=1s`,
  ])
  await cli.run('stopForSave', ['stop', name, '--json'])
  const saved = await cli.json('saveSnapshot', [
    'snapshot',
    'save',
    name,
    '--name',
    plan.finalName,
    '--description',
    `Conductive base on ${pinnedTemplate(plan)}`,
    '--json',
  ])
  if (saved.status !== 'ready')
    throw new SnapshotBuildError('The base snapshot is not ready.')
  return { snapshotId: text(saved.id, 'base snapshot ID'), strip, check }
}
