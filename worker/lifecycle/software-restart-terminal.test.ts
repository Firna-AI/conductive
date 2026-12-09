import { afterEach, expect, it, vi } from 'vitest'

import { terminalPaths } from '../../src/shared/terminal'
import { workspaceTarget } from '../previews/access'
import {
  cacheTerminalPassword,
  terminalPassword,
  terminalSeveral,
} from '../terminal/credentials'
import { TERMINALS_KEY } from '../terminal/list-store'
import { TERMINAL_RUNTIME_VIEW } from '../terminal/scripts'
import { automaticRestartFixture } from './automatic-restart.test-support'
import { setupBackendTests } from './backend-test-hooks'
import { RESTART_COMMAND, UPDATE_CHECK_COMMAND } from './software-restart'
import { readyWorkspace } from './software-restart.test-support'
import {
  TERMINAL_MARKER_PATH,
  terminalReads,
} from './terminal-reads.test-support'

const fixtureForTest = setupBackendTests()
afterEach(() => vi.restoreAllMocks())

it('refreshes the cached password and support after an automatic restart', async () => {
  const f = await automaticRestartFixture(fixtureForTest())
  const { env, dependencies } = f.fixture.runtime
  await cacheTerminalPassword(
    env,
    await workspaceTarget(env, f.fixture.org.id, f.workspaceId),
    f.fixture.boat.terminalPassword,
    dependencies.now(),
    false,
  )
  terminalReads(f.fixture, '1\n')
  f.fixture.boat.terminalPassword = 'c'.repeat(64)
  await f.send()
  await f.tick(180_000)
  expect(f.commands()).toEqual([UPDATE_CHECK_COMMAND, RESTART_COMMAND])
  expect(await terminalPassword(env, f.workspaceId, 'bx_1', 'boat')).toBe(
    'c'.repeat(64),
  )
  expect(await terminalSeveral(env, f.workspaceId, 'bx_1', 'boat')).toBe(true)
})

it('refreshes support and the password after an early runner ready, and commits exactly one ordered full-list event', async () => {
  const { fixture, actor, workspaceId, softwareRestart, lifecycle } =
    await readyWorkspace(fixtureForTest())
  const { env } = fixture.runtime
  const secondId = '0123456789abcdef0123456789abcdef'
  await actor.native.api.storage.put(TERMINALS_KEY, [
    { id: 'workspace', number: 1 },
    { id: secondId, number: 2 },
  ])
  const terminals = [
    {
      id: 'workspace',
      number: 1,
      socketPath: terminalPaths.terminalSocket(
        fixture.org.id,
        workspaceId,
        'workspace',
      ),
    },
    {
      id: secondId,
      number: 2,
      socketPath: terminalPaths.terminalSocket(
        fixture.org.id,
        workspaceId,
        secondId,
      ),
    },
  ]
  const before = await actor.native.api.controls.eventNumber(workspaceId)
  const reads = terminalReads(fixture, '1\n')
  fixture.boat.terminalPassword = 'c'.repeat(64)
  fixture.boat.beforeCommand = async (command) => {
    if (command === RESTART_COMMAND)
      await actor.endpoint().reportRunnerLifecycle({ type: 'runner.ready' })
  }
  expect(await softwareRestart()).toEqual({ updateCheck: 'ok' })
  expect((await lifecycle())?.state).toBe('ready')
  expect(reads).toEqual([
    `${TERMINAL_RUNTIME_VIEW}/password`,
    TERMINAL_MARKER_PATH,
  ])
  expect(await terminalPassword(env, workspaceId, 'bx_1', 'boat')).toBe(
    'c'.repeat(64),
  )
  expect(await terminalSeveral(env, workspaceId, 'bx_1', 'boat')).toBe(true)
  const history = await actor.native.api.controls.history(workspaceId, before)
  const updates = history.events.filter(
    ({ event }) => event.type === 'terminals.updated',
  )
  expect(updates).toEqual([
    expect.objectContaining({
      event: { type: 'terminals.updated', terminals, several: true },
    }),
  ])
  expect(updates[0]?.eventNumber).toBe(history.throughEventNumber)
  expect(updates[0]?.eventNumber).toBeGreaterThan(before)
  expect(
    (await actor.native.api.controls.rawRecords()).get(TERMINALS_KEY),
  ).toEqual([
    { id: 'workspace', number: 1 },
    { id: secondId, number: 2 },
  ])
})

