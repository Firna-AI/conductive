import { afterEach, expect, test, vi } from 'vitest'

import { workspacePath, workspacePaths } from '../../shared/workspaces'
import { FakeApiServer } from '../../test-support/fake-api'
import { FakeWorkspaceEvents } from '../../test-support/fake-events'
import { FAKE_IDS, FAKE_TIME } from '../../test-support/fixtures/core'
import { createApiClient } from '../api/client'
import {
  readRestartWorkspaceResponse,
  readWorkspaceResponse,
} from '../api/read-workspaces'
import { createBackend, guardScope } from './backend'
import { readDevOptions } from './options'
import { routeFetch } from './router'
import { seedState } from './seed'
import { workspaceRoutes } from './workspace-routes'

const orgId = FAKE_IDS.org
const workspaceId = FAKE_IDS.workspace
const path = workspacePath(orgId, workspaceId)

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

function setup(search: string) {
  vi.useFakeTimers({ now: FAKE_TIME })
  const backend = createBackend(
    seedState(readDevOptions(search)),
    new FakeWorkspaceEvents([]),
    () => Date.now(),
    () => 'unused',
  )
  return createApiClient(
    routeFetch(
      workspaceRoutes(backend),
      (requestPath) => guardScope(backend.state, requestPath),
      new FakeApiServer().fetch,
    ),
  )
}

/** The step that runs at each start step, until the workspace is ready. */
async function runningSteps(api: ReturnType<typeof setup>) {
  const labels: string[] = []
  for (let step = 0; step < 5; step++) {
    const { workspace, start } = await api.get(path, readWorkspaceResponse)
    if (workspace.state !== 'starting') break
    const running = start?.steps.find(({ state }) => state === 'running')
    if (running) labels.push(running.label)
    await vi.advanceTimersByTimeAsync(1_200)
  }
  return labels
}

test('development Restart starts a running workspace fresh, as a resume, and refuses a stopped one', async () => {
  const api = setup('?workspace=ready')
  await expect(
    api.send(
      'POST',
      workspacePaths.restart(orgId, workspaceId),
      {},
      readRestartWorkspaceResponse,
    ),
  ).resolves.toEqual({ updateCheck: 'ok' })
  expect((await api.get(path, readWorkspaceResponse)).start?.kind).toBe(
    'resume',
  )
  expect(await runningSteps(api)).toEqual([
    'Ending every program',
    'Starting fresh with your files',
    'Applying your startup script',
  ])
  expect((await api.get(path, readWorkspaceResponse)).workspace.state).toBe(
    'ready',
  )

  const stopped = setup('?workspace=stopped')
  await expect(
    stopped.send(
      'POST',
      workspacePaths.restart(orgId, workspaceId),
      {},
      readRestartWorkspaceResponse,
    ),
  ).rejects.toMatchObject({ status: 409, code: 'workspace_not_running' })
})

test('development resume after a stop that kept memory brings the programs back and keeps the startup script running', async () => {
  // Each read of an open workspace starts the stop preview again, so the
  // stop comes long after the steps of the resume.
  const api = setup('?workspace=ready&stop=30&stopMemory=1')
  await api.get(path, readWorkspaceResponse)
  await vi.advanceTimersByTimeAsync(30_000)
  expect((await api.get(path, readWorkspaceResponse)).workspace.state).toBe(
    'stopped',
  )
  await api.send(
    'POST',
    workspacePaths.resume(orgId, workspaceId),
    {},
    readWorkspaceResponse,
  )
  expect(await runningSteps(api)).toEqual([
    'Resuming with your files and programs as you left them',
    'Keeping your startup script running',
  ])
})
