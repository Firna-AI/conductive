import type { CommandResult, CommandStatus } from '../sandbox/provider'
import { supervisorPaths } from '../sandbox/machine/command-paths'
import {
  fakeHelperEvents,
  fakeInstaboxError,
  fakeInstaboxEvents,
} from './fake-instabox-events'

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {}
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** Commands and files of the fake machine, with the shared supervisor layout. */
export class FakeInstaboxGuest {
  readonly files = new Map<string, Uint8Array>()
  readonly sizes = new Map<string, number>()
  readonly paths = new Map<string, string>()
  /** The canonical path of a link, which a guest `realpath` prints. */
  readonly links = new Map<string, string>()
  readonly directories = new Set<string>()
  readonly rangeLimits = new Map<string, number>()
  readonly environmentContents: string[] = []
  readonly helpers: Record<string, unknown>[] = []
  result: CommandResult = {
    exitCode: 0,
    stdout: 'done\n',
    stderr: '',
    timedOut: false,
  }
  nextJobId = 1234
  chunkBytes = 0
  response: (() => Response) | null = null
  /** Each shell command that ran, in order. */
  readonly commands: string[] = []
  /** The result of a shell command that a test scripts, else `result`. */
  respond: ((command: string) => CommandResult | undefined) | null = null

  exec(body: Record<string, unknown>, streamed: boolean): Response {
    if (this.response) return this.response()
    const argv = Array.isArray(body.argv) ? body.argv.map(text) : []
    if (argv.slice(0, 5).join(' ') === 'sudo -n realpath -e --') {
      const path = argv[5] ?? ''
      const known = this.files.has(path) || this.links.has(path)
      return Response.json({
        exitCode: known ? 0 : 1,
        timedOut: false,
        truncated: false,
        stdout: known ? `${this.links.get(path) ?? path}\n` : '',
        stderr: '',
      })
    }
    if (argv[0] === 'cat') {
      const bytes = this.files.get(argv[1] ?? '')
      return Response.json({
        exitCode: bytes ? 0 : 1,
        timedOut: false,
        truncated: false,
        stdout: bytes ? new TextDecoder().decode(bytes) : '',
        stderr: '',
      })
    }
    if (!streamed) throw new Error('The fake runs only cat without a stream.')
    if (typeof body.cmd === 'string') return this.command(body.cmd)
    return this.helper(record(JSON.parse(text(argv.at(-1)))), text(body.stdin))
  }

  private command(command: string): Response {
    this.commands.push(command)
    const result = this.respond?.(command) ?? this.result
    return fakeInstaboxEvents(
      [
        ...(result.stdout
          ? [{ event: 'stdout' as const, data: { data: result.stdout } }]
          : []),
        ...(result.stderr
          ? [{ event: 'stderr' as const, data: { data: result.stderr } }]
          : []),
        {
          event: 'exit',
          data: {
            exitCode: result.exitCode ?? 0,
            timedOut: result.timedOut,
          },
        },
      ],
      this.chunkBytes,
    )
  }

