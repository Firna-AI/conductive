import { FakeInstabox } from '../test-support/fake-instabox'
import type { backendFixture } from './backend-test-support'
import { readyWorkspace } from './software-restart.test-support'

type Fixture = Awaited<ReturnType<typeof backendFixture>>

/** A ready workspace whose sandbox runs on the app's Instabox account. */
export async function instaboxWorkspace(fixture: Fixture) {
  const { runtime } = fixture
  const server = new FakeInstabox()
  runtime.env.SANDBOX_PROVIDER_ACCOUNTS = JSON.stringify({
    instabox: {
      kind: 'instabox',
      apiKey: server.apiKey,
      baseSnapshotId: 'sn_base',
    },
  })
  const fetch = runtime.dependencies.fetch
  runtime.dependencies.fetch = (request) =>
    new URL(request.url).hostname === 'api.instabox.sh'
      ? server.fetch(request)
      : fetch(request)
  const ready = await readyWorkspace(fixture)
  server.machines.set('sandbox-one', {
    id: 'sandbox-one',
    name: 'workspace',
    state: 'running',
    ready: true,
    metadata: {},
    persistentDiskGiB: 55,
    runStartedAt: server.now,
    maxRunMinutes: 30,
  })
  await runtime.env.DB.prepare(
    'UPDATE workspaces SET provider_account = ?, sandbox_id = ? WHERE id = ?',
  )
    .bind('instabox', 'sandbox-one', ready.workspaceId)
    .run()
  return { ...ready, server }
}

export function actionContext(fixture: Fixture, workspaceId: string) {
  return {
    env: fixture.runtime.env,
    dependencies: fixture.runtime.dependencies,
    orgId: fixture.org.id,
    workspaceId,
  }
}
