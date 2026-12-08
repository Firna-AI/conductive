import { describe, expect, it } from 'vitest'
import type { WorkspaceTargetChanged } from '../../shared/chat-events'
import { sessionLink } from '../../shared/session-link'
import {
  FAKE_IDS,
  FAKE_ORIGIN,
  fakeUsers,
} from '../../test-support/fixtures/core'
import {
  senderSnapshot,
  workspaceFixtures,
} from '../../test-support/fixtures/workspaces'
import { readEnvelope } from '../api/read-workspace'
import { chatFor, shown } from '../state/test-kit'

const { org, workspace: ws, session: first } = FAKE_IDS
const pullRequest = {
  number: 482,
  url: 'https://github.com/acme/storefront/pull/482',
}

/** The note of a new target from the call of Priya in the second session. */
function called(noteId: string, baseBranch: string): WorkspaceTargetChanged {
  return {
    type: 'workspace.target-changed',
    sessionId: first,
    noteId,
    baseBranch,
    source: {
      kind: 'call',
      member: senderSnapshot(fakeUsers[1]),
      session: {
        id: 'debounce',
        workspaceId: ws,
        link: sessionLink(FAKE_ORIGIN, org, ws, 'debounce'),
      },
    },
  }
}

/** The note of a new target that a new base of the pull request gave. */
function onGitHub(noteId: string, baseBranch: string): WorkspaceTargetChanged {
  return {
    type: 'workspace.target-changed',
    sessionId: first,
    noteId,
    baseBranch,
    source: { kind: 'github', pullRequest },
  }
}

describe('the note of a new target branch', () => {
  it('shows one line for each note at its place, also when the stream repeats a note and a new tab replays them', async () => {
    const chat = chatFor()
    await chat.controller.start()
    chat.emit(called('call-1', 'release/2026.11'))
    chat.emit({
      type: 'message.accepted',
      message: {
        ...workspaceFixtures().message,
        id: 'after-note',
        sessionId: first,
        text: 'Open the pull request.',
      },
    })
    // A later note can name the branch of an earlier one again.
    chat.emit(onGitHub('github-1', 'main'))
    chat.emit(called('call-2', 'release/2026.11'))
    chat.emit(called('call-1', 'release/2026.11'))
    const replay = chatFor({ stream: chat.server.events })
    await replay.controller.start()

    const tail = [
      'target changed: release/2026.11',
      'user: Open the pull request.',
      'target changed: main',
      'target changed: release/2026.11',
    ]
    expect([
      shown(chat.controller, first).slice(-4),
      shown(replay.controller, first).slice(-4),
    ]).toEqual([tail, tail])
  })

  it('skips a note whose source this app does not know, and keeps its event number', () => {
    const envelope = (event: unknown) => ({
      workspaceId: ws,
      eventNumber: 9,
      occurredAt: 25,
      event,
    })
    const known = onGitHub('github-1', 'release/2026.11')
    const unknown = {
      ...known,
      source: { kind: 'merge-queue', pullRequest },
    }

    expect([
      readEnvelope(envelope(known)),
      readEnvelope(envelope(unknown)),
    ]).toEqual([
      { ...envelope(known), late: false },
      { ...envelope(null), late: false },
    ])
  })
})
