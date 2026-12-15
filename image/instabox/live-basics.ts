import type { SandboxFileRead } from '../../worker/sandbox/provider'
import { CheckError } from '../live-input'
import {
  command,
  commandResult,
  HOME,
  type LiveSandbox,
  probe,
  probeDirectory,
  readDetached,
  sleep,
  waitFor,
} from './live-command'
import { attempt, type Facts } from './live-report'

function requireAll(checks: Record<string, boolean>, step: string): void {
  const failed = Object.keys(checks).filter((name) => !checks[name])
  if (failed.length)
    throw new CheckError(`${step} failed: ${failed.join(', ')}.`)
}

export function hostLabel(id: string): string {
  return id.replace(/^m_/, '')
}

export async function checkBase(
  provider: LiveSandbox,
  id: string,
  facts: Facts,
): Promise<void> {
  const value = await probe(provider, id, 'base')
  Object.assign(facts, value)
  const computer = value.computer
  requireAll(
    {
      noRunnerUnits: value.ciRunnerUnits === 0 && value.ciRunnerFiles === false,
      passwdHome: value.passwdHome === HOME,
      homeOnData: value.homeIsDataHome === true && value.homeMounted === true,
      swapOff:
        value.swapsActive === 0 &&
        value.noSwapMarker === true &&
        value.swapFile === false,
      noVendorNotes: Array.isArray(value.notes) && value.notes.length === 0,
      node24:
        typeof value.nodeVersion === 'string' &&
        value.nodeVersion.startsWith('v24.'),
      docker: value.docker === true,
      computer:
        typeof computer === 'object' &&
        computer !== null &&
        Object.values(computer).every((active) => active === true),
      cleanEnvironment:
        Array.isArray(value.githubEnvironment) &&
        value.githubEnvironment.length === 0,
    },
    'The base facts',
  )
}

export async function checkCommands(
  provider: LiveSandbox,
  id: string,
  facts: Facts,
): Promise<void> {
  const sync = await provider.runCommand(
    id,
    "printf 'out-\\303\\251\\n'; printf 'err-line\\n' >&2; exit 3",
  )
  facts.syncExit = sync.exitCode
  facts.syncStdoutExact = sync.stdout === 'out-é\n'
  facts.syncStderr = sync.stderr.includes('err-line')
  facts.syncTimedOut = sync.timedOut
  const startedAt = Date.now()
  const started = await provider.startCommand(
    id,
    'for i in $(seq 1 30); do echo "line $i"; echo "err $i" >&2; sleep 1; done',
  )
  facts.startMs = Date.now() - startedAt
  let stdout = ''
  let stderr = ''
  await sleep(6_000)
  let read = await readDetached(provider, id, started.processId, {
    stdoutOffset: 0,
    stderrOffset: 0,
  })
  stdout += read.status.stdout
  stderr += read.status.stderr
  facts.firstReadRunning = read.status.running
  facts.firstReadLines = read.status.stdout.split('\n').length - 1
  await sleep(Math.max(0, startedAt + 12_000 - Date.now()))
  read = await readDetached(provider, id, started.processId, read.next)
  stdout += read.status.stdout
  stderr += read.status.stderr
  facts.runningAfterClosedStream = read.status.running
  const final = await waitFor(
    async () => {
      read = await readDetached(provider, id, started.processId, read.next)
      stdout += read.status.stdout
      stderr += read.status.stderr
      return read.status.state === 'running' ? null : read.status
    },
    'the detached command',
    90_000,
  )
  const lines = (prefix: string) =>
    Array.from({ length: 30 }, (_, index) => `${prefix} ${index + 1}\n`).join(
      '',
    )
  facts.finalState = final.state
  facts.exitCode = final.exitCode
  facts.stdoutExact = stdout === lines('line')
  facts.stderrExact = stderr === lines('err')
  requireAll(
    {
      syncExit: sync.exitCode === 3 && facts.syncStdoutExact === true,
      syncStderr: facts.syncStderr === true,
      detachedRunning: facts.firstReadRunning === true,
      // The start returns, and so closes its exec stream, long before the
      // command ends. All lines and exit 0 show that the command lived on.
      survivesClosedStream:
        typeof facts.startMs === 'number' &&
        facts.startMs < 10_000 &&
        final.state === 'exited' &&
        final.exitCode === 0 &&
        facts.stdoutExact === true,
      exited: final.state === 'exited' && final.exitCode === 0,
      offsetsExact: facts.stdoutExact === true && facts.stderrExact === true,
    },
    'The command checks',
  )
}

