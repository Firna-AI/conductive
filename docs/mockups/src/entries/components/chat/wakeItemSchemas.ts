import type { SessionWatchEndState } from '../../../../../../src/shared/generated/SessionWatchEndState'
import { turnEndReasons } from './chatKeys'

/** How a watched turn ended, as `SessionWatchEndState` lists them. */
const watchEnds = [
  'finished',
  'failed',
  'stopped',
] as const satisfies readonly SessionWatchEndState[]

/** The line of the app that wakes a session, as `WakeItem`. */
export const wakeItemSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['kind', 'id', 'session', 'end'],
  properties: {
    kind: { const: 'wake' },
    id: { type: 'string', minLength: 1 },
    /** The session link of the watched session, which shows as its chip. */
    session: { type: 'string' },
    end: { enum: watchEnds },
    /** The end reason that the end of the watched turn names. */
    reason: { enum: turnEndReasons },
    /** The watched turn ended while a turn ran: it joins that turn. */
    during: { const: true },
  },
} as const

/** A watch of the session that waits, as `WaitingWatch`. */
export const waitingWatchSchema = {
  type: 'object',
  additionalProperties: false,
  required: [
    'watchId',
    'watchedWorkspaceId',
    'watchedSession',
    'watchedTurnId',
    'createdAt',
  ],
  properties: {
    watchId: { type: 'string', minLength: 1 },
    watchedWorkspaceId: { type: 'string', minLength: 1 },
    /** The watched session and its link, which shows as its chip. */
    watchedSession: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'link'],
      properties: {
        id: { type: 'string', minLength: 1 },
        link: { type: 'string', minLength: 1 },
      },
    },
    watchedTurnId: { type: 'string', minLength: 1 },
    /** When the agent set the watch, in Unix milliseconds. */
    createdAt: { type: 'integer', minimum: 0 },
  },
} as const
