import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const composerDictateTranscribing = defineScreen({
  title: 'Turning into text',
  description:
    'Cal pressed Stop. The page sends the recording, and a spinner takes the place of the microphone of Dictate while the recording turns into text. Its tooltip and spoken name say "Turning your speech into text", and a press does nothing, so a tab sends one recording at a time. Send waits, as it waits for uploads, and the field stays editable. The tab keeps the recording in memory until its text comes, and the app keeps no copy of the audio. On a phone, the spinner keeps the place of Send.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, dictation: 'transcribing' },
  useCasePaths: ['user-flows/dictate-a-message'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
