import { describe, expect, it } from 'vitest'
import {
  isMutationSource,
  repositoryPath,
  rootProject,
  sdkHelperProject,
} from './projects.ts'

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

describe('mutation sources', () => {
  it('mutates source files of each project and skips tests, test helpers, and generated code', () => {
    const root = rootProject(repositoryRoot)
    const helper = sdkHelperProject(repositoryRoot)
    const cases: [string, typeof root, boolean][] = [
      ['src/chat/rows.ts', root, true],
      ['worker/app.tsx', root, true],
      ['desktop/scripts/sign.ts', root, true],
      ['src/chat/rows.test.ts', root, false],
      ['src/chat/rows.test.tsx', root, false],
      ['worker/chat/runtime.test-support.ts', root, false],
      ['worker/test-support/harness.ts', root, false],
      ['src/chat/dev/main.ts', root, false],
      ['src/shared/generated/RunnerEvent.ts', root, false],
      ['src/env.d.ts', root, false],
      ['src/chat/rows.js', root, false],
      ['docs/mockups/src/render.ts', root, false],
      ['tools/mutation-report/stryker-reporter.ts', root, false],
      ['src/main.ts', helper, true],
      ['test-support/sdk.ts', helper, false],
      ['scripts/build.ts', helper, false],
    ]
    for (const [path, project, expected] of cases) {
      expect(isMutationSource(path, project), `${project.name}: ${path}`).toBe(
        expected,
      )
    }
  })
})
