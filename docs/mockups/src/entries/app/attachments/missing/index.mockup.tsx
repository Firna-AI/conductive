import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const attachmentsMissing = defineScreen({
  title: 'File no longer in the cloud computer',
  description:
    'Cal sent the message with the screenshot and the console log. Its first try got both files into the cloud computer, then failed because Claude was overloaded. The app then deleted its stored copy of each file. Later the screenshot left the cloud computer, for example because an agent deleted it. Cal pressed Try again, which sends the same text with the same files, so the chat shows the message again. Before the agent gets the message, the app checks that each file is still in the cloud computer. The screenshot is gone, so the turn stopped before any work: "postcode-overlap.png is no longer in the cloud computer. Attach it again in a new message." A new upload makes a new file, which only a new message can carry. Try again stays, as on each failed turn, but it fails again until the file is back at its path. Cal or an agent can put the file back there. The first failure has no Try again. A press on the chip of the screenshot opens its file tab, which says "This file moved or was deleted", as app/chat/masked-paths/unnamed shows.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'missing-file', composer: 'empty' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'two-files',
      title: 'Two files gone',
      description:
        'The same Try again, after both files left the cloud computer, for example because an agent deleted the folder of the attached files. The notice names both files in the order of the message: "postcode-overlap.png and checkout-console.log are no longer in the cloud computer. Attach them again in a new message." So Cal attaches all of them again in one new message, and the next try does not fail for the next file.',
      props: { conversation: 'missing-files' },
    },
  ],
})
