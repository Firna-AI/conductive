import { defineComponent } from '@mokly/mokly'
import { ProgressLine } from '../../../../../../src/ui/components/chat/ProgressLine'
import { toolProgressSchema } from './toolProgressSchema'

/** The progress line of a call that runs a sub-agent, registered with Mokly. */
export const progressLine = defineComponent({
  slug: 'progress-line',
  title: 'Progress line',
  description:
    'The muted line under a call that runs a sub-agent: the current step, the count of steps, and a clock that moves while the sub-agent works. Once the sub-agent ends, it keeps the count and the duration. Its own page shows a sub-agent that works.',
  relatedDocs: ['docs/mockups/design-chat.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['progress', 'running'],
    properties: {
      progress: toolProgressSchema,
      /** The sub-agent still works. */
      running: { type: 'boolean' },
    },
  } as const,
  props: {
    progress: {
      steps: 14,
      activity: 'Reading src/app/checkout/AddressForm.tsx',
      elapsedMs: 723_000,
    },
    running: true,
  },
  render: (props) => (
    <ProgressLine progress={props.progress} running={props.running} />
  ),
  variants: [
    {
      slug: 'ended',
      title: 'Ended',
      description:
        'A sub-agent that ended: the count of its steps and its duration, without its last step.',
      props: {
        progress: { steps: 14, elapsedMs: 1_648_000 },
        running: false,
      },
    },
    {
      slug: 'start',
      title: 'Before the first step',
      description:
        'A sub-agent that has not called a tool yet: the line shows only the clock.',
      props: { progress: { steps: 0, elapsedMs: 4_000 }, running: true },
    },
  ],
})
