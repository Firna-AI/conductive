import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountGeneral,
  accountSchema,
} from '../../../../../screens/accountState'

export const preferencesNotSaved = defineScreen({
  title: 'Not saved',
  description:
    'The user chose Dialog in the choice of how New workspace opens, and the save failed. The choice keeps Page, the saved value, and the error under it says that the choice was not saved. Choosing Dialog again tries again.',
  rationale:
    'Each change saves at once, as Model and effort does, so the section has no Save. A failed save keeps the saved choice, so the tab never shows a choice that the account does not hold. Moved here from a saved state of the Preferences page, with the same path, so that page shows only its canonical screen.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: {
    ...accountGeneral,
    tab: 'preferences',
    view: 'page',
    save: 'failed',
  },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
