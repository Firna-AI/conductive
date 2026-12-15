import {
  answerPictureFiles,
  mayShowPictures,
  type AnswerPictureFile,
} from '../../src/chat/markdown/answer-picture-files'
import type { ChatPictureKey } from '../../src/shared/chat-pictures'
import type { AgentChatEvent } from '../../src/shared/generated/AgentChatEvent'
import type { WorkspaceState } from '../../src/shared/generated/WorkspaceState'
import type { FilterText } from '../../src/shared/output-fields'
import { agentKey } from '../../src/shared/transcript/item-keys'
import type { AppDependencies, AppEnv } from '../env'
import { findFilesWorkspace, type FilesWorkspace } from '../files/data'
import { HttpError } from '../http'
import { workspaceRepositoryFolder } from '../lifecycle/repository-location-data'
import { toolUser } from '../tools/composition-data'
import { warnWorker } from '../warnings'
import { readAnswerPicture, type RunnerFileRead } from './answer-picture-read'
import { hasChatPicture } from './picture-data'
import { storeChatPicture } from './picture-store'
import type { WorkspaceEventEnvelope } from './workspace-events'

type FinishedMessage = Extract<AgentChatEvent, { type: 'assistant.completed' }>

/** The states of a workspace whose cloud computer runs. */
const RUNNING: ReadonlySet<WorkspaceState> = new Set([
  'ready',
  'working',
  'unread',
  'input',
])

/** What the copies of the agent pictures of one workspace object use. */
export interface AnswerPictureWorkspace {
  env: AppEnv
  dependencies: Pick<AppDependencies, 'now' | 'randomToken'>
  /** Keeps the workspace object running until the copies end. */
  waitUntil(promise: Promise<unknown>): void
  /** The lifecycle record of the workspace object, or undefined. */
  lifecycle(): Promise<
    { workspaceId: string; orgId: string; state: WorkspaceState } | undefined
  >
  /** The record of a turn in the chat of the workspace, or undefined. */
  turn(
    workspaceId: string,
    turnId: string,
  ): Promise<{ sessionId: string; senderId: string } | undefined>
  /**
   * The filter of the labels of the file tree of the workspace: each secret
   * value of the running cloud computer, and each value that a run with
   * secrets used, as `runnerOutputLabelFilter` gives them.
   */
  labels(workspace: { id: string; orgId: string }): Promise<FilterText>
  read: RunnerFileRead
}

/**
 * The workspace record of the copies of a message, and the repository
 * folder, while the cloud computer runs and the sender of its turn can read
 * the files of the workspace. Else null.
 *
 * The keys come from the records of the Worker: the workspace of the
 * lifecycle record of the object, which the record in D1 must match, and
 * the session and the sender of the turn record. The file read of the
 * browser needs a member of an active org and a workspace that is not
 * archived. The sender of the turn takes the place of that member.
 */
async function messageSource(
  workspace: AnswerPictureWorkspace,
  workspaceId: string,
  event: FinishedMessage,
): Promise<{ record: FilesWorkspace; root: string | null } | null> {
  const lifecycle = await workspace.lifecycle()
  if (lifecycle?.workspaceId !== workspaceId || !RUNNING.has(lifecycle.state))
    return null
  const turn = await workspace.turn(workspaceId, event.turnId)
  if (!turn || turn.sessionId !== event.sessionId) return null
  const { DB } = workspace.env
  const record = await findFilesWorkspace(DB, lifecycle.orgId, workspaceId)
  if (!record || !(await currentMember(DB, record.orgId, turn.senderId)))
    return null
  return { record, root: await workspaceRepositoryFolder(DB, record) }
}

/**
 * Whether the user is a current member of the org: a user who is not
 * suspended, of an org that is not deleted and not suspended.
 */
async function currentMember(
  db: D1Database,
  orgId: string,
  userId: string,
): Promise<boolean> {
  try {
    await toolUser(db, orgId, userId)
    return true
  } catch (error) {
    if (error instanceof HttpError) return false
    throw error
  }
}

/**
 * The keys of the pictures that have no stored picture yet, by the path of
 * their file, so that each file is read once. So a repeated end of the same
 * message, as after a reconnect, reads no file again. `message` is the ID
 * of the agent message in the chat, with its turn, as `agentKey` gives it.
 */
async function missingKeys(
  db: D1Database,
  workspaceId: string,
  message: string,
  files: readonly AnswerPictureFile[],
): Promise<Map<string, ChatPictureKey[]>> {
  const keys = new Map<string, ChatPictureKey[]>()
  for (const { address, path } of files) {
    const key: ChatPictureKey = { kind: 'answer', messageId: message, address }
    if (await hasChatPicture(db, workspaceId, key)) continue
    keys.set(path, [...(keys.get(path) ?? []), key])
  }
  return keys
}

/**
 * Copies the picture files of one finished agent message, one file at a
 * time. A file that the copy cannot read stores nothing, and the next file
 * goes on.
 */
async function copyMessagePictures(
  workspace: AnswerPictureWorkspace,
  workspaceId: string,
  event: FinishedMessage,
): Promise<void> {
  const source = await messageSource(workspace, workspaceId, event)
  if (!source) return
  const files = answerPictureFiles(event.text, source.root)
  if (files.length === 0) return
  const { env, dependencies } = workspace
  const { record } = source
  // The tree hides each file whose label hides a secret value, so the chat
  // shows no picture of it, and the copy stores none.
  const text = await workspace.labels(record)
  const message = agentKey(event.turnId, event.messageId)
  const keys = await missingKeys(env.DB, workspaceId, message, files)
  for (const [path, pathKeys] of keys) {
    let bytes: Uint8Array | null
    try {
      bytes = await readAnswerPicture(workspace.read, path, text)
    } catch {
      warnWorker({ kind: 'answer_picture_copy_failed' })
      continue
    }
    if (!bytes) continue
    for (const key of pathKeys)
      await storeChatPicture(
        env,
        { orgId: record.orgId, workspaceId, key, name: path, bytes },
        dependencies,
      )
  }
}

/**
 * Copies the pictures of each agent message that the chat saved, also of a
 * message line of the work of a turn, to the store of chat pictures, as
 * "Stored pictures in answers" says. A copy runs after the commit and the
 * confirm of its event, outside the path of the chat events. The copies of
 * a workspace object run one after another, so one picture at a time is
 * read and held. A copy never starts or resumes the cloud computer, and a
 * failed copy stores nothing and fails no turn.
 */
export class AnswerPictureCopies {
  private last: Promise<void> = Promise.resolve()
  private readonly workspace: AnswerPictureWorkspace

  constructor(workspace: AnswerPictureWorkspace) {
    this.workspace = workspace
  }

  /** Takes each event that the runner channel stored, after its confirm. */
  stored(envelope: WorkspaceEventEnvelope): void {
    const { workspaceId, event } = envelope
    if (event.type !== 'assistant.completed' || !mayShowPictures(event.text))
      return
    this.last = this.last.then(async () => {
      try {
        await copyMessagePictures(this.workspace, workspaceId, event)
      } catch {
        warnWorker({ kind: 'answer_picture_copy_failed' })
      }
    })
    this.workspace.waitUntil(this.last)
  }
}
