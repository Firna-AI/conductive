import pictureStyles from '../../ui/components/chat/AnswerPicture.module.css'
import {
  chatPicturePath,
  chatPicturesPath,
  type ChatPictureResponse,
} from '../../shared/chat-pictures'
import type { Workspace } from '../../shared/generated/Workspace'
import { agentKey } from '../../shared/transcript/item-keys'
import {
  WORKSPACE_RESTORE_MS,
  workspacePath,
  workspacesPath,
} from '../../shared/workspaces'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS, FAKE_TIME } from '../../test-support/fixtures/core'
import { workspaceFixtures } from '../../test-support/fixtures/workspaces'

// The fake API of an archived workspace and the reads of its chat, for the
// mounted tests of its Restore and of its end. Tests only.

const { org, workspace } = FAKE_IDS

/**
 * The fake API of Priya Raman, a member who neither owns the archived open
 * workspace nor is an admin. Restore of the workspace ends at `restoreUntil`,
 * 14 days after its Archive, and the workspace then leaves the list.
 * `fields` change the archived record, such as its state of the cloud
 * computer.
 */
export function memberServer(
  restoreUntil: number,
  fields: Partial<Workspace> = {},
): FakeApiServer {
  const server = new FakeApiServer({
    workspaceState: 'archived',
    role: 'member',
  })
  const fixtures = workspaceFixtures('archived')
  const kept = {
    ...fixtures.detail.workspace,
    archivedAt: restoreUntil - WORKSPACE_RESTORE_MS,
    restoreUntil,
    ...fields,
  }
  server.json('GET', workspacesPath(org), {
    workspaces: fixtures.workspaces.workspaces.map((item) =>
      item.id === workspace ? kept : item,
    ),
  })
  server.json('GET', workspacePath(org, workspace), {
    ...fixtures.detail,
    workspace: kept,
  })
  return server
}

/**
 * The fake API of `memberServer`, where the answer of the chat shows a
 * screenshot, whose stored picture the app keeps until the end of Restore.
 */
export function pictureServer(restoreUntil: number): FakeApiServer {
  const server = memberServer(restoreUntil)
  const { message } = workspaceFixtures('archived')
  server.events.store({
    workspaceId: workspace,
    eventNumber: server.events.last(workspace) + 1,
    occurredAt: FAKE_TIME,
    event: {
      type: 'assistant.completed',
      sessionId: FAKE_IDS.session,
      turnId: 'turn-1',
      messageId: 'answer-1',
      text: 'The phone view: ![Phone view](shots/after.png)',
      userMessageIds: [message.id],
    },
  })
  const key = {
    kind: 'answer',
    messageId: agentKey('turn-1', 'answer-1'),
    address: 'shots/after.png',
  } as const
  server.json('GET', chatPicturePath(org, workspace, key), {
    mediaType: 'image/png',
    content: 'AA==',
  } satisfies ChatPictureResponse)
  return server
}

/** The reads of stored pictures that the app sent to the fake API. */
export function storedReads(server: FakeApiServer): number {
  const route = chatPicturesPath(org, workspace)
  return server.requests.filter(
    (request) => new URL(request.url).pathname === route,
  ).length
}

/** What the answer shows: its picture, or its text without one. */
export function answerShows(view: HTMLElement) {
  return shownPicture(view)
    ? 'picture'
    : view.querySelector('main p')?.textContent
}

/** The picture of the answer, which a press can reach, or null. */
export function shownPicture(view: HTMLElement): HTMLElement | null {
  return view.querySelector<HTMLElement>(`.${pictureStyles.picture}`)
}
