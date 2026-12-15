import { readBoundedBody } from '../../http/bounded-body'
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
   * Refuses a reply for another file than the requested one. The route
   * names the canonical path, so a path through a link names its target.
   * Such a reply stays only when a guest `realpath` gives the same path.
   */
  private async requirePath(response: Response, path: string): Promise<void> {
    const reported = reportedPath(response)
    if (reported === path) return
    if (reported?.startsWith('/') && (await this.canonical(path)) === reported)
      return
    await cancel(response)
    invalidResponse()
  }

  /** The canonical path as root, which reads the file, sees it. */
  private async canonical(path: string): Promise<string | null> {
    const result = await plainExec(this.context, this.machine, {
      argv: ['sudo', '-n', 'realpath', '-e', '--', path],
      timeoutSeconds: 10,
    })
    if (result.exitCode !== 0 || result.timedOut) return null
    return result.stdout.endsWith('\n') ? result.stdout.slice(0, -1) : null
  }

  /**
   * Metadata from a one-byte range read: 206 gives the size, and 409
   * `not_a_file` a folder. Instabox answers the range of an empty file with
   * 200 and no body. Its API file gives 416 for that range, so such a reply
   * is an empty file too. A 200 with a body ignored the range, so it is
   * refused.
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
    if (response.status === 416) return this.emptyRange(response, path)
    await this.requirePath(response, path)
    if (response.status === 200) {
      if (response.body) {
        try {
          await readBoundedBody(response.body, 0)
        } catch {
          return invalidResponse()
        }
      }
      return { path, sizeBytes: 0, isDirectory: false }
    }
    const range = response.headers
      .get('Content-Range')
      ?.match(/^bytes 0-0\/(\d+)$/)
    const size = Number(range?.[1])
    await cancel(response)
    if (response.status !== 206 || !range || !Number.isSafeInteger(size))
      return invalidResponse()
    return { path, sizeBytes: size, isDirectory: false }
  }

  // The documented 416 of the range of an empty file has the size 0 in its
  // Content-Range: bytes */0. The API file gives it no path header, so the
  // path is checked only when the reply names one.
  private async emptyRange(
    response: Response,
    path: string,
  ): Promise<SandboxFileInfo> {
    if (response.headers.has('X-Instabox-File-Path'))
      await this.requirePath(response, path)
    await cancel(response)
    if (response.headers.get('Content-Range') !== 'bytes */0')
      return invalidResponse()
    return { path, sizeBytes: 0, isDirectory: false }
  }

  async read(
    path: string,
    _budget: unknown,
    options: { headers?: Record<string, string> } = {},
  ): Promise<Response> {
    if (PROCESS_STAT.test(path)) return this.processStat(path)
    const { response, signal } = await this.open(path, options.headers ?? {})
    await this.requirePath(response, path)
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
    await this.requirePath(response, path)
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
