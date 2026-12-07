import { defineComponent } from '@mokly/mokly'
import { StartingCard } from '../../../components/workspace/StartingCard'
import {
  creatingLog,
  memoryResumingLog,
  restartingComputerLog,
  resumingLog,
} from '../../../fixtures/starting'
import { startingLogSchema } from './sandboxSchemas'

/** The start of a sandbox in the chat, registered with Mokly. */
export const startingCard = defineComponent({
  slug: 'starting-card',
  title: 'Starting card',
  description:
    'The start of a sandbox in the chat: a quiet card with a moving mark, then each step so far, with the time since the start. Its own page shows the start of a new workspace.',
  relatedDocs: ['docs/mockups/design-chat.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['log'],
    properties: { log: startingLogSchema },
  } as const,
  props: { log: creatingLog },
  render: (props) => <StartingCard log={props.log} />,
  variants: [
    {
      slug: 'resume',
      title: 'Resume',
      description:
        'A resume after a stop that ended every program: the files come back as the user left them.',
      props: { log: resumingLog },
    },
    {
      slug: 'memory',
      title: 'Resume with its programs',
      description:
        'A resume after a stop that kept the running programs in memory: they come back with the files, and the startup script keeps running.',
      props: { log: memoryResumingLog },
    },
    {
      slug: 'restart',
      title: 'Restart computer',
      description:
        'The start after Restart computer: every program ends, the computer starts fresh with its files, and the startup script runs again.',
      props: { log: restartingComputerLog },
    },
  ],
})
