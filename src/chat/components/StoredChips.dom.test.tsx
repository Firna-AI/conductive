// @vitest-environment happy-dom

import { describe, expect, test } from 'vitest'
import type { AgentChoice } from '../../shared/generated/AgentChoice'
import type { Attachment } from '../../shared/generated/Attachment'
import type { UserMessage } from '../../shared/generated/UserMessage'
import { attachmentPath } from '../../shared/attachment-paths'
import { fakeDecoder } from '../../files/page/picture-test-kit'
import { FAKE_IDS, FAKE_TIME, fakeUser } from '../../test-support/fixtures/core'
import { senderSnapshot } from '../../test-support/fixtures/workspaces'
import { mount, press } from '../../test-support/mount'
import { chatFiles } from '../chat-files-test-kit'
import { LinksProvider } from '../links/LinksContext'
import { shotAddress } from '../links/picture-test-kit'
import {
  fakeStored,
  openedPicture,
  StoredChat,
} from '../links/stored-picture-test-kit'
import { FakeSkills } from '../mentions/skills-test-kit'
import {
  MentionsProvider,
  type ChatMentions,
} from '../mentions/MentionsContext'
import { UserBubble } from './TranscriptItem'

const opus: AgentChoice = {
  agent: 'claude',
  model: 'Opus 5.5',
  effort: 'high',
  fast: false,
}

/** An attached screenshot with its copy path. */
async function screenshot(sizeBytes = 290_816): Promise<Attachment> {
  const id = 'file-shot'
  const name = 'Login screen.png'
  return {
    id,
    name,
    path: await attachmentPath({ id, name }),
    kind: 'image',
    mediaType: 'image/png',
    sizeBytes,
  }
}

/** A message of a member that mentions `file`. */
function message(
  file: Attachment,
  state: UserMessage['state'] = 'sent',
): UserMessage {
  return {
    id: 'message-1',
    sessionId: FAKE_IDS.session,
    sender: senderSnapshot(fakeUser),
    text: `Look at @${file.path}`,
    attachments: [file],
    choice: opus,
    createdAt: FAKE_TIME,
    state,
  }
}

/**
 * Mounts the message in a chat with stored pictures. `running` says
 * whether the cloud computer runs. `files` gives the chat the files of a
 * workspace that is not archived, whose open of a file `opened` records.
 */
async function mountChip(
  sent: UserMessage,
  options: { running: boolean; files: boolean },
) {
  const decoded = fakeDecoder()
  const stored = fakeStored()
  const opened: string[] = []
  const { files } = await chatFiles([])
  const value: ChatMentions = {
    files,
    openFile: (path) => opened.push(path),
    showFolder: () => undefined,
    href: (entry) => `/files/${entry.path}`,
    skills: new FakeSkills({ claude: [], codex: [] }),
  }
  const view = await mount(
    <LinksProvider value={{ links: { orgId: FAKE_IDS.org, workspaces: [] } }}>
      <MentionsProvider value={options.files ? value : null}>
        <StoredChat running={options.running} stored={stored.stored}>
          <UserBubble message={sent} />
        </StoredChat>
      </MentionsProvider>
    </LinksProvider>,
  )
  const chip = () => {
    const found = view.container.querySelector<HTMLElement>('[data-mention]')
    if (!found) throw new Error('The message has no chip')
    return found
  }
  return { ...view, decoded, stored, opened, chip }
}

const key = { kind: 'attachment', fileId: 'file-shot' } as const

describe('the chip of an attached image', () => {
  test('opens its stored picture with no resume while the cloud computer does not run, also in an archived workspace', async () => {
    const outcomes = []
    for (const files of [true, false]) {
      const view = await mountChip(message(await screenshot()), {
        running: false,
        files,
      })
      const tag = view.chip().tagName
      await press(view.chip())
      await view.stored.answer(0, { status: 'picture', address: shotAddress })
      view.decoded[0]?.draw(390, 844)
      outcomes.push({
        files,
        tag,
        asked: view.stored.asked(),
        opened: view.opened,
        dialog: openedPicture(view.container)?.name,
      })
      await view.rerender(null)
    }
    const asked = [{ key, name: 'Login screen.png' }]
    expect(outcomes).toEqual([
      {
        files: true,
        tag: 'BUTTON',
        asked,
        opened: [],
        dialog: 'Login screen.png',
      },
      {
        files: false,
        tag: 'BUTTON',
        asked,
        opened: [],
        dialog: 'Login screen.png',
      },
    ])
  })

  test('without a stored picture, opens the file tab, or nothing from then on in an archived workspace', async () => {
    const outcomes = []
    for (const files of [true, false]) {
      const shot = await screenshot()
      const view = await mountChip(message(shot), { running: false, files })
      await press(view.chip())
      await view.stored.answer(0, { status: 'missing' })
      outcomes.push({
        files,
        opened: view.opened,
        tag: view.chip().tagName,
        dialog: openedPicture(view.container),
      })
      await view.rerender(null)
    }
    const path = (await screenshot()).path
    expect(outcomes).toEqual([
      { files: true, opened: [path], tag: 'A', dialog: null },
      { files: false, opened: [], tag: 'SPAN', dialog: null },
    ])
  })

  test('opens the file tab while the cloud computer runs, or for a file over the read limit, and nothing while its message waits', async () => {
    const large = await screenshot(5_242_881)
    const cases = [
      { name: 'running', sent: message(await screenshot()), running: true },
      { name: 'over the limit', sent: message(large), running: false },
      {
        name: 'waiting',
        sent: message(await screenshot(), 'queued'),
        running: false,
      },
    ]
    const outcomes = []
    for (const { name, sent, running } of cases) {
      const view = await mountChip(sent, { running, files: true })
      const tag = view.chip().tagName
      await press(view.chip())
      outcomes.push({ name, tag, opened: view.opened.length })
      outcomes.push({ name, asked: view.stored.asked().length })
      await view.rerender(null)
    }
    expect(outcomes).toEqual([
      { name: 'running', tag: 'A', opened: 1 },
      { name: 'running', asked: 0 },
      { name: 'over the limit', tag: 'A', opened: 1 },
      { name: 'over the limit', asked: 0 },
      { name: 'waiting', tag: 'SPAN', opened: 0 },
      { name: 'waiting', asked: 0 },
    ])
  })
})
