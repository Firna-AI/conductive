import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const composerDictate = defineScreen({
  title: 'Dictate',
  description:
    'Dictate, a microphone icon, sits just before Send in the bar of the composer, from dictation decision 1 C. Its tooltip and spoken name are "Dictate a message". A press starts a recording, as app/composer/dictate/recording shows. At Stop, the recording turns into text, and the text goes into the field, where the member reads and edits it before Send. The app never sends the message by itself. The draft is empty, so on a phone Dictate takes the place of Send: the bar of a small phone has no room for both beside the model and a login label. Once the draft has text, Send takes its place again, as app/composer/dictate/draft shows. Dictate shows only where the browser can record, and the system dictation of the device keeps working in the field. Every other composer of the catalogue shows Dictate at rest in the same place, and the child pages of this page show its other states.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, dictation: 'idle' },
  useCasePaths: ['user-flows/dictate-a-message'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
