import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountGeneral, accountSchema } from '../../../../screens/accountState'

export const accountDeletedOrgs = defineScreen({
  title: 'Deleted orgs',
  description:
    'Cal deleted Acme Labs, so the rail no longer shows it. The last section of the General tab, Deleted orgs, lists it with its faded tile, the day when everything is deleted, and Restore. Restore puts Acme Labs back in the rail, and the section goes away with its last org. The section shows only while the user has a deleted org, so app/account has none. It sits on the account, because a deleted org is about the user, not about an open org. The address of a deleted org still opens its page with Restore, as app/orgs/deleted shows, so an old link still works.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountGeneral, deletedOrgs: 'restorable' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'suspended',
      title: 'Suspended',
      description:
        'The operator suspended Acme Labs after its delete. Its row says that it is suspended, so it cannot be restored, and keeps the day when everything is deleted, because the delete still goes on. It offers no Restore.',
      props: { deletedOrgs: 'suspended' },
    },
    {
      slug: 'failed',
      title: 'Restore failed',
      description:
        'A Restore of Acme Labs failed. The error shows under its row, and Restore stays, so Cal can try again. The button says Restore, and its name for a screen reader names the org.',
      props: { deletedOrgs: 'failed' },
    },
  ],
})
