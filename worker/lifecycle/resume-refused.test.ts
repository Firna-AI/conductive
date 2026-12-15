import { expect, it } from 'vitest'

import { TEST_TIME } from '../test-support/harness'
import { setupBackendTests } from './backend-test-hooks'
import { FIRST_MESSAGE } from './durable-test-support'
import { createCompletedWorkspace } from './completed-creation-test-support'
import { resumeCompletedWorkspace as resumeWorkspace } from './completed-resume-test-support'

const backendFixture = setupBackendTests()

it('fails a resume at once with a recovery message when the provider refuses it', async () => {
  const fixture = await backendFixture()
  try {
    const { runtime, org, user, boat } = fixture
    const created = await fixture.run(() =>
      createCompletedWorkspace(runtime, org.id, user, {
        repositoryId: fixture.repositoryId,
        firstMessage: FIRST_MESSAGE,
      }),
    )
    const endpoint = runtime.workspace(created.workspace.id)
    await endpoint.lifecycleStopped()
    boat.states.set('bx_1', 'archived')
    let resumes = 0
    const fetch = runtime.dependencies.fetch
    runtime.dependencies.fetch = async (request) => {
      if (!new URL(request.url).pathname.endsWith('/resume'))
        return fetch(request)
      resumes += 1
      return Response.json(
        { ok: false, status: 409, code: 'resume_failed' },
        { status: 409 },
      )
    }
    await fixture.setTime(TEST_TIME + 5_000_000)
    await expect(
      fixture.run(() =>
        resumeWorkspace(runtime, org.id, created.workspace.id, user.id),
      ),
    ).rejects.toMatchObject({
      code: 'workspace_start_failed',
      message:
        'The cloud computer cannot resume. Send feedback, and we will recover it.',
    })
    expect(resumes).toBe(1)
    expect(await endpoint.readLifecycle()).toMatchObject({
      state: 'error',
      error: {
        code: 'workspace_start_failed',
        message:
          'The cloud computer cannot resume. Send feedback, and we will recover it.',
      },
    })
  } finally {
    await fixture.dispose()
  }
})
