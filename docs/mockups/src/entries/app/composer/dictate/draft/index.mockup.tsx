import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const composerDictateDraft = defineScreen({
  title: 'Dictate with a draft',
  description:
    'Cal wrote a message. On a computer, Dictate stays just before Send, and the text of a recording goes in at the caret, or at the end when the field has no caret. On a phone, Send takes the place of Dictate once the draft has text, because the bar of a small phone has no room for both beside the model and a login label. The keyboard of the phone can still dictate into the field.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'draft', dictation: 'idle' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
