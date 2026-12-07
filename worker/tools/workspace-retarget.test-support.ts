import { TOOL_TURN_HEADER } from '../../src/shared/agent-tools'
import { agentWorkspacePaths } from '../../src/shared/agent-workspaces.test-support'
import type { Session } from '../../src/shared/generated/Session'
import { mergeQueuePaths } from '../../src/shared/merge-queue'
import { CLAUDE } from '../chat/harness.test-support'
import { OUTER_MACHINE_ORIGIN } from '../chat/integration/outer-runtime.test-support'
import {
  OTHER_WORKSPACE,
  OUTER_ORG,
  OUTER_REPOSITORY,
  OUTER_TOKEN,
  OUTER_WORKSPACE,
} from '../chat/integration/outer-seed.test-support'
import { chatKey } from '../chat/storage-keys'
import type { StoredTurn } from '../chat/types'
import { featureFixture } from '../features/fixture.test-support'
import { activeWorkspace } from '../github/data'
import { RepositoryGitHub } from '../github/fake-repository'
import { HEAD_SHA } from '../github/fake-pull'
import { BASE_CHANGE_JOB_KEY } from '../lifecycle/base-change-job'
import { saveGitHubTokens } from '../security/github-tokens'

export const RETARGET_BRANCH = 'release/next'
export const RETARGET_TOKEN = 'member-retarget-token'

const CALLING_TURN = 'retarget-turn'
const session: Session = {
  id: 'retarget-session',
  workspaceId: OUTER_WORKSPACE,
  title: null,
  choice: CLAUDE,
  startedBy: null,
  createdAt: 1,
  closedAt: null,
  activeTurnId: CALLING_TURN,
  activeTurnStartedAt: 1,
  retryMessageId: null,
  sourceSessionId: null,
  loginAvailable: true,
  loginShared: true,
}
const turn: StoredTurn = {
  id: CALLING_TURN,
  sessionId: session.id,
  senderId: 'member',
  messageIds: [],
  state: 'running',
  startedAt: 1,
  closeAfterStop: false,
}

export async function retargetFixture(
  bundle: string,
  storedBase: string | null = null,
) {
  let github: RepositoryGitHub | undefined
  const active = await featureFixture(bundle, {
    outbound: (request, fallback) => {
      const path = new URL(request.url).pathname
      return github && (path === '/graphql' || path.startsWith('/repos/'))
        ? github.fetch(request)
        : fallback(request)
    },
  })
  const db = active.env.DB
  try {
    const api = (github = new RepositoryGitHub(active.github))
    api.branches.set(`refs/heads/${RETARGET_BRANCH}`, 'release-tip')
    api.comparisons.set(
      `refs/heads/${RETARGET_BRANCH}`,
      new Map([[HEAD_SHA, 1]]),
    )
    await db.batch([
      db.prepare(
        "INSERT INTO github_installations (id, account_login, account_type, created_at) VALUES (1, 'Codertocat', 'User', 1)",
      ),
      db
        .prepare(
          'UPDATE repositories SET github_repository_id = ?, full_name = ?, installation_id = 1 WHERE id = ?',
        )
        .bind(api.repositoryId, api.fullName, OUTER_REPOSITORY),
      db
        .prepare(
          "UPDATE workspaces SET branch = 'changes', state = 'stopped', base_branch = ? WHERE id = ?",
        )
        .bind(storedBase, OTHER_WORKSPACE),
    ])
    await Promise.all([
      active.actor().seedFeatureState({
        [chatKey('session', session.id)]: session,
        [chatKey('turn', turn.id)]: turn,
      }),
      saveGitHubTokens(
        active.env,
        'member',
        {
          accessToken: RETARGET_TOKEN,
          expiresAt: null,
          refreshToken: null,
          refreshExpiresAt: null,
        },
        Date.now(),
      ),
    ])
    const actor = active.actor(OTHER_WORKSPACE)
    const post = (
      path: string,
      body: unknown,
      turnId: string | null = CALLING_TURN,
    ) =>
      active.runtime.dispatchFetch(`${OUTER_MACHINE_ORIGIN}${path}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${OUTER_TOKEN}`,
          'Content-Type': 'application/json',
          ...(turnId !== null && { [TOOL_TURN_HEADER]: turnId }),
        },
        body: JSON.stringify(body),
      })
    return {
      ...active,
      db,
      api,
      post,
      targetActor: actor,
      retarget: (
        baseBranch = RETARGET_BRANCH,
        id = OTHER_WORKSPACE,
        turn?: string | null,
      ) => post(agentWorkspacePaths.retarget(id), { baseBranch }, turn),
      target: (id = OTHER_WORKSPACE) =>
        db
          .prepare('SELECT base_branch FROM workspaces WHERE id = ?')
          .bind(id)
          .first('base_branch'),
      pending: async () =>
        new Map(await actor.inspectFeatureState()).get(BASE_CHANGE_JOB_KEY),
      patches: () => api.requests.filter(({ method }) => method === 'PATCH'),
      queue: () =>
        active.request(mergeQueuePaths.entry(OUTER_ORG, OTHER_WORKSPACE), {
          method: 'POST',
          headers: { Cookie: active.cookies.memberCookie },
          body: '{}',
        }),
      refresh: async () => {
        const workspace = await activeWorkspace(db, OTHER_WORKSPACE, OUTER_ORG)
        if (!workspace) throw new Error('The workspace is missing.')
        return actor.refreshGitHub(workspace, {
          userId: 'member',
          requireWritable: true,
        })
      },
    }
  } catch (error) {
    await active.dispose()
    throw error
  }
}

export type RetargetFixture = Awaited<ReturnType<typeof retargetFixture>>

export async function seedForeignRetarget(db: D1Database) {
  await db.batch([
    db.prepare(
      "INSERT INTO sections (id, org_id, name, position, is_default, created_at) VALUES ('foreign', 'other-org', 'General', 0, 1, 1)",
    ),
    db.prepare(
      "INSERT INTO repositories (id, org_id, github_repository_id, full_name, default_branch, installation_id) VALUES ('foreign-repo', 'other-org', 186853002, 'Codertocat/Hello-World', 'main', 1)",
    ),
    db.prepare(
      "INSERT INTO workspaces (id, org_id, repository_id, section_id, owner_user_id, name, branch, state, created_at, updated_at) VALUES ('foreign-workspace', 'other-org', 'foreign-repo', 'foreign', 'outsider', 'Private', 'changes', 'stopped', 1, 1)",
    ),
  ])
}
