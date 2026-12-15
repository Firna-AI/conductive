/**
 * The progress that the line of a call shows, such as the work of a
 * sub-agent. The app reads the times of the wire field `progress` and
 * gives the time that passed. The mockups give a fixed time.
 */
export type ShownProgress = {
  /** The tool calls of the sub-agent and of its own sub-agents. */
  steps: number
  /** The current step of the sub-agent, such as "Reading src/app.ts". */
  activity?: string
  /**
   * The time since the sub-agent started, or its duration once it ended.
   * None when the work ended at a time that the chat does not know.
   */
  elapsedMs?: number
}
