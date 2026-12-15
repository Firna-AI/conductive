import { isRecord } from '../../http'
import { ProviderError } from '../errors'
import type { ResponseBudget } from '../machine/budgets'
import type { MachineUser } from '../machine/file-content'
import type {
  MachineProcessEvent,
  MachineProcessRunner,
} from '../machine/process'
import type { InstaboxContext } from './context'
import { invalidResponse } from './errors'
import { streamExec } from './exec'
import launcherSource from './launcher.py?raw'

/** The exec limit of a detached start. The launcher exits after the ready line. */
const DETACHED_START_SECONDS = 30

function startLine(text: string): number {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return invalidResponse()
  }
  if (
    !isRecord(value) ||
    typeof value.pid !== 'number' ||
    !Number.isSafeInteger(value.pid) ||
    value.pid < 1
  )
    return invalidResponse()
  return value.pid
}

/**
 * Runs the shared guest helpers in one machine. Exec runs as the machine's
 * user, so a root helper runs through `sudo -n`. The launcher prints the
 * helper's process ID first, because exec reports none. A helper without a
 * deadline is detached into its own session, so a closed stream cannot end
 * it.
 */
export class InstaboxGuest implements MachineProcessRunner {
  private readonly context: InstaboxContext
  private readonly machine: string

  constructor(context: InstaboxContext, machine: string) {
    this.context = context
    this.machine = machine
  }

  run(
    source: string,
    config: Record<string, unknown>,
    budget: ResponseBudget,
    timeoutSeconds: number,
    user: MachineUser = 'root',
  ): AsyncGenerator<MachineProcessEvent> {
    return this.launch(source, config, budget, timeoutSeconds, user)
  }

  /** Runs a helper to its end. Only a clean zero exit succeeds. */
  async execute(
    source: string,
    config: Record<string, unknown>,
    budget: ResponseBudget,
    timeoutSeconds: number,
    user: MachineUser = 'root',
  ): Promise<void> {
    await this.waitForSuccess(
      this.run(source, config, budget, timeoutSeconds, user),
    )
  }

  /**
   * Runs a helper with input as the machine's user. A sudo policy can record
   * the input of a root command.
   */
  async executeWithInput(
    source: string,
    config: Record<string, unknown>,
    budget: ResponseBudget,
    timeoutSeconds: number,
    input: string,
  ): Promise<void> {
    await this.waitForSuccess(
      this.launch(source, config, budget, timeoutSeconds, 'user', input),
    )
  }

  private async waitForSuccess(
    events: AsyncIterable<MachineProcessEvent>,
  ): Promise<void> {
    let success = false
    for await (const event of events)
      if (event.kind === 'end') success = event.exited && event.exitCode === 0
    if (!success) throw new ProviderError('unavailable', 503)
  }

  private async *launch(
    source: string,
    config: Record<string, unknown>,
    budget: ResponseBudget,
    timeoutSeconds: number,
    user: MachineUser,
    stdin?: string,
  ): AsyncGenerator<MachineProcessEvent> {
    const detached = timeoutSeconds === 0
    const argv = [
      ...(user === 'root' ? ['sudo', '-n'] : []),
      '/usr/bin/python3',
      '-c',
      launcherSource,
      detached ? 'detach' : 'wait',
      source,
      JSON.stringify(config),
    ]
    const encoder = new TextEncoder()
    let started = false
    let line = ''
    for await (const event of streamExec(
      this.context,
      this.machine,
      {
        argv,
        stdin,
        timeoutSeconds: detached ? DETACHED_START_SECONDS : timeoutSeconds,
      },
      budget,
    )) {
      if (event.kind === 'exit') {
        // A helper that never printed its start line did not run.
        if (!started) throw new ProviderError('unavailable', 503)
        yield { kind: 'end', exitCode: event.exitCode, exited: event.exited }
      } else if (started)
        yield {
          kind: 'data',
          stream: event.stream,
          bytes: encoder.encode(event.text),
        }
      else if (event.stream === 'stdout') {
        // Output on stderr before the start line comes from sudo, not the helper.
        line += event.text
        const end = line.indexOf('\n')
        if (end < 0) {
          if (line.length > 1024) return invalidResponse()
          continue
        }
        started = true
        yield { kind: 'start', pid: startLine(line.slice(0, end)) }
        const rest = line.slice(end + 1)
        if (rest)
          yield { kind: 'data', stream: 'stdout', bytes: encoder.encode(rest) }
      }
    }
  }
}
