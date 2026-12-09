import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../../screens/MacAppScreen'
import { macAppSchema } from '../../../../screens/macAppState'

export const macCapabilitiesNotAvailable = defineScreen({
  title: 'Mac not available',
  description:
    'Cal opened Capabilities while this Mac had no device connection, such as during a reconnect. The page cannot read the settings of this Mac, so the switch is off and disabled. Under it, the short result says This Mac is not available. A switch that is on could claim a grant that does not exist. No start or Stop has a result to show. Each open of the control reads this Mac again, with no polling.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'workspace',
    command: 'none',
    change: 'none',
    composer: 'capabilities-not-available',
    palette: 'closed',
    keyChange: 'none',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
})
