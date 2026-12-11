import type { AgentChoice } from '../../shared/generated/AgentChoice'
import type { Attachment } from '../../shared/generated/Attachment'
import type { UserMessage } from '../../shared/generated/UserMessage'
import { attachmentPath } from '../../shared/attachment-paths'
import { fakeDecoder } from '../../files/page/picture-test-kit'
import { FAKE_IDS, FAKE_TIME, fakeUser } from '../../test-support/fixtures/core'
import { senderSnapshot } from '../../test-support/fixtures/workspaces'
import { mount } from '../../test-support/mount'
import { chatFiles } from '../chat-files-test-kit'
import { LinksProvider } from '../links/LinksContext'
import { fakeStored, StoredChat } from '../links/stored-picture-test-kit'
import { FakeSkills } from '../mentions/skills-test-kit'
import {
  MentionsProvider,
  type ChatMentions,
} from '../mentions/MentionsContext'
import { UserBubble } from './TranscriptItem'

// The helpers of the DOM tests of the chip of an attached image with a
// stored picture. Tests only.

const opus: AgentChoice = {
  agent: 'claude',
  model: 'Opus 5.5',
  effort: 'high',
  fast: false,
}

/** An attached screenshot of `name` with its copy path. */
export async function screenshot(
  sizeBytes = 290_816,
  name = 'Login screen.png',
): Promise<Attachment> {
  const id = 'file-shot'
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
export function message(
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
export async function mountChip(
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