function content(result: SandboxFileRead): string {
  if (result.kind !== 'file') return 'too_large'
  return result.file.encoding === 'base64'
    ? Buffer.from(result.file.content, 'base64').toString('utf8')
    : result.file.content
}

export async function checkFiles(
  provider: LiveSandbox,
  id: string,
  facts: Facts,
): Promise<void> {
  const folder = `${HOME}/cnd-live-files`
  await command(
    provider,
    id,
    [
      `mkdir -p ${folder}/folder ${probeDirectory}`,
      `printf 'hello files\\n' > ${folder}/text.txt`,
      `: > ${folder}/empty.txt`,
      `ln -sfn text.txt ${folder}/link.txt`,
      `head -c 2048 /dev/zero | tr '\\0' a > ${folder}/large.txt`,
      `printf 'root only\\n' > ${probeDirectory}/root-source`,
      `sudo -n install -m 600 -o root -g root ${probeDirectory}/root-source ${folder}/root.txt`,
      `rm -f ${probeDirectory}/root-source`,
    ].join('\n'),
    'The file setup',
  )
  const info = async (path: string) => {
    const value = await provider.fileInfo(id, `${folder}/${path}`)
    return { sizeBytes: value.sizeBytes, isDirectory: value.isDirectory }
  }
  const read = async (path: string, limit = 4096) =>
    content(await provider.readFile(id, `${folder}/${path}`, limit))
  facts.userCannotReadRootFile =
    (await commandResult(provider, id, `cat ${folder}/root.txt`))?.exitCode !==
    0
  facts.textRead = await attempt(
    async () => (await read('text.txt')) === 'hello files\n',
  )
  facts.textInfo = await attempt(() => info('text.txt'))
  facts.emptyInfo = await attempt(() => info('empty.txt'))
  facts.folderInfo = await attempt(() => info('folder'))
  facts.downloadReadsAsRoot = await attempt(
    async () => (await read('root.txt')) === 'root only\n',
  )
  facts.symlinkRead = await attempt(async () =>
    (await read('link.txt')) === 'hello files\n' ? 'target' : 'other',
  )
  facts.symlinkInfo = await attempt(() => info('link.txt'))
  facts.largeRead = await attempt(() => read('large.txt', 1024))
  facts.missingRead = await attempt(() => read('missing.txt'))
  const same = (value: unknown, expected: unknown) =>
    JSON.stringify(value) === JSON.stringify(expected)
  requireAll(
    {
      textRead: facts.textRead === true,
      textInfo: same(facts.textInfo, { sizeBytes: 12, isDirectory: false }),
      emptyInfo: same(facts.emptyInfo, { sizeBytes: 0, isDirectory: false }),
      folderInfo: same(facts.folderInfo, { sizeBytes: 0, isDirectory: true }),
      readsAsRoot: facts.downloadReadsAsRoot === true,
      largeLimit: facts.largeRead === 'too_large',
    },
    'The file checks',
  )
}

export async function checkEnvironment(
  provider: LiveSandbox,
  id: string,
  facts: Facts,
  expected: string,
): Promise<void> {
  const value = await probe(provider, id, 'environment', [
    expected,
    hostLabel(id),
  ])
  Object.assign(facts, value)
  requireAll(
    {
      current: value.envCurrent === true,
      private: value.envMode === '0o600' && value.envOwnerUid === 1000,
      ingress:
        value.ingressRootReadOnly === true &&
        value.ingressSandbox === true &&
        value.ingressDomain === true,
    },
    'The env file checks',
  )
}
