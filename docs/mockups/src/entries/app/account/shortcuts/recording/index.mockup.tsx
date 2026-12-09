import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountSchema,
  accountShortcuts,
} from '../../../../../screens/accountState'

export const browserShortcutsRecording = defineScreen({
  title: 'Recording',
  description:
    'A press on ⌥⌘/ of Keyboard shortcuts starts the recorder in its place, in a normal Chrome tab on a Mac. The recorder asks for the keys. Remove, beside Cancel, takes ⌥⌘/ off Keyboard shortcuts, and Cancel or Esc stops the recorder. Remove is a button and not Backspace, so a person can see it and can still record ⌫ as a shortcut. On a phone, the recorder, Remove, and Cancel take the line under the label.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountShortcuts, keyChange: 'recording' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'adding',
      title: 'One more shortcut',
      description:
        'A press on + of Keyboard shortcuts starts the recorder after ⌥⌘/, in a normal Chrome tab on a Mac. ⌥⌘/ stays, and the recorder shows only Cancel, because a recorder that adds a shortcut replaces none. On a phone, ⌥⌘/, the recorder, and Cancel take the line under the label.',
      props: { keyChange: 'adding' },
    },
    {
      slug: 'fixed-key',
      title: 'Fixed shortcut pressed',
      description:
        'The person pressed ⌘Z while the recorder waited. ⌘Z is Undo in the text fields, a fixed shortcut, so the recorder did not take it. The recorder treats the text keys of the system as fixed, so a shortcut never takes a key of the message field. The row says that Undo always uses ⌘Z, and the recorder still waits for other keys, with Remove and Cancel.',
      props: { keyChange: 'refused' },
    },
    {
      slug: 'enter-key',
      title: 'Enter with a modifier pressed',
      description:
        'The person pressed ⇧⌘Enter while the recorder waited. Enter with any modifier is a fixed shortcut, so the recorder did not take it. Enter and Space press or choose a focused control, and Enter also sends or adds a line in the message field. No row lists ⇧⌘Enter, so the row says only that ⇧⌘Enter is a fixed shortcut. The recorder still waits for other keys, with Remove and Cancel. On a phone, the line follows the recorder, Remove, and Cancel.',
      props: { keyChange: 'refused-enter' },
    },
    {
      slug: 'conflict',
      title: 'Shortcut in use',
      description:
        'The person pressed ⌘/, which Model picker uses. The recorder shows ⌘/, and the line under the row says that Model picker uses it. The row offers only Replace and Cancel, because two commands that can run in the same place never share a shortcut. Replace saves both rows in one change. On a phone, the recorder, Replace, and Cancel take the line under the label, and the line about Model picker follows them.',
      props: { keyChange: 'conflict' },
    },
  ],
})
