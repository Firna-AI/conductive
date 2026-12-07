// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { routes } from '../../app/router'
import type { WorkspaceTargetChanged } from '../../shared/chat-events'
import type { MessageSender } from '../../shared/generated/MessageSender'
import { sessionLink } from '../../shared/session-link'
import {
  FAKE_IDS,
  FAKE_ORIGIN,
  fakeUsers,
} from '../../test-support/fixtures/core'
import { MASKED_BASE } from '../../test-support/fixtures/masked-paths'
import {
  senderSnapshot,
  workspaceFixtures,
} from '../../test-support/fixtures/workspaces'
import { holdAnimationFrames, mount, waitFor } from '../../test-support/mount'
import { chatFor } from '../state/test-kit'
import { WorkspaceChatView } from '../WorkspaceChat'
import { ended, said, update } from './event-test-kit'
import { textOf } from './render-test-kit'

const { org, workspace: ws, session } = FAKE_IDS
const [cal, priya] = fakeUsers.map(senderSnapshot)
const pullUrl = 'https://github.com/acme/storefront/pull/482'

/** The note of a call that `member` asked for in the session `from`. */
function called(
  noteId: string,
  baseBranch: string,
  member: MessageSender,
  from: string,
): WorkspaceTargetChanged {
  return {
    type: 'workspace.target-changed',
    sessionId: session,
    noteId,
    baseBranch,
    source: {
      kind: 'call',
      member,
      session: {
        id: from,
        workspaceId: ws,
        link: sessionLink(FAKE_ORIGIN, org, ws, from),
      },
    },
  }
}

/** The text that a person sees: a closed fold shows only its line. */
function visible(root: HTMLElement): string {
  const page = document.createElement('div')
  page.innerHTML = root.innerHTML
  for (const fold of page.querySelectorAll('details:not([open])')) {
    for (const part of Array.from(fold.children)) {
      if (part.tagName !== 'SUMMARY') part.remove()
    }
  }
  return textOf(page.innerHTML)
}

/**
 * Each note of a new target branch, found by its pull request icon: its
 * text, as a screen reader hears it, whether a fold holds it, and each link
 * with the tab that it opens in.
 */
function targetLines(root: HTMLElement) {
  const icons = root.querySelectorAll('.lucide-git-pull-request-arrow')
  return Array.from(icons, (icon) => {
    const line = icon.parentElement
    return {
      text: line?.textContent ?? '',
      folded: line?.closest('details') !== null,
      links: Array.from(line?.querySelectorAll('a') ?? [], (link) => ({
        href: link.getAttribute('href'),
        tab: link.getAttribute('target'),
      })),
    }
  })
}

describe('the note of a new target branch', () => {
  it('names the sender with the chip of the session of the call, or the pull request with its link, by the label of the target, and stays out of the fold', async () => {
    holdAnimationFrames()
    const chat = chatFor({ conversation: 'running' })
    await chat.controller.start()
    const { container } = await mount(
      <WorkspaceChatView controller={chat.controller} viewport="desktop" />,
    )
    const workspaces = await waitFor(
      () => chat.controller.workspaceList.workspaces.get(),
      'the workspace list that the chips find',
    )
    act(() => {
      chat.emit(
        update(
          'retarget',
          'conductive workspaces retarget --base-branch release/2026.11',
          0,
        ),
      )
      chat.emit(called('call-1', 'release/2026.11', cal, session))
      chat.emit(said('answer-2', 'The target branch is now release/2026.11.'))
      chat.emit(ended('finished'))
      chat.emit(called('call-2', 'release/2026.12', priya, 'debounce'))
      chat.emit({
        type: 'workspace.target-changed',
        sessionId: session,
        noteId: 'github-1',
        ...MASKED_BASE,
        source: { kind: 'github', pullRequest: { number: 482, url: pullUrl } },
      })
    })
    const number = workspaces.find((item) => item.id === ws)?.number
    const chip = (title: string) =>
      `W-${number} Session ${title}, Ready to merge, Ready`

    expect(targetLines(container)).toEqual([
      {
        text: `You changed the target branch to release/2026.11 in ${chip('Address autocomplete')}`,
        folded: false,
        links: [{ href: routes.session(org, ws, session), tab: null }],
      },
      {
        text: `Priya Raman changed the target branch to release/2026.12 in ${chip('Debounce the address lookups to 250 ms')}`,
        folded: false,
        links: [{ href: routes.session(org, ws, 'debounce'), tab: null }],
      },
      {
        text: 'The target branch changed to release/[redacted] on pull request #482',
        folded: false,
        links: [{ href: pullUrl, tab: '_blank' }],
      },
    ])
    // The note follows the call, after the fold of the work of the turn.
    expect(visible(container)).toContain(
      `${workspaceFixtures().message.text} 2 tool calls, 1 message You changed the target branch`,
    )
  })
})
