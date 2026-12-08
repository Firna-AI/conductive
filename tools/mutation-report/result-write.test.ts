import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readMutationRun } from './result-read.ts'
import { writeMutationRun } from './result-write.ts'
import { EMPTY_COUNTS, type MutationRun } from './types.ts'

const run: MutationRun = {
  version: 1,
  base: 'base-commit',
  head: 'head-commit',
  typescript: {
    language: 'typescript',
    status: 'failed',
    durationMs: 0,
    total: 0,
    tested: 0,
    counts: { ...EMPTY_COUNTS },
    missed: [],
    noCoverage: [],
    notSeen: [],
    ignoredStatic: 0,
    message: 'Stryker exited with 1.',
  },
}

describe('mutation result file', () => {
  it('creates a missing output folder and writes a result that the reader reads back', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mutation-result-'))
    try {
      let path = ''
      expect(() => {
        path = writeMutationRun(join(root, 'missing', 'typescript'), run)
      }).not.toThrow()
      expect(readMutationRun(path)).toEqual(run)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
