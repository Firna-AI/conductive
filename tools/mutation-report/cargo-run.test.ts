import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { runCargoMutation } from './cargo-run.ts'
import { readMutationRun } from './result-read.ts'
import { resultPath } from './result-write.ts'
import { runIdentity } from './shared.ts'
import type { RunProcess, TimedProcessInput } from './timed-process.ts'
import { EMPTY_COUNTS } from './types.ts'

const rustSection = [
  'diff --git a/crates/x/src/lib.rs b/crates/x/src/lib.rs',
  '--- a/crates/x/src/lib.rs',
  '+++ b/crates/x/src/lib.rs',
  '@@ -1,0 +2 @@',
  '+fn added() {}',
  '',
].join('\n')
const typescriptSection = [
  'diff --git a/src/a.ts b/src/a.ts',
  '--- a/src/a.ts',
  '+++ b/src/a.ts',
  '@@ -1,0 +2 @@',
  '+export {}',
  '',
].join('\n')

/** A fake cargo-mutants that writes the outputs of a real 27.1.0 run. */
function fakeCargoMutants(
  calls: TimedProcessInput[],
  code: number,
): RunProcess {
  return async (input) => {
    calls.push(input)
    const output = input.arguments[input.arguments.indexOf('--output') + 1]
    mkdirSync(join(output, 'mutants.out'), { recursive: true })
    for (const name of ['mutants.json', 'outcomes.json']) {
      const fixture = new URL(
        `./test-support/cargo-mutants-27.1.0/${name}`,
        import.meta.url,
      )
      copyFileSync(fixture, join(output, 'mutants.out', name))
    }
    return { code, signal: null, timedOut: false, log: 'run ended' }
  }
}

describe('Rust mutation run', () => {
  it('runs cargo-mutants on the Rust sections of the diff and counts an exit with 2 as complete', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mutation-cargo-'))
    try {
      const calls: TimedProcessInput[] = []
      const times = [1_000, 61_000]
      await runCargoMutation({
        identity: runIdentity('base-commit', 'head-commit', {}),
        diff: `${typescriptSection}${rustSection}`,
        timeLimitMinutes: 20,
        outputDirectory: root,
        environment: { PATH: '/bin' },
        runProcess: fakeCargoMutants(calls, 2),
        now: () => times.shift() ?? 0,
      })

      const call = calls[0]
      const diffPath = call.arguments[call.arguments.indexOf('--in-diff') + 1]
      expect(readFileSync(diffPath, 'utf8')).toBe(rustSection)
      expect(call.environment).toEqual({ PATH: '/bin', CARGO_INCREMENTAL: '1' })
      expect(call.remainingMs).toBe(1_200_000)
      const result = readMutationRun(resultPath(root))?.rust
      expect(result?.status).toBe('complete')
      expect(result?.durationMs).toBe(60_000)
      expect(result?.counts).toEqual({
        ...EMPTY_COUNTS,
        caught: 1,
        timedOut: 1,
        missed: 1,
        unviable: 1,
        untested: 1,
      })
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('writes a no-changes result and starts no tool when the diff changes no Rust line', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mutation-cargo-'))
    try {
      const calls: TimedProcessInput[] = []
      await runCargoMutation({
        identity: runIdentity('base-commit', 'head-commit', {}),
        diff: typescriptSection,
        timeLimitMinutes: 20,
        outputDirectory: root,
        environment: {},
        runProcess: fakeCargoMutants(calls, 0),
        now: () => 0,
      })

      expect(calls).toEqual([])
      expect(readMutationRun(resultPath(root))?.rust?.status).toBe('no-changes')
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
