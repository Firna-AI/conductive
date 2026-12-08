import { personKeys } from '../layout/railSchemas'

/** What gave the workspace its new target branch, as `TargetSource`. */
const targetSourceSchema = {
  anyOf: [
    {
      type: 'object',
      additionalProperties: false,
      required: ['kind', 'by', 'session'],
      properties: {
        kind: { const: 'call' },
        /** The member whose message started the turn of the call. */
        by: { enum: personKeys },
        /** The session link of the session of the agent: its chip. */
        session: { type: 'string', minLength: 1 },
      },
    },
    {
      type: 'object',
      additionalProperties: false,
      required: ['kind', 'number', 'url'],
      properties: {
        kind: { const: 'github' },
        /** The open pull request whose base changed on GitHub. */
        number: { type: 'integer', minimum: 1 },
        url: { type: 'string', minLength: 1 },
      },
    },
  ],
} as const

/** The note of a new target branch, as `TargetChangedItem`. */
export const targetChangedItemSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['kind', 'id', 'target', 'source'],
  properties: {
    kind: { const: 'target-changed' },
    id: { type: 'string', minLength: 1 },
    /** The new target branch. */
    target: { type: 'string', minLength: 1 },
    source: targetSourceSchema,
  },
} as const
