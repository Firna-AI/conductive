import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const fileMentionAnswersStopped = defineScreen({
  title: 'Stopped cloud computer',
  description:
    'The cloud computer of the workspace stopped, so its bar takes the place of the message box. The answer still shows the screenshot as its small picture, from the stored picture that the app kept when the agent message ended. A press on the picture opens the stored picture in the window of an expanded picture, with no resume, as app/file-mentions/answers/stored-copy shows. On a phone the copy opens on its own page. The stored pictures show in the same way while the cloud computer starts and in a suspended org. The no-copy variant shows the image of a message from before the stored pictures.',
  rationale:
    'Cal chose C of stored picture item 1 on 10 December 2026: the app keeps a stored picture of each chat picture, so the chat shows it without a running cloud computer. Design call 10 of the same day: while the cloud computer does not run, a press on a stored picture opens the stored picture, because a resume that the member did not ask for costs money. The chat still never starts or resumes a cloud computer for a picture (design call of 18 November 2026).',
  relatedDocs: ['docs/protocol/file-mentions-answers.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'file-answer', sandbox: 'stopped' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'no-copy',
      title: 'Image without a stored picture',
      description:
        'The answer came before the app kept stored pictures, so its screenshot has none. While the cloud computer does not run, the Markdown image shows as the link Postcode field on a phone, with the path as its title. A press on the link opens the file tab, which can resume the cloud computer. The same link shows when the file passes the read limit of 5 MiB, or the browser cannot draw its bytes.',
      rationale:
        'Design calls 1 and 4 of 10 December 2026: only picture files up to the read limit get a stored picture, and older messages get none. Such an image keeps the rules from before the stored pictures, so it shows as its link while the cloud computer does not run.',
      props: { pictures: 'not-stored' },
    },
  ],
})