it('refreshes the password without a terminal event when support stays the same', async () => {
  const { fixture, actor, workspaceId, softwareRestart } =
    await readyWorkspace(fixtureForTest())
  const before = await actor.native.api.controls.eventNumber(workspaceId)
  terminalReads(fixture, '0\n')
  fixture.boat.terminalPassword = 'c'.repeat(64)
  expect(await softwareRestart()).toEqual({ updateCheck: 'ok' })
  expect(
    await terminalPassword(fixture.runtime.env, workspaceId, 'bx_1', 'boat'),
  ).toBe('c'.repeat(64))
  expect(
    await terminalSeveral(fixture.runtime.env, workspaceId, 'bx_1', 'boat'),
  ).toBe(false)
  expect(
    (
      await actor.native.api.controls.history(workspaceId, before)
    ).events.filter(({ event }) => event.type === 'terminals.updated'),
  ).toEqual([])
})

it('caches one-terminal support after an older release writes zero, and publishes the change', async () => {
  const { fixture, actor, workspaceId, softwareRestart } =
    await readyWorkspace(fixtureForTest())
  const { env } = fixture.runtime
  await cacheTerminalPassword(
    env,
    await workspaceTarget(env, fixture.org.id, workspaceId),
    fixture.boat.terminalPassword,
    fixture.runtime.dependencies.now(),
    true,
  )
  terminalReads(fixture, '0\n')
  const before = await actor.native.api.controls.eventNumber(workspaceId)
  expect(await softwareRestart()).toEqual({ updateCheck: 'ok' })
  expect(await terminalSeveral(env, workspaceId, 'bx_1', 'boat')).toBe(false)
  expect(
    (await actor.native.api.controls.history(workspaceId, before)).events
      .filter(({ event }) => event.type === 'terminals.updated')
      .map(({ event }) => event),
  ).toEqual([
    {
      type: 'terminals.updated',
      several: false,
      terminals: [
        {
          id: 'workspace',
          number: 1,
          socketPath: terminalPaths.terminalSocket(
            fixture.org.id,
            workspaceId,
            'workspace',
          ),
        },
      ],
    },
  ])
})

it.each(['password', 'marker', 'missing marker'] as const)(
  'keeps cached credentials and support and warns when the %s read fails, without failing the software restart',
  async (fail) => {
    const { fixture, actor, workspaceId, softwareRestart } =
      await readyWorkspace(fixtureForTest())
    const { env } = fixture.runtime
    await cacheTerminalPassword(
      env,
      await workspaceTarget(env, fixture.org.id, workspaceId),
      fixture.boat.terminalPassword,
      fixture.runtime.dependencies.now(),
      true,
    )
    terminalReads(fixture, '0\n', fail)
    fixture.boat.terminalPassword = 'c'.repeat(64)
    const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const before = await actor.native.api.controls.eventNumber(workspaceId)
    expect(await softwareRestart()).toEqual({ updateCheck: 'ok' })
    expect(await terminalSeveral(env, workspaceId, 'bx_1', 'boat')).toBe(true)
    expect(await terminalPassword(env, workspaceId, 'bx_1', 'boat')).toBe(
      'b'.repeat(64),
    )
    expect(warnings.mock.calls).toEqual([
      [
        {
          kind: 'terminal_restart_refresh_failed',
          message:
            "The terminal credentials and support could not be refreshed after a restart of the app's software.",
        },
      ],
    ])
    expect(
      (
        await actor.native.api.controls.history(workspaceId, before)
      ).events.filter(({ event }) => event.type === 'terminals.updated'),
    ).toEqual([])
  },
)

it.each(["sandbox_id = 'bx_replacement'", "provider_account = 'boat-second'"])(
  'does not refresh a replacement sandbox or provider account after a software restart: %s',
  async (change) => {
    const { fixture, actor, workspaceId, softwareRestart } =
      await readyWorkspace(fixtureForTest())
    const reads = terminalReads(fixture, '1\n')
    const before = await actor.native.api.controls.eventNumber(workspaceId)
    const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {})
    fixture.boat.beforeCommand = async (command) => {
      if (command === RESTART_COMMAND)
        await fixture.runtime.env.DB.prepare(
          `UPDATE workspaces SET ${change} WHERE id = ?`,
        )
          .bind(workspaceId)
          .run()
    }
    expect(await softwareRestart()).toEqual({ updateCheck: 'ok' })
    expect(reads).toEqual([])
    expect(
      await terminalSeveral(fixture.runtime.env, workspaceId, 'bx_1', 'boat'),
    ).toBe(false)
    expect(
      await terminalPassword(fixture.runtime.env, workspaceId, 'bx_1', 'boat'),
    ).toBe('b'.repeat(64))
    expect(warnings.mock.calls).toEqual([
      [
        {
          kind: 'terminal_restart_refresh_failed',
          message:
            "The terminal credentials and support could not be refreshed after a restart of the app's software.",
        },
      ],
    ])
    expect(
      (
        await actor.native.api.controls.history(workspaceId, before)
      ).events.filter(({ event }) => event.type === 'terminals.updated'),
    ).toEqual([])
  },
)
