import { onTestFinished } from 'vitest'

import { MACHINE_PATHS } from '../../src/shared/agent-tools'
import type { ServiceReport } from '../../src/shared/generated/ServiceReport'
import { SERVICE_ROOT } from '../services/storage'
import { FakeInstabox } from '../test-support/fake-instabox'
import type { backendFixture } from './backend-test-support'
import { readyWorkspace } from './software-restart.test-support'
import { readWorkspaceToken } from './tokens'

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

function workspaceActor(fixture: Fixture, workspaceId: string) {
  const actor = fixture.actors.get(workspaceId)
  if (!actor) throw new Error('The workspace actor is missing.')
  return actor
}

/** The service records that the workspace object saved for its services. */
export async function serviceRecords(fixture: Fixture, workspaceId: string) {
  const { controls } = workspaceActor(fixture, workspaceId).native.api
  const records = await controls.rawRecords()
  return [...records].filter(([key]) => key.startsWith(SERVICE_ROOT))
}

/**
 * A runner that offers services reports one running service, so that the
 * workspace object saves the service catalogue. Gives the saved records.
 */
export async function reportService(fixture: Fixture, workspaceId: string) {
  const { env, dependencies } = fixture.runtime
  const { peers, controls } = workspaceActor(fixture, workspaceId).native.api
  await peers.connectRunner('services', {
    url: `${env.MACHINE_ORIGIN}${MACHINE_PATHS.runner}`,
    headers: {
      Authorization: `Bearer ${await readWorkspaceToken(env, workspaceId)}`,
    },
  })
  onTestFinished(async () => {
    await peers.close('services')
    await controls.drain()
  })
  await peers.receiveRunner('services', {
    type: 'hello',
    workspaceId,
    streamId: 'services-stream',
    processStartId: '00000000-0000-4000-8000-000000000001',
    protocolVersion: 2,
    services: true,
  })
  const report: ServiceReport = {
    bootId: 'boot-one',
    revision: 1,
    services: [
      {
        serviceId: 'service-web',
        generation: 'run-one',
        name: 'web',
        program: 'node dev',
        folder: 'code/project',
        status: {
          state: 'running',
          startedAt: dependencies.now() - 1_000,
          endedAt: null,
          result: null,
        },
        ports: [3000],
      },
    ],
  }
  await peers.receiveRunner('services', {
    type: 'services.report.part',
    transferId: 'report',
    part: { partNumber: 1, finalPart: true, text: JSON.stringify(report) },
  })
  return serviceRecords(fixture, workspaceId)
}