  private helper(config: Record<string, unknown>, stdin: string): Response {
    this.helpers.push(config)
    const encode = (value: string) => new TextEncoder().encode(value)
    const temporary = text(config.temporary)
    switch (config.kind) {
      case 'command':
        this.setJob({
          processId: this.nextJobId,
          state: 'exited',
          running: false,
          ...this.result,
          stdoutOffset: 0,
          stderrOffset: 0,
          stdoutNextOffset: encode(this.result.stdout).byteLength,
          stderrNextOffset: encode(this.result.stderr).byteLength,
          more: false,
        })
        return fakeHelperEvents(
          `${JSON.stringify({ processId: this.nextJobId, pid: 4321 })}\n`,
          0,
          this.chunkBytes,
        )
      case 'environment_prepare':
        this.files.set(temporary, new Uint8Array())
        break
      case 'environment_commit': {
        const bytes = this.files.get(temporary)
        if (!bytes) throw new Error('Missing fake environment upload.')
        this.environmentContents.push(new TextDecoder().decode(bytes))
        this.files.set('/run/ascii-secrets/env.sh', bytes)
        this.files.delete(temporary)
        this.files.set(
          text(config.ingressPath),
          encode(JSON.stringify(config.ingress)),
        )
        break
      }
      case 'environment_cleanup':
        this.files.delete(temporary)
        break
      case 'preview_ingress':
        this.files.set(
          text(config.ingressPath),
          encode(JSON.stringify(config.ingress)),
        )
        break
      case 'file_input':
        if (!this.files.has(text(config.path)))
          return fakeHelperEvents('', 1, this.chunkBytes)
        this.files.set(text(config.path), encode(stdin))
        break
      default:
        throw new Error('Unknown fake Instabox helper.')
    }
    return fakeHelperEvents('', 0, this.chunkBytes)
  }

  file(path: string, range: string | null): Response {
    if (this.directories.has(path))
      return fakeInstaboxError(409, 'not_a_file', path)
    const bytes = this.files.get(path)
    const size = this.sizes.get(path) ?? bytes?.byteLength
    if (size === undefined) return fakeInstaboxError(404, 'not_found', path)
    const headers = {
      'X-Instabox-File-Path': encodeURIComponent(this.paths.get(path) ?? path),
      'Accept-Ranges': 'bytes',
    }
    const match = range?.match(/^bytes=(\d+)-(\d+)$/)
    // Instabox answers any range of an empty file with 200 and no body.
    if (!match || size === 0)
      return new Response(bytes ?? new Uint8Array(), { headers })
    const offset = Number(match[1])
    if (offset >= size)
      return new Response(null, {
        status: 416,
        headers: { ...headers, 'Content-Range': `bytes */${size}` },
      })
    const end = Math.min(
      Number(match[2]),
      size - 1,
      offset + (this.rangeLimits.get(path) ?? size) - 1,
    )
    const part = bytes
      ? bytes.subarray(offset, end + 1)
      : new Uint8Array(end - offset + 1)
    return new Response(part, {
      status: 206,
      headers: {
        ...headers,
        'Content-Range': `bytes ${offset}-${end}/${size}`,
      },
    })
  }

  /** Writes the supervisor files of one command at the given offsets. */
  setJob(status: CommandStatus): void {
    const json = (value: unknown) =>
      new TextEncoder().encode(JSON.stringify(value))
    const file = (name: 'meta.json' | 'exit.json' | 'stdout' | 'stderr') =>
      supervisorPaths.commandFile(status.processId, name)
    const stat = supervisorPaths.processStat(4321)
    this.files.set(
      file('meta.json'),
      json({ processId: status.processId, pid: 4321, startTicks: '999' }),
    )
    this.files.delete(file('exit.json'))
    this.files.delete(stat)
    if (status.state === 'exited')
      this.files.set(
        file('exit.json'),
        json({
          processId: status.processId,
          exitCode: status.exitCode,
          timedOut: status.timedOut,
        }),
      )
    if (status.state !== 'lost')
      this.files.set(
        stat,
        new TextEncoder().encode(
          `4321 (python3) S ${Array.from({ length: 18 }, () => '0').join(' ')} 999`,
        ),
      )
    for (const stream of ['stdout', 'stderr'] as const) {
      const prefix =
        stream === 'stdout' ? status.stdoutOffset : status.stderrOffset
      const content = new TextEncoder().encode(status[stream])
      const bytes = new Uint8Array(
        prefix +
          content.byteLength +
          (status.more && stream === 'stderr' ? 1 : 0),
      ).fill(88)
      bytes.set(content, prefix)
      this.files.set(file(stream), bytes)
      if (content.byteLength)
        this.rangeLimits.set(file(stream), content.byteLength)
      else this.rangeLimits.delete(file(stream))
    }
  }
}
