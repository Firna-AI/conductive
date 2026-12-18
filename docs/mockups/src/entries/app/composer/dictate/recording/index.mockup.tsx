import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const composerDictateRecording = defineScreen({
  title: 'Recording',
  description:
    'Cal pressed Dictate, and the recording runs at 0:12. Stop takes the place of Dictate, with a filled square and the time in rose, so it does not look like Stop of a turn. A second press at the same place stops the recording and sends it to be turned into text, as app/composer/dictate/transcribing shows. × just before Stop, and Escape in the field, drop the recording, and nothing is sent. Send waits while the recording runs, and the field stays editable. There is no push-to-talk and no key for Dictate. On a phone, the recording keeps the place of Send, and the model picker gives way first when the bar is narrow.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, dictation: 'recording' },
  useCasePaths: ['user-flows/dictate-a-message'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'ending',
      title: 'Recording near the cap',
      description:
        'The recording runs at 4:45, 15 seconds before the cap of five minutes, from dictation decision 3 A. From 20 seconds before the cap, Stop shows the time that is left, "0:15 left". At five minutes the page stops the recording and sends it, as after a press of Stop. It does the same when the recording reaches the size limit of a recording, because a browser can record at a higher bit rate than the page asked for.',
      props: { dictation: 'ending' },
    },
  ],
})
