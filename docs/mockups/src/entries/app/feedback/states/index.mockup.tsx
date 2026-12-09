import { defineScreen } from '@mokly/mokly'
import {
  feedbackDraft,
  FeedbackScreen,
  feedbackSchema,
} from '../../../../screens/FeedbackScreen'

export const feedbackStates = defineScreen({
  title: 'Dialog states',
  description:
    'The empty dialog, as it opens without a kept draft. The message box is empty and has the focus, and Send is off until the box has text, because the text is the only part that Cal must give. A close keeps the draft only in the memory of the tab, not in the storage of the browser.',
  relatedDocs: [],
  propSchema: feedbackSchema,
  props: { ...feedbackDraft, draft: 'empty' },
  useCasePaths: ['user-flows/send-feedback'],
  render: (props, context) => (
    <FeedbackScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'no-reply-address',
      title: 'No reply address',
      description:
        "Cal's GitHub account has no primary verified email. In place of an address, the reply line says how to get a reply: add a verified email on GitHub, then sign in again. Send still works. The dialog has no email field of its own.",
      props: { draft: 'message', reply: 'none' },
    },
    {
      slug: 'sending',
      title: 'Sending',
      description:
        'Cal pressed Send. A spinner leads "Sending", and the dialog takes no change: Cancel and Add screenshots are off, and Escape and a press outside do nothing. The dialog closes when the send is done. It stays open during the send, as New workspace does while it creates, so a failure shows beside the kept draft.',
      props: { draft: 'screenshot', send: 'sending' },
      useCasePaths: ['user-flows/send-feedback'],
    },
    {
      slug: 'failed',
      title: 'Not sent',
      description:
        'The send failed, because the app could not reach the server. The dialog keeps the text and the screenshot. The notice under the box names what failed, with the message of the server, and a new press of Send tries again.',
      props: { draft: 'screenshot', send: 'failed' },
    },
    {
      slug: 'sent',
      title: 'Sent',
      description:
        'The send went. The dialog closed, and a toast at the bottom right of the window thanks Cal. On a phone the toast sits at the bottom of the screen. The draft is gone, so the next open shows an empty dialog. The app keeps no copy of the feedback, and the team replies by email.',
      props: { send: 'sent' },
      useCasePaths: ['user-flows/send-feedback'],
    },
  ],
})
