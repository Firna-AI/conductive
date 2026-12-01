import type { AgentModel } from '../../shared/generated/AgentModel'
import type { Session } from '../../shared/generated/Session'
import type { Workspace } from '../../shared/generated/Workspace'
import type { UserMessage } from '../../shared/generated/UserMessage'
import type { WorkspaceStart } from '../../shared/generated/WorkspaceStart'
import type { LoginObservation } from '../../app/login-observation'
import type { MentionTarget } from '../mentions/MentionsContext'
import type { DraftFile } from '../../app/draft-files'

import type { WorkspaceView } from '../../shared/workspace-view'

import type {
  AccountSummary,
  MemberSummary,
  OrgSummary,
} from '../api/read-responses'
import type { RunAutomation } from '../api/read-view'
import { initialDevices, type DeviceSnapshot } from '../device/device-snapshot'
import {
  initialSecrets,
  type SecretsSnapshot,
} from '../secrets/secret-snapshot'
import { initialWakeUps, type WakeUpsState } from '../wake-ups/wake-up-state'
import {
  emptyTranscript,
  type Transcript,
} from '../../shared/transcript/transcript'
import { startedTurn } from '../../shared/transcript/turn-records'

/**
 * The message that a user writes in a session. Its identity stays when the
 * draft moves to another session, so the uploads and the send that it
 * started finish on the draft, wherever it is then.
 */
export interface Draft {
  id: string
  text: string
  /**
   * The files, in the order of their first marks, each with its upload. Send waits
   * while one uploads or failed, and takes only ready ones.
   */
  files: readonly DraftFile[]
  /** Files without chips, kept for undo until this draft ends. */
  detached: readonly DraftFile[]
  /** The names of the files of the last pick that are over the size limit. */
  refused: readonly string[]
  /** Folder names from the last intake, kept apart from oversized files. */
  refusedFolders: readonly string[]
  /** The client ID of a send that failed, so that a resend is one message. */
  sendId: string | null
  /** A send of this draft waits for its answer. */
  sending: boolean
}

/**
 * A message that the chat shows below the transcript until the stream shows
 * it: a sent message from a reply, or a message whose send still waits for
 * its reply, as `message-send.ts` says. A message whose send waits is
 * `queued`, because it has not reached the agent.
 */
export type PendingMessage = Pick<
  UserMessage,
  'id' | 'text' | 'attachments' | 'state' | 'choice'
>

export interface SessionState {
  transcript: Transcript
  /** The time of the first event of each transcript item, by its ID. */
  times: ReadonlyMap<string, number>
  hydration: 'idle' | 'loading' | 'ready' | 'failed'
  draft: Draft
  /**
   * Messages that the stream has not shown yet: sent ones, and ones whose
   * send waits for its reply.
   */
  pending: readonly PendingMessage[]
  stopping: boolean
  retrying: boolean
}

export type Overlay =
  | { kind: 'none' }
  | { kind: 'history' }
  /** The question before the tabs of running sessions close. */
  | { kind: 'close'; sessionIds: readonly string[] }
  | { kind: 'rename'; sessionId: string }

/** A failed action, shown above the composer until the user dismisses it. */
export interface ChatNotice {
  /** The session of the action, or null for the workspace. */
  sessionId: string | null
  title: string
  message: string
  /**
   * The client ID of the message of a failed send. The notice goes when a
   * transcript shows that message, as `withLateSends` says.
   */
  messageId?: string
}

/**
 * A chip that Add to chat asks the message field of a session for, as
 * `addToChat` says. The field of that session takes it once, when it shows.
 * Each request is a new object.
 */
export interface MentionRequest {
  sessionId: string
  target: MentionTarget
}

type LoadState =
  | { state: 'loading' }
  | { state: 'ready' }
  | { state: 'failed'; message: string }

