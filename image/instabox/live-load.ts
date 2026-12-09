import type { InstaboxControl } from '../../worker/sandbox/instabox/control'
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
  TTL_SECONDS,
} from './live-command'
import { rawMachine } from './live-provider'
import { attempt, type Facts } from './live-report'

const MIB = 1024 * 1024
/** A full disk has less free room than this during the fill. */
const FULL_BYTES = 64 * MIB

/**
 * A real compile: ripgrep with its locked crates, then a slower LTO build.
 * A failed build ends the script with its exit code, so the step fails.
 */
const buildSource = `set -e
mkdir -p ${probeDirectory}
export CARGO_HOME=${HOME}/.cnd-live-cargo
started=$(date +%s)
cargo install ripgrep --version 14.1.1 --locked --root ${HOME}/cnd-live-rg >${probeDirectory}/build.log 2>&1
if [ $(( $(date +%s) - started )) -lt 180 ]; then
  CARGO_PROFILE_RELEASE_LTO=fat CARGO_PROFILE_RELEASE_CODEGEN_UNITS=1 cargo install ripgrep --version 14.1.1 --locked --force --root ${HOME}/cnd-live-rg >>${probeDirectory}/build.log 2>&1
fi`

async function load1(provider: LiveSandbox, id: string): Promise<number> {
  const result = await commandResult(provider, id, 'cat /proc/loadavg')
  const value = Number(result?.stdout.split(' ', 1)[0])
  return Number.isFinite(value) ? value : 0
}

export async function heavyBuild(
  provider: LiveSandbox,
  control: InstaboxControl,
  id: string,
  facts: Facts,
): Promise<void> {
  facts.oomKillsBefore = (await rawMachine(control, id)).facts.oomKills
  const started = Date.now()
  const { processId } = await provider.startCommand(id, buildSource)
  let read = await readDetached(provider, id, processId, {
    stdoutOffset: 0,
    stderrOffset: 0,
  })
  let peak = 0
  let samples = 0
  let alwaysReady = true
  while (read.status.state === 'running' && Date.now() - started < 1_200_000) {
    await sleep(15_000)
    peak = Math.max(peak, await load1(provider, id))
    samples++
    if ((await provider.get(id)).state !== 'ready') alwaysReady = false
    read = await readDetached(provider, id, processId, read.next)
  }
  facts.durationMs = Date.now() - started
  facts.state = read.status.state
  facts.exitCode = read.status.exitCode
  facts.peakLoad1 = peak
  facts.samples = samples
  facts.alwaysReady = alwaysReady
  const after = (await rawMachine(control, id)).facts
  facts.oomKillsAfter = after.oomKills
  facts.abuseLock = after.abuseLock
  if (read.status.state !== 'exited' || read.status.exitCode !== 0)
    throw new CheckError('The heavy build failed or did not finish.')
}

/** Fills one disk, checks the adapter calls, and frees the disk again. */
async function fullDisk(
  provider: LiveSandbox,
  id: string,
  facts: Facts,
  disk: {
    path: string
    fill: string
    sudo: string
    free: 'freeBytes' | 'rootFreeBytes'
  },
): Promise<void> {
  const before = await probe(provider, id, 'disk', [disk.path])
  const free = Number(before[disk.free])
  facts.freeBytesBefore = free
  const size = Math.max(0, free - 16 * MIB)
  try {
    // dd stops with an error when the disk is full, so the free room, and not
    // the exit code, shows whether the fill worked.
    await commandResult(
      provider,
      id,
      `${disk.sudo}fallocate -l ${size} ${disk.fill} && ${disk.sudo}dd if=/dev/zero of=${disk.fill}-tail bs=1M status=none 2>/dev/null; true`,
    )
    // No upload: on this base image /tmp lies on the root disk too.
    const available =
      (await command(provider, id, `df -B1 --output=avail ${disk.path}`))
        .trim()
        .split('\n')
        .at(-1) ?? ''
    const during = /^\d+$/.test(available) ? Number(available) : null
    facts.freeBytesDuring = during
    if (during === null || during >= FULL_BYTES)
      throw new CheckError('The fill did not bring the free room under 64 MiB.')
    facts.tmpWritable =
      (
        await commandResult(
          provider,
          id,
          'printf x > /tmp/cnd-live-full-probe && rm -f /tmp/cnd-live-full-probe',
        )
      )?.exitCode === 0
    facts.tmpFilesystem = (
      await command(provider, id, 'findmnt -n -o FSTYPE --target /tmp')
    ).trim()
    facts.runCommand = await attempt(
      async () => (await command(provider, id, 'echo ok')).trim() === 'ok',
    )
    facts.writeRefused =
      (
        await commandResult(
          provider,
          id,
          `${disk.sudo}sh -c 'echo x > ${disk.fill}-probe'`,
        )
      )?.exitCode !== 0
    facts.heredoc = await attempt(async () =>
      (await command(provider, id, "cat <<'EOF'\nheredoc-ok\nEOF")).includes(
        'heredoc-ok',
      ),
    )
    facts.detached = await attempt(async () => {
      const { processId } = await provider.startCommand(id, 'echo detached-ok')
      await sleep(2_000)
      const status = await provider.getCommandStatus(id, processId, {
        stdoutOffset: 0,
        stderrOffset: 0,
      })
      return status.stdout.includes('detached-ok')
    })
    facts.readFile = await attempt(
      async () => (await provider.readFile(id, '/etc/hostname', 4096)).kind,
    )
    facts.fileInfo = await attempt(
      async () => (await provider.fileInfo(id, '/etc/hostname')).sizeBytes > 0,
    )
    facts.envWrite = await attempt(async () => {
      await provider.resume(
        id,
        { CONDUCTIVE_LIVE_PROBE: 'full-disk' },
        TTL_SECONDS,
        'memory',
      )
      return true
    })
  } finally {
    await commandResult(
      provider,
      id,
      `${disk.sudo}rm -f ${disk.fill} ${disk.fill}-tail ${disk.fill}-probe`,
    )
  }
  const after = await probe(provider, id, 'disk', [disk.path])
  facts.freeBytesAfter = after[disk.free]
  facts.recovered =
    typeof after[disk.free] === 'number' &&
    Number(after[disk.free]) > free - 256 * MIB
  if (facts.runCommand !== true || facts.recovered !== true)
    throw new CheckError('The machine did not work through a full disk.')
}

export function fullRoot(provider: LiveSandbox, id: string, facts: Facts) {
  return fullDisk(provider, id, facts, {
    path: '/',
    fill: '/var/tmp/cnd-live-fill',
    sudo: 'sudo -n ',
    free: 'rootFreeBytes',
  })
}

export function fullData(provider: LiveSandbox, id: string, facts: Facts) {
  return fullDisk(provider, id, facts, {
    path: '/data',
    fill: `${HOME}/cnd-live-fill`,
    sudo: '',
    free: 'freeBytes',
  })
}
