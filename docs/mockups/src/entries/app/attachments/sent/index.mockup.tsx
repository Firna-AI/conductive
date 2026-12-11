import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const attachmentsSent = defineScreen({
  title: 'Sent files',
  description:
    "The message went with its two files. Each file shows as a chip at its place in the text: the icon of its kind, its name, and its size in a muted colour. A press on the chip of the screenshot opens its copy in the cloud computer in the temporary tab. Nothing shows under the message, because the text shows both files. The turn runs, and the agent's first answer says what the screenshot shows.",
  rationale:
    'The user chose option D of decision 262 on 10 November 2026: the text keeps `@` and the copy path of each file at its place, and the path comes from the file ID only. So the agent reads each path where the member put the file, and Try again sends the same text. The chip finds its file of the message by that path, and shows the original name, not the path. The user chose option B of decision 264: a press on a sent chip opens the file tab of the copy, as a press on a file chip opens its file. The app copied the files into the cloud computer when the turn started. Moved here from a saved state of the Attachments page, with the same path, so that page shows only its canonical screen.',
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
        'A message from before files had a place in the text. Its text holds no mention of its files, so they show under the message, at the right, with their sizes. A file of a message that its text does not show always shows there.',
      rationale:
        'Each file of a sent message stays in view, so each member sees what the agent got. The files under the message keep their look from before files had a place in the text.',
      props: { conversation: 'sent-files-listed' },
    },
    {
      slug: 'stopped',
      title: 'Stopped cloud computer',
      description:
        'The turn of the message ended, and the cloud computer stopped, so its bar takes the place of the message box. The message shows no picture of the screenshot, and its chip looks as before. A press on the chip of the screenshot opens its stored picture with no resume, as app/attachments/stored-copy shows. A press on the chip of the log opens its file tab, which can resume the cloud computer.',
      rationale:
        'Cal chose C of stored picture item 3 on 10 December 2026: the sent message shows no picture of an attached image, so it keeps the look of decision 262 D, and a press on the chip opens the stored picture with no resume. Design call 1 of the same day: only picture files up to the read limit of 5 MiB get a stored picture, so the log keeps the press of decision 264 B.',
      props: { conversation: 'sent-files-ended', sandbox: 'stopped' },
    },
    {
      slug: 'archived',
      title: 'Archived workspace',
      description:
        'Cal archived Checkout address autocomplete after the merge, so its chat is read-only and the archived bar takes the place of the message box. The message shows no picture of the screenshot, and its chips look as before. A press on the chip of the screenshot opens its stored picture, as the archived variant of app/attachments/stored-copy shows. An archived workspace has no file lists, so the chip of the log opens nothing. The workspace leaves the list 14 days after its Archive, and the app then deletes its stored pictures, so the chip of the screenshot opens nothing too.',
      rationale:
        'Design call 14 of 11 December 2026: the chip of an attached image in an archived workspace opens its stored picture, because design call 10 opens it whenever the cloud computer does not run, and an agent picture does the same there. Cal chose B of stored picture item 2 on 10 December 2026: a stored picture stays until the app deletes the cloud computer. The chip takes its press from chipPress of the app, so the mockups and the app open the same thing in each state.',
      props: {
        conversation: 'sent-files-ended',
        sandbox: 'archived',
        banner: 'merged',
      },
    },
  ],
})