export interface ChatSnapshot {
  load: LoadState
  /** The fresh start that owns each local draft identity. */
  draftEpoch: number
  workspace: Workspace | null
  start: WorkspaceStart | null
  /**
   * The message that the workspace saved for its failed start, which the
   * bar of the chat shows. Null when the workspace saved none.
   */
  savedError: string | null
  org: OrgSummary | null
  account: AccountSummary | null
  /** Whether a complete account reply is newer than an observed login fact. */
  loginObservationCurrent?: (observation: LoginObservation) => boolean
  /** The members of the org, which name the member who stopped a turn. */
  members: readonly MemberSummary[]
  models: readonly AgentModel[]
  /** Open sessions, in the order of their tabs. */
  sessions: readonly Session[]
  /** Closed sessions, the last closed first. */
  history: readonly Session[]
  /**
   * The IDs of the session tabs of an archived workspace, which change in
   * the browser only, as `archive-view.ts` says. Null while the tabs are the
   * open sessions.
   */
  archiveTabs: readonly string[] | null
  /**
   * The IDs of the sessions whose tabs closed in the browser only, the last
   * closed first, as `archive-view.ts` says. A read-only chat lists them
   * first in the session history, because their stored records keep no time
   * of these closes.
   */
  archiveClosed: readonly string[]
  view: WorkspaceView | null
  /**
   * The automation whose run made the workspace, from the read of the view.
   * Null for a workspace that a person created, and until the view reads.
   */
  automation: RunAutomation | null
  /**
   * The folder of the workspace repository in the cloud computer, from the
   * read of the view. The chat reads a path under it as a file of the tree.
   * Null until the view reads, and when the reply gives no folder.
   */
  repositoryFolder: string | null
  /**
   * The repositories that the cloud computer holds, by ID, from the read of
   * the view, for the repository menu. Null until the view reads, and when
   * the workspace has no record of its folders.
   */
  heldRepositoryIds: readonly string[] | null
  activeSessionId: string | null
  sessionStates: Readonly<Record<string, SessionState>>
  overlay: Overlay
  notice: ChatNotice | null
  /** The chip that waits for the message field of its session, if any. */
  mentionRequest: MentionRequest | null
  resuming: boolean
  /** The Mac commands of the workspace, as `device/device-snapshot.ts` says. */
  devices: DeviceSnapshot
  /** The secret requests, runs, and late answers, as `SecretsSnapshot` says. */
  secrets: SecretsSnapshot
  /** The pending wake-ups of the sessions, as `WakeUpsState` says. */
  wakeUps: WakeUpsState
}

/** A draft with nothing in it, and no work in flight. */
export function blankDraft(id: string): Draft {
  return {
    id,
    text: '',
    files: [],
    detached: [],
    refused: [],
    refusedFolders: [],
    sendId: null,
    sending: false,
  }
}

const initialSession: Omit<SessionState, 'draft'> = {
  transcript: emptyTranscript,
  times: new Map(),
  hydration: 'idle',
  pending: [],
  stopping: false,
  retrying: false,
}

export const initialSnapshot: ChatSnapshot = {
  load: { state: 'loading' },
  draftEpoch: 0,
  workspace: null,
  start: null,
  savedError: null,
  org: null,
  account: null,
  members: [],
  models: [],
  sessions: [],
  history: [],
  archiveTabs: null,
  archiveClosed: [],
  view: null,
  automation: null,
  repositoryFolder: null,
  heldRepositoryIds: null,
  activeSessionId: null,
  sessionStates: {},
  overlay: { kind: 'none' },
  notice: null,
  mentionRequest: null,
  resuming: false,
  devices: initialDevices,
  secrets: initialSecrets,
  wakeUps: initialWakeUps,
}

/**
 * The state of one session, with its defaults before anything loads. The
 * first draft takes its identity from the fresh start and the session.
 */
export function sessionState(
  snapshot: ChatSnapshot,
  sessionId: string,
): SessionState {
  return (
    snapshot.sessionStates[sessionId] ?? {
      ...initialSession,
      draft: blankDraft(`draft:session:${snapshot.draftEpoch}:${sessionId}`),
    }
  )
}

/**
 * The session shows a message, sent or waiting for the stream. A model of
 * the other agent stays in a session without one, as `chooseModel` says.
 */
export function hasMessages(state: SessionState): boolean {
  return (
    state.pending.length > 0 ||
    state.transcript.items.some((item) => item.kind === 'user')
  )
}

export function withSession(
  snapshot: ChatSnapshot,
  sessionId: string,
  change: (state: SessionState) => SessionState,
): ChatSnapshot {
  return {
    ...snapshot,
    sessionStates: {
      ...snapshot.sessionStates,
      [sessionId]: change(sessionState(snapshot, sessionId)),
    },
  }
}

/**
 * A session runs a turn. Its transcript says so from the events and the
 * records of the session, so a record shows a running turn also before the
 * history loads, or when it fails.
 */
export function isRunning(snapshot: ChatSnapshot, sessionId: string): boolean {
  return sessionState(snapshot, sessionId).transcript.turn !== null
}

/**
 * A turn runs or stops in a session of the workspace, open or closed, as
 * its record or its transcript says. A record names a started turn as
 * `startedTurn` says, so a message that waits for dispatch runs no turn.
 * The transcript also shows a turn that started before a record names it.
 */
export function anyTurnRuns(snapshot: ChatSnapshot): boolean {
  const records = [...snapshot.sessions, ...snapshot.history]
  return (
    records.some((session) => startedTurn(session) !== null) ||
    snapshot.sessions.some((session) => isRunning(snapshot, session.id))
  )
}
