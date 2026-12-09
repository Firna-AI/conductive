import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../../screens/MacAppScreen'
import { macAppSchema } from '../../../../screens/macAppState'

export const macCapabilitiesNotReached = defineScreen({
  title: 'Mac not reached',
  description:
    'Cal turned the switch on just as this Mac lost its device connection, such as at a reconnect, so the start did not reach the Mac. The page cannot read the settings of this Mac now, so the switch is off and disabled. Its result says Not started: this Mac is not available, so each command still asks first. Once this Mac connects, turning the switch on tries the start again. The server does not keep the start for the next connection, because it never stores a grant.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'workspace',
    command: 'none',
    change: 'none',
    composer: 'capabilities-not-reached',
    palette: 'closed',
    keyChange: 'none',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
})
