import { ProviderError } from '../errors'
import type { SandboxFileInfo } from '../provider'
import { deadlineResponse } from '../machine/deadline-response'
import type { MachineFileSession } from '../machine/file-content'
import type { InstaboxContext } from './context'
import { invalidResponse } from './errors'
import { plainExec } from './exec'

const FILE_TIMEOUT_MS = 65_000
const PROCESS_STAT = /^\/proc\/[1-9]\d*\/stat$/

function absolutePath(path: string): string {
  if (
    !path.startsWith('/') ||
    path.includes('\0') ||
    new TextEncoder().encode(path).byteLength > 4096
  )
    throw new ProviderError('invalid_request', 400)
  return path
}

async function cancel(response: Response): Promise<void> {
  await response.body?.cancel().catch(() => undefined)
}

function reportedPath(response: Response): string | null {
  try {
    return decodeURIComponent(
      response.headers.get('X-Instabox-File-Path') ?? '',
    )
  } catch {
    return null
  }
}

/** Refuses a reply for another file than the requested one. */
async function requirePath(response: Response, path: string): Promise<void> {
  if (reportedPath(response) !== path) {
    await cancel(response)
    invalidResponse()
  }
}

/**
 * The file reads of one machine through the download route, which reads as
 * root because the machine's user has passwordless sudo. A procfs file
 * reports size 0 there, so a process stat file is read through a command.
 */
export class InstaboxFiles implements MachineFileSession {
  private readonly context: InstaboxContext
  private readonly machine: string

  constructor(context: InstaboxContext, machine: string) {
    this.context = context
    this.machine = machine
  }

  /**
   * Metadata from a one-byte range read: 206 gives the size,
   * 416 an empty file, and 409 `not_a_file` a folder.
   */
  async stat(path: string): Promise<SandboxFileInfo> {
    let reply: { response: Response; signal: AbortSignal }
    try {
      reply = await this.open(path, { Range: 'bytes=0-0' }, [416])
    } catch (error) {
      if (
        error instanceof ProviderError &&
        error.status === 409 &&
        error.providerCode === 'not_a_file'
      )
        return { path, sizeBytes: 0, isDirectory: true }
      throw error
    }
    const { response } = reply
    const pattern =
      response.status === 206 ? /^bytes 0-0\/(\d+)$/ : /^bytes \*\/(0)$/
    const range = response.headers.get('Content-Range')?.match(pattern)
    const size = Number(range?.[1])
    if (
      (response.status !== 206 && response.status !== 416) ||
      !range ||
      !Number.isSafeInteger(size)
    ) {
      await cancel(response)
      return invalidResponse()
    }
    if (response.status === 206) await requirePath(response, path)
    await cancel(response)
    return { path, sizeBytes: size, isDirectory: false }
  }

  async read(
    path: string,
    _budget: unknown,
    options: { headers?: Record<string, string> } = {},
  ): Promise<Response> {
    if (PROCESS_STAT.test(path)) return this.processStat(path)
    const { response, signal } = await this.open(path, options.headers ?? {})
    await requirePath(response, path)
    return deadlineResponse(response, signal)
  }

  async readRange(
    path: string,
    offset: number,
    count: number,
  ): Promise<Response> {
    const { response, signal } = await this.open(path, {
      Range: `bytes=${offset}-${offset + count - 1}`,
    })
    await requirePath(response, path)
    return deadlineResponse(response, signal)
  }

  private open(
    path: string,
    headers: Record<string, string>,
    acceptStatuses: readonly number[] = [],
  ) {
    return this.context.control.send(
      { operation: 'fileContent', machineId: this.machine },
      {
        query: new URLSearchParams({ path: absolutePath(path) }),
        headers: { ...headers, Accept: '*/*', 'Accept-Encoding': 'identity' },
        timeoutMs: FILE_TIMEOUT_MS,
        acceptStatuses,
      },
    )
  }

  private async processStat(path: string): Promise<Response> {
    const result = await plainExec(this.context, this.machine, {
      argv: ['cat', path],
      timeoutSeconds: 10,
    })
    if (result.exitCode !== 0 || result.timedOut)
      throw new ProviderError('not_found', 404)
    return new Response(result.stdout)
  }
}
