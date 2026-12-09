import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../screens/MacAppScreen'
import { macAppSchema } from '../../../screens/macAppState'

export const macCapabilities = defineScreen({
  title: 'Capabilities',
  description:
    'Cal turned the Mac access switch on in the Capabilities of Checkout address autocomplete, in the Mac app. This Mac then started Allow all commands until I stop for the workspace, so the switch is on. The part has no hint. The bar of the workspace says Until you stop, with Stop. A switch-off stops the grant on this Mac, as Stop does, and mac-app/capabilities/stopped shows its result. Each member sees the switch of their own Mac. Agents can ask to run commands on this Mac also while the switch is off, and this Mac then asks first, so Cal can deny each one. While the grant runs, each turn that Cal sends can run any command on his Mac with no question. A browser shows no Mac access part, as app/capabilities shows.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'workspace',
    command: 'allow-until-stop',
    change: 'none',
    composer: 'capabilities-on',
    palette: 'closed',
    keyChange: 'none',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
})
