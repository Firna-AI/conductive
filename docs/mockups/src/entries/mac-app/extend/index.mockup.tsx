import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../screens/MacAppScreen'
import { macAppSchema } from '../../../screens/macAppState'

export const macExtend = defineScreen({
  title: 'Extend the 15 minutes',
  description:
    'The user pressed Extend in the bar of the 15 minutes. The Mac set their end to 15 minutes from its own time now and saved it, so the bar shows 15:00 left. Extend does not add 15 minutes to the time left, so the 15 minutes keep their length. A done Extend shows no result, because the time left shows the change. Extend sits between the time left and Stop whenever the bar shows the time left. The Mac extends only 15 minutes that run, and an Extend never starts them.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'workspace',
    command: 'allow-all',
    change: 'extended',
    palette: 'closed',
    keyChange: 'none',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
  variants: [
    {
      slug: 'failed',
      title: 'Not extended',
      description:
        'The Mac could not extend the 15 minutes, so they keep their old end. The bar names the cause that the Mac gave, and keeps the time left, Extend, and Stop, so the user can extend again or stop. The Mac saves the new end first, so an Extend is never done but not saved. The result has no Try again, because Extend stays in the bar. An Extend that reaches the Mac after the 15 minutes ended fails too, but its result does not show, because the bar goes with the 15 minutes.',
      props: { change: 'extend-failed' },
    },
  ],
})
