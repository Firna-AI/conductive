import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { reportRun } from './render-cli.ts'
import { writeMutationRun } from './result-write.ts'
import { writeScopeFile } from './scope.ts'
import { emptyLanguageResult, runIdentity, runWith } from './shared.ts'
import type { MutationLanguage } from './types.ts'

const base = 'base-commit'
const head = 'head-commit'

function writeJobOutput(
  folder: string,
  language: MutationLanguage,
  changed: boolean,
): string {
  writeScopeFile(folder, { language, base, head, changed })
  return writeMutationRun(
    folder,
    runWith(
      runIdentity(base, head, {}),
      emptyLanguageResult(language, 'no-changes'),
    ),
  )
}

describe('report of the two language jobs', () => {
  it('shows a language as failed when its job found changed lines but kept the no-changes result', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mutation-render-'))
    try {
      const run = reportRun({
        base,
        head,
        typescriptPath: writeJobOutput(join(root, 'ts'), 'typescript', true),
        rustPath: writeJobOutput(join(root, 'rust'), 'rust', false),
        environment: {},
      })

      expect(run.typescript?.status).toBe('failed')
      expect(run.typescript?.message).toBe(
        'The mutation job did not produce a result after it found changed lines.',
      )
      expect(run.rust?.status).toBe('no-changes')
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
