import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const attachmentsSent = defineScreen({
  title: 'Sent files',
  description:
    "The message went with its two files. Each file shows as a chip at its place in the text: the icon of its kind, its name, and its size in a muted colour. A press on the chip of the screenshot opens its copy in the cloud computer in the temporary tab. Nothing shows under the message, because the text shows both files. The text holds `@` and the copy path of each file at its place, so the agent reads each path where the member put the file. The turn runs, and the agent's first answer says what the screenshot shows.",
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'sent-files', composer: 'empty' },
  useCasePaths: ['user-flows/drop-a-file'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'listed',
      title: 'Files without a place',
      description:
        'A message from before files had a place in the text. Its text holds no mention of its files, so they show under the message, at the right, with their sizes. A file of a message that its text does not show always shows there, so each member sees what the agent got.',
      props: { conversation: 'sent-files-listed' },
    },
    {
      slug: 'stopped',
      title: 'Stopped cloud computer',
      description:
        'The turn of the message ended, and the cloud computer stopped, so its bar takes the place of the message box. The message shows no picture of the screenshot, and its chip looks as before. A press on the chip of the screenshot opens its stored picture with no resume, as app/attachments/stored-copy shows. Only picture files up to the read limit of 5 MiB get a stored picture, so a press on the chip of the log opens its file tab, which can resume the cloud computer.',
      props: { conversation: 'sent-files-ended', sandbox: 'stopped' },
    },
    {
      slug: 'archived',
      title: 'Archived workspace',
      description:
        'Cal archived Checkout address autocomplete after the merge, so its chat is read-only and the archived bar takes the place of the message box. The message shows no picture of the screenshot, and its chips look as before. A press on the chip of the screenshot opens its stored picture, as the archived variant of app/attachments/stored-copy shows, because the cloud computer does not run. A press on an agent picture does the same there. An archived workspace has no file lists, so the chip of the log opens nothing. The workspace leaves the list 14 days after its Archive, and the app then deletes its stored pictures, so the chip of the screenshot opens nothing too. The chip takes its press from chipPress of the app, so the mockups and the app open the same thing in each state.',
      props: {
        conversation: 'sent-files-ended',
        sandbox: 'archived',
        banner: 'merged',
      },
    },
  ],
})
