/** The progress of a sub-agent of a tool call, as `ToolProgress`. */
export const toolProgressSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['steps', 'elapsedMs'],
  properties: {
    /** The tool calls of the sub-agent and of its own sub-agents. */
    steps: { type: 'integer', minimum: 0 },
    /** The current step of the sub-agent, such as "Reading src/app.ts". */
    activity: { type: 'string' },
    /** The time since the sub-agent started, or its duration once it ended. */
    elapsedMs: { type: 'integer', minimum: 0 },
  },
} as const
