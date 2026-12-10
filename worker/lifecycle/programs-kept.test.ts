import { expect, it } from 'vitest'

import {
  readOrderedWorkspaceResponse,
  readWorkspaces,
} from '../../src/app/api/read-workspaces'
import type { WorkspaceState } from '../../src/shared/generated/WorkspaceState'
import { workspacePath, workspacesPath } from '../../src/shared/workspaces'
import { createApp } from '../application'
import { setupBackendTests } from './backend-test-hooks'
import { seededCompletedWorkspace } from './backend-workspace.test-support'
import { clearSandboxMemory, markSandboxMemory } from './memory-data'
import { revokeWorkspaceToken, storeWorkspaceToken } from './tokens'

const fixtureForTest = setupBackendTests()

/**
 * A running workspace with a live token, and its answer about kept
 * programs in the list read and in the detail read, through the real
 * routes and the app's readers.
 */
async function savedWorkspace() {
  const fixture = fixtureForTest()
  const saved = await seededCompletedWorkspace(fixture)
  const { runtime, org, session } = fixture
  const db = runtime.env.DB
  const app = createApp(runtime.dependencies)
  const read = async (path: string) => {
    const response = await app.fetch(
      new Request(new URL(path, runtime.env.APP_ORIGIN), {
        headers: { Cookie: session, Origin: runtime.env.APP_ORIGIN },
      }),
      runtime.env,
    )
    expect(response.status).toBe(200)
    return response.json()
  }
  const programsKept = async () => {
    const list = readWorkspaces(await read(workspacesPath(org.id)))
    const detail = readOrderedWorkspaceResponse(
      await read(workspacePath(org.id, saved.id)),
    )
    expect(list.map(({ id }) => id)).toEqual([saved.id])
    return [list[0]?.programsKept, detail.workspace.programsKept]
  }
  const setState = async (state: WorkspaceState) => {
    await db
      .prepare('UPDATE workspaces SET state = ? WHERE id = ?')
      .bind(state, saved.id)
      .run()
  }
  return {
    env: runtime.env,
    id: saved.id,
    now: runtime.dependencies.now(),
    programsKept,
    setState,
  }
}

it('says in the list and the detail read whether the last stop of a stopped workspace kept its programs', async () => {
  const { env, id, now, programsKept, setState } = await savedWorkspace()
  await markSandboxMemory(env.DB, id, now + 10)
  expect(await programsKept()).toEqual([undefined, undefined])
  await setState('stopped')
  expect(await programsKept()).toEqual([true, true])
  await clearSandboxMemory(env.DB, id)
  expect(await programsKept()).toEqual([false, false])
  await setState('error')
  expect(await programsKept()).toEqual([undefined, undefined])
})

it('says that a stopped workspace kept no programs once the token from before its stop is revoked or renewed', async () => {
  const { env, id, now, programsKept, setState } = await savedWorkspace()
  await setState('stopped')
  await markSandboxMemory(env.DB, id, now + 10)
  expect(await programsKept()).toEqual([true, true])
  await revokeWorkspaceToken(env.DB, id, now + 20)
  expect(await programsKept()).toEqual([false, false])
  await storeWorkspaceToken(env, id, 'renewed-token', now + 30)
  expect(await programsKept()).toEqual([false, false])
  await markSandboxMemory(env.DB, id, now + 40)
  expect(await programsKept()).toEqual([true, true])
})
