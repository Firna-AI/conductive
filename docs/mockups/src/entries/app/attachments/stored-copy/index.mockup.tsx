import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const attachmentsStoredCopy = defineScreen({
  title: 'Stored picture of a sent screenshot',
  description:
    'Cal pressed the chip of the screenshot in the sent message of the stopped variant of app/attachments/sent. The cloud computer stays stopped, and the stored picture of postcode-overlap.png shows in the window of an expanded picture over the whole app, on the dim layer of a dialog. It is the same window as for a stored agent picture, so both kinds of chat pictures act the same. The header names the file and holds Close, and the picture fits the window over its zoom bar without Expand. Close, Escape, and a press on the dim layer show the chat again. On a phone the copy opens on its own page over the whole screen, with Chat to go back. While the cloud computer runs, the press opens the file tab of the copy in the cloud computer, as app/attachments/open shows. The app keeps the stored picture apart from the upload, so the deletion of the upload after the transfer does not remove it. The archived variant shows the same window over an archived workspace.',
  relatedDocs: [
    'docs/protocol/file-mentions.md',
    'docs/protocol/attachment-transfers.md',
  ],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'sent-files-ended',
    composer: 'empty',
    sandbox: 'stopped',
    overlay: 'stored-attachment',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'archived',
      title: 'In an archived workspace',
      description:
        'Cal pressed the chip of the screenshot in the sent message of the archived variant of app/attachments/sent. The stored picture shows in the same window over the archived workspace, as a press on an agent picture does there, and Close shows its chat again. On a phone the copy opens on its own page.',
      props: { sandbox: 'archived', banner: 'merged' },
    },
  ],
})
