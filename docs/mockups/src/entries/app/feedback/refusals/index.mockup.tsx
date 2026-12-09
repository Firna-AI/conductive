import { defineScreen } from '@mokly/mokly'
import {
  feedbackDraft,
  FeedbackScreen,
  feedbackSchema,
} from '../../../../screens/FeedbackScreen'

export const feedbackRefusals = defineScreen({
  title: 'Files not added',
  description:
    'A screenshot over the limit. Cal also chose a capture of a whole page. With the pasted screenshot, the two pass 7 MB, so the dialog does not add the capture. The notice under the box names the file and the limit. The limit is 7 MB, because the route takes a body of up to 10 MB, and base64 makes each screenshot a third larger. The notice gives no file size, because the chips count in units of 1024 and the limit in units of 1000. The pasted screenshot stays, and Send takes the message with it.',
  relatedDocs: [],
  propSchema: feedbackSchema,
  props: { ...feedbackDraft, refusal: 'too-large' },
  render: (props, context) => (
    <FeedbackScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'other-type',
      title: 'Other file type',
      description:
        'Cal also chose a photo in the HEIC format. It is not a PNG, JPEG, GIF, or WebP image, so the dialog does not add it. The dialog checks the first bytes of each file, as the server does, so a renamed file fails at once, also when its name ends in .png. The notice names the file and the four types. The pasted screenshot stays.',
      props: { refusal: 'other-type' },
    },
  ],
})
