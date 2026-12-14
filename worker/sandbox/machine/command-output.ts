import { ProviderError } from '../errors'
import type { CommandOffsets } from '../provider'
import { type ResponseBudget, responseOverflow } from './budgets'
import type { MachineFileSession } from './file-content'
import { fileSlice, statFile } from './file-content'

/** The most bytes of one stream that a status read returns, unless complete. */
const STREAM_SLICE_BYTES = 1_048_576

export interface CommandOutput {
  text: string
  offset: number
  next: number
  more: boolean
}

interface OutputRange {
  offset: number
  count: number
  size: number
}

function completeBytes(bytes: Uint8Array, final: boolean): number {
  if (final || !bytes.byteLength) return bytes.byteLength
  let lead = bytes.byteLength - 1
  while (
    lead >= 0 &&
    (bytes[lead] & 0xc0) === 0x80 &&
    bytes.byteLength - lead < 4
  )
    lead--
  if (lead < 0) return bytes.byteLength
  const value = bytes[lead]
  const expected =
    value >= 0xc2 && value <= 0xdf
      ? 2
      : value >= 0xe0 && value <= 0xef
        ? 3
        : value >= 0xf0 && value <= 0xf4
          ? 4
          : 1
  return bytes.byteLength - lead < expected ? lead : bytes.byteLength
}

function requireOffset(requested: number): void {
  if (!Number.isSafeInteger(requested) || requested < 0)
    throw new ProviderError('invalid_request', 400)
}

/**
 * The bytes of one stream to read. Stdout takes its share of the budget
 * first, so stderr gets what stdout leaves, as with reads one at a time.
 */
function outputRange(
  requested: number,
  size: number,
  available: number,
  complete: boolean,
): OutputRange {
  const offset = requested > size ? 0 : requested
  const count = Math.min(
    size - offset,
    complete ? available : STREAM_SLICE_BYTES,
    available,
  )
  if (!count && size > offset) return responseOverflow('command')
  return { offset, count, size }
}

async function readOutput(
  session: MachineFileSession,
  path: string,
  range: OutputRange,
  budget: ResponseBudget,
  final: boolean,
): Promise<CommandOutput> {
  const { offset, count, size } = range
  const bytes = await fileSlice(session, path, offset, count, budget)
  const used = completeBytes(bytes, final && offset + bytes.byteLength >= size)
  return {
    text: new TextDecoder().decode(bytes.subarray(0, used)),
    offset,
    next: offset + used,
    more: offset + used < size,
  }
}

/**
 * Stdout and stderr of a command from their saved offsets. The sizes of
 * both streams are read at the same time, then their new bytes, because
 * each file read of some providers takes seconds. Call this only after the
 * exit record was read, so that a final status holds all the output.
 */
export async function commandOutputs(
  session: MachineFileSession,
  paths: { stdout: string; stderr: string },
  offsets: CommandOffsets,
  budget: ResponseBudget,
  final: boolean,
  complete: boolean,
): Promise<{ stdout: CommandOutput; stderr: CommandOutput }> {
  requireOffset(offsets.stdoutOffset)
  requireOffset(offsets.stderrOffset)
  const [stdoutSize, stderrSize] = await Promise.all([
    statFile(session, paths.stdout, budget),
    statFile(session, paths.stderr, budget),
  ])
  const stdoutRange = outputRange(
    offsets.stdoutOffset,
    stdoutSize,
    budget.remaining(),
    complete,
  )
  const stderrRange = outputRange(
    offsets.stderrOffset,
    stderrSize,
    budget.remaining() - stdoutRange.count,
    complete,
  )
  const [stdout, stderr] = await Promise.all([
    readOutput(session, paths.stdout, stdoutRange, budget, final),
    readOutput(session, paths.stderr, stderrRange, budget, final),
  ])
  return { stdout, stderr }
}
