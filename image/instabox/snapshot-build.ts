import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { appendFileSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { IMAGE_NODE_RUNTIME } from '../../worker/lifecycle/image-runtime'
import {
  instaboxCli,
  INSTABOX_CLI,
  record,
  snapshotEnvironment,
  SnapshotBuildError,
  text,
  type InstaboxCli,
} from './snapshot-cli'
import { snapshotContext } from './snapshot-context'
import type { BuildPlan } from './snapshot-guest'
import { buildImage, importImage, stripAndSave } from './snapshot-steps'

const HELP = `Usage: node image/instabox/build-snapshot.mjs [--name cnd-base-<run>] [--prepare]
Builds the Instabox base snapshot: the image of image/instabox/Dockerfile,
imported over the pinned ci template, with its extra software removed.
Set INSTABOX_API_KEY to the key of the app's Instabox account for a real build.
--prepare packs the public inputs and checks the remote scripts. It calls no
CLI and no Instabox route. A real build uses ${INSTABOX_CLI} through npm exec.
Stdout contains the snapshot ID after a real build.
`

function options(arguments_: readonly string[]) {
  let name: string | null = null
  let prepare = false
  for (let index = 0; index < arguments_.length; index++) {
    const argument = arguments_[index]
    if (argument === '--prepare') prepare = true
    else if (argument === '--name') {
      name = arguments_[++index] ?? ''
      if (!/^[a-z0-9][a-z0-9.-]{0,62}$/.test(name))
        throw new SnapshotBuildError(
          'Give a lowercase snapshot name after --name.',
        )
    } else
      throw new SnapshotBuildError('Use --help to see the available options.')
  }
  return { name, prepare }
}

function check(command: string, arguments_: readonly string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, arguments_, { stdio: 'ignore' })
    child.once('error', () =>
      reject(new SnapshotBuildError(`${command} could not start.`)),
    )
    child.once('close', (code) =>
      code === 0
        ? resolve()
        : reject(
            new SnapshotBuildError(
              `A remote script failed its ${command} check.`,
            ),
          ),
    )
  })
}

async function pinnedTemplate(root: string) {
  const list = record(
    JSON.parse(
      await readFile(join(root, 'image/instabox/base-list.json'), 'utf8'),
    ),
    'base list',
  )
  const template = record(list.template, 'template pin')
  return {
    id: text(template.id, 'template ID'),
    version: text(template.version, 'template version'),
    digest: text(template.digest, 'template digest'),
  }
}

async function prepareScripts(root: string): Promise<void> {
  const folder = join(root, 'image/instabox')
  // Compiles in memory, so the check writes no bytecode into the repository.
  await check('python3', [
    '-I',
    '-c',
    'import sys\nfor path in sys.argv[1:]:\n    compile(open(path).read(), path, "exec")',
    ...['base-strip.py', 'base-check.py', 'provider-notes.py'].map((file) =>
      join(folder, file),
    ),
  ])
  await check('bash', ['-n', join(folder, 'remote-build.sh')])
}

/** A delete that finds nothing exits with 4, which also counts as done. */
async function remove(
  cli: InstaboxCli,
  name: string,
  arguments_: readonly string[],
): Promise<boolean> {
  const { code } = await cli.raw(`delete ${name}`, [
    ...arguments_,
    name,
    '--yes',
    '--json',
  ])
  return code === 0 || code === 4
}

/** Deletes what the build made, except the base snapshot after a success. */
async function cleanup(cli: InstaboxCli, plan: BuildPlan, keepBase: boolean) {
  let complete = true
  for (const name of [
    plan.prefix,
    `${plan.prefix}-importer`,
    `${plan.prefix}-strip`,
  ])
    complete = (await remove(cli, name, ['rm'])) && complete
  for (const name of [
    `${plan.prefix}-import`,
    ...(keepBase ? [] : [plan.finalName]),
  ])
    complete = (await remove(cli, name, ['snapshot', 'rm'])) && complete
  return complete
}

export async function buildSnapshot(
  root: string,
  arguments_: readonly string[],
): Promise<void> {
  if (arguments_.includes('--help')) {
    process.stdout.write(HELP)
    return
  }
  const { name, prepare } = options(arguments_)
  const environment = prepare ? null : snapshotEnvironment(process.env)
  await prepareScripts(root)
  const context = await snapshotContext(root)
  if (prepare || !environment) {
    process.stdout.write(
      `Prepared the public inputs under ${context.directory}.\nNo Instabox call was made and no snapshot was built.\n`,
    )
    return
  }
  const now = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12)
  const run = `${now}-${randomBytes(3).toString('hex')}`
  const output = join(
    root,
    '.context/instabox-sandbox-provider/snapshot-builds',
    run,
  )
  await mkdir(output, { recursive: true, mode: 0o700 })
  const logFile = join(output, 'build.log')
  const log = (line: string) =>
    appendFileSync(logFile, `${new Date().toISOString()} ${line}\n`, {
      mode: 0o600,
    })
  const cli = instaboxCli(environment, log)
  const plan: BuildPlan = {
    prefix: `cnd-build-${run}`,
    finalName: name ?? `cnd-base-${run}`,
    template: await pinnedTemplate(root),
    nodeVersion: `v${IMAGE_NODE_RUNTIME.version}`,
  }
  const result: Record<string, unknown> = { run, plan, completed: false }
  process.stderr.write(
    `Building ${plan.finalName}. Provider output stays in ${logFile}.\n`,
  )
  let base: Awaited<ReturnType<typeof stripAndSave>> | null = null
  try {
    const image = await buildImage(cli, plan, context)
    result.image = image
    const importId = await importImage(cli, plan, image)
    result.importId = importId
    await remove(cli, plan.prefix, ['rm'])
    base = await stripAndSave(cli, plan, context, importId)
    result.snapshotId = base.snapshotId
    result.strip = base.strip
    result.check = base.check
  } catch (error) {
    result.error =
      error instanceof SnapshotBuildError ? error.message : 'unexpected'
    throw error
  } finally {
    result.cleanupComplete = await cleanup(cli, plan, base !== null)
    result.completed = base !== null && result.cleanupComplete === true
    await writeFile(
      join(output, 'build-result.json'),
      `${JSON.stringify(result, null, 2)}\n`,
      {
        mode: 0o600,
      },
    )
  }
  if (!base) throw new SnapshotBuildError('The base snapshot was not saved.')
  process.stdout.write(`${base.snapshotId}\n`)
}
