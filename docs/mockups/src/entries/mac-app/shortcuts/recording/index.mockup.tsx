import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../../screens/MacAppScreen'
import { macAppSchema } from '../../../../screens/macAppState'

export const macShortcutsRecording = defineScreen({
  title: 'Recording',
  description:
    'A press on ⌥⌘/ of Keyboard shortcuts starts the recorder in its place. The recorder asks for the keys, and the next keys that the person presses become the new shortcut. Remove, beside Cancel, takes ⌥⌘/ off Keyboard shortcuts. Remove is a button, not Backspace, so the person can see it and can still record ⌫. Cancel or Esc stops the recorder without a change, so Esc is a fixed shortcut.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'shortcuts',
    command: 'none',
    change: 'none',
    palette: 'closed',
    keyChange: 'recording',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
  variants: [
    {
      slug: 'adding',
      title: 'One more shortcut',
      description:
        'A press on + of Keyboard shortcuts starts the recorder after ⌥⌘/. ⌥⌘/ stays, and the next keys that the person presses become one more shortcut of the command. The recorder replaces no shortcut, so it shows only Cancel.',
      props: { keyChange: 'adding' },
    },
    {
      slug: 'fixed-key',
      title: 'Fixed shortcut pressed',
      description:
        'The person pressed ⌘H while the recorder waited. ⌘H is a fixed shortcut, so the recorder did not take it. The row says that Hide Conductive always uses ⌘H, and the recorder still waits for other keys, with Remove and Cancel.',
      props: { keyChange: 'refused' },
    },
    {
      slug: 'space-key',
      title: 'Space pressed',
      description:
        'The person pressed Space while the recorder waited. Space presses a focused button, so it is a fixed shortcut, and the recorder did not take it. The row says that Press a focused button always uses Space, and the recorder still waits for other keys, with Remove and Cancel. Enter with any modifier and the Enter of the keypad are fixed too, so each key keeps one meaning.',
      props: { keyChange: 'refused-space' },
    },
    {
      slug: 'conflict',
      title: 'Shortcut in use',
      description:
        'The person pressed ⌘/, which Model picker uses, and both commands run in a workspace. The recorder shows ⌘/, and the row says that Model picker uses it. Replace moves ⌘/ from Model picker to Keyboard shortcuts. Cancel keeps both commands as they were, and another press records other keys. The row offers only Replace and Cancel, because Remove beside the line about ⌘/ could read as a removal of ⌘/ from Model picker.',
      props: { keyChange: 'conflict' },
    },
  ],
})
