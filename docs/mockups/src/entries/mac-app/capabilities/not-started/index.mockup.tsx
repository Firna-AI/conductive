import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../../screens/MacAppScreen'
import { macAppSchema } from '../../../../screens/macAppState'

export const macCapabilitiesNotStarted = defineScreen({
  title: 'Not started',
  description:
    'Cal turned the switch on, but this Mac did not start the grant. So the switch is off, and under it the short result says Not started, with the cause that the Mac gave. The result stays until the next start or Stop of the workspace on this Mac. Turning the switch on tries again, so the result has no Try again. A start is done or failed, never done but not saved, because this Mac keeps a grant until Stop only in memory.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'workspace',
    command: 'none',
    change: 'none',
    composer: 'capabilities-not-started',
    palette: 'closed',
    keyChange: 'none',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
})
