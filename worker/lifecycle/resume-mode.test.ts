import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest'

import type { AppEnv } from '../env'
import type { CommandResult } from '../sandbox/provider'
import {
  createHarness,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import { keepsSandboxMemory } from './memory-data'
import {
  memoryOwner,
  memoryWorkspace,
  type MemoryOwner,
} from './memory-data.test-support'
import {
  MEMORY_PROBE_COMMAND,
  RUNNER_MEMORY_RESUME_COMMAND,
} from './memory-resume'
import { machineStep, settleReadyMachine, startupRun } from './resume-mode'
import { readSavedScript } from './saved-script'
import { stepLabel } from './start-step-label'
import type { WorkspaceStartJob } from './start-types'

const FILES = 'Resuming with your files as you left them'
const PROGRAMS = 'Resuming with your files and programs as you left them'

let harness: TestHarness
let owner: MemoryOwner
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
  owner = await memoryOwner(harness)
})
afterEach(() => {
  vi.restoreAllMocks()
})
afterAll(async () => {
  await harness.dispose()
})

/** The app's accounts: an Instabox account, which keeps memory, and Boat. */
function env(): AppEnv {
  return {
    ...harness.env,
    SANDBOX_PROVIDER_ACCOUNTS: JSON.stringify({
      instabox: {
        kind: 'instabox',
        apiKey: 'instabox-key',
        baseSnapshotId: 'sn_base',
      },
    }),
  }
}

function resumeJob(
  workspaceId: string,
  resumeMode: 'cold' | 'memory',
): WorkspaceStartJob {
  return {
    workspaceId,
    orgId: owner.org.id,
    kind: 'resume',
    providerAccount: 'instabox',
    imageName: null,
    startupScript: readSavedScript('npm run dev'),
    environmentCiphertext: null,
    defaultBranch: 'main',
    turnId: 'turn-one',
    attempt: 'attempt-one',
    phase: 'ready',
    processId: null,
    stdoutOffset: 0,
    stderrOffset: 0,
    resumeMode,
  }
}

/** A ready machine that answers the memory probe as given, and each runner command. */
function machine(probe: string) {
  const commands: string[] = []
  const provider = {
    runCommand: async (
      _sandboxId: string,
      command: string,
    ): Promise<CommandResult> => {
      commands.push(command)
      return {
        exitCode: 0,
        stdout: command === MEMORY_PROBE_COMMAND ? probe : '',
        stderr: '',
        timedOut: false,
      }
    },
  }
  return { commands, provider }
}

function settle(
  job: WorkspaceStartJob,
  provider: ReturnType<typeof machine>['provider'],
  providerAccount = 'instabox',
) {
  return settleReadyMachine({
    env: env(),
    now: TEST_TIME + 10,
    provider,
    sandboxId: 'sandbox-one',
    providerAccount,
    job,
  })
}

it('marks the memory at each ready machine of a provider that keeps memory, and of no other provider', async () => {
  const db = harness.env.DB
  const instabox = await memoryWorkspace(harness, owner)
  const boat = await memoryWorkspace(harness, owner, 'boat-workspace')
  const { commands, provider } = machine('')
  // A cold resume probes nothing, and its mark lets a backstop pause keep memory.
  await settle(resumeJob(instabox, 'cold'), provider)
  await settle(
    { ...resumeJob(boat, 'cold'), providerAccount: 'boat' },
    provider,
    'boat',
  )
  expect(commands).toEqual([])
  expect(await keepsSandboxMemory(db, instabox)).toBe(true)
  expect(await keepsSandboxMemory(db, boat)).toBe(false)
})

it('counts a memory resume whose memory was lost as a cold resume, with its words and a new runner', async () => {
  const job = resumeJob(await memoryWorkspace(harness, owner), 'memory')
  // Until the ready machine shows what came back, the step names the programs.
  expect(machineStep(job)).toEqual({ id: 'disk', label: PROGRAMS })
  const { commands, provider } = machine('cold\n')
  const settled = await settle(job, provider)
  expect(commands).toEqual([MEMORY_PROBE_COMMAND])
  expect(settled.keptMemory).toEqual({ programs: false, script: 'run' })
  expect(machineStep(settled)).toEqual({ id: 'disk', label: FILES })
  expect(stepLabel({ ...settled, phase: 'startup' })).toBe(
    'Applying your startup script',
  )
  expect(await startupRun(env(), 'instabox', settled)).toMatchObject({
    unit: true,
    script: 'run',
    runnerKept: false,
  })
})

it('keeps the startup script running when its unchanged programs still run after a memory stop', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const job = resumeJob(await memoryWorkspace(harness, owner), 'memory')
  // The digest that the startup command of the start before the stop wrote.
  const written = (await startupRun(env(), 'instabox', job)).digest
  const { commands, provider } = machine(`kept\nrunning\n${written}\n`)
  const settled = await settle(job, provider)
  expect(commands).toEqual([MEMORY_PROBE_COMMAND, RUNNER_MEMORY_RESUME_COMMAND])
  expect(settled.keptMemory).toEqual({ programs: true, script: 'keep' })
  expect(machineStep(settled)).toEqual({ id: 'disk', label: PROGRAMS })
  expect(stepLabel({ ...settled, phase: 'startup' })).toBe(
    'Keeping your startup script running',
  )
  expect(await startupRun(env(), 'instabox', settled)).toEqual({
    unit: true,
    script: 'keep',
    runnerKept: true,
    digest: written,
  })
})
