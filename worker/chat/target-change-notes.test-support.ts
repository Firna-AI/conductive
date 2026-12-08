import { expect } from 'vitest'
import type { Session } from '../../src/shared/generated/Session'
import { sessionTranscriptPath } from '../../src/shared/sessions'
import type { GitHubTestHarness } from '../github/test-harness'
import { TEST_ORIGIN, TEST_TIME } from '../test-support/harness'
import { CLAUDE } from './harness.test-support'
import { chatKey } from './storage-keys'

export const branch = 'release/fixture-secret'
export const pullUrl = 'https://github.com/Codertocat/Hello-World/pull/2'

export async function seedTargetSessions(harness: GitHubTestHarness) {
  const f = await harness.seed()
  const workspaceId = f.workspace.id
  const actor = harness.actor(workspaceId)
  await actor.ready
  const environment = {
    GITHUB_APP_PRIVATE_KEY: harness.env.GITHUB_APP_PRIVATE_KEY ?? '',
    GITHUB_CLIENT_ID: workspaceId,
    CONDUCTIVE_MODELS: JSON.stringify([
      { ...CLAUDE, label: 'Test model', efforts: ['high'] },
    ]),
  }
  await actor.configure({ environment })
  const open: Session = {
    id: 'open-session',
    workspaceId,
    title: 'Open session',
    createdAt: TEST_TIME,
    closedAt: null,
    choice: CLAUDE,
    startedBy: null,
    activeTurnId: null,
    activeTurnStartedAt: null,
    retryMessageId: null,
    sourceSessionId: null,
    loginAvailable: true,
    loginShared: false,
  }
  const closed = { ...open, id: 'closed-session', closedAt: TEST_TIME }
  await Promise.all([
    actor.api.storage.put(chatKey('session', open.id), open),
    actor.api.storage.put(chatKey('session', closed.id), closed),
  ])
  harness.api.branches.set(`refs/heads/${branch}`, 'release-tip')
  const notes = async () =>
    (await actor.api.controls.history(workspaceId)).events.filter(
      ({ event }) => event.type === 'workspace.target-changed',
    )
  const transcript = async (sessionId: string) => {
    const path = sessionTranscriptPath(f.orgId, workspaceId, sessionId, 'full')
    const response = await actor.fetch(
      new Request(`${TEST_ORIGIN}${path}`, { headers: { Cookie: f.session } }),
    )
    expect(response.status, await response.clone().text()).toBe(200)
    const body: { markdown: string } = await response.json()
    return body.markdown
  }
  const target = () =>
    harness.env.DB.prepare('SELECT base_branch FROM workspaces WHERE id = ?')
      .bind(workspaceId)
      .first('base_branch')
  return {
    ...f,
    workspaceId,
    actor,
    environment,
    open,
    closed,
    notes,
    transcript,
    target,
  }
}
