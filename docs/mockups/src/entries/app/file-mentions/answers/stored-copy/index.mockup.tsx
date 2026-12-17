import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const fileMentionAnswersStoredCopy = defineScreen({
  title: 'Stored picture of a picture',
  description:
    'Cal pressed the picture of the screenshot in the answer of app/file-mentions/answers/stopped. The cloud computer stays stopped, and the stored picture of after.png shows in a large window over the whole app, on the dim layer of a dialog. It is the window of an expanded picture, which already shows one picture large over the app, so the app adds no new window. The header names the file and holds Close, and the picture fits the window over its zoom bar without Expand. It zooms and moves as in a file tab. Close, Escape, and a press on the dim layer show the chat again. On a phone the copy opens on its own page over the whole screen, with Chat to go back. While the cloud computer runs, the press opens the file tab, as app/files/image/from-answer shows. The archived variant shows the same window over an archived workspace.',
  relatedDocs: [
    'docs/protocol/file-mentions-answers.md',
    'docs/protocol/file-pictures.md',
  ],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'file-answer',
    sandbox: 'stopped',
    overlay: 'stored-picture',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'archived',
      title: 'In an archived workspace',
      description:
        'Cal pressed the picture of the screenshot in the answer of app/file-mentions/answers/archived. The stored picture shows in the same window over the archived workspace, as in a stopped workspace, and Close shows its chat again. On a phone the copy opens on its own page.',
      props: { sandbox: 'archived', banner: 'merged' },
    },
  ],
})
