import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const fileMentionAnswersArchived = defineScreen({
  title: 'Archived workspace',
  description:
    'Cal archived Checkout address autocomplete after the merge, so its chat is read-only and the archived bar takes the place of the message box. The answer shows the screenshot as its small picture, from its stored picture, because the chat stays readable and the cloud computer does not run. The app finds the stored picture by its message and its image address, so a chat without a file tree can ask for it. An archived workspace has no file lists, so the mention of AddressForm.tsx stays text and each path stays code, with no chip. A press on the picture opens the stored picture in the window of an expanded picture, as the archived variant of app/file-mentions/answers/stored-copy shows. A phone shows only the chat, and the copy opens on its own page. A stored picture stays until the workspace leaves the list 14 days after its Archive. A removed workspace then shows the image as its label only.',
  relatedDocs: [
    'docs/protocol/file-mentions-answers.md',
    'docs/protocol/workspace-life.md',
  ],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'file-answer',
    sandbox: 'archived',
    banner: 'merged',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
