import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgAgentsEveryMember = defineScreen({
  title: 'Use for every member',
  description:
    'Cal turned on "Use for every member" under the Claude login of Acme. The hint now says "Every new session uses it, also for members with a login of their own." The switch saved at once. Older sessions keep their login, so the switch moves no session and rewrites no prompt cache. While the org login cannot be used, the own login of each member serves.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'agents', everyMember: 'on' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'not-saved',
      title: 'Switch not saved',
      description:
        'Cal turned the switch on, and the app could not save the change. The switch shows the saved value, off, again, with its hint. Under the hint, the row says "Not saved. The request failed. Try again." The words stay until the next change of the switch, not in a toast that goes away, because the setting decides which login every member of Acme spends.',
      props: { everyMember: 'not-saved' },
    },
  ],
})
