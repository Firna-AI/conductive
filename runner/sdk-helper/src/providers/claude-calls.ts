import type { ProviderEvent } from '../generated/ProviderEvent'
import type { ToolCall } from '../generated/ToolCall'
import type { ToolCallState } from '../generated/ToolCallState'
import { string } from '../parse'
import { mapTool } from './tool'
import { systemClock, ToolWork, type WorkClock } from './tool-work'

/**
 * Claude names a tool of an MCP server `mcp__<server>__<tool>`. This gives
 * the tool part of such a name, or null for any other tool.
 */
function mcpTool(name: string): string | null {
  const [prefix, server, ...rest] = name.split('__')
  const tool = rest.join('__')
  return prefix === 'mcp' && server && tool ? tool : null
}

/** The state of a call line at the end of its task, by the task status. */
const TASK_ENDS: ReadonlyMap<unknown, ToolCallState> = new Map([
  ['completed', 'done'],
  ['failed', 'failed'],
  ['stopped', 'stopped'],
])

/** A task that a call of the main agent started. */
interface Task {
  call: string
  /** The task runs in the background, so its call returns at once. */
  background: boolean
  /** The end of the task. A call in the foreground ends at its result. */
  endedAt?: number
}

/**
 * The step count of the newest run of a task. While the program keeps a
 * task, it counts a later run on from the earlier run. A task that the
 * program dropped counts a later run from zero, so its count is lower.
 */
interface Count {
  run: string | null
  /** The steps of the earlier runs that the count of this run leaves out. */
  earlier: number
  last: number
}

function text(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

/**
 * The tool calls of the main agent, and the tasks that they start, such as
 * a subagent or a command in the background. `task_started` names the call
 * of a task by its tool use ID. A call whose task runs in the background
 * stays running after its result, until `task_notification` ends the task.
 * A call whose task runs in the foreground ends at its result, as any call.
 * A subagent task also gives its call progress, from `task_progress`. The
 * steps of a nested subagent count into the call of its top-level subagent,
 * through `parent_task_id`. A task that is ambient, or that no running call
 * of the main agent started, changes no line. A later run of a task, such as
 * a parked subagent that wakes, keeps the call of its first run. It runs that
 * line again, with the steps of all runs.
 */
export class ClaudeCalls {
  private readonly tools = new Map<string, ToolCall>()
  /** The task of each call that has one, by task ID. */
  private readonly tasks = new Map<string, Task>()
  /** The text of each known task. Its progress gives it when no step has one. */
  private readonly descriptions = new Map<string, string>()
  private readonly counts = new Map<string, Count>()
  private readonly emit: (event: ProviderEvent) => void
  private readonly clock: WorkClock
  private readonly work: ToolWork

  constructor(
    emit: (event: ProviderEvent) => void,
    clock: WorkClock = systemClock,
  ) {
    this.emit = emit
    this.clock = clock
    this.work = new ToolWork((tool) => emit({ type: 'tool', tool }), clock)
  }

  /** A call of the main agent, from its first stream event or its message. */
  begin(block: Record<string, unknown>): void {
    const id = string(block.id)
    const name = string(block.name)
    const tool = mapTool(id, name, block.input, 'running', mcpTool(name))
    this.tools.set(id, tool)
    this.emit({ type: 'tool', tool: this.work.merge(tool) })
  }

  /** The result of a call. The call of a task in the background keeps running. */
  result(id: string, failed: boolean): void {
    const tool = this.tools.get(id)
    if (!tool) return
    const state = failed ? 'failed' : 'done'
    const task = [...this.tasks.values()].find((task) => task.call === id)
    if (!task) {
      this.tools.set(id, { ...tool, state })
      this.emit({ type: 'tool', tool: { ...tool, state } })
    } else if (!task.background) this.work.end(id, state, task.endedAt)
  }

  /** Reads one task message of the program. Other messages change nothing. */
  task(input: Record<string, unknown>): void {
    const id = text(input.task_id)
    if (input.type !== 'system' || id === null) return
    if (input.subtype === 'task_started') this.started(id, input)
    if (input.subtype === 'task_progress') this.progressed(id, input)
    if (input.subtype === 'task_updated') this.updated(id, input)
    if (input.subtype === 'task_notification') this.ended(id, input)
  }

  /** Ends each call whose task still runs as stopped. */
  stop(): void {
    this.work.stop()
  }

  /** Stops the timers of the progress updates. */
  close(): void {
    this.work.close()
  }

  private started(id: string, input: Record<string, unknown>): void {
    if (input.ambient === true) return
    const task = this.tasks.get(id)
    if (task) {
      // A later run always runs in the background, after its call returned.
      task.background = true
      task.endedAt = undefined
      this.work.reopen(task.call)
      return
    }
    if (this.descriptions.has(id)) return
    this.descriptions.set(id, text(input.description) ?? '')
    const tool = this.tools.get(text(input.tool_use_id) ?? '')
    if (tool?.state === 'running') {
      this.tasks.set(id, {
        call: tool.id,
        background: input.is_backgrounded === true,
      })
      this.work.start(tool, id, input.task_type === 'local_agent')
      return
    }
    const parent = text(input.parent_task_id)
    if (parent !== null) this.work.nest(id, parent)
  }

  /**
   * The program gives the activity text of the newest step, or else the
   * task text. So the task text gives the name of the last tool, if any.
   */
  private progressed(id: string, input: Record<string, unknown>): void {
    const usage = input.usage
    const steps =
      typeof usage === 'object' && usage !== null && 'tool_uses' in usage
        ? usage.tool_uses
        : null
    if (typeof steps !== 'number' || !Number.isSafeInteger(steps) || steps < 0)
      return
    const run = text(input.run_id)
    const count = this.counts.get(id) ?? { run, earlier: 0, last: 0 }
    if (run !== count.run && steps <= count.last) count.earlier += count.last
    count.run = run
    count.last = steps
    this.counts.set(id, count)
    const activity = text(input.description)
    const last = text(input.last_tool_name)
    this.work.report(
      id,
      count.earlier + steps,
      activity && activity !== this.descriptions.get(id)
        ? activity
        : last
          ? (mcpTool(last) ?? last)
          : null,
    )
  }

  private updated(id: string, input: Record<string, unknown>): void {
    const task = this.tasks.get(id)
    const patch = input.patch
    if (
      task &&
      typeof patch === 'object' &&
      patch !== null &&
      'is_backgrounded' in patch &&
      patch.is_backgrounded === true
    )
      task.background = true
  }

  private ended(id: string, input: Record<string, unknown>): void {
    const task = this.tasks.get(id)
    const state = TASK_ENDS.get(input.status)
    if (!task || !state) return
    task.endedAt = this.clock.now()
    if (task.background) this.work.end(task.call, state, task.endedAt)
  }
}
