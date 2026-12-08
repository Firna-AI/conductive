import { mkdtemp, rm, writeFile } from 'node:fs/promises'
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
  rust: {
    language: 'rust',
    status: 'no-changes',
    durationMs: 0,
    total: 0,
    tested: 0,
    counts: { ...EMPTY_COUNTS },
    missed: [],
    noCoverage: [],
    notSeen: [],
    ignoredStatic: 0,
  },
}

describe('mutation result reader', () => {
  it('reads no result from a file of another format version', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mutation-read-'))
    try {
      const path = writeMutationRun(root, run)
      expect(readMutationRun(path)).toEqual(run)

      await writeFile(path, JSON.stringify({ ...run, version: 2 }))
      expect(readMutationRun(path)).toBeUndefined()
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
