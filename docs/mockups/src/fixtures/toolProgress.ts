/**
 * The progress of a tool call that runs a sub-agent, such as a call of the
 * Claude `Agent` tool. The mockups have no clock, so a fixture gives the
 * time that the line shows, in place of the start and the end of the wire
 * field `progress` that the plan `plans/sub-agent-progress.md` adds.
 */
export type ToolProgress = {
  /** The tool calls of the sub-agent and of its own sub-agents. */
  steps: number
  /** The current step of the sub-agent, such as "Reading src/app.ts". */
  activity?: string
  /** The time since the sub-agent started, or its duration once it ended. */
  elapsedMs: number
}
