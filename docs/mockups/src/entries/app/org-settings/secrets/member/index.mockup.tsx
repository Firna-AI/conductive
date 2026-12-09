import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const secretsForMember = defineScreen({
  title: 'Seen by a member',
  description:
    'Priya, a member who is not an admin, opens the Secrets tab. Every value shows as dots, also of the secrets that she added, and no row has Reveal. FIGMA_TOKEN and VERCEL_TOKEN, which she added, have Replace and Delete. The other rows have no actions. The mark for all agents shows as words on SENTRY_AUTH_TOKEN, without a switch. The note under the list says that she can replace and delete the secrets that she added. Without this limit, a member could send the agents of other members to an account that the member controls. Add secret stays.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'secrets', viewer: 'member' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'add',
      title: 'Add secret, as a member',
      description:
        'Priya chose Add secret. The form asks for the name, the description, and the value, without the switch for all agents. So a member must allow her new secret before an agent uses it, until an admin marks it.',
      props: { secrets: 'add' },
    },
    {
      slug: 'replace',
      title: 'Replace a secret, as a member',
      description:
        'Priya chose Replace on FIGMA_TOKEN, a secret that she added. The Replace form under the row holds its description, which she can change, and an empty field of a new value, with Save and Cancel.',
      props: { secrets: 'replace' },
    },
  ],
})
