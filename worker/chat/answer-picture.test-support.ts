import type { ChatPictureKey } from '../../src/shared/chat-pictures'
import { FILE_READ_MAX_BYTES } from '../../src/shared/files'
import type { FileReadOutcome } from '../../src/shared/generated/FileReadOutcome'
import type { RunnerReadFile } from '../../src/shared/generated/RunnerReadFile'
import type { WorkspaceState } from '../../src/shared/generated/WorkspaceState'
import { findFilesWorkspace } from '../files/data'
import { RunnerFiles } from '../files/runner'
import { runningOutputSecrets } from '../lifecycle/output-secrets'
import { workspaceRepositoryFolder } from '../lifecycle/repository-location-data'
import { orgEnvironmentContext } from '../lifecycle/settings-data'
import { secretTextFilter } from '../secrets/output-values'
import { encrypt } from '../security/crypto'
import { TEST_TIME, type TestHarness } from '../test-support/harness'
import { AnswerPictureCopies } from './answer-pictures'
import { pictureFixture } from './picture.test-support'
import { readChatPicture } from './picture-store'

/** A read of a file with `bytes`, as the runner replies. */
export function fileOf(path: string, bytes: Uint8Array): FileReadOutcome {
  return {
    ok: true,
    file: {
      path,
      mediaType: 'application/octet-stream',
      sizeBytes: bytes.byteLength,
      encoding: 'base64',
      content: btoa(String.fromCharCode(...bytes)),
    },
  }
}

/** A read of a text file, such as an SVG file, as the runner replies. */
export function textOf(path: string, text: string): FileReadOutcome {
  return {
    ok: true,
    file: {
      path,
      mediaType: 'image/svg+xml',
      sizeBytes: new TextEncoder().encode(text).byteLength,
      encoding: 'utf-8',
      content: text,
    },
  }
}

/** A failed read, as the runner replies. */
export function failedRead(
  code: 'file_not_found' | 'file_unavailable' | 'file_too_large',
): FileReadOutcome {
  const message = 'Cannot read the file.'
  return {
    ok: false,
    error:
      code === 'file_too_large'
        ? {
            code,
            message,
            sizeBytes: FILE_READ_MAX_BYTES + 1,
            limitBytes: FILE_READ_MAX_BYTES,
          }
        : { code, message },
  }
}

/**
 * A runner that the broker of file reads of a workspace object reaches, as
 * the copies read through it. It replies to each read from `files`, or
 * keeps each read while `held` is true. A path with no reply is missing.
 */
class PictureRunner {
  readonly commands: RunnerReadFile[] = []
  readonly files = new Map<string, FileReadOutcome>()
  held = false
  private readonly waiting: RunnerReadFile[] = []
  private readonly arrived: (() => void)[] = []
  private readonly broker = new RunnerFiles(
    () => `read-${this.commands.length + 1}`,
  )

  constructor() {
    this.broker.attach('connection', (command) => {
      if (command.type !== 'file.read') return
      this.commands.push(command)
      for (const resolve of this.arrived.splice(0)) resolve()
      if (this.held) this.waiting.push(command)
      else queueMicrotask(() => this.reply(command))
    })
  }

  read = async (path: string, maxBytes: number, signal: AbortSignal) =>
    this.broker.read(path, maxBytes, signal)

  /** Resolves when the runner gets its next read. */
  nextRead(): Promise<void> {
    return new Promise((resolve) => this.arrived.push(resolve))
  }

  /** Replies to each kept read. */
  release(): void {
    this.held = false
    for (const command of this.waiting.splice(0)) this.reply(command)
  }

  disconnect(): void {
    this.broker.detach('connection')
  }

  private reply(command: RunnerReadFile): void {
    this.broker.receive('connection', {
      type: 'file.read.result',
      requestId: command.requestId,
      result: this.files.get(command.path) ?? failedRead('file_not_found'),
    })
  }
}

/**
 * The copies of agent pictures of the workspace of a picture fixture, whose
 * cloud computer runs, with the turn `turn-1` of the session `session-1`
 * that the admin sent. The start captured `environment`, so its secret
 * values are those of the running cloud computer. The label filter of the
 * tree also hides each value of `used`, as for the values that runs with
 * secrets used.
 */
export async function answerPictureFixture(
  harness: TestHarness,
  environment: Record<string, string> = {},
  used: readonly string[] = [],
) {
  const fixture = await pictureFixture(harness)
  const { org, admin, workspaceId } = fixture
  const { env } = harness
  const ciphertext = await encrypt(
    JSON.stringify(environment),
    orgEnvironmentContext(org.id),
    env.BOAT_KEY_ENCRYPTION_KEY,
  )
  await env.DB.prepare(
    `INSERT INTO workspace_runtime
     (workspace_id, org_id, created_by_user_id, session_id, first_turn_id,
      environment_ciphertext, agent, model, effort, first_message_id)
     VALUES (?, ?, ?, 'session-1', 'turn-1', ?, 'claude', 'test-claude', 'high', 'message-1')`,
  )
    .bind(workspaceId, org.id, admin.user.id, ciphertext)
    .run()
  const record = await findFilesWorkspace(env.DB, org.id, workspaceId)
  const root = record && (await workspaceRepositoryFolder(env.DB, record))
  if (!root) throw new Error('The repository folder is missing.')
  const runner = new PictureRunner()
  const lifecycle: { workspaceId: string; state: WorkspaceState } = {
    workspaceId,
    state: 'working',
  }
  const turns = new Map([
    ['turn-1', { sessionId: 'session-1', senderId: admin.user.id }],
  ])
  const waits: Promise<unknown>[] = []
  let token = 0
  // Each copy of a message reads the lifecycle record first.
  let started = 0
  const copies = new AnswerPictureCopies({
    env,
    dependencies: {
      now: () => TEST_TIME,
      randomToken: () => `picture-${++token}`,
    },
    waitUntil: (promise) => {
      waits.push(promise)
    },
    lifecycle: async () => {
      started += 1
      return { ...lifecycle, orgId: org.id }
    },
    turn: async (_workspaceId, turnId) => turns.get(turnId),
    labels: async (workspace) =>
      secretTextFilter([
        ...(await runningOutputSecrets(env, workspace)),
        ...used,
      ]),
    read: runner.read,
  })
  let eventNumber = 0
  /** Gives the copies the saved end of the agent message `messageId`. */
  const end = (
    text: string,
    messageId = 'agent-message-1',
    turnId = 'turn-1',
  ) =>
    copies.stored({
      workspaceId,
      eventNumber: ++eventNumber,
      occurredAt: TEST_TIME,
      event: {
        type: 'assistant.completed',
        sessionId: 'session-1',
        turnId,
        messageId,
        text,
        userMessageIds: ['message-1'],
      },
    })
  return {
    ...fixture,
    root,
    runner,
    lifecycle,
    turns,
    end,
    /** Waits for each copy that the object keeps running. */
    settled: async () => {
      await Promise.all(waits)
    },
    /** The paths that the copies read, with their read limits. */
    reads: () =>
      runner.commands.map(({ path, maxBytes }) => ({ path, maxBytes })),
    /** The number of messages whose copy started. */
    started: () => started,
    picture: (key: ChatPictureKey) =>
      readChatPicture(env, org.id, workspaceId, key, TEST_TIME),
  }
}
