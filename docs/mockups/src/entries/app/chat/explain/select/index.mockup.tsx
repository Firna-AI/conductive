import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const explainSelect = defineScreen({
  title: 'Explain a selection',
  description:
    'Cal selected one line of the finished answer: "Manual entry still works when there is no match." Explain floats just above the middle of the selection, as the selection tools of most editors do. So it covers none of the text that Cal reads next. A press sends the written prompt at once and opens the popover. On a phone the phone shows its own selection menu above the selection and its handles at its ends. So Explain stands above the composer, away from them, where a thumb reaches it.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, banner: 'checks-running', explainOpen: 'select' },
  useCasePaths: ['user-flows/explain-chat-text'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'message',
      title: 'In a member message',
      description:
        'Cal selected "keep the manual fields as a fallback" in his own first message. Explain shows in the same way. In a bubble at the right of the chat, it stands above the selection and lines up with its end, so it stays inside the chat.',
      props: { explainOpen: 'select-message' },
    },
  ],
})
