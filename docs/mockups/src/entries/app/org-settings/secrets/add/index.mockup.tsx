import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const addSecret = defineScreen({
  title: 'Add secret',
  description:
    'Cal, an admin, chose Add secret. The form under the list asks for the name, the description, and the value, and the hint of each field says what it is for. The description shows on the card of each request, so members know what they allow. The hint of the name also says to use only letters, digits, and underscores. The switch for all agents starts off, and its hint says that every agent of Acme can then use the secret with no question. A new secret starts without the mark, so a member must allow it before an agent uses it. Save secret adds the secret and closes the form.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'secrets', secrets: 'add' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'invalid-name',
      title: 'A name with spaces',
      description:
        'Cal typed "Linear API key" as the name and chose Save secret. The form stays open and keeps the name, the description, and the value, which shows as dots. The name field turns red, and its error says to use only letters, digits, and underscores, in the place of its hint. The Worker refuses such a name, also from an older app. The rule covers only new names, as app/org-settings/secrets/replace/invalid-name shows.',
      props: { secrets: 'add-refused' },
    },
  ],
})
