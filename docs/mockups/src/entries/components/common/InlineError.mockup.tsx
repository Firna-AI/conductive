import { defineComponent } from '@mokly/mokly'
import { InlineError } from '../../../../../../src/ui/components/common/InlineError'
import { mergeQueueModelNotSaved } from '../../../../../../src/ui/components/settings/mergeQueueModelCopy'

/** The error of a setting whose save failed, registered with Mokly. */
export const inlineError = defineComponent({
  slug: 'inline-error',
  title: 'Inline error',
  description:
    'The error of a setting whose save failed, under its control: an alert icon and the text in rose. The setting keeps its saved value, and the error stays until the next change. Its own page shows the error of the merge queue model.',
  relatedDocs: ['docs/mockups/design.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['text'],
    properties: {
      /** The text: what failed and what to do, such as "Try again." */
      text: { type: 'string' },
    },
  } as const,
  props: { text: mergeQueueModelNotSaved },
  render: (props) => <InlineError text={props.text} />,
})
