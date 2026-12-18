import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const composerDictateNotices = defineScreen({
  title: 'Microphone blocked',
  description:
    'Cal pressed Dictate, and the browser blocked the microphone, so no recording started. The notice over the composer says where to allow it: the site settings of the browser. A press of Dictate asks again. In the Mac app, the notice names the Microphone list of System Settings instead, as mac-app/dictate shows. Each notice of dictation stays until the next press of Dictate, Try again, its ×, or a send.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, dictation: 'denied' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'unavailable',
      title: 'Microphone could not start',
      description:
        'Cal pressed Dictate, and the microphone could not start for a cause other than a block, such as no microphone or one that another app uses. The notice asks Cal to check that a microphone is connected and not in use. No recording started, so nothing is kept, and a press of Dictate asks for the microphone again.',
      props: { dictation: 'unavailable' },
    },
    {
      slug: 'failed',
      title: 'Not turned into text',
      description:
        'The recording did not turn into text, as after a failed request or a request that took more than 60 seconds. The tab keeps the recording in memory, so Try again sends it again, and × drops it. A new recording and a send drop it too. The app keeps no copy of the audio.',
      props: { dictation: 'failed' },
    },
    {
      slug: 'no-speech',
      title: 'No speech',
      description:
        'The recording gave no text, so the notice says "No speech was heard" and asks Cal to check the microphone. Nothing is kept, and Dictate starts a new recording.',
      props: { dictation: 'no-speech' },
    },
    {
      slug: 'busy',
      title: 'Another dictation runs',
      description:
        'Another recording of Cal is still being turned into text, such as in another tab. The app turns one recording at a time into text for each member, from dictation decision 4 D, so this one did not start. The tab keeps the recording, so Try again sends it again once the other one ends, and × drops it.',
      props: { dictation: 'busy' },
    },
  ],
})
