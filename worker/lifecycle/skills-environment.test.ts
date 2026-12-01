import { expect, it } from 'vitest'

import { setupBackendTests } from './backend-test-hooks'
import { seededCompletedWorkspace } from './backend-workspace.test-support'
import { createCompletedWorkspace } from './completed-creation-test-support'
import { resumeCompletedWorkspace } from './completed-resume-test-support'
import { FIRST_MESSAGE } from './durable-test-support'
import { workspaceRepositoryLocations } from './repository-location-data'
import { saveEnvironment } from './runner-environment-test-support'
import { sandboxEnvironment } from './sandbox-environment'
import { readWorkspace } from './workspace-data'

const fixtureForTest = setupBackendTests()

async function saveSkillsSettings(
  { runtime, org }: ReturnType<typeof fixtureForTest>,
  repository: string,
  trust: string,
  rulesFile: string,
): Promise<void> {
  const db = runtime.env.DB
  await db.batch([
    db
      .prepare(
        `UPDATE settings SET skills_repository = ?, trusted_skills_repository = ?
         WHERE org_id = ?`,
      )
      .bind(repository, trust, org.id),
    db
      .prepare('UPDATE settings SET skills_rules_file = ? WHERE org_id = ?')
      .bind(rulesFile, org.id),
  ])
}

it('sets skills at create and refreshes them at each resume, overriding org env vars also when invalid or removed', async () => {
  const fixture = fixtureForTest()
  const { runtime, org, user, boat } = fixture
  await saveEnvironment(fixture, 'test-secret', false, {
    CONDUCTIVE_SKILLS_REPOSITORY: 'env/override',
    CONDUCTIVE_TRUSTED_SKILLS_REPOSITORY: 'env/override',
    CONDUCTIVE_SKILLS_RULES_FILE: 'env/rules.md',
  })
  await saveSkillsSettings(
    fixture,
    'Owner/Skills',
    'owner/skills',
    'global/AGENTS.md',
  )
  const resumes: unknown[] = []
  const fetch = runtime.dependencies.fetch
  runtime.dependencies.fetch = async (request) => {
    if (new URL(request.url).pathname.endsWith('/resume'))
      resumes.push(await request.clone().json())
    return fetch(request)
  }
  const created = await fixture.run(() =>
    createCompletedWorkspace(runtime, org.id, user, {
      repositoryId: fixture.repositoryId,
      firstMessage: FIRST_MESSAGE,
    }),
  )
  expect(boat.starts[0]).toMatchObject({
    env: {
      CONDUCTIVE_SKILLS_REPOSITORY: 'Owner/Skills',
      CONDUCTIVE_TRUSTED_SKILLS_REPOSITORY: 'owner/skills',
      CONDUCTIVE_SKILLS_RULES_FILE: 'global/AGENTS.md',
    },
  })
  const actor = fixture.actors.get(created.workspace.id)?.endpoint()
  if (!actor) throw new Error('Missing workspace controller')
  for (const [repository, trust, rulesFile, expected, expectedRulesFile] of [
    ['other/new-skills', '', 'new.md', 'other/new-skills', 'new.md'],
    ['owner/../bad', 'owner/../bad', 'invalid.md', '', ''],
    ['', 'owner/skills', 'removed.md', '', ''],
  ]) {
    await saveSkillsSettings(fixture, repository, trust, rulesFile)
    await actor.lifecycleStopped()
    boat.states.set('bx_1', 'archived')
    await fixture.run(() =>
      resumeCompletedWorkspace(runtime, org.id, created.workspace.id, user.id),
    )
    expect(resumes.at(-1)).toMatchObject({
      env: {
        CONDUCTIVE_SKILLS_REPOSITORY: expected,
        CONDUCTIVE_TRUSTED_SKILLS_REPOSITORY: '',
        CONDUCTIVE_SKILLS_RULES_FILE: expectedRulesFile,
      },
    })
  }
  expect(resumes).toHaveLength(3)
  await saveSkillsSettings(fixture, 'retention/skills', 'RETENTION/SKILLS', '')
  await actor.lifecycleStopped()
  boat.states.set('bx_1', 'archived')
  await fixture.setTime(runtime.dependencies.now() + 1_123_200_000)
  await fixture.advanceTo(runtime.dependencies.now(), created.workspace.id)
  expect(resumes).toHaveLength(4)
  expect(resumes.at(-1)).toMatchObject({
    env: {
      CONDUCTIVE_SKILLS_REPOSITORY: 'retention/skills',
      CONDUCTIVE_TRUSTED_SKILLS_REPOSITORY: 'retention/skills',
      CONDUCTIVE_SKILLS_RULES_FILE: '',
      CONDUCTIVE_DISK_KEEPALIVE: '1',
    },
  })
})

it('uses the invalid path in the sandbox environment only above 4,096 UTF-8 bytes or for NUL', async () => {
  const fixture = fixtureForTest()
  const { runtime, org } = fixture
  const db = runtime.env.DB
  const { id } = await seededCompletedWorkspace(fixture)
  const input = {
    workspace: await readWorkspace(db, org.id, id),
    environment: {},
    locations: await workspaceRepositoryLocations(db, id),
    defaultBranch: 'main',
    diskKeepalive: false,
  }
  const asciiPath = 'a'.repeat(4_096)
  const multibytePath = 'é'.repeat(2_048)
  const invalidPath = '/invalid-rules-file-path'
  for (const [name, rulesFile, expected] of [
    ['4,096 ASCII bytes', asciiPath, asciiPath],
    ['4,097 ASCII bytes', `${asciiPath}a`, invalidPath],
    ['4,096 multi-byte UTF-8 bytes', multibytePath, multibytePath],
    ['4,097 multi-byte UTF-8 bytes', `${multibytePath}a`, invalidPath],
    ['NUL in the path', 'global/A\0GENTS.md', invalidPath],
  ]) {
    await saveSkillsSettings(fixture, 'Owner/Skills', '', rulesFile)
    const environment = await sandboxEnvironment(runtime.env, input)
    expect.soft(environment.CONDUCTIVE_SKILLS_RULES_FILE, name).toBe(expected)
  }
})
