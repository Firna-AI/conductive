import { defineScreen } from '@mokly/mokly'
import {
  feedbackDraft,
  FeedbackScreen,
  feedbackSchema,
} from '../../../../screens/FeedbackScreen'

export const feedbackSendLimit = defineScreen({
  title: 'Send limit',
  description:
    'Cal sent 10 feedback messages in the last hour, then pressed Send again. The server refused the send, and the dialog stays open with the text and the screenshot. The notice under the box says "The feedback wasn\'t sent", then "You can send up to 10 feedback messages an hour. Try again at 15:02." Send stays on. From 15:02, Cal can try again. An earlier press shows the same notice again. On a phone the sheet shows the same notice. Only feedback counts, so the limit never refuses an invitation or an approval email. The time rounds up to the minute, so it is never before the time that the server gives. A clock time stays true while the dialog is open, so the notice needs no countdown.',
  relatedDocs: [],
  propSchema: feedbackSchema,
  props: { ...feedbackDraft, send: 'over-limit' },
  render: (props, context) => (
    <FeedbackScreen state={props} viewport={context.viewport} />
  ),
})
