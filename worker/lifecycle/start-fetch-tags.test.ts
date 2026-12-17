import { expect, it } from 'vitest'

import { setupBackendTests } from './backend-test-hooks'
import { defaultBranchFixture } from './default-branch-test-support'
import { workspacePhaseCommand } from './start-command'
import { readWorkspace } from './workspace-data'

const backendFixture = setupBackendTests()

it('fetches the start and base refs without tags from a default-branch image', async () => {
  const backend = backendFixture()
  const fixture = await defaultBranchFixture(backend)
  try {
    const main = await fixture.createRemoteCommit()
    await fixture.git(
      'fetch',
      '--no-tags',
      fixture.remote,
      '+refs/heads/main:refs/remotes/origin/main',
    )
    await fixture.git(
      'checkout',
      '--quiet',
      '-B',
      'main',
      '--track',
      'origin/main',
    )
    await fixture.git(
      'symbolic-ref',
      'refs/remotes/origin/HEAD',
      'refs/remotes/origin/main',
    )
    const start = await fixture.createRemoteCommit(
      'refs/heads/feature/picked',
      {
        parent: main,
        message: 'Start branch',
      },
    )
    const base = await fixture.createRemoteCommit('refs/heads/main', {
      parent: main,
      message: 'New default commit',
    })
    await fixture.remoteGit('config', 'user.name', 'Tag Author')
    await fixture.remoteGit('config', 'user.email', 'tags@example.test')
    await fixture.remoteGit(
      'tag',
      '-a',
      'default-annotated',
      '-m',
      'Default tag',
      base,
    )
    await fixture.remoteGit('tag', 'default-lightweight', main)
    await fixture.remoteGit(
      'tag',
      '-a',
      'start-annotated',
      '-m',
      'Start tag',
      start,
    )
    await fixture.remoteGit('tag', 'start-lightweight', start)
    const row = await readWorkspace(
      backend.runtime.env.DB,
      backend.org.id,
      fixture.auth.workspaceId,
    )
    const job = await backend.starts.get(row.id)?.job()
    if (!job || job.kind !== 'create' || job.phase !== 'fetch')
      throw new Error('Missing fetch job')
    const result = await fixture.execute(
      workspacePhaseCommand(
        row,
        {
          ...job,
          startBranch: 'feature/picked',
          baseBranch: 'main',
          repositoryLocations: [
            {
              repositoryId: row.repositoryId,
              variable: 'CONDUCTIVE_REPOSITORY_REPOSITORY_DIR',
              directory: fixture.directory,
            },
          ],
        },
        null,
      ),
    )
    expect({
      exitCode: result.exitCode,
      branches: await fixture.git(
        'for-each-ref',
        '--format=%(refname) %(objectname)',
        'refs/remotes/origin/feature/picked',
        'refs/remotes/origin/main',
      ),
      tags: await fixture.git(
        'for-each-ref',
        '--format=%(refname)',
        'refs/tags',
      ),
    }).toEqual({
      exitCode: 0,
      branches: `refs/remotes/origin/feature/picked ${start}\nrefs/remotes/origin/main ${base}\n`,
      tags: '',
    })
  } finally {
    await fixture.dispose()
  }
})
