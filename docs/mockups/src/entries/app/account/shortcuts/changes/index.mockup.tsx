import { defineScreen } from '@mokly/mokly'
import { productName } from '../../../../../../../../src/shared/brand'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountSchema,
  accountShortcuts,
} from '../../../../../screens/accountState'

export const browserShortcutsChanges = defineScreen({
  title: 'Changes',
  description:
    'After a few changes, in a normal Chrome tab on a Mac: ⇧⌘P opens the palette, Replace gave ⌘/ to Keyboard shortcuts, and Model picker has no shortcut. Replace also took ⇧⌘P from Create PR, which keeps ⌥⇧⌘P. Each changed row shows Reset, and Reset all follows the lines at the top. On a phone, Reset stays beside the label. The account holds the changes, so a change in the Mac app also shows in each browser on a Mac, and the other way round.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountShortcuts, shortcuts: 'edited' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'reset-conflict',
      title: 'Default shortcut in use',
      description:
        'A search for “model” finds Model picker, which has no shortcut, because Replace gave ⌘/ to Keyboard shortcuts. The person pressed Reset on Model picker, and its default ⌘/ belongs to Keyboard shortcuts now. The row shows ⌘/ in the field of the recorder, with Replace and Cancel, and the line under it says that Keyboard shortcuts uses ⌘/. Reset follows the conflict rule of a recorded shortcut, so Replace gives Model picker ⌘/ and takes it from Keyboard shortcuts in one change. On a phone, the field, Replace, and Cancel take the line under the label.',
      props: { keyChange: 'reset-conflict', shortcutSearch: 'one-command' },
    },
    {
      slug: 'reset-all',
      title: 'Reset all',
      description: `Reset all asks first: a dialog over the account on desktop, and a sheet on a phone. The four changed commands get their default shortcuts again, wherever the person uses ${productName} on a Mac. Cancel keeps the changes. Nothing brings the changes back after Reset all, so the tab asks first.`,
      props: { keyChange: 'reset-all' },
    },
    {
      slug: 'reset-all-failed',
      title: 'Reset all failed',
      description:
        'The person confirmed Reset all, and the save failed. Each changed row keeps its change and its Reset. A line under the lines and Reset all says that the shortcuts were not reset, and asks the person to try again. On a phone, the line takes the full width under Reset all. Reset all saves every command in one change, so it fails as a whole, and its error stands under Reset all, not on a row.',
      props: { keyChange: 'reset-all-failed' },
    },
    {
      slug: 'not-saved',
      title: 'Not saved',
      description:
        'The person recorded ⇧⌘P for Command palette, which Create PR uses, and pressed Replace. The save failed, so the row keeps ⌘K, the saved shortcut, and says that ⇧⌘P was not saved. Create PR keeps ⇧⌘P, because Replace saves both commands in one change, so a failed save changes neither of them.',
      props: { keyChange: 'not-saved', shortcuts: 'default' },
    },
  ],
})
