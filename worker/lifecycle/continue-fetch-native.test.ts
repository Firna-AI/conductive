import { expect, it } from 'vitest'

import { continueNativeFixture } from './continue-native.test-support'

it('downloads only the new objects and moves Continue to the new base', async () => {
  const f = await continueNativeFixture()
  const base = (await f.git('rev-parse', 'origin/main')).trim()
  await f.write('local-task.txt', 'local commit\n')
  await f.git('add', 'local-task.txt')
  await f.git('commit', '--quiet', '-m', 'Local task')
  const head = (await f.git('rev-parse', 'HEAD')).trim()
  const { localCommits, localWork } = await f.check()
  expect(localWork).toEqual({ uncommittedFiles: [], unpushedCommits: 1 })
  expect(localCommits).toEqual([head, base])
  expect(f.credentialIds).toEqual([])

  const fetched = await f.fetch(localCommits)
  expect(fetched.exitCode, fetched.stderr).toBe(0)
  expect(f.server.fetchPackObjectCounts).toEqual([4])
  expect(f.credentialIds).toEqual(['trusted-continue-fetch'])
  expect(await f.readStage('objects/info/alternates')).toBe(
    `${f.directory}/.git/objects\n`,
  )
  expect(await f.stageGit('rev-parse', 'refs/conductive/have/1')).toBe(
    `${head}\n`,
  )
  expect(await f.stageGit('rev-parse', 'refs/conductive/have/2')).toBe(
    `${base}\n`,
  )

  const moved = await f.move()
  expect(moved.exitCode, moved.stderr).toBe(0)
  expect(await f.git('branch', '--show-current')).toBe('owner/new\n')
  expect(await f.git('rev-parse', 'HEAD')).toBe(`${f.latest}\n`)
  expect(await f.git('rev-parse', 'owner/old')).toBe(`${head}\n`)
  expect(await f.read('base.txt')).toBe('latest base\n')
  expect(await f.read('clash.txt')).toBe('new base content\n')
})

it.each([
  [
    'the working repository is shallow',
    ['fetch', '--quiet', '--depth=1', 'origin'],
  ],
  [
    'the local base ref is missing',
    ['update-ref', '-d', 'refs/remotes/origin/main'],
  ],
] as const)('fetches the full history when %s', async (_reason, setup) => {
  const f = await continueNativeFixture()
  await f.git(...setup)
  const { localCommits } = await f.check()
  expect(localCommits).toBeUndefined()

  const fetched = await f.fetch(localCommits)
  expect(fetched.exitCode, fetched.stderr).toBe(0)
  expect(f.server.fetchPackObjectCounts).toEqual([8])
  await expect(f.readStage('objects/info/alternates')).rejects.toMatchObject({
    code: 'ENOENT',
  })
  const moved = await f.move()
  expect(moved.exitCode, moved.stderr).toBe(0)
  expect(await f.git('branch', '--show-current')).toBe('owner/new\n')
  expect(await f.git('rev-parse', 'HEAD')).toBe(`${f.latest}\n`)
})

it('fetches with reuse while the working Git config includes an unopened pipe', async () => {
  const f = await continueNativeFixture()
  const { localCommits } = await f.check()
  const stopCounting = await f.watchConfigReads()
  const fetched = await f.fetch(localCommits)
  expect(await stopCounting()).toBe(0)
  expect(fetched.exitCode, fetched.stderr).toBe(0)
  expect(f.server.fetchPackObjectCounts).toEqual([4])
  expect(await f.readStage('objects/info/alternates')).toBe(
    `${f.directory}/.git/objects\n`,
  )
  expect(f.credentialIds).toEqual(['trusted-continue-fetch'])
})

it('fetches the full history when reuse setup blocks on the working objects', async () => {
  const f = await continueNativeFixture()
  const { localCommits } = await f.check()
  if (!localCommits) throw new Error('Expected local commits for reuse.')
  await f.workingPipe('.git/objects/info/alternates')

  const fetched = await f.fetch(localCommits, 1)

  expect(fetched.exitCode, fetched.stderr).toBe(0)
  expect(f.server.fetchPackObjectCounts).toEqual([8])
  expect(f.credentialIds).toEqual(['trusted-continue-fetch'])
  await expect(f.readStage('objects/info/alternates')).rejects.toMatchObject({
    code: 'ENOENT',
  })
  expect(await f.stageGit('rev-parse', 'refs/heads/continue-base')).toBe(
    `${f.latest}\n`,
  )
})

it('rebuilds the stage and fetches the full history after the reuse fetch fails', async () => {
  const f = await continueNativeFixture()
  const { localCommits } = await f.check()
  f.server.rejectNextUploadPack = true
  const fetched = await f.fetch(localCommits)
  expect(fetched.exitCode, fetched.stderr).toBe(0)
  expect(f.credentialIds).toEqual([
    'trusted-continue-fetch',
    'trusted-continue-fetch',
  ])
  expect(f.server.fetchPackObjectCounts).toEqual([8])
  await expect(f.readStage('objects/info/alternates')).rejects.toMatchObject({
    code: 'ENOENT',
  })
  expect(await f.stageGit('for-each-ref', 'refs/conductive/have/')).toBe('')
  const moved = await f.move()
  expect(moved.exitCode, moved.stderr).toBe(0)
  expect(await f.git('rev-parse', 'HEAD')).toBe(`${f.latest}\n`)
})
