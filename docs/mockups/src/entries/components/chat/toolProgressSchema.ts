/** The progress of a sub-agent of a tool call, as `ShownProgress`. */
export const toolProgressSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['steps'],
  properties: {
    /** The tool calls of the sub-agent and of its own sub-agents. */
    steps: { type: 'integer', minimum: 0 },
    /** The current step of the sub-agent, such as "Reading src/app.ts". */
    activity: { type: 'string' },
    /**
     * The time since the sub-agent started, or its duration once it ended.
     * None when the work ended at a time that the chat does not know.
     */
    elapsedMs: { type: 'integer', minimum: 0 },
  },
} as const
