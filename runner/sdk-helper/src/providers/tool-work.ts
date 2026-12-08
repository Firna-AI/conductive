import type { ToolCall } from '../generated/ToolCall'
import type { ToolCallState } from '../generated/ToolCallState'
import type { ToolProgress } from '../generated/ToolProgress'

/**
 * A call sends at most one progress update in this time, apart from its
 * start and its end, because each update is a stored event.
 */
export const PROGRESS_INTERVAL_MS = 10_000

/** The time and the timers of the progress updates. Tests give a fake. */
export interface WorkClock {
  now(): number
  /** Runs `run` after `ms` milliseconds. The result cancels the run. */
  later(run: () => void, ms: number): () => void
}

export const systemClock: WorkClock = {
  now: () => Date.now(),
  later: (run, ms) => {
    const timer = setTimeout(run, ms)
    return () => clearTimeout(timer)
  },
}

interface Line {
  /** The call as its provider sent it last. */
  base: ToolCall
  state: ToolCallState
  progress: ToolProgress | null
  /** The steps of each work item of the call. */
  steps: Map<string, number>
  /** The time of the last update that went out. */
  sent: number
  /** Cancels the timer of an update that waits for its interval. */
  cancel: (() => void) | null
}

/**
 * The line of each tool call whose work goes on after the call returns, such
 * as a subagent or a command in the background. The line stays running until
 * the provider ends it. The work of a call has items: the work that the call
 * started, and the work that an item starts in turn, such as a nested
 * subagent. A call with progress counts the steps of all its items, and
 * shows the newest current step of any item. A provider gives the steps of
 * each item as a total.
 */
export class ToolWork {
  private readonly lines = new Map<string, Line>()
  /** The call of each work item. */
  private readonly calls = new Map<string, string>()
  private readonly send: (tool: ToolCall) => void
  private readonly clock: WorkClock
  private closed = false

  constructor(send: (tool: ToolCall) => void, clock: WorkClock = systemClock) {
    this.send = send
    this.clock = clock
  }

  /**
   * Starts the work of a running call, with its first work item. A call with
   * progress sends its start at once. Another call or a known item changes
   * nothing.
   */
  start(tool: ToolCall, work: string, progress: boolean): void {
    if (this.closed || this.lines.has(tool.id) || this.calls.has(work)) return
    const now = this.clock.now()
    const line: Line = {
      base: tool,
      state: 'running',
      progress: progress
        ? { steps: 0, activity: null, startedAt: now, endedAt: null }
        : null,
      steps: new Map([[work, 0]]),
      sent: now,
      cancel: null,
    }
    this.lines.set(tool.id, line)
    this.calls.set(work, tool.id)
    if (line.progress) this.send(this.update(line))
  }

  /** Adds work that a known item started. Its steps count into the same call. */
  nest(work: string, parent: string): void {
    const call = this.calls.get(parent)
    if (call !== undefined && !this.calls.has(work)) this.calls.set(work, call)
  }

  /**
   * Sets the total steps of a work item and the current step of its call.
   * The first change after a quiet interval goes at once. Later changes wait
   * for the end of the interval, and then the newest progress goes.
   */
  report(work: string, steps: number, activity: string | null): void {
    const call = this.calls.get(work)
    const line = call === undefined ? undefined : this.lines.get(call)
    if (!line?.progress || line.state !== 'running') return
    line.steps.set(work, steps)
    let total = 0
    for (const count of line.steps.values()) total += count
    if (total === line.progress.steps && activity === line.progress.activity)
      return
    line.progress = { ...line.progress, steps: total, activity }
    this.hold(line)
  }

  /**
   * Gives a call that its provider sent again, with the state and the
   * progress of its line. The line keeps the new fields of the call.
   */
  merge(tool: ToolCall): ToolCall {
    const line = this.lines.get(tool.id)
    if (!line) return tool
    line.base = tool
    return this.update(line)
  }

  /**
   * Ends the work of a running call, and sends its final state at once. A
   * progress ends at `at`, and never before its start.
   */
  end(call: string, state: ToolCallState, at = this.clock.now()): void {
    const line = this.lines.get(call)
    if (this.closed || line?.state !== 'running') return
    line.cancel?.()
    line.cancel = null
    line.state = state
    if (line.progress)
      line.progress = {
        ...line.progress,
        endedAt: Math.max(at, line.progress.startedAt),
      }
    this.send(this.update(line))
  }

  /**
   * Runs the work of an ended call again, such as a later run of its
   * subagent. The line keeps its start and its steps. Its progress has no end
   * and no current step. The line goes out at once, and a new interval
   * starts. A running line stays as it is.
   */
  reopen(call: string): void {
    const line = this.lines.get(call)
    if (this.closed || !line || line.state === 'running') return
    line.state = 'running'
    if (line.progress)
      line.progress = { ...line.progress, activity: null, endedAt: null }
    line.sent = this.clock.now()
    this.send(this.update(line))
  }

  /** Ends the work of each running call as stopped, such as when the agent fails. */
  stop(): void {
    for (const call of this.lines.keys()) this.end(call, 'stopped')
  }

  /** Stops each timer. The work then sends nothing more. */
  close(): void {
    this.closed = true
    for (const line of this.lines.values()) {
      line.cancel?.()
      line.cancel = null
    }
  }

  private hold(line: Line): void {
    if (line.cancel) return
    const wait = line.sent + PROGRESS_INTERVAL_MS - this.clock.now()
    if (wait <= 0) {
      this.flush(line)
      return
    }
    line.cancel = this.clock.later(() => {
      line.cancel = null
      this.flush(line)
    }, wait)
  }

  private flush(line: Line): void {
    if (this.closed || line.state !== 'running') return
    line.sent = this.clock.now()
    this.send(this.update(line))
  }

  private update(line: Line): ToolCall {
    return {
      ...line.base,
      state: line.state,
      ...(line.progress ? { progress: line.progress } : {}),
    }
  }
}
