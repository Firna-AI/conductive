import { afterEach, expect, it, vi } from 'vitest'

import { isRecord } from '../http'
import type { CommandResult } from '../sandbox/provider'
import { FLUSH_COMMAND, flushSandboxDisk } from './memory-stop'

afterEach(() => {
  vi.restoreAllMocks()
})

function reply(exitCode: number | null, timedOut = false) {
  return async (): Promise<CommandResult> => ({
    exitCode,
    stdout: '',
    stderr: '',
    timedOut,
  })
}

it.each([
  { flush: 'a clean flush', run: reply(0), warnings: [] },
  {
    flush: 'a flush that exits with an error',
    run: reply(1),
    warnings: ['memory_stop_unflushed'],
  },
  {
    flush: 'a flush that times out',
    run: reply(null, true),
    warnings: ['memory_stop_unflushed'],
  },
  {
    flush: 'a flush whose call fails',
    run: async (): Promise<CommandResult> => {
      throw new Error('The sandbox did not answer.')
    },
    warnings: ['memory_stop_unflushed'],
  },
])(
  'goes on with the memory stop after $flush, with a warning only for a failure',
  async ({ run, warnings }) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const commands: string[] = []
    const provider = {
      runCommand: async (_sandboxId: string, command: string) => {
        commands.push(command)
        return run()
      },
    }
    await expect(
      flushSandboxDisk(provider, 'sandbox-one'),
    ).resolves.toBeUndefined()
    expect(commands).toEqual([FLUSH_COMMAND])
    expect(
      warn.mock.calls.map(([record]: unknown[]) =>
        isRecord(record) ? record.kind : null,
      ),
    ).toEqual(warnings)
  },
)
