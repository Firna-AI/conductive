import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { filePaths } from '../../src/shared/files'
import type { RunnerFileCommand } from '../../src/shared/generated/RunnerFileCommand'
import { chatFilesStorage } from '../chat/files-storage'
import { createChatFixture, WORKSPACE_ID } from '../chat/harness.test-support'
import { captureEnvironment } from '../chat/runner-output.test-support'
import {
  createHarness,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import { createFilesHandler } from './handlers'
import { standaloneFileLists } from './test-support/list-reads'
import { WorkspaceFiles } from './workspace'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
})
afterAll(async () => {
  await harness.dispose()
})

async function sizeErrorRoutes(
  result: (command: RunnerFileCommand) => unknown,
) {
  const f = await createChatFixture(harness)
  await captureEnvironment(f, { TOKEN: 'test-secret' })
  const files = new WorkspaceFiles(chatFilesStorage(f.storage), () => 'read-1')
  files.runner.attach('files', (command) => {
    files.runner.receive('files', {
      type:
        command.type === 'file.read' ? 'file.read.result' : 'file.diff.result',
      requestId: command.requestId,
      result: result(command),
    })
  })
  const handler = createFilesHandler({
    maxFileBytes: 8,
    fileLists: standaloneFileLists(() => files),
    workspaceFiles: () => files,
    repositoryRoot: () => '/home/user/repo',
    fetch: harness.boat.fetch,
    now: () => TEST_TIME,
  })
  return (route: typeof filePaths.content, path: string) =>
    handler(f.request(route(f.org.id, WORKSPACE_ID, path)), f.env)
}

const runnerError = {
  code: 'file_too_large',
  message: 'The file exceeds the read limit.',
  sizeBytes: 9,
  limitBytes: 8,
}
const browserError = {
  ...runnerError,
  message: 'The file is too large to open.',
}

it('returns filtered labels on file content and download size errors', async () => {
  const request = await sizeErrorRoutes(() => ({
    ok: false,
    error: runnerError,
  }))

  for (const route of [filePaths.content, filePaths.download]) {
    const response = await request(route, 'files/test-secret.txt')
    expect(response.status).toBe(413)
    expect(await response.json()).toEqual({
      error: { ...browserError, displayPath: 'files/[redacted].txt' },
    })
  }
})

it('names a label that equals the path on file and diff size errors', async () => {
  const request = await sizeErrorRoutes(() => ({
    ok: false,
    error: runnerError,
  }))

  for (const route of [filePaths.content, filePaths.diff]) {
    const response = await request(route, 'coverage/report.html')
    expect(response.status).toBe(413)
    expect(await response.json()).toMatchObject({
      error: { displayPath: 'coverage/report.html' },
    })
  }
})

it.each([
  {
    name: 'the runner reports a deletion',
    state: { currentExists: false },
    expected: { currentExists: false },
  },
  {
    name: 'the runner reports a current file',
    state: { currentExists: true },
    expected: { currentExists: true },
  },
  { name: 'an older runner omits the state', state: {}, expected: {} },
  {
    name: 'the runner sends malformed state',
    state: { currentExists: 'false' },
    expected: {},
  },
])(
  'returns a filtered diff size error when $name',
  async ({ state, expected }) => {
    const request = await sizeErrorRoutes(() => ({
      ok: false,
      error: { ...runnerError, ...state },
    }))

    const response = await request(filePaths.diff, 'files/test-secret.txt')
    expect(response.status).toBe(413)
    expect(await response.json()).toEqual({
      error: {
        ...browserError,
        displayPath: 'files/[redacted].txt',
        ...expected,
      },
    })
  },
)

it.each([
  {
    change: 'a changed binary file',
    patch: 'GIT binary patch\n',
    sizeBytes: 17,
    currentExists: true,
  },
  {
    change: 'a deleted binary file',
    patch: 'deleted file mode 100644\n',
    sizeBytes: 25,
    currentExists: false,
  },
])(
  'reports the file state when the Worker size limit rejects $change',
  async ({ patch, sizeBytes, currentExists }) => {
    const request = await sizeErrorRoutes((command) => ({
      ok: true,
      diff: {
        path: command.path,
        displayPath: 'test-secret-[redacted].bin',
        baseBranch:
          command.type === 'file.diff' ? command.defaultBranch : 'main',
        oldContent: null,
        newContent: null,
        patch,
        binary: true,
      },
    }))

    const response = await request(
      filePaths.diff,
      'test-secret-runner-only.bin',
    )
    expect(response.status).toBe(413)
    expect(await response.json()).toEqual({
      error: {
        ...browserError,
        sizeBytes,
        displayPath: '[redacted]-[redacted].bin',
        currentExists,
      },
    })
  },
)
