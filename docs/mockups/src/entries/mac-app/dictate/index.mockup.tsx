import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../screens/MacAppScreen'
import { macAppSchema } from '../../../screens/macAppState'

export const macDictate = defineScreen({
  title: 'Microphone blocked',
  description:
    "In the Mac app, Cal pressed Dictate in Checkout address autocomplete, and macOS blocked the microphone, as after Don't Allow in the question of macOS. The notice over the composer names the Microphone list of Privacy & Security in System Settings, and says that the change takes effect after the app restarts, because macOS gives a running app no new permission. The Mac app lets only its own page record, so no port preview hears Cal, from dictation decision 2 B. The first press of Dictate waits for the question of macOS before the recording starts. Older copies of the Mac app show no Dictate. A browser names its site settings instead, as app/composer/dictate/notices shows.",
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'workspace',
    command: 'none',
    change: 'none',
    composer: 'empty',
    dictation: 'denied',
    palette: 'closed',
    keyChange: 'none',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
})
