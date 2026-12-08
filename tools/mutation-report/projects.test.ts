import { describe, expect, it } from 'vitest'
import { repositoryPath, rootProject, sdkHelperProject } from './projects.ts'

// The folders do not exist, so the projects find no test files. The path
// rule needs only their working folders.
const repositoryRoot = '/missing-repository'

describe('mutant file paths', () => {
  it('gives each StrykerJS file name as a path from the repository root', () => {
    const helper = sdkHelperProject(repositoryRoot)
    const root = rootProject(repositoryRoot)

    expect(
      repositoryPath(
        '/missing-repository/runner/sdk-helper/src/main.ts',
        helper,
        repositoryRoot,
      ),
    ).toBe('runner/sdk-helper/src/main.ts')
    expect(repositoryPath('src/main.ts', helper, repositoryRoot)).toBe(
      'runner/sdk-helper/src/main.ts',
    )
    expect(
      repositoryPath('/missing-repository/src/app.ts', root, repositoryRoot),
    ).toBe('src/app.ts')
  })
})
