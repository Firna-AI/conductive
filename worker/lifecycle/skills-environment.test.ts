import { expect, it } from 'vitest'

import { setupBackendTests } from './backend-test-hooks'
import { createCompletedWorkspace } from './completed-creation-test-support'
import { resumeCompletedWorkspace } from './completed-resume-test-support'
import { FIRST_MESSAGE } from './durable-test-support'
import { saveEnvironment } from './runner-environment-test-support'

const fixtureForTest = setupBackendTests()

it('sets skills at create and refreshes them at each resume, overriding org env vars also when invalid or removed', async () => {
  const fixture = fixtureForTest()
  const { runtime, org, user, boat } = fixture
  const save = async (repository: string, trust: string, rulesFile: string) => {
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
  await saveEnvironment(fixture, 'test-secret', false, {
    CONDUCTIVE_SKILLS_REPOSITORY: 'env/override',
    CONDUCTIVE_TRUSTED_SKILLS_REPOSITORY: 'env/override',
    CONDUCTIVE_SKILLS_RULES_FILE: 'env/rules.md',
  })
  await save('Owner/Skills', 'owner/skills', 'global/AGENTS.md')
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
    await save(repository, trust, rulesFile)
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
  await save('retention/skills', 'RETENTION/SKILLS', '')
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
